import { describe, expect, it } from "vitest"
import { REQUIRED_DATA_KEYS } from "@/entities/resume/constants/sectionKeys"
import {
    MODERN_ALT_SECTION_ORDER_DEFAULT,
    TEMPLATE_SECTION_ORDER_DEFAULT,
} from "@/entities/resume/constants/templateSections"
import { validateImportData } from "@/entities/resume/validation/import"
import type { ResumeImportData } from "@/entities/resume/types"

type FixtureFile = Record<string, unknown> & { configuration: Record<string, unknown> }

const fixtures = Object.entries(
    import.meta.glob<FixtureFile>("/test/fixtures/*.json", { eager: true, import: "default" }),
)

const withApiKey = (fixture: FixtureFile, key: unknown): FixtureFile => ({
    ...fixture,
    configuration: { ...fixture.configuration, pollinationsApiKey: key },
})

describe("validateImportData", () => {
    it("finds the fixture files", () => {
        expect(fixtures.length).toBeGreaterThanOrEqual(4)
    })

    describe.each(fixtures)("%s", (_path, fixture) => {
        it("accepts the file and returns the same sanitized data as today", () => {
            const result = validateImportData(fixture)

            expect(result).not.toBeNull()
            expect(result?.configuration.template).toBe(fixture.configuration.template)
            expect(result).toMatchSnapshot()
        })

        it.each(REQUIRED_DATA_KEYS)("rejects the file without %s", (key) => {
            const { [key]: _removed, ...rest } = fixture

            expect(validateImportData(rest)).toBeNull()
        })

        it("accepts the file with any activePage and leaves it out", () => {
            const result = validateImportData({ ...fixture, activePage: "nowhere" })

            expect(result).toEqual(validateImportData(fixture))
            expect(result).not.toHaveProperty("activePage")
        })

        it("rejects the file with a fontSize of zero", () => {
            expect(
                validateImportData({
                    ...fixture,
                    configuration: { ...fixture.configuration, fontSize: 0 },
                }),
            ).toBeNull()
        })
    })

    describe("a file that carries an API key", () => {
        const [, fixture] = fixtures[0]

        it("accepts the file and drops the key", () => {
            const key = "sk-test-0123456789abcdef" // pragma: allowlist secret
            const result = validateImportData(withApiKey(fixture, key))

            expect(result).not.toBeNull()
            expect(result?.configuration).not.toHaveProperty("pollinationsApiKey")
        })

        it("rejects the file when the key is not a string", () => {
            expect(validateImportData(withApiKey(fixture, 12345))).toBeNull()
        })
    })

    describe("a file with unexpected values", () => {
        const [, fixture] = fixtures.find(([path]) => path.endsWith("modern-alt.json"))!
        const valid = validateImportData(fixture)!
        const edit = (change: (data: ResumeImportData) => void) => {
            const data = structuredClone(valid)
            change(data)
            return data
        }

        it("returns only known keys", () => {
            const data = edit((data) => {
                const extra = { extra: 1 }
                for (const target of [
                    data,
                    data.personalDetails,
                    data.education[0],
                    data.references[0],
                    data.coreSkills[0],
                    data.workExperiences[0],
                    data.achievements[0],
                    data.configuration,
                    data.enableInRender,
                    data.template,
                    data.template.modern,
                    data.template["modern-alt"],
                ])
                    Object.assign(target, extra)
            })

            expect(JSON.stringify(validateImportData(data))).not.toContain("extra")
        })

        it("falls back to each template's own section order", () => {
            const data = edit((data) => {
                Object.assign(data.template["modern-alt"], { sectionOrder: "nope" })
                Object.assign(data.template.classic, { sectionOrder: ["summary", "bogus"] })
            })

            const result = validateImportData(data)
            expect(result?.template["modern-alt"].sectionOrder).toEqual(MODERN_ALT_SECTION_ORDER_DEFAULT)
            expect(result?.template.classic.sectionOrder).toEqual(TEMPLATE_SECTION_ORDER_DEFAULT)
        })

        it("keeps a section listed in both modern zones in the sidebar only", () => {
            const data = edit((data) => {
                data.template.modern.sidebarSections = ["summary", "education"]
                data.template.modern.mainSections = ["education", "coreSkills"]
            })

            const result = validateImportData(data)
            expect(result?.template.modern.sidebarSections.filter((key) => key === "education")).toEqual(["education"])
            expect(result?.template.modern.mainSections).not.toContain("education")
        })

        it("never counts prototype names as sections", () => {
            const data = edit((data) => {
                Object.assign(data.template.modern, {
                    sidebarSections: ["constructor", "summary"],
                    mainSections: ["toString", "coreSkills"],
                })
                Object.assign(data.template.whitepaper, {
                    sectionOrder: ["constructor", ...TEMPLATE_SECTION_ORDER_DEFAULT],
                })
            })

            const text = JSON.stringify(validateImportData(data))
            expect(text).not.toContain("constructor")
            expect(text).not.toContain("toString")
        })

        it.each([
            ["Comic Sans", "A3", "Lora", "A4"],
            ["Montserrat", "Letter", "Montserrat", "LETTER"],
        ])("reads fontStyle %s and pageSize %s as %s and %s", (fontStyle, pageSize, expectedFont, expectedPage) => {
            const data = edit((data) => {
                Object.assign(data.configuration, { fontStyle, pageSize })
            })

            const result = validateImportData(data)
            expect(result?.configuration.fontStyle).toBe(expectedFont)
            expect(result?.configuration.pageSize).toBe(expectedPage)
        })
    })

    it.each([[null], [undefined], ["resume"], [42], [[]]])("rejects %j", (value) => {
        expect(validateImportData(value)).toBeNull()
    })
})
