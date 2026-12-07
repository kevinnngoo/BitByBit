/**
 * Search engines are kept out until launch. Set NEXT_PUBLIC_ALLOW_INDEXING=1 to let them in.
 * Read at build time, so changing it needs a redeploy.
 */
export const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "1";
