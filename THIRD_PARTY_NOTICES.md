
# Third-Party Notices

Strata™ incorporates third-party software and may include
third-party creative resources.

All third-party materials remain subject to their respective
copyright notices and license terms.

## Software Dependencies

The project uses third-party packages distributed through npm.

The authoritative dependency inventory is maintained in:

- package.json
- package-lock.json

License information is available in the corresponding package
metadata and distributed license files.

## Primary Technologies

The project incorporates technologies including:

- Next.js
- React
- TypeScript
- Three.js
- React Three Fiber
- React Three Drei
- React Three Postprocessing
- GSAP
- Lenis
- Zustand
- Maath
- Postprocessing

Development and validation tools include:

- ESLint
- Prettier
- Playwright
- axe-core
- Sharp
- Node.js

Each technology is governed by its applicable license.

## Typography

The project uses the following font families:

- Inter
- Space Grotesk
- IBM Plex Mono

The fonts are distributed through their respective Fontsource
packages.

Their original copyright notices and license terms apply.

## Creative Resources

Third-party models, textures, images, audio, and other creative
resources must retain their applicable attribution and license
information.

An asset-specific inventory must be maintained whenever
third-party creative resources are incorporated.

## License Precedence

The MIT License applicable to Strata's own software does not
replace or override third-party license requirements.

The artistic asset restrictions described in ASSET_LICENSE.md
apply only to materials for which the project copyright holder
owns the relevant rights.

## Maintenance

This document should be reviewed whenever dependencies or
third-party creative resources are added, updated, or removed.



## Manually Verified Licenses

Some dependencies do not declare their license in npm
package metadata or package-lock.json.

Their distributed license files must be inspected
before determining their licensing status.

| Package | Version | Identified license | Verification source |
| --- | --- | --- | --- |
| webgl-constants | 1.1.1 | MIT | Distributed LICENSE file |

### webgl-constants

Copyright (c) 2019 Tim van Scherpenzeel.

This dependency is incorporated transitively through:

- @react-three/drei
- detect-gpu
- webgl-constants

The distributed LICENSE file was manually inspected
and identified as the MIT License.

The original license text is preserved in:

`docs/licenses/notices/`

## License Notices

Original license texts and copyright notices collected
from selected installed dependencies are preserved in:

`docs/licenses/notices/`

These files supplement the dependency inventory and
do not replace the original license requirements.

Platform-specific dependencies and production
distribution artifacts may require additional notices.

The original font license texts are preserved in:

- [Inter](docs/licenses/Inter.txt)
- [Space Grotesk](docs/licenses/SpaceGrotesk.txt)
- [IBM Plex Mono](docs/licenses/IBMPlexMono.txt)
## Engineering and Observability Dependencies

| Package | Version | License |
| --- | --- | --- |
| @next/bundle-analyzer | 16.5.3 | MIT |
| @vercel/analytics | 2.0.1 | MIT |
| @vercel/speed-insights | 2.1.1 | Apache-2.0 |

Original distributed license texts:

- [Next.js Bundle Analyzer](docs/licenses/notices/next-bundle-analyzer-16.5.3-LICENSE.md)
- [Vercel Analytics](docs/licenses/notices/vercel-analytics-2.0.1-LICENSE.txt)
- [Vercel Speed Insights](docs/licenses/notices/vercel-speed-insights-2.1.1-LICENSE.txt)

The licenses of these software packages are separate from
the terms governing their associated hosted services.

The dependency inventory includes direct, transitive and
platform-specific optional packages recorded in package-lock.json.

## Performance Engineering Dependencies

| Package | Version | License |
| --- | --- | --- |
| @lhci/cli | 0.18.0 | Apache-2.0 |
| @lhci/utils | 0.18.0 | Apache-2.0 |
| lighthouse | 13.9.0 | Apache-2.0 |

These packages support synthetic performance auditing and
regression detection during development and continuous integration.

Original distributed license texts:

- [Lighthouse CI CLI](docs/licenses/notices/lhci-cli-0.18.0-LICENSE.txt)
- [Lighthouse CI Utilities](docs/licenses/notices/lhci-utils-0.18.0-LICENSE.txt)
- [Lighthouse](docs/licenses/notices/lighthouse-13.9.0-LICENSE.txt)

Lighthouse CI is installed as a development dependency.
No Lighthouse SDK is introduced into the application runtime.
