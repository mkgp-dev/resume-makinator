import { defineConfig, devices } from "@playwright/test"

const PORT = 4173
const HOST = "127.0.0.1"
const BASE_URL = `http://${HOST}:${PORT}`
const AGAINST_BUILD = process.env.E2E_BUILD === "1"
const SCREEN_SPECS = /\/(landing|shell|about|entries|configuration|data)\.spec\.ts$/

export default defineConfig({
    testDir: "./test/e2e",
    fullyParallel: false,
    retries: 0,
    use: {
        baseURL: BASE_URL,
        trace: "retain-on-failure",
    },
    webServer: {
        command: AGAINST_BUILD
            ? `npm run preview -- --host ${HOST} --port ${PORT} --strictPort`
            : `npm run dev -- --host ${HOST} --port ${PORT}`,
        url: BASE_URL,
        reuseExistingServer: !AGAINST_BUILD,
    },
    projects: [
        {
            name: "chromium",
            testIgnore: SCREEN_SPECS,
            use: { ...devices["Desktop Chrome"] },
        },
        {
            name: "chromium-screens",
            testMatch: SCREEN_SPECS,
            workers: 1,
            use: { ...devices["Desktop Chrome"] },
        },
    ],
})
