import { expect, test } from "@playwright/test"
import { expectSaved } from "./savedResume"

test.describe("resume editor", () => {
    test("landing page uses a two-part hero with builder-inspired proof on desktop", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")

        await expect(page.getByText("This is Resume Makinator")).toBeVisible()
        await expect(page.getByText("Slate Resume Workflow")).toHaveCount(0)
        await expect(page.getByText("Built with React")).toHaveCount(0)
        await expect(page.getByText(/Developed by Mark Kenneth Pelayo/i)).toHaveCount(0)
        await expect(page.getByTestId("landing-hero-copy")).toBeVisible()
        await expect(page.getByTestId("landing-hero-visual")).toBeVisible()
        await expect(page.getByTestId("landing-proof-grid")).toBeVisible()
        await expect(page.getByTestId("landing-proof-grid").getByText("Free resume builder")).toBeVisible()
        await expect(page.getByTestId("landing-proof-grid").getByText("Ready to edit and view")).toBeVisible()
        await expect(page.getByTestId("landing-proof-grid").getByText("Chat assistant guidance")).toHaveCount(0)

        const copyBox = await page.getByTestId("landing-hero-copy").boundingBox()
        const visualBox = await page.getByTestId("landing-hero-visual").boundingBox()
        const proofCards = page.getByTestId("landing-proof-card")

        if (!copyBox || !visualBox) {
            throw new Error("Landing hero did not render for desktop layout verification.")
        }

        expect(visualBox.x).toBeGreaterThan(copyBox.x + copyBox.width - 24)
        await expect(proofCards).toHaveCount(2)
        expect(await page.getByTestId("landing-shell").evaluate((element) => getComputedStyle(element).overflowY)).toBe(
            "hidden",
        )
    })

    test("landing page stacks cleanly on mobile and keeps the primary CTA reachable", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await page.goto("/")

        const heroCopy = page.getByTestId("landing-hero-copy")
        const heroVisual = page.getByTestId("landing-hero-visual")
        const cta = page.getByRole("button", { name: "Get started" })

        await expect(heroCopy).toBeVisible()
        await expect(heroVisual).toBeVisible()
        await expect(cta).toBeVisible()

        const copyBox = await heroCopy.boundingBox()
        const visualBox = await heroVisual.boundingBox()

        if (!copyBox || !visualBox) {
            throw new Error("Landing hero did not render for mobile layout verification.")
        }

        expect(visualBox.y).toBeGreaterThan(copyBox.y + copyBox.height - 24)
        await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390)
        expect(await page.getByTestId("landing-shell").evaluate((element) => getComputedStyle(element).overflowY)).toBe(
            "hidden",
        )
    })

    test("first-run onboarding acknowledges privacy and stays dismissed after reload", async ({ page }) => {
        await page.goto("/")

        await expect(page.getByRole("heading", { level: 1, name: /resume makinator/i })).toBeVisible()
        await page.getByRole("button", { name: "Get started" }).click()

        const privacyDialog = page.getByRole("dialog")
        await expect(privacyDialog).toBeVisible()
        await page.getByRole("button", { name: "I understand" }).click()
        await expect(page.getByRole("button", { name: "I understand" })).toHaveCount(0)

        await expectSaved(page, { hasAcknowledgedPrivacy: true })
        await page.reload()
        await expect(page.getByRole("button", { name: "I understand" })).toHaveCount(0, { timeout: 10000 })
    })
})
