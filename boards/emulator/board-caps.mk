# Capability manifest for the emulator board — what og.deviced reports through
# IDevice.getCapabilities(). Mirrors what Cuttlefish can actually provide.
# (Installed as a system property file read by og.deviced at boot.)

PRODUCT_PROPERTY_OVERRIDES += \
    ro.openglass.board=emulator \
    ro.openglass.display.count=1 \
    ro.openglass.display.width=640 \
    ro.openglass.display.height=480 \
    ro.openglass.display.depth_capable=false \
    ro.openglass.mic.channels=1 \
    ro.openglass.speaker=true \
    ro.openglass.camera=true \
    ro.openglass.cellular=false \
    ro.openglass.always_on_dsp=false \
    ro.openglass.bluetooth=true \
    ro.openglass.wifi=true

# Audio capture backend (see services/og.audiod). The emulator uses the T0.5
# recorded-capture backend so the pipeline gets true multichannel array audio
# from tools/audio-feeder (Cuttlefish's own mic is only mono/stereo).
PRODUCT_PROPERTY_OVERRIDES += \
    ro.openglass.audio.capture=recorded \
    ro.openglass.audio.capture_port=7800

# Notes vs. real hardware (Stage 2 boards override these):
#   - mic.channels=1: Cuttlefish has no array; the multi-channel feeder
#     (tools/audio-feeder) injects recorded array audio for pipeline testing,
#     but beamforming geometry is not validated until hardware (M4).
#   - always_on_dsp=false: no DSP wake path in emulation; events are simulated.
#   - depth_capable=false: virtual display is monocular; CaptionBlock.depth
#     is accepted and ignored, exactly as on a real monocular board.
