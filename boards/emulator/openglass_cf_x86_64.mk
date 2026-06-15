# openGlass — Cuttlefish (x86_64) product. Stage 1 emulator target.
#
# Strategy: inherit AOSP's Cuttlefish phone product to get a known-good virtual
# device (kernel, HALs, graphics, audio, BT, networking), then apply the
# openGlass strip + overlay to turn it into the appliance. We start from a
# working device and remove, rather than build up from bare AOSP.

$(call inherit-product, device/google/cuttlefish/vsoc_x86_64/phone/aosp_cf.mk)

# Apply the openGlass appliance layer (strip + services + capability manifest).
$(call inherit-product, device/opensoft/openglass/system/striplist/strip.mk)
$(call inherit-product, device/opensoft/openglass/boards/emulator/board-caps.mk)

# openGlass platform service policy. Kept with the overlay so each og.* service
# is confined under enforcing SELinux from the first emulator build.
SYSTEM_EXT_PRIVATE_SEPOLICY_DIRS += \
    device/opensoft/openglass/system/sepolicy/private

PRODUCT_NAME := openglass_cf_x86_64
PRODUCT_DEVICE := vsoc_x86_64
PRODUCT_MODEL := openGlass (Cuttlefish)
PRODUCT_BRAND := openglass
PRODUCT_MANUFACTURER := opensoft

# openGlass system services (built from device/opensoft/openglass/services).
PRODUCT_PACKAGES += \
    og.deviced \
    og.audiod \
    og.compositord \
    og.connd \
    og.powerd \
    og.updated \
    og.safetyd

# Reference apps (built from device/opensoft/openglass/apps).
PRODUCT_PACKAGES += \
    og-captioner \
    og-safe-mode-captioner
