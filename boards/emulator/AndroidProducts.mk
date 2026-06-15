# Registers the openGlass Cuttlefish product with the AOSP build.
# Discovered via the local manifest overlay (device/opensoft/openglass/boards/emulator).

PRODUCT_MAKEFILES := \
    $(LOCAL_DIR)/openglass_cf_x86_64.mk

COMMON_LUNCH_CHOICES := \
    openglass_cf_x86_64-trunk_staging-userdebug
