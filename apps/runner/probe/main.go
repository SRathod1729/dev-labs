// dl-probe sends HTTP requests to a learner's service on localhost and prints a JSON report.
// It runs in its own container that shares only the service container's network, so the
// learner's code cannot read its plan (which may hold hidden tests) or change its results.
package main

import (
	"encoding/json"
	"fmt"
	"io"
	"math/rand"
	"net"
	"net/http"
	"os"
	"reflect"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type Request struct {
	Name    string            `json:"name"`
	Method  string            `json:"method"`
	Path    string            `json:"path"`
	Time    *int64            `json:"time"`
	Headers map[string]string `json:"headers"`
	Body    *string           `json:"body"`
	Repeat  int               `json:"repeat"`
	Capture map[string]string `json:"capture"`
	Hidden  bool              `json:"hidden"`
	Expect  struct {
		Status     []int             `json:"status"`
		Location   *string           `json:"location"`
		Headers    map[string]string `json:"headers"`
		JSONFields []string          `json:"jsonFields"`
		JSON       map[string]any    `json:"json"`
		JSONLength map[string]int    `json:"jsonLength"`
		Distinct   []string          `json:"distinct"`
	} `json:"expect"`
}

type LoadRequest struct {
	Weight       int               `json:"weight"`
	Method       string            `json:"method"`
	Path         string            `json:"path"`
	Time         *int64            `json:"time"`
	Headers      map[string]string `json:"headers"`
	Body         *string           `json:"body"`
	ExpectStatus []int             `json:"expectStatus"`
}

type Load struct {
	Setup   []Request     `json:"setup"`
	RPS     int           `json:"rps"`
	Seconds int           `json:"seconds"`
	Mix     []LoadRequest `json:"mix"`
}

type Plan struct {
	Host        string    `json:"host"`
	Port        int       `json:"port"`
	WaitSeconds int       `json:"waitSeconds"`
	Requests    []Request `json:"requests"`
	Load        *Load     `json:"load"`
}

type Result struct {
	Name      string  `json:"name"`
	Method    string  `json:"method"`
	Path      string  `json:"path"`
	Hidden    bool    `json:"hidden"`
	Status    int     `json:"status"`
	Location  string  `json:"location,omitempty"`
	Body      string  `json:"body,omitempty"`
	LatencyMs float64 `json:"latencyMs"`
	OK        bool    `json:"ok"`
	Problem   string  `json:"problem,omitempty"`
}

type LoadResult struct {
	Requests    int     `json:"requests"`
	Errors      int     `json:"errors"`
	P50         float64 `json:"p50Ms"`
	P95         float64 `json:"p95Ms"`
	P99         float64 `json:"p99Ms"`
	AchievedRPS float64 `json:"achievedRps"`
	Problem     string  `json:"problem,omitempty"`
}

type Report struct {
	Listening bool        `json:"listening"`
	StartupMs int64       `json:"startupMs"`
	Results   []Result    `json:"results"`
	Load      *LoadResult `json:"load,omitempty"`
}

var client = &http.Client{
	Timeout:       3 * time.Second,
	CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	Transport:     &http.Transport{MaxIdleConnsPerHost: 64, DisableCompression: true},
}

var placeholder = regexp.MustCompile(`\{[A-Za-z0-9_]+\}`)

// fill replaces {name} with captured values; ok is false if any placeholder is left.
func fill(text string, vars map[string]string) (string, bool) {
	text = placeholder.ReplaceAllStringFunc(text, func(match string) string {
		if value, found := vars[match[1:len(match)-1]]; found {
			return value
		}
		return match
	})
	return text, !placeholder.MatchString(text)
}

func fillHeaders(headers map[string]string, vars map[string]string) (map[string]string, bool) {
	filled := map[string]string{}
	for key, value := range headers {
		text, ok := fill(value, vars)
		if !ok {
			return nil, false
		}
		filled[key] = text
	}
	return filled, true
}

func send(base, method, path string, at *int64, headers map[string]string, body *string) (*http.Response, []byte, float64, error) {
	var reader io.Reader
	if body != nil {
		reader = strings.NewReader(*body)
	}
	req, err := http.NewRequest(method, base+path, reader)
	if err != nil {
		return nil, nil, 0, err
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if at != nil {
		req.Header.Set("X-Test-Time", strconv.FormatInt(*at, 10))
	}
	for key, value := range headers {
		req.Header.Set(key, value)
	}
	start := time.Now()
	res, err := client.Do(req)
	if err != nil {
		return nil, nil, 0, err
	}
	data, _ := io.ReadAll(io.LimitReader(res.Body, 64*1024))
	res.Body.Close()
	return res, data, float64(time.Since(start).Microseconds()) / 1000, nil
}

// lookup follows a dotted path ("items.0.id") through decoded JSON.
func lookup(value any, path string) (any, bool) {
	for _, part := range strings.Split(path, ".") {
		switch node := value.(type) {
		case map[string]any:
			next, found := node[part]
			if !found {
				return nil, false
			}
			value = next
		case []any:
			index, err := strconv.Atoi(part)
			if err != nil || index < 0 || index >= len(node) {
				return nil, false
			}
			value = node[index]
		default:
			return nil, false
		}
	}
	return value, true
}

// sameJSON compares an expected value from the plan with one from the response.
func sameJSON(expected, actual any) bool {
	a, _ := json.Marshal(expected)
	b, _ := json.Marshal(actual)
	var x, y any
	json.Unmarshal(a, &x)
	json.Unmarshal(b, &y)
	return reflect.DeepEqual(x, y)
}

func describe(value any) string {
	text, _ := json.Marshal(value)
	return string(text)
}

// checkResponse applies a request's expectations to one response and records captures.
func checkResponse(r Request, res *http.Response, data []byte, vars map[string]string) string {
	statusOK := false
	for _, s := range r.Expect.Status {
		statusOK = statusOK || s == res.StatusCode
	}
	if !statusOK {
		return fmt.Sprintf("Expected status %s, got %d.", joinInts(r.Expect.Status), res.StatusCode)
	}
	if r.Expect.Location != nil && res.Header.Get("Location") != *r.Expect.Location {
		return fmt.Sprintf("Expected Location %q, got %q.", *r.Expect.Location, res.Header.Get("Location"))
	}
	for name, want := range r.Expect.Headers {
		got := res.Header.Get(name)
		if want == "*" && got == "" {
			return fmt.Sprintf("Expected a %s header.", name)
		}
		if want != "*" && got != want {
			return fmt.Sprintf("Expected header %s: %q, got %q.", name, want, got)
		}
	}
	needsJSON := len(r.Expect.JSONFields) > 0 || len(r.Expect.JSON) > 0 || len(r.Expect.JSONLength) > 0 || len(r.Capture) > 0
	var body any
	if needsJSON && json.Unmarshal(data, &body) != nil {
		return "Expected JSON in the response body."
	}
	for _, field := range r.Expect.JSONFields {
		if value, _ := lookup(body, field); value == nil || value == "" {
			return fmt.Sprintf("Expected a non-empty value in %q.", field)
		} else if _, isString := value.(string); !isString {
			return fmt.Sprintf("Expected %q to be a string.", field)
		}
	}
	for field, want := range r.Expect.JSON {
		got, found := lookup(body, field)
		if !found {
			return fmt.Sprintf("Expected %q in the JSON response.", field)
		}
		if !sameJSON(want, got) {
			return fmt.Sprintf("Expected %q to be %s, got %s.", field, describe(want), describe(got))
		}
	}
	for field, want := range r.Expect.JSONLength {
		got, found := lookup(body, field)
		list, isList := got.([]any)
		if !found || !isList {
			return fmt.Sprintf("Expected %q to be a list.", field)
		}
		if len(list) != want {
			return fmt.Sprintf("Expected %q to have %d items, got %d.", field, want, len(list))
		}
	}
	for name, field := range r.Capture {
		if value, _ := lookup(body, field); value != nil {
			if text, isString := value.(string); isString {
				vars[name] = text
			} else {
				vars[name] = describe(value)
			}
		}
	}
	if len(r.Expect.Distinct) == 2 && vars[r.Expect.Distinct[0]] == vars[r.Expect.Distinct[1]] {
		return fmt.Sprintf("Expected %s and %s to differ.", r.Expect.Distinct[0], r.Expect.Distinct[1])
	}
	return ""
}

func check(base string, r Request, vars map[string]string) Result {
	result := Result{Name: r.Name, Method: r.Method, Hidden: r.Hidden}
	path, pathOK := fill(r.Path, vars)
	headers, headersOK := fillHeaders(r.Headers, vars)
	result.Path = path
	var body *string
	bodyOK := true
	if r.Body != nil {
		filled, ok := fill(*r.Body, vars)
		body, bodyOK = &filled, ok
	}
	if !pathOK || !headersOK || !bodyOK {
		result.Problem = "Skipped: it needs a value from an earlier request that failed."
		return result
	}
	times := r.Repeat
	if times < 1 {
		times = 1
	}
	for attempt := 1; attempt <= times; attempt++ {
		res, data, latency, err := send(base, r.Method, path, r.Time, headers, body)
		if err != nil {
			result.Problem = "No response: " + strings.TrimPrefix(err.Error(), r.Method+" \""+base+path+"\": ")
			return result
		}
		result.Status, result.LatencyMs, result.Location = res.StatusCode, latency, res.Header.Get("Location")
		result.Body = string(data)
		if len(result.Body) > 300 {
			result.Body = result.Body[:300] + "…"
		}
		if problem := checkResponse(r, res, data, vars); problem != "" {
			if times > 1 {
				problem = fmt.Sprintf("Request %d of %d: %s", attempt, times, problem)
			}
			result.Problem = problem
			return result
		}
	}
	result.OK = true
	return result
}

func joinInts(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = strconv.Itoa(v)
	}
	return strings.Join(parts, " or ")
}

func percentile(sorted []float64, p float64) float64 {
	if len(sorted) == 0 {
		return 0
	}
	index := int(float64(len(sorted)-1) * p)
	return float64(int(sorted[index]*10)) / 10
}

type job struct {
	scheduled time.Time
	number    int
	kind      *LoadRequest
}

// runLoad sends a weighted mix of requests at a fixed rate. Latency is measured from each
// request's scheduled time, so a service that falls behind shows the queueing delay.
func runLoad(base string, load Load, vars map[string]string) *LoadResult {
	total := load.RPS * load.Seconds
	interval := time.Second / time.Duration(load.RPS)
	weights := 0
	for _, kind := range load.Mix {
		weights += kind.Weight
	}
	if weights == 0 || total == 0 {
		return &LoadResult{Problem: "The load test has no requests to send."}
	}
	random := rand.New(rand.NewSource(1))
	pick := func() *LoadRequest {
		n := random.Intn(weights)
		for i := range load.Mix {
			if n < load.Mix[i].Weight {
				return &load.Mix[i]
			}
			n -= load.Mix[i].Weight
		}
		return &load.Mix[len(load.Mix)-1]
	}

	jobs := make(chan job, total)
	var mu sync.Mutex
	latencies := make([]float64, 0, total)
	errors := 0
	var wg sync.WaitGroup
	for w := 0; w < 64; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for j := range jobs {
				local := map[string]string{"n": strconv.Itoa(j.number)}
				for key, value := range vars {
					local[key] = value
				}
				path, pathOK := fill(j.kind.Path, local)
				headers, headersOK := fillHeaders(j.kind.Headers, local)
				var body *string
				if j.kind.Body != nil {
					filled, _ := fill(*j.kind.Body, local)
					body = &filled
				}
				failed := !pathOK || !headersOK
				if !failed {
					res, _, _, err := send(base, j.kind.Method, path, j.kind.Time, headers, body)
					failed = err != nil
					if !failed {
						failed = true
						for _, s := range j.kind.ExpectStatus {
							failed = failed && s != res.StatusCode
						}
					}
				}
				latency := float64(time.Since(j.scheduled).Microseconds()) / 1000
				mu.Lock()
				latencies = append(latencies, latency)
				if failed {
					errors++
				}
				mu.Unlock()
			}
		}()
	}
	start := time.Now()
	for i := 0; i < total; i++ {
		scheduled := start.Add(time.Duration(i) * interval)
		time.Sleep(time.Until(scheduled))
		jobs <- job{scheduled: scheduled, number: i, kind: pick()}
	}
	close(jobs)
	wg.Wait()
	elapsed := time.Since(start).Seconds()
	sort.Float64s(latencies)
	return &LoadResult{
		Requests: total, Errors: errors,
		P50: percentile(latencies, 0.50), P95: percentile(latencies, 0.95), P99: percentile(latencies, 0.99),
		AchievedRPS: float64(int(float64(total)/elapsed*10)) / 10,
	}
}

func main() {
	var plan Plan
	if err := json.NewDecoder(io.LimitReader(os.Stdin, 1<<20)).Decode(&plan); err != nil {
		fmt.Fprintln(os.Stderr, "probe: invalid plan:", err)
		os.Exit(2)
	}
	if plan.Host == "" {
		plan.Host = "127.0.0.1"
	}
	if ip := net.ParseIP(plan.Host); ip == nil || ip.To4() == nil {
		fmt.Fprintln(os.Stderr, "probe: invalid sandbox address")
		os.Exit(2)
	}
	address := net.JoinHostPort(plan.Host, strconv.Itoa(plan.Port))
	base := "http://" + address
	report := Report{Results: []Result{}}

	start := time.Now()
	deadline := start.Add(time.Duration(plan.WaitSeconds) * time.Second)
	for time.Now().Before(deadline) {
		if conn, err := net.DialTimeout("tcp", address, 200*time.Millisecond); err == nil {
			conn.Close()
			report.Listening = true
			break
		}
		time.Sleep(100 * time.Millisecond)
	}
	report.StartupMs = time.Since(start).Milliseconds()

	if report.Listening {
		vars := map[string]string{}
		for _, r := range plan.Requests {
			report.Results = append(report.Results, check(base, r, vars))
		}
		if plan.Load != nil {
			setupOK := true
			for _, r := range plan.Load.Setup {
				setupOK = check(base, r, vars).OK && setupOK
			}
			if setupOK {
				report.Load = runLoad(base, *plan.Load, vars)
			} else {
				report.Load = &LoadResult{Problem: "Skipped: the load test setup failed. Fix the requests above first."}
			}
		}
	}
	json.NewEncoder(os.Stdout).Encode(report)
}
