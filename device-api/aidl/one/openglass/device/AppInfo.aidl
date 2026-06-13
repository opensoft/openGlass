package one.openglass.device;

@JavaDerive(toString=true)
parcelable AppInfo {
    String packageId;
    String version;
    boolean running;
    /** True if this is the designated primary (caption) application. */
    boolean primary;
}
