import fs from 'node:fs';
import { defineConfig } from '@playwright/test';

const chromePath = '/usr/bin/google-chrome';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://localhost:4173/little-mayor/',
    headless: true,
    launchOptions: {
      executablePath: fs.existsSync(chromePath) ? chromePath : undefined,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--no-sandbox',
      ],
    },
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/little-mayor/',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
