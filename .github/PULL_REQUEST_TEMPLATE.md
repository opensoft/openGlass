<!-- Thanks for contributing to openGlass. -->

## What & why


## Device API impact
<!-- REQUIRED if this touches device-api/. The boundary is semver'd. -->
- [ ] No change to the Device API
- [ ] Additive only (new capability/op) — minor version
- [ ] Breaking change — major version + deprecation plan (link the issue)

## Checklist
- [ ] Respects the boundary: nothing above the Device API reaches below it; nothing below depends on anything above (see CONTRIBUTING.md)
- [ ] New platform features include `cts/` conformance tests
- [ ] `shellcheck` / AIDL checks pass
- [ ] Commits signed off (`git commit -s`, DCO)
- [ ] No keys, no license-incompatible code or models
