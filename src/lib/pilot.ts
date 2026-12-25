import { Vector3 } from 'three'

// What the visitor's hands are doing while flying. Like the clock, it changes too often for the
// store: the keys and the thumb stick write it, and scene/FreeFlight.tsx reads it in each frame.

/** Which way each key pushes. x is right, y is up and z is ahead. */
const KEYS: Record<string, [x: number, y: number, z: number]> = {
  KeyW: [0, 0, 1],
  ArrowUp: [0, 0, 1],
  KeyS: [0, 0, -1],
  ArrowDown: [0, 0, -1],
  KeyA: [-1, 0, 0],
  ArrowLeft: [-1, 0, 0],
  KeyD: [1, 0, 0],
  ArrowRight: [1, 0, 0],
  KeyE: [0, 1, 0],
  KeyQ: [0, -1, 0],
}
const FAST_KEYS = ['ShiftLeft', 'ShiftRight']
/** How much faster it goes with Shift. */
const FAST = 3

const held = new Set<string>()
const stick = { right: 0, ahead: 0 }

/**
 * Takes note of a key, and says whether it is one that flies. Keys go by their place on the
 * keyboard, so W, A, S and D are in the same corner on a Greek or French one.
 */
export function holdKey(code: string, down: boolean): boolean {
  if (!(code in KEYS) && !FAST_KEYS.includes(code)) return false
  if (down) held.add(code)
  else held.delete(code)
  return true
}

/** Where the thumb stick is pushed, from -1 to 1 each way. */
export function pushStick(right: number, ahead: number) {
  stick.right = right
  stick.ahead = ahead
}

/** Lets go of everything, such as when the window loses the keyboard. */
export function letGo() {
  held.clear()
  pushStick(0, 0)
}

/** The push from all of it together. Its length is 1 at full speed, and more with Shift. */
export function pilotPush(result = new Vector3()): Vector3 {
  result.set(stick.right, 0, stick.ahead)
  for (const code of held) {
    const push = KEYS[code]
    if (push) result.set(result.x + push[0], result.y + push[1], result.z + push[2])
  }
  // Without this, two keys at once would be faster than one.
  result.clampLength(0, 1)
  return FAST_KEYS.some((code) => held.has(code)) ? result.multiplyScalar(FAST) : result
}
