# The test probe: one static binary in an otherwise empty image.
FROM golang:1.24 AS build
WORKDIR /src
COPY go.mod main.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /dl-probe .

FROM scratch
COPY --chmod=0555 --from=build /dl-probe /dl-probe
USER 65534:65534
ENTRYPOINT ["/dl-probe"]
