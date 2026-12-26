import { describe, expect, it } from 'vitest'
import { chooseLabels, fadeLabel, type LabelBox } from './labels'

const label = (x: number, y: number, more: Partial<LabelBox> = {}): LabelBox => ({
  x,
  y,
  above: y,
  below: y,
  isBelow: false,
  width: 50,
  height: 20,
  wanted: true,
  shown: false,
  fading: 0,
  ...more,
})
const shown = (labels: LabelBox[]) => {
  chooseLabels(labels)
  return labels.map((l) => l.shown)
}

describe('names on the screen', () => {
  it('shows names that are clear of each other', () => {
    expect(shown([label(0, 0), label(100, 0), label(0, 60)])).toEqual([true, true, true])
  })

  it('moves the second of two names that meet to the other side of its body', () => {
    const labels = [label(0, 0), label(30, 5, { below: 50 })]
    expect(shown(labels)).toEqual([true, true])
    expect(labels.map((l) => l.y)).toEqual([0, 50])
    // It stays there when the first place is free again.
    labels[0].above = -100
    chooseLabels(labels)
    expect(labels[1].y).toBe(50)
  })

  it('hides the second when neither side is free', () => {
    expect(shown([label(0, 0), label(30, 5, { below: 10 })])).toEqual([true, false])
  })

  it('gives no space to a name that is not shown itself', () => {
    expect(shown([label(0, 0, { wanted: false }), label(30, 5)])).toEqual([false, true])
    // The second is hidden by the first, so it does not hide the third.
    expect(shown([label(0, 0), label(40, 0), label(80, 0)])).toEqual([true, false, true])
  })

  it('does not flicker when two names only just touch', () => {
    const labels = [label(0, 0), label(49, 0)]
    expect(shown(labels)).toEqual([true, false])
    // Just clear is not enough to come back, but it is enough to stay.
    labels[1].x = 52
    expect(shown(labels)).toEqual([true, false])
    labels[1].x = 60
    expect(shown(labels)).toEqual([true, true])
    labels[1].x = 52
    expect(shown(labels)).toEqual([true, true])
  })

  // Titan passed behind Saturn in a few frames. Its name stopped there, and then jumped after it.
  it('keeps a name moving while it fades, and on the same side when it comes back', () => {
    const name = label(0, 0, { below: 50, isBelow: true, shown: true })
    fadeLabel(name, 1 / 60)
    name.wanted = false
    for (let i = 0; i < 3; i++) {
      name.below += 5
      chooseLabels([name])
      expect(fadeLabel(name, 1 / 60)).toBe(true)
      expect(name.y).toBe(name.below)
    }
    name.wanted = true
    chooseLabels([name])
    expect(name.y).toBe(name.below)

    name.wanted = false
    chooseLabels([name])
    for (let i = 0; i < 30; i++) fadeLabel(name, 1 / 60)
    expect(name.fading).toBe(0)
  })
})
