// Travel at true scale. Nothing goes faster than light, so a trip to Neptune takes four hours. To
// see it in less, let time run faster: the date moves on by those four hours all the same.

export const LIGHT_KM_PER_SECOND = 299_792.458
const SECONDS_PER_DAY = 86_400

/** How far light gets in one second in front of the screen, while time runs at a given speed. */
export const lightReach = (daysPerSecond: number) =>
  LIGHT_KM_PER_SECOND * SECONDS_PER_DAY * daysPerSecond

/** How many days light needs for a distance. */
export const lightDays = (km: number) => km / LIGHT_KM_PER_SECOND / SECONDS_PER_DAY

/**
 * What the panel says about the trip. Like the clock, it changes in every frame, so it is a plain
 * object: the 3D scene writes it, and the panel reads it ten times a second.
 */
export const ship = {
  /** In simulated seconds, so never more than the speed of light. */
  kmPerSecond: 0,
  kmToGo: 0,
  /** How fast it comes nearer, per second, as a part of the distance. The arrival goes on from that. */
  closing: 0,
  /** Set by "Arrive now". The scene sees it in the next frame, and clears it. */
  hurry: false,
}
