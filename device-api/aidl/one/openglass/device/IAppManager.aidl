package one.openglass.device;

import one.openglass.device.AppInfo;

/**
 * On-device application lifecycle. Apps are signed packages in the ogapps
 * partition. This is path 3 (standalone) tooling. Backed by og.deviced.
 */
interface IAppManager {
    List<AppInfo> listApps();
    AppInfo getPrimary();
    void start(String packageId);
    void stop(String packageId);
    /** Designate the primary (caption) app that og.safetyd supervises. */
    void setPrimary(String packageId);
}
