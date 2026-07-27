# Observability

Three signals, and — the part that matters — links between them. A metric tells you
*something* is slow. A trace tells you *which request* was slow and where the time went. The
logs tell you *why*. Each on its own leaves you guessing; the value is in getting from one to
the next without copying an id by hand.

| | |
|---|---|
| Traces | OpenTelemetry → Tempo |
| Metrics | Micrometer → Prometheus |
| Logs | Container stdout → Alloy → Loki |
| All of it | Grafana at http://localhost:3000 |

Everything is provisioned: the datasources, their cross-links, and a dashboard. Nothing to
click together after `make up`.

## The tour

Generate some traffic first — a checkout from the Postman collection is the richest, since it
crosses four services and Kafka.

**1. Start with a symptom.** Grafana → Dashboards → *Microservices Overview*. Request rate,
error ratio, p95 and JVM heap, per service.

[![Microservices Overview dashboard](img/grafana-overview.png)](img/grafana-overview.png)

The dip in *Services up* is real: one service was stopped mid-load to see what the dashboard
does about it. Everything else is a few hundred checkouts driven through the gateway.

**2. Jump from the metric to the request.** On the p95 panel, the diamonds are exemplars.
Each carries the trace id of a real request in that bucket. Click one → **Query with Tempo**
→ the trace of that exact request opens.

[![A checkout trace in Tempo](img/tempo-checkout-trace.png)](img/tempo-checkout-trace.png)

That link is the whole point. Not "p95 rose at 14:03", but "p95 rose *because of this
request*, and here is what it did, span by span." The five saga steps are all there —
`reserve`, `authorize`, `capture`, `deliveries`, `confirm` — and then `order-confirmed send`
hands over to a span in the notification service, on the far side of Kafka.

**3. Jump from the request to its logs.** Inside the trace, open a span → **Logs for this
span** → Loki, filtered to that service and time window.

[![Saga logs in Loki](img/loki-saga-logs.png)](img/loki-saga-logs.png)

Every line carries `[service,traceId,spanId]`, so the same id that opened the trace also
picks out the log lines that request wrote — here, three sagas ending in three different
compensations.

**4. Or go the other way.** Explore → Loki → `{service="order"}`. Expand any line with a
`[order,<traceId>,<spanId>]` prefix; the **TraceID** field has a button that opens the trace
in Tempo.

## How the links work

**Metric → trace.** Micrometer attaches the current trace id to a sample as an OpenTelemetry
exemplar. Prometheus stores it (`--enable-feature=exemplar-storage`), and the Grafana
datasource turns it into a link to Tempo. This works only because the tracing block came
first: the exemplar support wires itself up when a tracer and a Prometheus registry are both
present.

**Trace → logs.** Tempo's datasource maps a span's `service.name` onto the `service` label
Alloy sets from the compose service name, and filters by trace id.

**Log → trace.** Every log line carries `[service,traceId,spanId]`, injected by a pattern in
the shared configuration. Grafana's Loki datasource extracts the trace id with a regex at
query time. Deliberately *not* a Loki label — see
[decisions](decisions.md#the-trace-id-stays-in-the-log-line-not-in-a-label).

## Across the broker

Kafka producers and consumers are observed, so the trace context travels in the message
headers. A checkout and the notification it triggers are one trace, end to end — the async
hop shows up as a span like any other, which is exactly where a naive setup loses the thread.

## Where the logs come from

Alloy reads container stdout from the Docker socket. The services have no logging
configuration, no sidecar and no mounted files — whatever they print is collected, labelled
by container and compose service, with the level parsed out.

That is also why infrastructure shows up in Loki alongside the services: Kafka, Postgres,
Keycloak and Grafana itself are containers too, and when a service cannot reach its database
the useful line is often on the database's side.

## Reading the metrics

Two names are worth knowing:

- `http_client_requests_seconds_*` — outbound calls, tagged `clientName` for Feign (the
  saga's calls) and `spring_cloud_gateway_route_id` at the gateway.
- `eureka_client_requests_seconds_*` — Spring's standard client instrumentation, renamed.
  Eureka's registry chatter is its only user here, and it was crowding out the two above:
  [why](decisions.md#renaming-a-standard-metric-to-save-the-useful-ones).

Every metric is tagged `application`, so one dashboard breaks down by service.

## Dev and prod

Same pipeline, different retention and access. Dev keeps traces for an hour and logs for a
day, on no volumes, with Grafana open. Prod keeps seven days of both on persistent volumes,
Prometheus keeps thirty, and Grafana has a real login.

Sampling is 100% in both, because a demo you cannot see is not a demo. Real production would
sample a fraction of traces and keep every metric, since metrics aggregate and traces do not.
