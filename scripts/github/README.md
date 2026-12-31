# Strata — GitHub Project Management Toolkit

A PowerShell-based toolkit for managing the engineering backlog,
maintaining historical traceability and validating GitHub Project
consistency.

## Overview

The toolkit supports the engineering and product management workflow
of the Strata project through GitHub CLI and GitHub Projects.

Its responsibilities include:

- Incremental backlog import.
- Stable engineering task identifiers.
- Issue creation and project registration.
- Milestone, label, priority and status initialization.
- Historical commit traceability.
- Issue and project consistency validation.
- Project data export.

## Requirements

- PowerShell 7 or later.
- Git.
- GitHub CLI (`gh`).
- An authenticated GitHub account with appropriate repository and
  project permissions.
- Access to the configured GitHub Project.

Check authentication:

```powershell
gh auth status
```

Authentication is managed by GitHub CLI. Credentials must never be
stored in the repository or its configuration files.

## Repository structure

```text
scripts/github/
├── README.md
├── common.ps1
├── bootstrap.ps1
├── import-backlog.ps1
├── validate-project.ps1
├── sync-project.ps1
├── export-project.ps1
└── data/
    ├── project.json
    └── backlog.json
```

## Configuration

`data/project.json` identifies the target repository and GitHub Project.

`data/backlog.json` contains the engineering backlog and its historical
baseline.

Each task defines:

| Field      | Description                        |
| ---------- | ---------------------------------- |
| id         | Stable engineering task identifier |
| title      | Human-readable task title          |
| milestone  | Repository milestone number        |
| status     | Initial project status             |
| labels     | Repository labels                  |
| priority   | Engineering priority               |
| commits    | Historical commit references       |
| acceptance | Task acceptance criteria           |

Task identifiers must remain unique and stable.

The backlog is an import baseline, not a continuously updated mirror
of GitHub Projects.

## Usage

Run the following commands from the repository root.

### Preview an import

```powershell
pwsh -NoProfile -File scripts/github/bootstrap.ps1
```

Preview mode identifies existing and missing tasks without modifying
remote resources.

### Apply an import

```powershell
pwsh -NoProfile -File scripts/github/bootstrap.ps1 -Apply
```

Apply mode creates missing issues and registers tasks in the project.

Existing issue identities are preserved through stable task markers.
Existing project field values are not intentionally overwritten.

Only one import process should run at a time. The importer includes
a named mutex to prevent overlapping local executions.

### Validate project consistency

```powershell
pwsh -NoProfile -File scripts/github/validate-project.ps1
```

Validation checks task identity, issue registration, project membership
and consistency between issue closure and project completion.

### Check synchronization

```powershell
pwsh -NoProfile -File scripts/github/sync-project.ps1
```

Synchronization checks are read-only. They do not automatically
overwrite remote project data.

### Export project data

```powershell
pwsh -NoProfile -File scripts/github/export-project.ps1
```

Exports provide a snapshot for inspection and reporting.

Review exported data before sharing or committing it.

## Project organization

The project uses five workflow states:

- Backlog
- Ready
- In progress
- In review
- Done

Engineering priorities:

- P0: Critical
- P1: Important
- P2: Planned improvement

Milestones organize repository foundations, quality engineering,
rendering, accessibility, creative development, deployment,
documentation and public release preparation.

## Historical traceability

Historical tasks may reference commits and pull requests associated
with previous engineering work.

These references are retrospective. They do not imply that an issue
existed when its associated work was originally completed.

Historical issue creation and closure timestamps must not be
represented as original implementation dates.

Closed, unmerged pull requests are distinct from successfully merged
pull requests.

## GitHub Projects automation

Native GitHub Projects workflows manage routine status transitions.

Project views and native workflows are configured separately through
GitHub Projects.

The toolkit does not provision or reproduce those configurations.

GitHub Projects is the operational source of truth for ongoing work.

## Safety and limitations

- Preview imports before applying changes.
- Never run concurrent imports against the same project.
- Do not remove or reuse stable task identifiers.
- Do not commit credentials or private exports.
- Review issue content before importing into a public repository.
- Historical references are not native issue-closing relationships.
- Existing issue descriptions are not automatically reconciled.
- Validation does not verify every label, milestone or priority.
- Native workflow behavior requires separate event-based testing.
- API permissions, availability and rate limits may affect execution.
- Remote operations are not transactional; interrupted imports may
  require inspection before retrying.

## Validation baseline

The initial engineering backlog was expanded to 96 tasks.

All 96 tasks passed issue identity, project membership and
issue-state consistency validation.

This result describes the initial validated baseline, not a guarantee
of future project consistency.

## Maintenance

Use GitHub Projects for daily engineering management.

Update the backlog catalog when introducing new managed tasks.
Review configuration changes through pull requests.

Repository changes must follow the established branch protection,
continuous integration and review requirements.

## License

This toolkit follows the repository software license.
See the root LICENSE file for details.
