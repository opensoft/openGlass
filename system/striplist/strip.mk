# openGlass strip layer — turns an inherited AOSP product into the appliance.
#
# Two mechanisms:
#   1) PRODUCT_PACKAGES_REMOVE — drop packages the inherited product added.
#   2) Boot to our primary app instead of a launcher (no Activity/launcher UX).
#
# This file is the *config* form of the strip list documented in
# system-layer.md section 4. It is authored now; it takes effect when an AOSP
# tree is present and built (see docs/build-emulator.md).

# --- Remove phone/consumer surface we don't ship -------------------------
PRODUCT_PACKAGES_REMOVE += \
    Launcher3 Launcher3QuickStep \
    SystemUI \
    Settings SettingsProvider \
    Browser2 Jelly \
    Calendar Contacts Dialer Messaging \
    QuickSearchBox \
    LatinIME \
    Gallery2 \
    DocumentsUI \
    PrintSpooler \
    WallpaperCropper LiveWallpapersPicker

# Telephony: the modem (Stage 2) is data-only — no calls/SMS UI or stack apps.
PRODUCT_PACKAGES_REMOVE += \
    Telecom TeleService \
    CarrierConfig CellBroadcastReceiver

# No third-party app store / installer on the appliance (apps are signed
# packages in the ogapps partition, managed via IAppManager).
PRODUCT_PACKAGES_REMOVE += \
    PackageInstaller

# --- Boot target: our primary app, not a launcher ------------------------
# og.safetyd starts/ supervises the designated primary app (IAppManager
# setPrimary). The home/launcher role is intentionally empty.
PRODUCT_PROPERTY_OVERRIDES += \
    ro.openglass.primary_app=one.openglass.captioner \
    persist.openglass.appliance=1

# --- SELinux: enforcing from the first build -----------------------------
# Policy lives in system/sepolicy; ensure we are never permissive in releases.
PRODUCT_PROPERTY_OVERRIDES += \
    ro.openglass.sepolicy=enforcing

# NOTE: exact package names track the inherited AOSP version (android-15.0.0_r1
# pinned in tools/setup.sh). A version re-base must re-verify this list — some
# modules are renamed/merged across AOSP releases. The build will error on an
# unknown PRODUCT_PACKAGES_REMOVE entry, which is the intended safety net.
