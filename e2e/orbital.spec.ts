import { expect, test, type Page } from '@playwright/test'

const problems = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const found: string[] = []
  problems.set(page, found)
  page.on('pageerror', (error) => found.push(error.message))
  page.on('console', (message) => message.type() === 'error' && found.push(message.text()))

  // Counts how often the page asks the graphics card to draw something.
  await page.addInitScript(() => {
    const counter = window as unknown as { draws: number }
    counter.draws = 0
    const card = WebGL2RenderingContext.prototype
    for (const name of ['drawArrays', 'drawElements', 'drawElementsInstanced'] as const) {
      const original = card[name] as (...args: unknown[]) => void
      card[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
        counter.draws++
        return original.apply(this, args)
      } as never
    }
  })

  await page.goto('/')
  await expect(name(page, 'Jupiter')).toHaveAttribute('data-shown', 'true')
})

test.afterEach(({ page }) => {
  expect(problems.get(page)).toEqual([])
})

/** The name beside a body in the 3D view. */
const name = (page: Page, text: string) => page.locator('.body-label', { hasText: new RegExp(`^${text}$`) })
const inList = (page: Page, text: string) =>
  page.getByRole('navigation').getByRole('button', { name: text, exact: true })
const draws = (page: Page) => page.evaluate(() => (window as unknown as { draws: number }).draws)

/**
 * While paused, waits until the camera stands still. From then on nothing is drawn. A flight has
 * at least 18 pictures, and a test machine without a graphics card can need a second for each.
 */
const atRest = (page: Page) =>
  expect
    .poll(async () => {
      const before = await draws(page)
      await page.waitForTimeout(1000)
      return (await draws(page)) - before
    }, { timeout: 30_000 })
    .toBe(0)

test('opens without a loading message or anything cut off', async ({ page }) => {
  await expect(page.locator('.loading')).toHaveText('')
  const tooWide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  expect(tooWide).toBe(false)
  // The credits that the map licences ask for are one click away.
  await page.getByText(/^Help/).click()
  await expect(page.getByRole('link', { name: 'full map credits' })).toBeVisible()
})

test('visits a planet from the list and comes back', async ({ page }) => {
  await inList(page, 'Saturn').click()
  // The facts open when the camera has stopped.
  const saturn = page.locator('h2', { hasText: 'Saturn' })
  await expect(saturn).toBeAttached()
  expect(await saturn.isVisible()).toBe(false)
  await expect(saturn).toBeVisible()
  await expect(name(page, 'Titan')).toHaveAttribute('data-shown', 'true')
  await page.getByRole('region', { name: 'Facts' }).getByRole('button', { name: 'Titan' }).click()
  await expect(page.getByRole('heading', { name: 'Titan' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Facts' })).toHaveCount(0)
})

test('visits a planet by its name and by its ball in the 3D view', async ({ page }) => {
  await page.getByRole('button', { name: 'Pause' }).click()
  // The app moves names by itself, so press on the place and not through the test tool.
  const press = async (text: string, below: number) => {
    const box = (await name(page, text).boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height + below)
  }
  await press('Jupiter', -8)
  await expect(page.getByRole('heading', { name: 'Jupiter' })).toBeVisible()

  await inList(page, 'Whole system').click()
  await expect(page.getByRole('region', { name: 'Facts' })).toHaveCount(0)
  await atRest(page)
  await press('Saturn', 10)
  await expect(page.getByRole('heading', { name: 'Saturn' })).toBeVisible()
})

test('runs time, and draws nothing while paused', async ({ page }) => {
  const date = page.getByLabel('Simulated date')
  const start = await date.inputValue()
  await expect(date).not.toHaveValue(start)

  await page.getByRole('button', { name: 'Pause' }).click()
  // Spins and moons first run on to their real places.
  await atRest(page)
  const [stopped, drawn] = [await date.inputValue(), await draws(page)]
  await page.waitForTimeout(500)
  expect(await date.inputValue()).toBe(stopped)
  expect(await draws(page)).toBe(drawn)

  // A new date still has to show, also while paused.
  await date.fill('2030-06-01')
  await expect.poll(() => draws(page)).toBeGreaterThan(drawn)
})

test('never lets two names cover each other', async ({ page }) => {
  await page.getByLabel(/^Speed/).selectOption({ label: '100 days/s' })
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(250)
    const covered = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.body-label[data-shown=true]')].map((label) => ({
        text: label.textContent,
        box: label.getBoundingClientRect(),
      }))
      return boxes.flatMap((a, i) =>
        boxes
          .slice(i + 1)
          .filter(
            (b) =>
              a.box.left < b.box.right - 1 &&
              b.box.left < a.box.right - 1 &&
              a.box.top < b.box.bottom - 1 &&
              b.box.top < a.box.bottom - 1,
          )
          .map((b) => `${a.text} and ${b.text}`),
      )
    })
    expect(covered).toEqual([])
  }
})

test('plays an eclipse', async ({ page }) => {
  await page.getByLabel('Simulated date').fill('2026-08-01')
  await page.getByRole('button', { name: 'Eclipses' }).click()
  await page.getByRole('button', { name: /12 Aug 2026.*Total solar eclipse/ }).click()

  const panel = page.getByRole('region', { name: 'Eclipse' })
  await expect(panel.getByRole('heading', { name: 'Total solar eclipse' })).toBeVisible()
  await panel.getByRole('button', { name: 'Deepest moment' }).click()
  await expect(panel).toContainText('Sun covered there100%')
  // The other planets would loom beside the Earth, so they are away for now.
  await expect(name(page, 'Jupiter')).toHaveCount(0)
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('heading', { name: 'Earth' })).toBeVisible()
  // Time stood still at the deepest moment. Afterwards it runs as it did before, which was not at all.
  await expect(page.getByLabel(/^Speed/)).toHaveValue('10')
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()

  // Another date is no longer the day of the eclipse.
  await page.getByRole('button', { name: 'Eclipses' }).click()
  await page.getByRole('button', { name: /Total solar eclipse/ }).first().click()
  await expect(panel).toBeVisible()
  await page.getByRole('button', { name: 'Now' }).click()
  await expect(panel).toHaveCount(0)
})

test('compares two bodies', async ({ page }) => {
  await page.getByRole('button', { name: 'Compare' }).click()
  const dialog = page.getByRole('dialog', { name: 'Compare' })
  await expect(dialog).toContainText('Jupiter is 11.2 times as wide as the Earth')
  await dialog.getByLabel('Second body').selectOption('Moon')
  await expect(dialog).toContainText('The Earth is 3.67 times as wide as the Moon')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('travels at the speed of light at true scale', async ({ page }) => {
  await page.getByRole('button', { name: 'True scale' }).click()
  await expect(page.getByRole('region', { name: 'True scale' })).toBeVisible()
  // From the view of everything, the camera goes straight to the Earth.
  await inList(page, 'Earth').click()
  await expect(page.getByRole('heading', { name: 'Earth' })).toBeVisible()
  // The hint appears when the camera has arrived. A choice before that is not a trip.
  const hint = page.getByText('Pick another body to travel there')
  await expect(hint).toBeVisible()

  // From there to Mars it is a trip.
  await inList(page, 'Mars').click()
  const trip = page.getByRole('region', { name: 'Travelling' })
  await expect(trip).toContainText('Travelling to Mars')
  await expect(trip).toContainText('At the speed of light')
  await expect(trip).toHaveCount(0, { timeout: 45_000 })
  // The camera slows down first, and the facts open when it has stopped.
  const mars = page.locator('h2', { hasText: 'Mars' })
  await expect(mars).toBeAttached()
  expect(await mars.isVisible()).toBe(false)
  await expect(mars).toBeVisible({ timeout: 45_000 })
  await expect(hint).toBeVisible()

  // Neptune is hours away. Arriving now still takes those hours on the clock.
  await inList(page, 'Neptune').click()
  await expect(trip).toContainText(/Light needs \d h/)
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(trip).toContainText('Time stands still')
  await page.getByRole('button', { name: 'Play' }).click()
  await trip.getByRole('button', { name: 'Arrive now' }).click()
  await expect(page.getByRole('heading', { name: 'Neptune' })).toBeVisible({ timeout: 45_000 })

  // Paused, it is as still as the map is.
  await page.getByRole('button', { name: 'Pause' }).click()
  await atRest(page)
  await page.getByRole('button', { name: 'True scale' }).click()
  await expect(page.getByRole('heading', { name: 'Neptune' })).toBeVisible()
  await inList(page, 'Whole system').click()
  await expect(name(page, 'Jupiter')).toHaveAttribute('data-shown', 'true')
})

test('shows the asteroids and visits one', async ({ page }) => {
  await page.getByRole('button', { name: 'Asteroids' }).click()
  await expect(name(page, 'Pluto')).toHaveAttribute('data-shown', 'true')
  await inList(page, 'Eros').click()
  await expect(page.getByRole('heading', { name: 'Eros' })).toBeVisible()
  // Taking the asteroids away also leaves the one that was on show.
  await page.getByRole('button', { name: 'Asteroids' }).click()
  await expect(page.getByRole('region', { name: 'Facts' })).toHaveCount(0)
  await expect(name(page, 'Eros')).toHaveCount(0)
})

test('goes through the mission of a spacecraft', async ({ page }) => {
  await page.getByRole('button', { name: 'Spacecraft' }).click()
  await inList(page, 'Voyager 2').click()
  const facts = page.getByRole('region', { name: 'Facts' })
  await facts.getByRole('button', { name: /Flies past Neptune/ }).click()
  await expect(page.getByLabel('Simulated date')).toHaveValue('1989-08-25')
  await expect(facts.getByRole('button', { name: /Flies past Neptune/ })).toHaveAttribute('aria-current', 'step')
  await expect(name(page, 'Voyager 2')).toHaveAttribute('data-shown', 'true')
  await expect(name(page, 'Neptune')).toHaveAttribute('data-shown', 'true')
  await atRest(page)

  // The same moment at true scale, and back to the map to see all of it.
  await page.getByRole('button', { name: 'True scale' }).click()
  await expect(facts).toContainText('It has its real size here')
  await facts.getByRole('button', { name: 'Play the whole mission' }).click()
  await expect(page.getByRole('button', { name: 'True scale' })).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await facts.getByRole('button', { name: 'Go to the spacecraft' }).click()
  await expect(facts.getByRole('button', { name: 'Play the whole mission' })).toBeVisible()

  // In that year Europa Clipper had not been launched, so the date goes to today.
  await inList(page, 'Europa Clipper').click()
  await expect(page.getByRole('heading', { name: 'Europa Clipper' })).toBeVisible()
  await expect(facts).not.toContainText('still on the Earth')
})

test('says so when a mission is over', async ({ page }) => {
  await page.getByRole('button', { name: 'Spacecraft' }).click()
  await inList(page, 'Cassini').click()
  await expect(page.getByRole('region', { name: 'Facts' })).toContainText('Its mission ended on 15 September 2017')
  // Before the launch it is not there either.
  await page.getByLabel('Simulated date').fill('1990-01-01')
  await expect(page.getByRole('region', { name: 'Facts' })).toContainText('still on the Earth')
  await expect(name(page, 'Cassini')).toHaveAttribute('data-shown', 'false')
})
