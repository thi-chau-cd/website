import { defineConfig, devices } from '@playwright/test'
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://localhost:3200',
    launchOptions: { args: gl, executablePath: process.env.CHROME_PATH },
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1100, height: 700 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], deviceScaleFactor: 1 } },
  ],
  webServer: {
    command: 'npm run db:migrate && npx next start -p 3200',
    url: 'http://localhost:3200',
    env: { TURSO_DATABASE_URL: 'file:e2e.db' },
  },
})
