# Grafana dashboard

`geoggernaut.dashboard.json` is a copy of the Grafana Cloud dashboard. Nothing deploys it.

**Import** (after a merge that changes it has deployed): Dashboards → New → Import → upload the file → choose the Prometheus data source → Import, overwriting the dashboard with the same uid.

**Update** after changing panels in Grafana:
1. Export with the **Classic** model and **Share dashboard with another instance** turned on.
2. Replace this file. Rename the data source placeholder (`DS_GRAFANACLOUD-<stack>-PROM`) to `DS_PROMETHEUS` everywhere and its label to `Prometheus`: both name the Grafana stack, and this repository is public. Remove the top-level `"version"` (and set `"id"` to `null` if there is one).
3. Run `bash scripts/check-java.sh -Dtest=DashboardMetricsTest`.

Grafana Cloud puts an OTLP metric's unit in its Prometheus name, so timers are exported in seconds (`management.otlp.metrics.export.base-time-unit`) and the request timer is `http_server_requests_seconds`, a native histogram: query it with `histogram_count`/`histogram_quantile`.

The "per hour" time series show the count in each hour: `round(increase(...[$__interval]))` with a 1 h minimum interval and `maxDataPoints` 10000, so the windows don't overlap. Don't use `rate(...) * 3600` for rare events: one event in a 3-minute window reads as 20 per hour. The per-minute traffic panels are rates; the totals use `increase` over the chosen range.

A PR that changes a metric or tag in `GameMetrics` updates the panels here in the same PR.
