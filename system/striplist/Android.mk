LOCAL_PATH := $(call my-dir)

include $(CLEAR_VARS)
LOCAL_PACKAGE_NAME := OpenGlassNoUi
LOCAL_MODULE_TAGS := optional
LOCAL_CERTIFICATE := platform
LOCAL_PRIVILEGED_MODULE := true
LOCAL_SDK_VERSION := current
LOCAL_MANIFEST_FILE := AndroidManifest.xml
LOCAL_OVERRIDES_PACKAGES := \
    Launcher3 \
    Launcher3QuickStep \
    SystemUI

include $(BUILD_PACKAGE)
