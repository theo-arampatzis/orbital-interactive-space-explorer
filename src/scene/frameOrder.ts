/**
 * The order of the work in each frame, lowest first. Time moves, then the planets,
 * then the camera that follows them. Labels and selection rings come after all
 * three, at the default of 0. In another order they would trail one frame behind.
 * `depth` comes after the camera controls, which run at -1.
 */
export const FRAME_ORDER = { clock: -4, bodies: -3, camera: -2, depth: -0.5 }
