# Release and Rollback Runbook

## Purpose

This document defines the versioning, release and recovery
procedures for Strata.

## Branch Strategy

- `master`: protected production branch.
- `dev`: protected integration branch.
- Feature, fix and maintenance branches: temporary working branches.

All changes must pass the existing required checks before
integration into protected branches.

## Semantic Versioning

Strata follows Semantic Versioning (SemVer).

- MAJOR: incompatible changes after the first stable release.
- MINOR: backward-compatible features and improvements.
- PATCH: backward-compatible bug fixes.

During initial development (0.x.y), the public interface and
architecture may evolve without compatibility guarantees.

The first stable public release will be version 1.0.0.

## Commit Conventions

Use Conventional Commits where practical:

- feat: new functionality.
- fix: bug fixes.
- docs: documentation changes.
- style: formatting changes.
- refactor: internal restructuring.
- perf: performance improvements.
- test: test changes.
- build: build system changes.
- ci: continuous integration changes.
- chore: maintenance tasks.
- revert: reversal of previous changes.

## Release Procedure

1. Create a release branch from dev.
2. Review the changes included in the release.
3. Update package.json and package-lock.json consistently.
4. Update CHANGELOG.md.
5. Run npm run format:check.
6. Run npm run verify.
7. Open a pull request into dev.
8. Wait for all required checks to pass.
9. Merge the release branch into dev.
10. Integrate dev into master through a pull request.
11. Verify production workflows and the Vercel deployment.
12. Create a Git tag and GitHub Release for the verified commit.

## Version Commands

Use one of the following commands on a release branch:

    npm version patch --no-git-tag-version
    npm version minor --no-git-tag-version
    npm version major --no-git-tag-version

Review the resulting changes before committing.

## Production Verification

Before declaring a release successful, verify:

- Required GitHub Actions checks.
- Vercel production deployment status.
- Homepage and secondary routes.
- Scene navigation and transitions.
- Desktop and mobile behavior.
- Accessibility preferences.
- Browser console errors.

## Emergency Deployment Rollback

If a production deployment introduces a critical regression:

1. Identify the affected deployment in Vercel.
2. Identify the last known healthy deployment.
3. Use the available rollback or promotion mechanism.
4. Verify the restored production deployment.
5. Record the incident and affected commit.
6. Prepare a permanent repository fix.

Deployment rollback availability depends on the hosting plan
and retained deployments.

A deployment rollback does not revert Git history.

## Repository Rollback

Never force-push protected branches or rewrite shared history.

Create a dedicated rollback branch from origin/master.

For a regular commit:

    git revert <commit-sha>

For a merge commit, after verifying its parent history:

    git revert -m 1 <merge-commit-sha>

Run the required validation commands and open a pull request
into master.

After the rollback is merged, synchronize dev with master
through the normal reviewed integration process.

## Incident Documentation

Record the following information:

- Incident date and duration.
- Affected release and deployment.
- Symptoms and impact.
- Root cause, when established.
- Recovery actions.
- Verification results.
- Preventive measures.

## Release Automation

Release creation and version increments are currently manual.

Automated release management may be introduced later without
changing the protected branch strategy.
