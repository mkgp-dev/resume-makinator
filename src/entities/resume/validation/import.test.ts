import { describe, expect, it } from "vitest"
import { REQUIRED_DATA_KEYS } from "@/entities/resume/constants/sectionKeys"
import { validateImportData } from "@/entities/resume/validation/import"

type FixtureFile = Record<string, unknown> & { configuration: Record<string, unknown> }

const fixtures = Object.entries(
    import.meta.glob<FixtureFile>("/test/fixtures/*.json", { eager: true, import: "default" })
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

        it("rejects the file with an unknown activePage", () => {
            expect(validateImportData({ ...fixture, activePage: "nowhere" })).toBeNull()
        })

        it("rejects the file with a fontSize of zero", () => {
            expect(validateImportData({
                ...fixture,
                configuration: { ...fixture.configuration, fontSize: 0 },
            })).toBeNull()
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

    it.each([[null], [undefined], ["resume"], [42], [[]]])("rejects %j", (value) => {
        expect(validateImportData(value)).toBeNull()
    })
})
