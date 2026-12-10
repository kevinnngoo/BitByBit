/**
 * The account stores up to 2 MB (compressed) and browsers allow about 5 MB per site, so serialized
 * data past ~1.2 MB is still safe but worth a heads-up long before either limit is reached.
 */
export const SIZE_WARNING_BYTES = 1_200_000;

export function dataSizeWarning(serializedLength: number): string | null {
  if (serializedLength < SIZE_WARNING_BYTES) return null;
  const mb = (serializedLength / 1_000_000).toFixed(1);
  return `Your BitByBit data is ${mb} MB. That's fine for now, but there are size limits on this device and in your account. Export a copy from time to time.`;
}
