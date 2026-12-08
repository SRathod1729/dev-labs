# Go runtime for Dev Labs runs. Pre-compiles the commonly used standard library so a
# run does not rebuild it on one CPU. Each run copies this cache into its own tmpfs,
# so runs never share a writable cache.
FROM golang:1.24
ENV GOCACHE=/opt/gocache GOTOOLCHAIN=local GOFLAGS=-buildvcs=false GO111MODULE=off CGO_ENABLED=0
RUN go build fmt strings strconv sort slices maps errors sync time math bufio os unicode \
      container/heap container/list \
      net/http net/url encoding/json encoding/base64 crypto/rand crypto/sha256 math/rand regexp \
 && chmod -R a+rX /opt/gocache
USER 65534:65534
