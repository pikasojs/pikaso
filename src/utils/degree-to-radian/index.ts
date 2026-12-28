/**
 * Converts degrees to radians
 *
 * @returns The angle in radians
 * @param degree The angle in degrees
 */
export function convertDegreeToRadian(degree: number) {
  return (Number(degree) * Math.PI) / 180
}
