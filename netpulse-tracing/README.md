# NetPulse Tracing

A FastAPI example with Prometheus metrics, OpenTelemetry traces, Jaeger, and Grafana. Docker Compose connects the four services on a private network and exposes their interfaces on localhost.

## Requirements

- Docker Engine with the Docker Compose plugin
- Available local ports: 8000, 9090, 16686, and 3000

## Start the stack

From this directory, run:

```sh
docker compose up -d --build
docker compose ps
```

| Service | Address | Purpose |
| --- | --- | --- |
| FastAPI | http://localhost:8000/docs | Interactive API documentation |
| Prometheus | http://localhost:9090/targets | Scrape targets and metrics |
| Jaeger | http://localhost:16686 | Trace search |
| Grafana | http://localhost:3000 | Metrics dashboards |

Grafana's initial login is `admin` / `admin`; change the password when prompted. The Prometheus data source is provisioned automatically.

## Try the API

```sh
curl http://localhost:8000/
curl http://localhost:8000/devices
curl http://localhost:8000/device-details
curl http://localhost:8000/error
curl http://localhost:8000/metrics
```

`/device-details` simulates a slow database query and creates nested trace spans. `/error` deliberately returns HTTP 500. Search for the `netpulse-api` service in Jaeger after making requests.

## Verify metrics

Open http://localhost:9090/targets and confirm the `netpulse-api` target is **UP**. Prometheus scrapes `fastapi:8000/metrics` every 15 seconds, so the first successful scrape may take a little time. After making API requests, query `http_requests_total` in Prometheus or Grafana.

If the target is down, inspect the services and logs:

```sh
docker compose ps
docker compose logs fastapi
docker compose logs prometheus
docker compose logs jaeger
```

## Stop the stack

```sh
docker compose down
```

Prometheus and Grafana data remain in named Docker volumes. To remove those volumes and their data as well, run `docker compose down -v`.

## Run the API without Docker

Python 3.12 is recommended. This starts only the API and its `/metrics` endpoint; Prometheus, Jaeger, and Grafana require separate running services.

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```

By default, the API exports traces to `http://jaeger:4317`, the Compose service address. When running outside Compose, set `OTEL_EXPORTER_OTLP_ENDPOINT` to the address of an accessible OTLP gRPC collector. Without one, trace export attempts will fail, but the API and metrics endpoint remain available.