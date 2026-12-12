import { spawn, spawnSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { chromium } from "@playwright/test"
import { launch } from "chrome-launcher"
import lighthouse from "lighthouse"
import desktopConfig from "lighthouse/core/config/desktop-config.js"

const MAIN_FIRST_LOAD_GZIP_BYTES = 111969
const MAIN_LIGHTHOUSE_FLOORS = {
    mobile: { performance: 0.82, accessibility: 1, "best-practices": 1, seo: 1 },
    desktop: { performance: 0.99, accessibility: 1, "best-practices": 1, seo: 1 },
}
const VIEWER_GZIP_BYTES = 700_000
const VIEWER_CHUNKS = [/^Preview-[\w-]+\.(?:js|css)$/, /^pdf-[\w-]+\.js$/, /^pdf\.worker\.min-[\w-]+\.mjs$/]
const MAIN_ADVISORIES = [
    "https://github.com/advisories/GHSA-px8p-9vwx-vf98",
    "https://github.com/advisories/GHSA-28wg-ghj8-5hjv",
    "https://github.com/advisories/GHSA-xwg4-73v4-xw9w",
]

const LIGHTHOUSE_TRIES = 4
const PREVIEW_PORT = "4174"
const PREVIEW_URL = `http://127.0.0.1:${PREVIEW_PORT}/`

const run = (command, env = {}) =>
    spawnSync(command, { shell: true, stdio: "inherit", env: { ...process.env, ...env } }).status === 0

const gzippedBytes = (assets) =>
    assets.reduce((total, asset) => total + gzipSync(readFileSync(`dist${asset}`)).length, 0)

const firstLoadAssets = () =>
    [...readFileSync("dist/index.html", "utf8").matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map(
        ([, asset]) => asset,
    )

const checkViewerChunks = () => {
    const files = readdirSync("dist/assets")
    const groups = VIEWER_CHUNKS.map((pattern) =>
        files.filter((file) => pattern.test(file)).map((file) => `/assets/${file}`),
    )
    const missing = VIEWER_CHUNKS.filter((_, index) => groups[index].length === 0)
    for (const pattern of missing) console.error(`No viewer chunk matches ${pattern}`)
    const chunks = groups.flat()
    const bytes = gzippedBytes(chunks)
    console.log(`Viewer chunks: ${bytes} bytes gzipped in ${chunks.length} files, limit ${VIEWER_GZIP_BYTES}`)
    const firstLoad = firstLoadAssets()
    const inFirstLoad = chunks.filter((chunk) => firstLoad.includes(chunk))
    for (const chunk of inFirstLoad) console.error(`Viewer chunk in the first load: ${chunk}`)
    return missing.length === 0 && bytes <= VIEWER_GZIP_BYTES && inFirstLoad.length === 0
}

const checkFirstLoad = () => {
    const assets = firstLoadAssets()
    const bytes = gzippedBytes(assets)
    console.log(`First load: ${bytes} bytes gzipped in ${assets.length} files, limit ${MAIN_FIRST_LOAD_GZIP_BYTES}`)
    const reactPdfAssets = assets.filter((asset) => asset.includes("react-pdf"))
    for (const asset of reactPdfAssets) console.error(`react-pdf in the first load: ${asset}`)
    const mantineCssAssets = assets.filter(
        (asset) => asset.endsWith(".css") && /\.m_[0-9a-f]{8}\b/.test(readFileSync(`dist${asset}`, "utf8")),
    )
    for (const asset of mantineCssAssets) console.error(`Mantine component class in the first-load CSS: ${asset}`)
    return bytes <= MAIN_FIRST_LOAD_GZIP_BYTES && reactPdfAssets.length === 0 && mantineCssAssets.length === 0
}

const waitForPreview = async () => {
    for (let attempt = 0; attempt < 60; attempt += 1) {
        const ok = await fetch(PREVIEW_URL).then(
            (response) => response.ok,
            () => false,
        )
        if (ok) return
        await new Promise((resolve) => setTimeout(resolve, 500))
    }
    throw new Error(`vite preview did not answer on ${PREVIEW_URL}`)
}

const lighthouseScores = async (config) => {
    for (let attempt = 1; attempt <= LIGHTHOUSE_TRIES; attempt += 1) {
        const chrome = await launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new"] })
        try {
            const { lhr } = await lighthouse(
                PREVIEW_URL,
                {
                    port: chrome.port,
                    logLevel: "error",
                    maxWaitForFcp: 10000,
                    onlyCategories: Object.keys(MAIN_LIGHTHOUSE_FLOORS.mobile),
                },
                config,
            )
            if (!lhr.runtimeError)
                return Object.fromEntries(Object.values(lhr.categories).map(({ id, score }) => [id, score]))
            console.log(`Lighthouse try ${attempt} of ${LIGHTHOUSE_TRIES} returned ${lhr.runtimeError.code}`)
        } finally {
            chrome.kill()
        }
    }
    return null
}

const checkLighthouse = async () => {
    if (!existsSync(chromium.executablePath())) {
        console.error(
            `Lighthouse needs Playwright's full Chromium at ${chromium.executablePath()}. Run: npx playwright install chromium`,
        )
        return false
    }
    const preview = spawn(
        "node_modules/.bin/vite",
        ["preview", "--host", "127.0.0.1", "--port", PREVIEW_PORT, "--strictPort"],
        { stdio: "ignore" },
    )
    try {
        await waitForPreview()
        let passed = true
        for (const [formFactor, config] of [
            ["mobile", undefined],
            ["desktop", desktopConfig],
        ]) {
            const scores = await lighthouseScores(config)
            if (!scores) {
                console.error(`Lighthouse ${formFactor}: no scores after ${LIGHTHOUSE_TRIES} tries`)
                passed = false
                continue
            }
            for (const [category, floor] of Object.entries(MAIN_LIGHTHOUSE_FLOORS[formFactor])) {
                const ok = scores[category] !== null && scores[category] >= floor
                console.log(
                    `Lighthouse ${formFactor} ${category}: ${scores[category]}, floor ${floor}${ok ? "" : " FAIL"}`,
                )
                passed &&= ok
            }
        }
        return passed
    } finally {
        preview.kill()
    }
}

const checkAudit = () => {
    const { stdout } = spawnSync("npm", ["audit", "--omit=dev", "--json"], {
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
    })
    const { vulnerabilities } = JSON.parse(stdout)
    if (!vulnerabilities) {
        console.error(stdout)
        return false
    }
    const advisories = new Set(
        Object.values(vulnerabilities).flatMap(({ via }) =>
            via.filter((entry) => typeof entry === "object").map(({ url }) => url),
        ),
    )
    const newAdvisories = [...advisories].filter((url) => !MAIN_ADVISORIES.includes(url))
    console.log(`npm audit --omit=dev: ${advisories.size} advisories, ${newAdvisories.length} not on main`)
    for (const url of newAdvisories) console.error(`New advisory: ${url}`)
    return newAdvisories.length === 0
}

const steps = [
    ["Lint with no warnings", () => run("npm run lint -- --max-warnings 0")],
    ["Typecheck", () => run("npx tsc -b")],
    ["Unit tests with the line-coverage floor", () => run("npm run test:unit -- --coverage")],
    ["Production build", () => run("npm run build")],
    ["First-load size budget", checkFirstLoad],
    ["PDF viewer chunk budget", checkViewerChunks],
    ["E2E tests and axe scans against the build", () => run("npm run test:e2e", { E2E_BUILD: "1" })],
    ["Lighthouse on mobile and desktop", checkLighthouse],
    ["npm audit --omit=dev", checkAudit],
]

for (const [name, step] of steps) {
    console.log(`\n== ${name}`)
    if (!(await step())) {
        console.error(`\nGate failed at: ${name}`)
        process.exit(1)
    }
}
console.log("\nGate passed")
