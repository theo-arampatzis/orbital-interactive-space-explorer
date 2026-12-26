import { defineConfig, devices } from '@playwright/test'

/** Tests that use the finished site the way a visitor does, on a computer and on a phone. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // Test machines have no graphics card. 3D works there, but slowly: the trip at the speed of
  // light alone takes 40 to 60 seconds.
  timeout: 120_000,
  // Facts open at the end of a flight of the camera, which has at least 18 pictures. With two tests at
  // once, such a machine can need up to a second for each.
  expect: { timeout: 30_000 },
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    actionTimeout: 15_000,
    trace: 'retain-on-failure',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'], viewport: { width: 1100, height: 700 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], deviceScaleFactor: 1 } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
})
