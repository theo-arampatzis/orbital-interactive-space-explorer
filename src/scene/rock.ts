import { SphereGeometry, Vector3 } from 'three'
import type { SmallWorld } from '../data/smallWorlds'

/** A number from 0 to 1 that looks random, but is the same every time. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 16_807) % 2_147_483_647
    return state / 2_147_483_647
  }
}

/**
 * The shape of an asteroid with an average radius of 1. The length, height and width are the real
 * ones. The dents are made up: each presses a random side of the ball in a little.
 */
export function rockGeometry({ id, diameterKm, shapeKm, texture }: SmallWorld): SphereGeometry {
  const geometry = new SphereGeometry(1, 96, 48)
  const [length, height, width] = shapeKm ?? [diameterKm, diameterKm, diameterKm]
  // Those with a map were seen up close, and are smooth enough.
  const dents = texture ? 0 : 26
  const random = seeded([...id].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) % 2_147_483_647)
  const middles = Array.from({ length: dents }, () => ({
    at: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
    reach: 0.75 + random() * 0.2,
    depth: 0.05 + random() * 0.12,
  }))

  const places = geometry.attributes.position
  const point = new Vector3()
  for (let i = 0; i < places.count; i++) {
    point.fromBufferAttribute(places, i)
    let radius = 1
    for (const { at, reach, depth } of middles) {
      const near = (point.dot(at) - reach) / (1 - reach)
      if (near > 0) radius -= depth * near * (2 - near)
    }
    point.multiplyScalar(radius)
    places.setXYZ(i, (point.x * length) / diameterKm, (point.y * height) / diameterKm, (point.z * width) / diameterKm)
  }
  geometry.computeVertexNormals()
  return geometry
}
