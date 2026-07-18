# Decisions

Why this is built the way it is, and what each choice cost. Several of these were mistakes
first and decisions second; those are the interesting ones, so they are written that way.

## A saga, not a distributed transaction

**Context.** Checkout spans four services with four databases. Stock, payment, shipment and
the order itself must agree.

**Decision.** Orchestrated saga. The order service drives the steps and compensates the ones
that already succeeded when a later one fails.

**Why not two-phase commit.** It would need every participant to hold locks across a network
round trip and to honour a prepare/commit protocol. That couples the services' availability
together — the exact thing splitting them apart was meant to avoid — and it does not work
against Redis or a third-party payment provider anyway.

**Why orchestration rather than choreography.** With events alone, "what happens when a
payment is declined" is spread across four services and exists nowhere as a whole. Here it is
a single readable method. The cost is that the order service knows about the other three, so
it is the one that changes when the flow changes. For a five-step flow that is a bargain; at
fifty steps the answer might be different.

**Consequence.** Consistency is eventual and compensation is application code, so it can be
wrong in ways a database transaction could not. That is why the compensating path is tested
against real infrastructure rather than assumed.

## Fallbacks return failure, they do not throw

**Context.** Every downstream call sits behind a circuit breaker. A breaker needs a fallback.

**Decision.** Forward-step fallbacks return a deterministic failure result — `INSUFFICIENT`,
`FAILED` — instead of throwing. `capture` deliberately has no fallback at all.

**Consequence.** An unreachable payment service and a declined card leave the system by the
same road: the saga sees a failure result and compensates. There is one path to reason about
and one to test, rather than a happy path plus a catch block that has to duplicate the
compensation.

`capture` is the exception, and for the opposite reason: its result is never inspected. The
saga calls it and moves on to create the shipment. A fallback returning "failed" would be
indistinguishable from success, and the order would ship goods that were never charged — so
capture must throw. The outer handler refunds, releases the stock, and fails the order as
`SAGA_ERROR`. *A fallback is only safe where somebody reads the result.*

## Identity comes from the token, not the caller

**Context.** The services read the caller's id from an `X-paulstna-User-ID` header.

**The mistake.** Nothing set that header. It travelled from the client, untouched, all the way
to the services that trusted it. Any authenticated user could read another user's profile and
addresses by editing one header. The JWT proved *who you were* and then nothing checked that
the data was *yours* — authentication without authorization, which is what an IDOR is.

**Decision.** The gateway derives the id from the validated token's `sub` claim, overwrites
whatever the client sent, and strips the header entirely for anonymous requests so a public
route cannot smuggle an identity inwards.

**Consequence.** The services did not change: the header they already trusted simply became
trustworthy. It also means the gateway is now load-bearing for authorization — the services
are only safe because it is the only way in.

## Remove the identifier where you can; check ownership where you cannot

**Context.** Closing the IDOR left a second question: user-owned resources also took
`{userId}` in the path, and `POST /orders` took it in the request body.

**Decision.** It depends on the resource, and the split is the point.

*A cart, a notification feed, an order history belong to exactly one user.* There is no
legitimate call to another user's cart, so the identifier is not validated — it is deleted.
The routes are `/carts/me`, `/notifications/me`, `/orders/me`. There is nothing left to
tamper with. Likewise `userId` is gone from the checkout payload.

*An order has an identity of its own.* `GET /orders/{orderId}` cannot drop its id, so it
gets an explicit ownership check instead.

Guarding the first group with a 403 comparison would have worked, but a check that is never
written cannot be forgotten, and secure-by-construction beats secure-by-vigilance. It is
also better REST: `/carts` *is* my cart; `/carts/{userId}` pretends to be a collection it
never was.

**Consequence.** A breaking API change, and admin endpoints must keep taking a user id —
they legitimately read other people's data, and are role-gated for it.

## Someone else's order is 404, not 403

**Context.** The ownership check needs a status code.

**Decision.** Not found.

**Why.** 403 means "this exists, but it is not yours" — which tells an attacker exactly which
order ids are real. Answering 404 for both "does not exist" and "not yours" leaks nothing.
Order ids are UUIDs, so this is belt and braces, but the habit is worth more than the
individual case.

**Consequence.** Slightly worse debugging: a developer with a genuine bug sees the same 404
as an attacker.

## One notification type per shipment state

**Context.** `delivery` publishes every shipment transition. Notifications are deduplicated
on `(orderId, type)`, which is a unique constraint in the database as well as a check in
code — a Kafka consumer is at-least-once, so the same event can arrive twice.

**The trap.** That key is right for order events, which happen once per order and end the
story. A shipment is a lifecycle: `PENDING → CREATED → PREPARING → SHIPPED → IN_TRANSIT →
DELIVERED`. A single `SHIPMENT_STATUS_CHANGED` type would make the second transition look
like a duplicate of the first, and the deduplication would drop it — silently, by design.
The buyer would hear that their order shipped and never that it arrived.

**Decision.** Each notifiable state is its own type: `SHIPMENT_SHIPPED`,
`SHIPMENT_DELIVERED`. The key keeps working unchanged and still buys idempotency for free.
Only those two states notify; the rest are operational detail, and an inbox that reports
every internal transition is one people learn to ignore.

**Consequence.** Adding a notifiable state means adding an enum value *and* a migration,
because the type column has a `CHECK` constraint. That is the trap below, which is why
`NotificationRepositoryPostgresTest` now inserts every enum value.

## A notification says what happened, not how it was delivered

**Context.** The feed returned a `status` field next to `orderId`.

**The mistake.** It was `NotificationStatus`, meaning "the email went out" — unrelated to the
order or the shipment. Sitting beside `orderId`, it read like the order's own status, and it
misled the person who wrote it. It also never carried information: `SENT` is assigned in one
place and `FAILED` is assigned nowhere, because "sending" is a log line and a log line does
not fail.

**Decision.** Drop it from the response. `type` carries the meaning. The entity keeps the
column, so nothing is lost if delivery ever becomes real.

**And a second field, which pays for itself.** `readAt` — null until the owner reads it. A
timestamp rather than a boolean, because "when did you first see this" answers questions a
flag cannot. `PATCH /notifications/{id}/read` is idempotent: re-reading does not move it.

**The bug that only appeared when it ran.** `Instant.now()` has nanosecond precision; the
column is `TIMESTAMP(6)`. The response to the write was more precise than the same field read
back a moment later, so a client comparing them would see a change that never happened. Every
test was green — they all compared the value against itself, in memory. Fixed by truncating
to the column's precision on write. *The resolution of a persisted field is the column's, not
the JVM's,* and only exercising it end to end shows the difference.

## Grafana Alloy instead of Promtail

**Context.** Logs need shipping to Loki.

**Decision.** Alloy, reading container stdout straight from the Docker socket.

**Why.** Promtail reaches end of life in March 2026 and Alloy is its official successor.
Choosing the dead one to save an afternoon is how a project starts rotting before it ships.
Reading the daemon also means the services need no logging configuration, no sidecar and no
file mounts: whatever they already print is collected.

**Consequence.** Alloy runs as root to read the socket, and the collector knows about the
container runtime — this configuration would need rethinking on Kubernetes.

## The trace id stays in the log line, not in a label

**Context.** Correlating a log with its trace needs the trace id somewhere.

**Decision.** It stays in the message. Grafana extracts it at query time.

**Why.** In Loki, every distinct label combination is a separate stream. A trace id is unique
per request, so labelling by it would create one stream per request and fall over. Labels are
for the few dimensions you filter by — service, level — not for data.

## Dev runs H2, and that has a cost

**Context.** The development stack uses H2 in memory; production uses PostgreSQL per service.

**Decision.** Keep it — the stack starts in seconds and needs no volumes, which is worth a
lot when the alternative is waiting on seven databases to demo one endpoint.

**The cost, which was not theoretical.** Three bugs shipped that every test passed:

- a `CHECK` constraint in a migration froze an enum's values years behind the Java enum, and
  PostgreSQL rejected every real status transition. H2 never had the constraint, and
  Hibernate's `validate` checks columns and types but not constraints, so neither layer could
  see it;
- the `(:param IS NULL OR col = :param)` filter idiom binds a parameter twice and leaves one
  occurrence untyped. H2 infers a type; PostgreSQL refuses outright. Order history returned
  500 in production while the tests were green;
- `POST /orders` was fine everywhere and wrong only in what it trusted.

**Consequence.** `OrderRepositoryPostgresTest` exists: repository tests against a real
PostgreSQL with the real migration, via Testcontainers. Anything touching constraints, enums
or nullable query parameters belongs there, not in an H2 slice. The general rule this earned:
*a test environment that is more forgiving than production does not test production.*

## CORS lives in the security chain, not the gateway's globalcors

**Context.** A browser front end needs CORS. Spring Cloud Gateway offers `globalcors`.

**Decision.** A `CorsConfigurationSource` wired into Spring Security instead.

**Why.** The security filters run before the gateway's routing handler. A preflight `OPTIONS`
carries no `Authorization` header by definition, so `globalcors` never sees it — Security
rejects it with a 401 first. Configuring CORS in Security means Security answers preflights
itself.

**Consequence.** One source of truth for the headers, and no wildcard is possible anyway:
these requests are credentialed, and the CORS spec forbids answering those with `*`. The
allowed origins are configuration with no default in code, so an unconfigured gateway refuses
to start rather than coming up with CORS silently broken.

## Two Keycloak clients

**Context.** The SPA needs Authorization Code + PKCE. Postman and test scripts want a
password grant, which a public browser client should not have.

**Decision.** `ecommerce-app` is the SPA client — standard flow, PKCE S256 required, redirect
URIs and web origins scoped to the front end. `ecommerce-testing` is a separate public client
with the password grant and nothing else.

**Why.** The original single client was public, had the password grant on, no PKCE, and
`redirectUris: ["*"]` — an open redirect that would hand a user's authorization code to any
site that asked for it.

**Consequence.** A password-grant client exists, which a real deployment would not have. It is
separate and named for what it is, so removing it is deleting one object rather than
untangling a flow.

## Renaming a standard metric to save the useful ones

**Context.** After adding the Prometheus registry, one warning appeared at startup and was
then ignored.

**The mistake.** It was reported as cosmetic. It was not: three instrumentations — Spring's
own HTTP client, Feign's, and the gateway's — all name their observation
`http.client.requests`, each with different tags. A Prometheus registry allows one tag set per
meter name, so it keeps whichever registers first and drops the rest, silently, after that one
warning. Eureka's registry chatter always won. The saga's Feign calls and the gateway's
per-route metrics were never recorded at all.

**Decision.** Rename the least useful one — `management.observations.http.client.requests.name:
eureka.client.requests` — leaving the standard name to the instrumentations worth having.

**Consequence.** Eureka's client metrics live under a non-standard name, which is surprising
until you know why. Hence this entry.

## Standalone modules, no aggregator POM

**Context.** Ten Maven projects in one repository.

**Decision.** No parent POM tying them together. Each builds, tests and ships alone, and CI
runs them as a matrix of ten independent jobs.

**Consequence.** Version bumps are repeated ten times. In exchange, "independently
deployable" is a fact the build enforces rather than a claim on a diagram — a module you can
only build from the root is not independent, whatever the README says.

## Images with Jib

**Context.** Ten services need container images.

**Decision.** Jib, from Maven, with no Dockerfiles.

**Consequence.** Reproducible layered images without a Docker daemon in the build, and no ten
near-identical Dockerfiles drifting apart. The images are distroless, which is smaller and
has less to attack — and means there is no shell inside, so `docker exec sh` is not available
when debugging. That is a real trade and worth knowing before you need it at 2am.

## Deferred, deliberately

- **The admin back-office is not under `/admin/**`.** It is role-gated and correct, but it
  would read better grouped. It is a routing and RBAC refactor with no security gain.
- **`X-paulstna-Correlation-ID` coexists with W3C `traceparent`.** The correlation id predates
  the tracing block and now overlaps with it. It is not pure duplication — the correlation id
  is a business identifier a client can send and a support agent can quote, and it survives
  trace sampling — but a system built today would probably not have both. Removing it touches
  59 endpoints for no functional gain, so it waits.
