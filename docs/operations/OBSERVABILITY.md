# Observability

## Objectives

Strata uses lightweight observability tools to monitor production
availability, audience activity and real-world web performance.

The observability strategy prioritizes:

- Minimal runtime overhead.
- Privacy-conscious data collection.
- Dependency security.
- Production-only instrumentation.
- No additional recurring costs where service eligibility permits.

## Services

| Service | Purpose | Status |
| --- | --- | --- |
| Vercel Web Analytics | Audience and navigation metrics | Production data reception verified |
| Vercel Speed Insights | Real-user web performance metrics | Production data reception verified |
| UptimeRobot | External HTTPS availability monitoring | Operational |
| Sentry | Application error monitoring | Deferred |

## Vercel Web Analytics

The application uses `@vercel/analytics` version `2.0.1`.

The integration is located in `src/app/layout.tsx`.

Instrumentation is enabled only when `VERCEL_ENV` equals
`production`.

Analytics data can be reviewed in the Vercel project dashboard.

## Vercel Speed Insights

The application uses `@vercel/speed-insights` version `2.1.1`.

The integration is located in `src/app/layout.tsx`.

Instrumentation is restricted to production deployments.

Speed Insights provides real-user performance measurements.
These measurements complement, but do not replace, controlled
performance benchmarks and rendering-specific tests.

## UptimeRobot

An external HTTPS monitor checks the production endpoint:

https://strata-tau-nine.vercel.app

The configured monitoring interval is five minutes.

An email notification recipient has been configured.
Actual incident notification delivery has not yet been tested.

Availability statistics represent the configured monitoring
period and do not constitute an availability guarantee.

## Application Error Monitoring

Sentry integration was evaluated but deferred.

The following versions were tested:

| SDK version | Moderate dependency vulnerabilities reported |
| --- | --- |
| 11.30.0 | 5 |
| 10.76.1 | 6 |
| 10.78.3 | 5 |

The reported vulnerabilities involved transitive dependencies
including glob and minimatch.

The SDK was removed after failing the project's dependency
security requirements.

No security checks were disabled, and no forced dependency
resolution or vulnerability exceptions were introduced.

Application error monitoring may be reconsidered when a
compatible SDK passes the existing security checks.

## Privacy

The observability integrations do not explicitly transmit
camera frames, audio recordings or facial tracking data.

No session replay, custom user identification or profiling
integration has been introduced.

Provider-managed telemetry remains subject to the applicable
privacy policies and service terms.

## Cost and Service Eligibility

The intended observability budget is USD 0 per month.

Free-tier limits, acceptable use policies and commercial-use
eligibility must be reviewed before relying on these services
for professional or commercial operations.

SDK licensing does not establish eligibility for hosted services.

No paid subscription or automatic overage billing should be
enabled without explicit approval.

## Production Verification

After deploying observability changes:

1. Confirm that the production deployment is healthy.
2. Open the production website in a browser.
3. Navigate through multiple application routes.
4. Inspect analytics and performance telemetry requests.
5. Confirm that data reaches the corresponding dashboards.
6. Confirm that preview deployments do not initialize telemetry.
7. Confirm that external uptime monitoring remains operational.

Dashboard data may require additional processing time.

## Maintenance

Review observability usage and service limits periodically.

Keep SDK versions pinned and subject to the existing dependency
review, security audit and continuous integration workflows.

Do not bypass security controls to introduce monitoring tools.


## Production Verification Record

Production data reception was confirmed on January 1, 2027,
for Vercel Web Analytics and Vercel Speed Insights.

The initial sample size is insufficient to establish
representative production performance conclusions.

The following checks remain pending:

- Preview telemetry exclusion verification.
- Representative mobile field measurements.
- UptimeRobot incident notification delivery.
- Hosted service commercial-use eligibility review.

## Synthetic Performance Monitoring

Lighthouse CI complements real-user observability through
controlled desktop and mobile performance audits.

Synthetic measurements and field telemetry must be
interpreted independently.

Performance budgets, baseline measurements and local
execution instructions are documented in:

[Performance Engineering](PERFORMANCE.md)
