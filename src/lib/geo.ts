/** Rough distance in km as the crow flies, for sorting and sanity checks only. */
export function kmBetween(a: [number, number], b: [number, number]): number {
  const dLat = (a[0] - b[0]) * 111;
  const dLng = (a[1] - b[1]) * 111 * Math.cos((a[0] * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}
