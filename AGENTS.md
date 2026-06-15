# AGENTS.md — openGlass

Operating guide for AI coding agents working in this repository. Read this first, then the
**constitution** at [`.specify/memory/constitution.md`](.specify/memory/constitution.md) — it is
binding and overrides convenience.

## What this project is

openGlass is an open-source smart-glasses platform: an on-device OS layer (openGlassOS), a
stable semver'd **Device API**, an open hardware reference design, and a phone companion
protocol. Everything **below** the Device API is the platform's job; everything **above** it is
an interchangeable application. See [`README.md`](README.md), [`docs/MVP-PLAN.md`](docs/MVP-PLAN.md),
and [`docs/architecture/`](docs/architecture/).

Current status: pre-MVP, Stage 1 (emulator / Cuttlefish). M0 is complete; **M1** ("boot to one
app" → "hello captions") is the active work. The Device API is **not yet frozen** — expect
breaking changes until v1.

## Non-negotiables (from the constitution)

- **Respect the Device API boundary.** Nothing above it reaches below; nothing below it depends
  on anything above.
- **Standalone-first.** No platform service may hard-depend on a phone or cloud. The core
  capture→caption path works with no network.
- **Auditable security.** SELinux stays **enforcing**; no service runs unconfined. Local-only
  mode is *enforced* (SELinux `_local` + netfilter + audit), not merely asserted. Do **not**
  switch to permissive SELinux or disable the strip list to get a build green.
- **Assistive-grade reliability.** Fail-visible, self-recovering; safe-mode fallback shares no
  code with the primary app.
- **License hygiene.** Apache-2.0; dependencies must be permissively licensed (MIT/BSD/Apache).
  No copyleft or non-commercial weights. Commits carry a DCO sign-off (`git commit -s`).
- **Emulator-first.** Prove correctness in Cuttlefish (Stage 1); re-confirm — don't re-derive —
  on silicon (Stage 2).

## Spec-driven development workflow

This repo uses two SDD tools, divided at the point a spec is **frozen**. Full statement in the
constitution (§ "Development workflow"); summary:

| Tool | When | Flow |
|---|---|---|
| **Spec Kit** | Greenfield / main development — authoring a new spec and its first implementation | `constitution` → `specify` (what/why) → `plan` (how) → `tasks` → `implement` |
| **OpenSpec** | Changing an **already-frozen** spec (above all the Device API) | author a **change proposal** (delta + rationale + impact) → run it to generate the **feats** that implement the **code delta** → archive on merge |

**Rule of thumb:** before a spec is frozen, evolve it with Spec Kit. After it is frozen, never
hand-edit it — make the change through an OpenSpec proposal. Both tools operate under the
constitution; a plan or proposal that conflicts with an Article must be revised or amend the
constitution first.

Decisions are recorded as ADRs in [`docs/decisions/`](docs/decisions/) (e.g. the reference ASR
model choice, `0001-reference-asr-model.md`).

## Build / run (must happen on the WSL Linux host)

The AOSP build runs on the WSL `Ubuntu-24.04` host, not in any sandbox. Key scripts:

```bash
./tools/setup.sh          # toolchain + AOSP source + openGlass overlay (long; sync is tens of GB)
./tools/build.sh emulator # build the stripped openGlassOS image (first build is hours)
./tools/run.sh            # boot it in Cuttlefish
```

Lunch target is AOSP-15 form (`openglass_cf_x86_64-trunk_staging-userdebug`). Editable scope is
deliberately narrow — do not modify `device-api/` (the contract), the architecture docs, or
boards other than the one you are working on, without an explicit task to do so.

## Where things live

| Path | Contents |
|---|---|
| `.specify/memory/constitution.md` | The binding constitution (this project's law) |
| `docs/` | Architecture, Device API spec, MVP plan, decision records |
| `device-api/` | Device API AIDL + the versioned contract (treat as frozen-ish) |
| `services/` | openGlassOS native services (`og.*`), each in its own SELinux domain |
| `system/` | Stripped-AOSP config, SELinux policy, init, partitions |
| `boards/` | Per-device board configs (emulator, dev hardware) |
| `apps/` | Reference apps (captioner, safe-mode) — prove platform paths, not products |
| `cts/` | `device-api-cts` conformance suite |
| `tools/` | Emulator harness, recorded-audio feeder, build scripts |
