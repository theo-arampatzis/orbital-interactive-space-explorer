import { afterEach, describe, expect, it } from 'vitest'
import { holdKey, letGo, pilotPush, pushStick } from './pilot'

afterEach(letGo)

describe('the controls for flying', () => {
  it('is no faster with two keys than with one', () => {
    holdKey('KeyW', true)
    expect(pilotPush().toArray()).toEqual([0, 0, 1])
    holdKey('KeyD', true)
    expect(pilotPush().length()).toBeCloseTo(1)
    holdKey('KeyD', false)
    holdKey('ShiftLeft', true)
    expect(pilotPush().length()).toBeCloseTo(3)
  })

  it('stands still when opposite keys are held, or none', () => {
    holdKey('KeyW', true)
    holdKey('ArrowDown', true)
    expect(pilotPush().length()).toBe(0)
    letGo()
    expect(pilotPush().length()).toBe(0)
  })

  it('goes slowly when the stick is pushed a little', () => {
    pushStick(0, 0.3)
    expect(pilotPush().z).toBeCloseTo(0.3)
  })

  it('leaves other keys to the browser', () => {
    expect(holdKey('Tab', true)).toBe(false)
  })
})
