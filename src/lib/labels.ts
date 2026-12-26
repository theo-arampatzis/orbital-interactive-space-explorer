/** The box of a name on the screen, in pixels. x is its middle. */
export interface LabelBox {
  x: number
  /** Where its lower edge is when it stands above its body, and when it hangs below. */
  above: number
  below: number
  width: number
  height: number
  /** False when its body is out of sight. */
  wanted: boolean
  /** The answer: whether to show it, and where. Both are also read the next time. */
  shown: boolean
  y: number
  isBelow: boolean
  /** Seconds that it can still be seen while it fades out. It has to move with its body until then. */
  fading: number
}

/** As long as the fade in styles.css. */
export const FADE_SECONDS = 0.2

/** A name needs this much free space around it to appear or change sides, so it cannot flicker. */
const NEW_PLACE_GAP = 6

function overlap(a: LabelBox, aY: number, b: LabelBox, gap: number): boolean {
  return (
    Math.abs(a.x - b.x) < (a.width + b.width) / 2 + gap &&
    aY - a.height < b.y + gap &&
    b.y - b.height < aY + gap
  )
}

/** Tries one side of the body for a name, against the names that already have their place. */
function fits(labels: LabelBox[], index: number, isBelow: boolean): boolean {
  const label = labels[index]
  const gap = label.shown && label.isBelow === isBelow ? 0 : NEW_PLACE_GAP
  const y = isBelow ? label.below : label.above
  for (let i = 0; i < index; i++) {
    if (labels[i].shown && overlap(label, y, labels[i], gap)) return false
  }
  return true
}

/**
 * Decides which names to show, and on which side, so that none cover each other. The first in
 * the list win. A name stays on its side while it can.
 */
export function chooseLabels(labels: LabelBox[]): void {
  for (let i = 0; i < labels.length; i++) {
    const label = labels[i]
    // A name that has only just gone comes back on the same side.
    const side = (label.shown || label.fading > 0) && label.isBelow
    let free = false
    if (label.wanted) {
      if (fits(labels, i, side)) {
        free = true
        label.isBelow = side
      } else if (fits(labels, i, !side)) {
        free = true
        label.isBelow = !side
      }
    }
    label.shown = free
    label.y = label.isBelow ? label.below : label.above
  }
}

/** Fades a name on by one frame. True while it is hidden, but not gone yet. */
export function fadeLabel(label: LabelBox, seconds: number): boolean {
  label.fading = label.shown ? FADE_SECONDS : Math.max(0, label.fading - seconds)
  return !label.shown && label.fading > 0
}
