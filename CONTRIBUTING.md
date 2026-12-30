# Contributing to Strata

## Overview

Strata is an immersive digital portfolio exploring
creative development, real-time rendering,
interactive storytelling, and software engineering.

Contributions should preserve the project's visual
identity, technical architecture, accessibility,
performance, and creative direction.

## Before Contributing

Review the following documents:

- README.md
- AGENTS.md
- SECURITY.md
- LICENSE
- ASSET_LICENSE.md
- THIRD_PARTY_NOTICES.md

Relevant technical documentation is available
in the docs directory.

## Development Environment

The project uses:

- Node.js.
- npm.
- Next.js.
- React.
- TypeScript.
- Three.js.
- React Three Fiber.
- GSAP.
- Zustand.
- ESLint.
- Prettier.
- Playwright.

Use a Node.js version compatible with the engines
field declared in package.json.

## Getting Started

Clone the repository:

    git clone https://github.com/mijail-bakunin/inmersive-portfolio.git

Enter the project directory:

    cd inmersive-portfolio

Install dependencies:

    npm ci

Start the development server:

    npm run dev

## Branching Strategy

The project uses protected branches for stable
development and production integration.

- master: production and stable integration.
- dev: development integration.
- feature/*: new functionality.
- fix/*: bug fixes.
- refactor/*: internal improvements.
- docs/*: documentation changes.
- test/*: testing improvements.
- chore/*: maintenance and configuration.
- perf/*: performance improvements.

Create a dedicated branch for each meaningful change.

Avoid unrelated modifications within the same branch.

## Development Guidelines

Contributions should:

- Preserve the established architecture.
- Follow existing naming conventions.
- Prefer small and focused components.
- Avoid unnecessary dependencies.
- Maintain TypeScript type safety.
- Avoid unnecessary global state.
- Preserve internationalization support.
- Preserve light and dark themes.
- Maintain accessibility.
- Respect the established creative direction.

## Rendering and Performance

Changes affecting the rendering pipeline should
consider:

- GPU and CPU resource consumption.
- Frame timing and rendering performance.
- Geometry, material, and texture disposal.
- Shader compilation and execution costs.
- Scene transitions.
- WebGL context loss and recovery.
- Responsive rendering.
- Mobile device limitations.
- Adaptive rendering quality.
- Lazy loading.
- Memory stability.

Avoid unnecessary render loops, canvases,
event listeners, and duplicated GPU resources.

## Accessibility

Interactive functionality should consider:

- Keyboard navigation.
- Focus management.
- Semantic HTML.
- Accessible names and labels.
- Reduced-motion preferences.
- Appropriate color contrast.
- Touch interaction.
- Screen reader compatibility.
- Non-WebGL fallback behavior.

Visual improvements should not introduce
unnecessary accessibility regressions.

## Privacy

Browser permissions must be requested only
when required by the relevant functionality.

Camera and microphone access, when applicable,
must be released when no longer needed.

Avoid introducing unnecessary tracking or
collection of personal information.

## Artistic Resources

Artistic assets and brand materials are governed
by ASSET_LICENSE.md.

Do not assume that the MIT License grants
permission to redistribute artistic resources.

New assets must include appropriate provenance
and licensing information.

AI-generated or AI-assisted assets should be
documented transparently.

## Dependencies

Before introducing a new dependency:

- Determine whether it is necessary.
- Review its maintenance status.
- Review its license.
- Evaluate its security implications.
- Consider its impact on bundle size.
- Consider its runtime and rendering costs.

Update the dependency inventory when appropriate.

## Code Formatting

Follow the project's ESLint and Prettier
configuration.

Current formatting conventions include:

- Single quotes.
- No mandatory semicolons.
- A print width of 104 characters.

Avoid unrelated formatting changes.

## Validation

Run the relevant checks before submitting changes:

    npm run lint
    npm run typecheck
    npm test
    npm run build

The combined verification command is:

    npm run verify

For end-to-end testing, install the required browser:

    npx playwright install chromium

Build the application and run the tests:

    npm run build
    npm run test:e2e

Changes affecting rendering, interaction,
navigation, accessibility, or browser permissions
should include appropriate validation.

## Commit Messages

Conventional Commit-style messages are preferred.

Examples:

    feat: introduce a new interactive scene
    fix: release camera streams after leaving a scene
    perf: reduce unnecessary texture allocations
    refactor: simplify scene transition management
    docs: update technical architecture
    test: cover keyboard navigation
    ci: improve automated validation
    chore: update project dependencies

Keep commit messages concise and descriptive.

## Pull Requests

Pull requests should describe:

- The purpose of the change.
- Relevant implementation decisions.
- Testing and validation performed.
- Known limitations.
- Performance or accessibility implications.
- Visual evidence, when relevant.

Do not claim that a check passed unless it was
actually executed successfully.

## AI-Assisted Contributions

AI-assisted development is permitted.

Contributors remain responsible for:

- Reviewing generated code.
- Verifying correctness.
- Testing changes.
- Respecting licensing requirements.
- Avoiding unnecessary complexity.
- Preserving the project's architecture.
- Documenting relevant limitations.

Generated output must not be accepted solely
because it was produced by an automated tool.

## Licensing

Contributions to the project's software source code
are subject to the MIT License.

Artistic resources and third-party materials remain
subject to their applicable terms.

Only submit material that you have the right
to contribute.

## Security Reports

Security vulnerabilities must be reported
according to SECURITY.md.
