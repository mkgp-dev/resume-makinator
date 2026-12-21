import { expect } from "@playwright/test"
import { fileURLToPath } from "url"
import path from "path"
import { expectSaved } from "./savedResume"
import { test } from "./strictStyles"

const profilePicturePath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "fixtures",
    "profile-transparent.png",
)

test.describe("resume editor", () => {
    test("languages, summary and profile picture persist after reload", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Add a language" }).click()
        const languages = page.getByRole("combobox", { name: "Languages" })
        for (const language of ["english", "ENGLISH", "Klingon"]) {
            await languages.fill(language)
            await languages.press("Enter")
        }
        await page.getByRole("textbox", { name: "Summary" }).fill("Wrote the first program.")
        const fileChooser = page.waitForEvent("filechooser")
        await page.getByLabel("Profile picture", { exact: true }).click()
        await (await fileChooser).setFiles(profilePicturePath)

        await expectSaved(page, {
            personalDetails: {
                knownLanguages: ["English", "Klingon"],
                summary: "Wrote the first program.",
                profilePicture: expect.stringMatching(/^data:image\/png;base64,/),
            },
        })
        await page.reload()

        for (const language of ["English", "Klingon"]) {
            await expect(page.getByText(language, { exact: true }).filter({ visible: true })).toHaveCount(1)
        }
        await expect(page.getByRole("textbox", { name: "Summary" })).toHaveValue("Wrote the first program.")
        await expect(page.getByText("You have uploaded your profile picture")).toBeVisible()
    })

    test("about form values persist after reload", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("textbox", { name: "Position (Optional)" }).fill("Analyst")

        await expectSaved(page, { personalDetails: { fullName: "Ada Lovelace", jobTitle: "Analyst" } })
        await page.reload()

        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Ada Lovelace")
        await expect(page.getByRole("textbox", { name: "Position (Optional)" })).toHaveValue("Analyst")
        await expect(page.getByRole("button", { name: "I understand" })).toHaveCount(0)
    })

    test("contact info values persist after reload", async ({ page }) => {
        const fields = [
            {
                label: "Address",
                key: "defaultAddress",
                placeholder: "Street, State, City, Zipcode, Country",
                value: "12 Analytical Row, London",
            },
            { label: "Email", key: "defaultEmail", placeholder: "mkgpdev@gmail.com", value: "ada@example.com" },
            { label: "Phone number", key: "defaultPhoneNumber", placeholder: "639123456789", value: "441234567890" },
            { label: "Github (Optional)", key: "socialGithub", placeholder: "mkgp-dev", value: "ada-l" },
            { label: "Linkedin (Optional)", key: "socialLinkedin", placeholder: "mkgp-dev", value: "ada-lovelace" },
        ]
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("button", { name: "Contact Info" }).click()

        for (const { label, placeholder, value } of fields) {
            const field = page.getByLabel(label, { exact: true })
            await expect(field).toHaveAttribute("placeholder", placeholder)
            await field.fill(value)
        }

        await expectSaved(page, {
            personalDetails: Object.fromEntries(fields.map(({ key, value }) => [key, value])),
        })
        await page.reload()

        for (const { label, value } of fields) {
            await expect(page.getByLabel(label, { exact: true })).toHaveValue(value)
        }
    })

    test("languages are added by click, by comma and by top match, and removed one at a time", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        const add = page.getByRole("button", { name: "Add a language" })
        const search = page.getByRole("combobox", { name: "Languages" })
        await add.click()
        await expect(search).toBeFocused()
        await page.keyboard.press("Enter")
        await page.getByRole("option", { name: "Tagalog" }).click()
        await search.fill("Klingon, french,")
        await page.keyboard.type("germ")
        await page.keyboard.press("Enter")
        await expectSaved(page, {
            personalDetails: { knownLanguages: ["Tagalog", "Klingon", "French", "German"] },
        })

        await page.keyboard.press("Escape")
        await expect(search).toHaveCount(0)
        await expect(add).toBeFocused()
        await add.press("Enter")
        await expect(search).toBeFocused()
        await page.getByRole("textbox", { name: "Summary" }).focus()
        await expect(search).toHaveCount(0)

        await page.getByRole("button", { name: "Remove Klingon" }).click()
        await expect(add).toBeFocused()
        await expectSaved(page, { personalDetails: { knownLanguages: ["Tagalog", "French", "German"] } })
    })
})
