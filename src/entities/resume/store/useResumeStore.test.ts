import { beforeEach, describe, expect, it, vi } from "vitest"
import localforage from "@/shared/lib/localForage"
import { createResumeImportData } from "@/entities/resume/lib/importExport"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import { validateImportData } from "@/entities/resume/validation/import"
import { useInterfaceStore } from "@/shared/store/useInterfaceStore"
import type { ItemSectionKey, SectionItemMap, TemplateSectionKey } from "@/entities/resume/types"
import { TEMPLATE_SECTION_ORDER_DEFAULT } from "@/entities/resume/constants/templateSections"
import { sendChatAssistantRequest } from "@/features/chat-assistant/api/sendChatAssistantRequest"
import fixture from "../../../../test/fixtures/resume-import-valid.json"

const initialState = useResumeStore.getState()

const savedRecord = (state: unknown) => JSON.stringify({ state, version: 0 })

const loadFrom = async (record: string | null, savedApiKey: string | null = null) => {
    vi.mocked(localforage.getItem).mockImplementation(async (name) => (name === "resumeData" ? record : savedApiKey))
    await useResumeStore.persist.rehydrate()
    await vi.waitFor(() => expect(useResumeStore.getState().hasHydrated).toBe(true))
}

const KEY = "sk_" + "A".repeat(32)
const FILE_KEY = "sk_" + "B".repeat(32)

const withApiKey = (key: string) => ({
    ...fixture,
    configuration: { ...fixture.configuration, pollinationsApiKey: key },
})

const sentAuthorization = async () => {
    const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response(JSON.stringify({ action: "chat_reply", reply: "ok" }), { status: 200 }))
    await sendChatAssistantRequest({ service: "resume", mode: "chat", model: "gemini", message: "Hi" })
    return new Headers(fetchSpy.mock.calls[0][1]?.headers).get("Authorization")
}

const lastSaved = () => {
    const calls = vi.mocked(localforage.setItem).mock.calls
    const [name, value] = calls[calls.length - 1]
    return { name, record: JSON.parse(value as string) }
}

const lastSavedResume = () => {
    const calls = vi.mocked(localforage.setItem).mock.calls.filter(([name]) => name === "resumeData")
    return JSON.parse(calls[calls.length - 1][1] as string)
}

const resumeData = () => createResumeImportData(useResumeStore.getState())

type SectionCase = {
    [K in ItemSectionKey]: {
        section: K
        empty: Omit<SectionItemMap[K], "id">
        patch: Partial<SectionItemMap[K]>
    }
}[ItemSectionKey]

beforeEach(() => {
    useResumeStore.setState({ ...initialState, hasHydrated: false }, true)
    useInterfaceStore.getState().setHydrateNotice(null)
    vi.clearAllMocks()
    vi.mocked(localforage.getItem).mockImplementation(async () => null)
})

describe("useResumeStore", () => {
    describe("load", () => {
        it("reads the resumeData entry", async () => {
            await loadFrom(null)

            expect(localforage.getItem).toHaveBeenCalledWith("resumeData")
        })

        it("keeps the defaults when nothing is saved", async () => {
            await loadFrom(null)

            expect(resumeData()).toEqual(createResumeImportData(initialState))
            expect(useResumeStore.getState().hasHydrated).toBe(true)
        })

        it("loads a saved record through the import validator", async () => {
            await loadFrom(savedRecord({ ...fixture, hasAcknowledgedPrivacy: true }))

            expect(resumeData()).toEqual({ ...validateImportData(fixture), activePage: fixture.activePage })
            expect(useResumeStore.getState().hasAcknowledgedPrivacy).toBe(true)
            expect(useInterfaceStore.getState().hydrateNotice).toBeNull()
        })

        it("loads a saved record with no schemaVersion and one with schemaVersion 4 the same way", async () => {
            await loadFrom(savedRecord(fixture))
            const withoutVersion = resumeData()

            await loadFrom(savedRecord({ ...fixture, schemaVersion: 4 }))

            expect(withoutVersion).toEqual({ ...validateImportData(fixture), activePage: fixture.activePage })
            expect(resumeData()).toEqual(withoutVersion)
            expect(useInterfaceStore.getState().hydrateNotice).toBeNull()
        })

        it("fills keys missing from a saved record with the defaults", async () => {
            const { template: _template, ...withoutTemplate } = fixture
            await loadFrom(savedRecord(withoutTemplate))

            expect(useResumeStore.getState().template).toEqual(initialState.template)
            expect(useResumeStore.getState().personalDetails).toEqual(fixture.personalDetails)
        })

        it("keeps the defaults and shows a notice when the saved record fails validation", async () => {
            await loadFrom(savedRecord({ ...fixture, personalDetails: "not an object" }))

            expect(resumeData()).toEqual(createResumeImportData(initialState))
            expect(useInterfaceStore.getState().hydrateNotice).toMatch(/could not be loaded/)
        })

        it("keeps a saved API key", async () => {
            await loadFrom(savedRecord(fixture), KEY)

            expect(localforage.getItem).toHaveBeenCalledWith("pollinationsApiKey")
            expect(useResumeStore.getState().pollinationsApiKey).toBe(KEY)
        })
    })

    describe("unreadable saved record", () => {
        const unreadable = savedRecord({ ...fixture, personalDetails: "not an object" })
        const savedKeys = () => vi.mocked(localforage.setItem).mock.calls.map(([name]) => name)
        const settle = () => new Promise((resolve) => setTimeout(resolve))

        it("copies the record as it was saved to resumeDataBackup and says so", async () => {
            await loadFrom(unreadable)
            await settle()

            expect(localforage.setItem).toHaveBeenCalledWith("resumeDataBackup", unreadable)
            expect(useInterfaceStore.getState().hydrateNotice).toMatch(/a copy was kept/i)
            expect(useInterfaceStore.getState().unreadableRecord).toBe(unreadable)
        })

        it("copies a record with schemaVersion 5 to resumeDataBackup and keeps the defaults", async () => {
            const future = savedRecord({ ...fixture, schemaVersion: 5 })
            await loadFrom(future)
            await settle()

            expect(localforage.setItem).toHaveBeenCalledWith("resumeDataBackup", future)
            expect(resumeData()).toEqual(createResumeImportData(initialState))
            expect(useInterfaceStore.getState().unreadableRecord).toBe(future)
        })

        it("holds a save issued during the backup write until the copy is stored", async () => {
            let finishBackup = () => {}
            vi.mocked(localforage.setItem).mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        finishBackup = () => resolve(undefined)
                    }),
            )
            await loadFrom(unreadable)

            useResumeStore.getState().updateDetails("fullName", "Ada Lovelace")
            await settle()
            expect(savedKeys()).toEqual(["resumeDataBackup"])

            finishBackup()
            await settle()
            expect(savedKeys()[0]).toBe("resumeDataBackup")
            expect(new Set(savedKeys().slice(1))).toEqual(new Set(["resumeData"]))
            expect(lastSaved().record.state.personalDetails.fullName).toBe("Ada Lovelace")
        })

        it("leaves resumeData as it was when the backup write fails, until reset", async () => {
            vi.mocked(localforage.setItem).mockRejectedValueOnce(new Error("QuotaExceededError"))
            await loadFrom(unreadable)

            useResumeStore.getState().updateDetails("fullName", "Ada Lovelace")
            await settle()

            expect(savedKeys()).toEqual(["resumeDataBackup"])
            expect(useInterfaceStore.getState().hydrateNotice).toMatch(/no copy could be kept/i)
            expect(useInterfaceStore.getState().unreadableRecord).toBe(unreadable)

            useResumeStore.getState().resetData()
            await settle()

            expect(lastSaved().name).toBe("resumeData")
            expect(lastSaved().record.state.personalDetails.fullName).toBe("")
        })

        it("removes the copy on reset", async () => {
            await loadFrom(unreadable)
            await settle()

            useResumeStore.getState().resetData()
            await settle()

            expect(localforage.removeItem).toHaveBeenCalledWith("resumeDataBackup")
            expect(useInterfaceStore.getState().hydrateNotice).toBeNull()
            expect(useInterfaceStore.getState().unreadableRecord).toBeNull()
        })
    })

    describe("save", () => {
        it("writes the resume data and the privacy flag to resumeData on every change", () => {
            useResumeStore.getState().updateDetails("fullName", "Ada Lovelace")

            const { name, record } = lastSaved()
            expect(name).toBe("resumeData")
            expect(record.version).toBe(0)
            expect(record.state.schemaVersion).toBe(4)
            expect(record.state.personalDetails.fullName).toBe("Ada Lovelace")
            expect(Object.keys(record.state).sort()).toEqual([
                "achievements",
                "activePage",
                "certificates",
                "configuration",
                "coreSkills",
                "education",
                "enableInRender",
                "hasAcknowledgedPrivacy",
                "personalDetails",
                "personalProjects",
                "references",
                "schemaVersion",
                "softSkills",
                "template",
                "workExperiences",
            ])
        })

        it("writes imported data as it was set", () => {
            const data = validateImportData(fixture)
            if (!data) throw new Error("fixture no longer validates")

            useResumeStore.getState().setData(data)

            expect(lastSaved().record.state).toMatchObject(data)
        })
    })

    describe("reset", () => {
        it("puts back today's defaults, opens the Data page and saves that", async () => {
            await loadFrom(savedRecord({ ...fixture, hasAcknowledgedPrivacy: false }))

            useResumeStore.getState().resetData()

            const state = useResumeStore.getState()
            expect(resumeData()).toEqual({ ...createResumeImportData(initialState), activePage: "data" })
            expect(resumeData()).toMatchSnapshot()
            expect(state.hasHydrated).toBe(true)
            expect(state.hasAcknowledgedPrivacy).toBe(true)
            expect(lastSaved().record.state).toEqual({
                ...resumeData(),
                schemaVersion: 4,
                hasAcknowledgedPrivacy: true,
            })
        })
    })

    describe.each<SectionCase>([
        {
            section: "education",
            empty: { schoolName: "", courseDegree: "", startYear: "", endYear: "", currentEnrolled: false },
            patch: { schoolName: "MIT" },
        },
        {
            section: "references",
            empty: { fullName: "", jobTitle: "", companyName: "", defaultPhoneNumber: "", defaultEmail: "" },
            patch: { fullName: "Grace Hopper" },
        },
        {
            section: "coreSkills",
            empty: { devLanguage: "", devFramework: [] },
            patch: { devLanguage: "TypeScript", devFramework: ["React"] },
        },
        {
            section: "workExperiences",
            empty: {
                companyName: "",
                jobTitle: "",
                briefSummary: "",
                startYear: "",
                endYear: "",
                currentlyHired: false,
                bulletType: false,
                bulletSummary: [],
            },
            patch: { jobTitle: "Engineer", bulletSummary: ["Shipped"] },
        },
        {
            section: "personalProjects",
            empty: {
                projectName: "",
                projectSubtitle: "",
                preview: "",
                briefSummary: "",
                bulletType: false,
                bulletSummary: [],
            },
            patch: { projectName: "Makinator" },
        },
        {
            section: "certificates",
            empty: { certificateName: "", certificateIssuer: "", yearIssued: "", certificateDescription: "" },
            patch: { certificateName: "CS50x" },
        },
        {
            section: "achievements",
            empty: { achievementName: "", achievementIssuer: "", yearIssued: "", achievementDescription: "" },
            patch: { achievementName: "Dean's list" },
        },
    ])("$section entries", ({ section, empty, patch }) => {
        const entries = () => useResumeStore.getState()[section]

        it("addItem appends an empty entry, returns its id and saves it", () => {
            const first = useResumeStore.getState().addItem(section)
            const second = useResumeStore.getState().addItem(section)

            expect(first).not.toBe(second)
            expect(entries()).toEqual([
                { ...empty, id: first },
                { ...empty, id: second },
            ])
            expect(lastSavedResume().state[section]).toEqual(entries())
        })

        it("updateItem changes only the entry with that id", () => {
            const first = useResumeStore.getState().addItem(section)
            const second = useResumeStore.getState().addItem(section)

            useResumeStore.getState().updateItem(section, second, patch)

            expect(entries()).toEqual([
                { ...empty, id: first },
                { ...empty, ...patch, id: second },
            ])
        })

        it("removeItem drops only the entry with that id", () => {
            const first = useResumeStore.getState().addItem(section)
            const second = useResumeStore.getState().addItem(section)

            useResumeStore.getState().removeItem(section, first)

            expect(entries()).toEqual([{ ...empty, id: second }])
        })

        it("updateItemOrder stores the entries in the order given", () => {
            const first = useResumeStore.getState().addItem(section)
            const second = useResumeStore.getState().addItem(section)
            const [a, b] = entries()

            useResumeStore.getState().updateItemOrder(section, [b, a])

            expect(entries().map((entry) => entry.id)).toEqual([second, first])
        })
    })

    describe("modern section zones", () => {
        it("saves a section moved from the sidebar to the main column", () => {
            const sidebar: TemplateSectionKey[] = ["summary", "knownLanguages", "softSkills", "references"]
            const main: TemplateSectionKey[] = [
                "achievements",
                "coreSkills",
                "workExperiences",
                "personalProjects",
                "certificates",
                "education",
            ]

            useResumeStore.getState().updateModernSections({ sidebar, main })

            expect(useResumeStore.getState().template.modern).toMatchObject({
                sidebarSections: sidebar,
                mainSections: main,
            })
            expect(lastSavedResume().state.template.modern).toMatchObject({
                sidebarSections: sidebar,
                mainSections: main,
            })
        })

        it("keeps a section listed in both zones in the sidebar only and adds the sections left out", () => {
            useResumeStore.getState().updateModernSections({
                sidebar: ["summary", "education"],
                main: ["education", "coreSkills"],
            })

            const { sidebarSections, mainSections } = useResumeStore.getState().template.modern
            expect(sidebarSections.slice(0, 2)).toEqual(["summary", "education"])
            expect(mainSections[0]).toBe("coreSkills")
            expect(mainSections).not.toContain("education")
            expect([...sidebarSections, ...mainSections].sort()).toEqual([...TEMPLATE_SECTION_ORDER_DEFAULT].sort())
        })
    })

    describe("the Pollinations API key", () => {
        it("is left out of the exported data", async () => {
            await loadFrom(savedRecord(withApiKey(KEY)))

            expect(JSON.stringify(resumeData())).not.toContain("pollinationsApiKey")
            expect(await sentAuthorization()).toBe(`Bearer ${KEY}`)
        })

        it("is saved to its own entry, not to resumeData, when typed in Configuration", () => {
            useResumeStore.getState().updateApiKey(KEY)

            expect(localforage.setItem).toHaveBeenCalledWith("pollinationsApiKey", KEY)
            expect(JSON.stringify(lastSavedResume())).not.toContain(KEY)
            expect(JSON.stringify(resumeData())).not.toContain(KEY)
        })

        it("is not set by importing a file that carries one", async () => {
            await loadFrom(savedRecord(withApiKey(KEY)))
            const data = validateImportData(withApiKey(FILE_KEY))
            if (!data) throw new Error("a file with a key no longer validates")

            useResumeStore.getState().setData(data)

            expect(JSON.stringify(data)).not.toContain(FILE_KEY)
            expect(JSON.stringify(lastSaved().record)).not.toContain(FILE_KEY)
            expect(await sentAuthorization()).toBe(`Bearer ${KEY}`)
        })

        it("moves from resumeData to its own entry on load", async () => {
            await loadFrom(savedRecord(withApiKey(KEY)))

            expect(localforage.setItem).toHaveBeenCalledWith("pollinationsApiKey", KEY)
            const { name, record } = lastSaved()
            expect(name).toBe("resumeData")
            expect(record.state.configuration).not.toHaveProperty("pollinationsApiKey")
            expect(await sentAuthorization()).toBe(`Bearer ${KEY}`)
        })

        it("stays in resumeData when the move fails", async () => {
            vi.mocked(localforage.setItem).mockRejectedValueOnce(new Error("QuotaExceededError"))

            await loadFrom(savedRecord(withApiKey(KEY)))
            useResumeStore.getState().updateDetails("fullName", "Ada Lovelace")

            expect(localforage.setItem).toHaveBeenNthCalledWith(1, "pollinationsApiKey", KEY)
            expect(lastSavedResume().state.configuration.pollinationsApiKey).toBe(KEY)
            expect(await sentAuthorization()).toBe(`Bearer ${KEY}`)
        })

        it("does not block loading when its entry cannot be read", async () => {
            vi.mocked(localforage.getItem).mockImplementation(async (name) => {
                if (name === "pollinationsApiKey") throw new Error("read failed")
                return savedRecord(withApiKey(KEY))
            })

            await useResumeStore.persist.rehydrate()

            await vi.waitFor(() => expect(useResumeStore.getState().hasHydrated).toBe(true))
            expect(await sentAuthorization()).toBe(`Bearer ${KEY}`)
        })

        it("is cleared by Reset", async () => {
            await loadFrom(savedRecord(withApiKey(KEY)))

            useResumeStore.getState().resetData()

            expect(localforage.removeItem).toHaveBeenCalledWith("pollinationsApiKey")
            expect(JSON.stringify(lastSaved().record)).not.toContain(KEY)
            expect(await sentAuthorization()).toBeNull()
        })
    })
})
