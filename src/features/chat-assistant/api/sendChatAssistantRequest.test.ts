import { beforeEach, describe, expect, it, vi } from "vitest"
import localforage from "@/shared/lib/localForage"
import { createResumeImportData } from "@/entities/resume/lib/importExport"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import { validateImportData } from "@/entities/resume/validation/import"
import { useInterfaceStore } from "@/shared/store/useInterfaceStore"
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

beforeEach(() => {
    useResumeStore.setState({ ...initialState, hasHydrated: false }, true)
    useInterfaceStore.getState().setHydrateNotice(null)
    vi.clearAllMocks()
    vi.mocked(localforage.getItem).mockImplementation(async () => null)
})

describe("useResumeStore", () => {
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
