import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const LICENCES_FILE = 'licences.txt'

/**
 * Vite collects the licence text of every library, but React Three Fiber's npm
 * package leaves its own out. This adds the text from the project's repository.
 */
function addMissingLicence(): Plugin {
  return {
    name: 'add-missing-licence',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const file = bundle[LICENCES_FILE]
        if (file?.type !== 'asset') this.error(`${LICENCES_FILE} was not made`)
        const heading = /^## @react-three\/fiber .*$/m
        if (!heading.test(String(file.source))) this.error('React Three Fiber is not in the list')
        const text = readFileSync(new URL('./licences/react-three-fiber.txt', import.meta.url), 'utf8')
        file.source = String(file.source).replace(heading, (line) => `${line}\n\n${text.trim()}`)
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), addMissingLicence()],
  // Relative paths, so the built site works from any folder or sub-path.
  base: './',
  // The open licences ask for their text to travel with the code and the font.
  // Help links to this file, which exists only in the built site.
  build: { license: { fileName: LICENCES_FILE } },
  // The tests in e2e/ need a real browser and are run by Playwright.
  test: { include: ['src/**/*.test.ts'] },
})
