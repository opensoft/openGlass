package one.openglass.device;

import one.openglass.device.CaptionBlock;

/** The compositor contract. Backed by og.compositord. */
interface IDisplay {
    /** Style bitmask values for CaptionBlock.style. */
    const int STYLE_NORMAL = 0;
    const int STYLE_BOLD = 1;
    const int STYLE_ITALIC = 2;
    /** Brightness emphasis (mono displays render as a brighter shade). */
    const int STYLE_DIM = 4;

    /** Submit or replace a block; returns a block id (>0). */
    int submitBlock(in CaptionBlock block);
    void clearBlock(int blockId);
    /** Clear every block from a given source (e.g. a speaker who stopped). */
    void clearSource(String sourceId);
    void clearAll();
}
