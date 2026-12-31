# Security Policy

## Overview

Strata is an immersive web experience built with
Next.js, React, TypeScript, Three.js, and WebGL.

Security, privacy, accessibility, and responsible
dependency management are considered throughout
the development process.

## Supported Versions

Strata is currently under active development.

Security fixes are applied to the actively maintained
version of the project.

Historical commits and development branches are not
guaranteed to receive security updates.

## Reporting a Vulnerability

Please report security vulnerabilities privately
through GitHub Private Vulnerability Reporting:

https://github.com/mijail-bakunin/inmersive-portfolio/security/advisories/new

Do not disclose sensitive security vulnerabilities
through public issues or pull requests.

A vulnerability report should include, when possible:

- A description of the vulnerability.
- Affected components or functionality.
- Steps to reproduce the issue.
- Browser and operating system information.
- Potential security or privacy impact.
- Supporting evidence.
- Suggested remediation, if available.

Do not include credentials, personal information,
access tokens, or unrelated confidential data.

## Security Scope

Relevant security concerns include:

- Cross-site scripting (XSS).
- Injection vulnerabilities.
- Unsafe handling of external resources.
- Dependency and supply-chain vulnerabilities.
- Exposure of credentials or secrets.
- Unauthorized access to browser capabilities.
- Improper camera or microphone permission handling.
- Privacy violations.
- Unsafe processing of user-controlled data.
- Denial of service caused by malicious input.
- Security-sensitive configuration errors.

## Browser Permissions and Privacy

Browser capabilities requiring user permission
must be requested explicitly.

Camera and microphone access, when applicable,
must be limited to the intended functionality.

Media streams must be released when they are
no longer required.

Sensitive user information must not be collected,
stored, or transmitted without an appropriate
and documented purpose.

## Dependency Security

Dependencies should be reviewed regularly.

The project uses or intends to use automated
security controls, including:

- Dependabot.
- npm security audits.
- GitHub CodeQL.
- Dependency review.
- Secret scanning.
- Push protection.

The presence of these controls does not guarantee
that the application is free of vulnerabilities.

## Responsible Disclosure

Security research must be conducted responsibly.

Researchers should avoid:

- Accessing unrelated user information.
- Disrupting production services.
- Performing destructive actions.
- Publishing exploit details before remediation.
- Accessing systems outside the project scope.

## Response Process

Reports will be reviewed on a best-effort basis.

The maintainer will evaluate the issue, determine
its impact, and coordinate remediation when appropriate.

No formal response-time or remediation SLA is guaranteed.

## Disclosure

Public disclosure should be coordinated with the
maintainer whenever possible.

Responsible security research is appreciated.
