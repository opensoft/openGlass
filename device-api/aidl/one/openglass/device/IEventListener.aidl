package one.openglass.device;

import one.openglass.device.DeviceEvent;

oneway interface IEventListener {
    void onEvent(in DeviceEvent event);
}
