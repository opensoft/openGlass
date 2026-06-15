# openGlass Constitution

*The non-negotiable principles every spec, plan, and implementation in this repository
must uphold. Spec Kit plans are checked against this document; OpenSpec change proposals
must not violate it. Amendments follow the governance section below.*

- **Version:** 1.0.0
- **Ratified:** 2026-06-14
- **Applies to:** openGlassOS (system layer, services, HAL), the Device API, the companion
  protocol, reference apps, and conformance tooling in this repository.

---

## Article I — Assistive-grade reliability

openGlass was born from accessibility use cases. The platform is designed **fail-visible and
self-recovering**: a wearable someone depends on must degrade gracefully, never silently.

- Every failure mode must surface to the user or recover automatically — never fail silent.
- A fault in the primary application must not take down the platform; safe-mode fallback
  takes over within seconds (watchdog-supervised).
- The safe-mode fallback shares **no code** with the primary app, so one bug cannot disable
  both paths.

## Article II — Standalone-first

No platform service may hard-depend on a phone or cloud connection. **Connectivity loss is a
normal state, not an error.**

- Core function (capture → caption on display) must work with no phone and no network.
- Cloud or companion features are strictly application-layer and optional; the platform never
  requires them to boot or to deliver its core path.

## Article III — Appliance, not phone

openGlass is an appliance: **boot-to-app in seconds, aggressive power discipline, no
general-purpose Android surface.**

- No launcher, no SystemUI, no general-purpose app surface in the platform image.
- Boot targets a single primary app. Power state discipline and wakelock hygiene are
  first-class, not afterthoughts.

## Article IV — Auditable security

Privacy and security enforcement is **open source and verifiable by anyone — not promised by a
vendor.**

- SELinux is **enforcing**; **no service runs unconfined**. Each `og.*` service has its own
  domain.
- **Local-only mode** is *enforced*, not advertised: SELinux `_local` domains + a netfilter
  backstop + an audit log + enforcement-derived state. Audio services never open a network
  sink while local-only mode is active. The guarantee must be provable (e.g. packet capture).
- Any feature that streams the wearer's audio or video off-device must sit **outside**
  local-only mode and behind **explicit consent**.

## Article V — A small, stable boundary

Everything **above** the Device API is interchangeable; everything **below** it is
openGlassOS's job. The boundary is the contract.

- **Respect the Device API boundary:** nothing above it reaches below, nothing below it
  depends on anything above.
- The Device API is **semver'd** and does not break within a major version. Once frozen,
  changes to it go through an **OpenSpec change proposal** (propose the delta → generate the
  feats → implement), never ad-hoc edits.
- An application must be able to target the API **without touching the system layer**. This is
  the platform's core promise and is proven by an outside-team app (MVP plan T2.6).

---

## Additional standards (binding)

- **License hygiene.** Software is Apache-2.0; all dependencies must be permissively licensed
  (MIT / BSD / Apache-compatible) — no GPL/copyleft or non-commercial weights in the platform
  or reference apps. Hardware design files are CERN-OHL-P. The "openGlass" name is trademarked;
  "openGlass compatible" branding requires passing `device-api-cts`.
- **Swappable models.** ML models (e.g. the reference ASR) live behind a narrow interface and
  are never load-bearing. See `docs/decisions/0001-reference-asr-model.md`.
- **Conformance.** Behavioral claims about the Device API are backed by `device-api-cts`; the
  reference apps must pass it.
- **Provenance.** Commits carry a DCO sign-off (`git commit -s`).
- **Emulator-first, hardware-confirmed.** Software-correctness is proven in emulation (Stage 1)
  and re-confirmed — not re-derived — on silicon (Stage 2).

## Development workflow (Spec Kit + OpenSpec)

Two spec-driven tools are used, divided at the **point a spec is established/frozen**:

- **Spec Kit — greenfield / main development.** Building a new capability from scratch:
  `constitution` (this document) → `specify` (spec.md: *what* and *why*) → `plan` (plan.md:
  the technical *how*) → `tasks` (tasks.md: discrete steps) → `implement`. Use this to author a
  spec and produce its first implementation.

- **OpenSpec — change management on an established spec.** Once a spec is frozen (above all the
  semver'd Device API), it is **not** hand-edited. A change is made by authoring an OpenSpec
  **change proposal** (the delta + rationale + impact); running the proposal generates the
  **feats** (the feature/task units) that implement the **code delta** against the existing
  spec; the proposal is archived once merged.

**Trigger / division of labor:** the Device API boundary is the dividing line. Before a spec is
frozen, evolve it with Spec Kit. After it is frozen, every change to it goes through an OpenSpec
proposal — never an ad-hoc edit (Article V). Both tools operate **under this constitution**: a
Spec Kit plan or an OpenSpec proposal that conflicts with an Article must be revised, or must
amend the constitution first.

## Governance

- This constitution supersedes ad-hoc practice. A Spec Kit plan or OpenSpec proposal that
  conflicts with an Article must be revised or must amend the constitution first.
- **Amendment process:** open a change proposal documenting the rationale and impact; on
  acceptance, bump the version and record the date here.
- **Versioning (semver):** MAJOR for a removed/redefined principle, MINOR for a new
  principle/standard, PATCH for clarifications. Current: **1.0.0**.
