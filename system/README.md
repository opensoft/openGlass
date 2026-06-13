# system

Stripped-AOSP system configuration that turns a vendor BSP into the openGlassOS appliance.

- `striplist/` — what is removed from AOSP (launcher, SystemUI, telephony UI, GMS, WebView, DRM, IMEs, multi-user, app installer) and the minimal keep-list. See system-layer.md §4.
- `sepolicy/` — SELinux policy: one domain per `og.*` service; the `_local` domains + netfilter rules that enforce local-only mode (system-layer.md §8). Enforcing from the first build.
- `init/` — init rc, service definitions, restart/backoff policies, boot-to-app sequencing.
- `partitions/` — A/B partition layout, dm-verity/AVB config, the `ogapps` and `persist` partition definitions.

Privacy enforcement here is intentionally open and auditable — it is a platform feature, not an application promise.
