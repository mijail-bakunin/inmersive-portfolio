# Performance Engineering

## Purpose

Strata uses Lighthouse CI to establish reproducible performance
baselines, identify regressions and monitor the quality of its
immersive experience and conventional HTML pages.

## Toolchain

- Lighthouse CI: 0.18.0
- Lighthouse: 13.9.0
- Next.js production build
- Chrome Headless
- GitHub Actions
- Local JSON and HTML reports

No external Lighthouse hosting service is required.

## Local execution

Run the production build before collecting measurements.

    npm ci
    npm run build
    npm run lighthouse:desktop
    npm run lighthouse:mobile

To execute both profiles:

    npm run lighthouse

Reports are stored in:

- reports/lighthouse/desktop/
- reports/lighthouse/mobile/

Generated reports and temporary Lighthouse files are excluded
from version control.

## Measurement methodology

Each profile runs three audits per route.

The baseline uses the median of each metric across those runs.

| Setting | Desktop | Mobile |
| --- | --- | --- |
| Viewport | 1350 x 940 | 412 x 823 |
| CPU slowdown | 1x | 4x |
| Throttling | Simulated | Simulated |
| Runs per route | 3 | 3 |
| Routes | 6 | 6 |

Mobile measurements use browser emulation rather than physical
mobile devices.

## Initial baseline

Recorded on January 2, 2027.

Environment: local Windows development workstation,
production Next.js build and Chrome Headless.

Total valid reports: 36.

### Lighthouse scores

| Route | Desktop | Mobile | Accessibility | Best Practices | SEO |
| --- | ---: | ---: | ---: | ---: | ---: |
| / | 64 | 62 | 100 | 100 | 100 |
| /about | 100 | 85 | 100 | 100 | 100 |
| /articles | 100 | 91 | 100 | 100 | 100 |
| /contact | 90 | 89 | 100 | 100 | 100 |
| /credits | 100 | 83 | 100 | 100 | 100 |
| /tools | 100 | 93 | 100 | 100 | 100 |

### Desktop metrics

| Route | LCP ms | TBT ms | CLS | FCP ms | SI ms | KiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| / | 309 | 2538 | 0.00 | 309 | 2679 | 14712 |
| /about | 315 | 16 | 0.01 | 311 | 830 | 945 |
| /articles | 364 | 2 | 0.01 | 304 | 746 | 992 |
| /contact | 379 | 4 | 0.20 | 319 | 830 | 960 |
| /credits | 407 | 0 | 0.00 | 306 | 502 | 961 |
| /tools | 374 | 7 | 0.02 | 314 | 742 | 992 |

### Mobile metrics

| Route | LCP ms | TBT ms | CLS | FCP ms | SI ms | KiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| / | 1093 | 15232 | 0.00 | 1093 | 7944 | 14478 |
| /about | 2550 | 294 | 0.02 | 1272 | 3033 | 945 |
| /articles | 1546 | 356 | 0.02 | 1090 | 3038 | 992 |
| /contact | 1555 | 430 | 0.03 | 1096 | 2994 | 960 |
| /credits | 1853 | 489 | 0.00 | 1093 | 3083 | 961 |
| /tools | 1544 | 297 | 0.01 | 1094 | 2954 | 992 |

## Performance budgets

Budgets are defined centrally in lighthouse.budgets.cjs.

The immersive home page and secondary pages use separate
thresholds to account for their different rendering workloads.

| Metric | Home Desktop | Home Mobile | Secondary Desktop | Secondary Mobile |
| --- | ---: | ---: | ---: | ---: |
| Performance minimum | 60 | 60 | 85 | 80 |
| LCP maximum (ms) | 1000 | 2500 | 1000 | 3000 |
| TBT maximum (ms) | 3500 | 18000 | 200 | 650 |
| CLS maximum | 0.10 | 0.10 | 0.25 | 0.10 |
| Transfer maximum (MiB) | 16 | 16 | 1.25 | 1.25 |
| Speed Index maximum (ms) | 3500 | 9500 | 1500 | 4000 |

Accessibility, Best Practices and SEO have a common minimum
score of 95.

These thresholds are provisional regression budgets rather
than final product quality targets.

All assertions initially operate in warning mode.

## Long-term quality objectives

- Performance score of at least 90.
- Accessibility, Best Practices and SEO scores of at least 95.
- LCP of 2500 ms or less.
- TBT of 200 ms or less.
- CLS of 0.10 or less.
- Field INP of 200 ms or less.

Field Core Web Vitals should be evaluated using the 75th
percentile of real-user measurements.

## Known performance limitations

- High main-thread blocking time on the immersive home page.
- Large home page network transfer.
- Elevated mobile Speed Index on the home page.
- Desktop layout instability on the contact page.
- Mobile blocking time across secondary pages.
- Mobile LCP slightly above target on the about page.

The underlying causes require dedicated profiling.

## Continuous integration

The Performance Audit workflow defines separate desktop and
mobile jobs for pull requests, protected branch pushes and
manual execution.

Reports are retained as GitHub Actions artifacts for 14 days.

The workflow is not initially configured as a required
status check.

GitHub-hosted runner measurements must be evaluated before
enforcing blocking performance thresholds.

## Troubleshooting

An initial local desktop run encountered CHROME_INTERSTITIAL_ERROR.

Subsequent automatic collection and independent Lighthouse
execution completed successfully.

If this error returns, verify that the production server is
reachable at http://127.0.0.1:3194/ before changing browser
or security settings.

The original cause has not been established.

## Measurement limitations

Lighthouse provides synthetic browser measurements.

It does not replace:

- Real-user performance monitoring.
- Physical mobile device testing.
- GPU and rendering benchmarks.
- Frame-rate and frame-time measurements.
- Long-session memory profiling.
- Manual accessibility evaluation.

Headless rendering may differ from hardware-accelerated
rendering on end-user devices.

## Maintenance policy

- Review budgets after significant rendering changes.
- Compare measurements under equivalent conditions.
- Investigate regressions before relaxing thresholds.
- Record baseline changes and their justification.
- Preserve dependency security and licensing requirements.
- Introduce blocking assertions only after CI stability
  has been established.
