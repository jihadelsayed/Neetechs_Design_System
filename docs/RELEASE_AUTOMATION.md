# Optional release automation

Owner direction 2026-12-23: GitHub Actions support is required, but running Actions is optional.
Routine commits on main still use `[skip ci]`. Do not dispatch workflows or publish on the owner's
behalf without separate authorization. No push, pull-request, schedule or tag trigger is needed for
these workflows. The owner can opt in to automation later.

## Design System release channels

| Distribution | Workflow | Local build/test entry points |
| --- | --- | --- |
| npm `@neetechs/ui` (includes `./tokens.json`) | `publish-npm.yml` | `npm ci`, `npm test`, native token/parity checks, Playwright, `npm run check:package`, `npm pack` |
| PyPI `neetechs-ui` | `release-python.yml` | `python -m pip install build twine './python[qt]'`, `python -m unittest discover -s tests/python`, `python -m build --outdir RELEASE_DIR python`, `python -m twine check RELEASE_DIR/*` |
| Debian runtime/development, QML and CMake | `release-debian.yml` | `cmake`, `ctest`, `sh packaging/build-deb.sh OUTPUT_DIR amd64`, `apt install` in disposable Debian 13, clean CMake consumer |

All workflows are manually dispatched from Actions. The npm and Python workflows default
`publish: false`, produce checksummed build artifacts, and use separate publication jobs with
OIDC only when explicitly requested from main. Configure the GitHub environments `npm` and
`pypi` with main-only deployment restrictions and owner approvals where supported by the GitHub plan.
Do not store long-lived registry tokens in workflow files.

## Trusted publisher setup (owner action)

On the existing PyPI project `neetechs-ui`, configure GitHub as trusted publisher:

- Owner: `jihadelsayed`
- Repository: `Neetechs_Design_System`
- Workflow: `release-python.yml`
- Environment: `pypi`

On npm, configure `@neetechs/ui` for GitHub Actions, the same owner and repository,
workflow `publish-npm.yml`, environment `npm`. npm CLI 11.5.1+ and compatible Node are required.
See https://docs.npmjs.com/trusted-publishers/ and https://docs.pypi.org/trusted-publishers/adding-a-publisher/.
Private repositories may not generate npm provenance.

## Versioning and publication

The manually published baseline is npm UI 0.4.3 and Python 0.1.0. The source npm manifest
may still report 0.4.2 because the earlier release was staged separately. Before a new npm
release, commit a new unused version (e.g. 0.4.4) and matching lockfile, not a repeat of 0.4.3.
Increment Python's project version in `python/pyproject.toml` for a new Python release,
and CMake project/deb revision as appropriate for native. Generate and check tokens,
review changes and licensing, run the test-only workflow first, review its artifacts and hashes.
Record a channel-specific Git tag for the exact source of each newly published release.
Never move existing tags or republish an existing version. Existing local release commands
remain supported. Do not automatically update product applications or change package defaults.

## Debian distribution

Publishing now goes through the shared publisher described in [APT distribution](https://github.com/jihadelsayed/Neetechs_OS/blob/main/docs/apt-distribution.md). `packaging/create-apt-repo.sh` below stays a local staging helper; do not deploy its output, because it holds only this one package pair.

The manual Debian workflow builds both amd64 and arm64 candidates, runs native gallery
tests and installs the amd64 packages in a disposable Debian 13 container. The installed
CMake/QML consumer is checked before upload of candidate artifacts. ARM64 is build-only
until a native ARM64 machine qualifies it. No signing secrets, server credentials, or public
hosting are configured by this workflow.

After reviewing the artifact, verify its SHA256SUMS. On a trusted Debian machine with
`apt-utils`, `gnupg`, and an owner-controlled archive signing key, stage a signed repository:

```sh
sh packaging/create-apt-repo.sh /path/to/qualified/amd64 /new/repo-directory SIGNING_FINGERPRINT
```

This stages one matching amd64 package pair for suite trixie; it exports only the public
key and verifies the signature. It does not upload. Test the signed repo using an isolated
Debian client with `Signed-By`, including install and upgrade, before publishing.
Keep old immutable snapshots and package files, promote only after validation, and switch
the hosted repository atomically. Do not expose ARM64 on the stable channel until tested.
Hosting (proposed packages.neetechs.com), signing key ownership and promotion policy
remain owner decisions. No untested workflow is evidence of a successful release.

## Related foundational npm releases

Auth uses `Neetechs_Auth_System/.github/workflows/ci.yml`; SDK, Angular and CLI use
`Neetechs_SDK/.github/workflows/release-npm.yml`. Each defaults to manual qualification
without publication and uses the repository's existing test and build commands.
