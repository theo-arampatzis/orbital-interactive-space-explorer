/** Points of a closed circle in the XY plane. */
export function circlePoints(radius: number, segments: number): [number, number, number][] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (i / segments) * Math.PI * 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0]
  })
}
