# openGlass strip layer — turns an inherited AOSP product into the appliance.
#
# Two mechanisms:
#   1) OpenGlassNoUi overrides inherited Launcher/SystemUI packages.
#   2) Boot to our primary app instead of a launcher (no Activity/launcher UX).
#
# This file is the *config* form of the strip list documented in
# system-layer.md section 4. It is authored now; it takes effect when an AOSP
# tree is present and built (see docs/build-emulator.md).

# --- Remove phone/consumer surface we don't ship -------------------------
# AOSP 15 does not consume PRODUCT_PACKAGES_REMOVE. This module uses
# LOCAL_OVERRIDES_PACKAGES to remove inherited UI packages during product
# package resolution.
PRODUCT_PACKAGES += \
    OpenGlassNoUi

PRODUCT_ARTIFACT_PATH_REQUIREMENT_ALLOWED_LIST += \
    system/priv-app/OpenGlassNoUi/% \
    system/bin/og.audiod \
    system/etc/init/og.audiod.rc

# --- Boot target: our primary app, not a launcher ------------------------
# og.safetyd starts/ supervises the designated primary app (IAppManager
# setPrimary). The home/launcher role is intentionally empty.
PRODUCT_SYSTEM_PROPERTIES += \
    ro.openglass.primary_app=one.openglass.captioner \
    persist.openglass.appliance=1

# --- SELinux: enforcing from the first build -----------------------------
# Policy lives in system/sepolicy; ensure we are never permissive in releases.
PRODUCT_SYSTEM_PROPERTIES += \
    ro.openglass.sepolicy=enforcing

# NOTE: exact package names track the inherited AOSP version (android-15.0.0_r1
# pinned in tools/setup.sh). A version re-base must re-verify this list — some
# modules are renamed/merged across AOSP releases. The build will error on an
# unknown PRODUCT_PACKAGES_REMOVE entry, which is the intended safety net.
