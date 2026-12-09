import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
const baseURL = "http://127.0.0.1:3187";
process.env.FEEDBACK_DB = resolve(".cache/e2e.sqlite");
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  use: { baseURL },
  webServer: {
    command:
      "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3187",
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop" },
    {
      name: "mobile",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
