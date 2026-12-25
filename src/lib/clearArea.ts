import { Vector2 } from 'three'

/** Marks the empty element that fills whatever space the panels leave free. */
export const CLEAR_AREA_ID = 'clear-area'

export interface ClearArea {
  width: number
  height: number
  /** From the middle of the clear area to the middle of the screen, in pixels. */
  shift: Vector2
}

/**
 * Finds the part of the screen that no panel covers. The stylesheet alone
 * decides where the panels go, and this measures the result, so the camera
 * works the same way for the desktop and the phone layout.
 */
export function getClearArea(screenWidth: number, screenHeight: number): ClearArea {
  const box = document.getElementById(CLEAR_AREA_ID)?.getBoundingClientRect()
  if (!box || box.width < 1 || box.height < 1) {
    return { width: screenWidth, height: screenHeight, shift: new Vector2() }
  }
  return {
    width: box.width,
    height: box.height,
    shift: new Vector2(
      screenWidth / 2 - (box.left + box.width / 2),
      screenHeight / 2 - (box.top + box.height / 2),
    ),
  }
}
