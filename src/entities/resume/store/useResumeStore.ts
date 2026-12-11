import { create } from "zustand"
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware"
import localforage from "@/shared/lib/localForage"
import { nanoid } from "nanoid"
import type {
    ResumeData,
    ResumeImportData,
    PersonalDetails,
    Configuration,
    TemplateConfig,
    RenderConfig,
    ItemSectionKey,
    SectionItemMap,
} from "@/entities/resume/types"
import { isActivePage } from "@/app/navigation"
import type { ActivePage } from "@/app/navigation"
import {
    MODERN_ALT_SECTION_ORDER_DEFAULT,
    MODERN_MAIN_SECTIONS_DEFAULT,
    MODERN_SIDEBAR_SECTIONS_DEFAULT,
    TEMPLATE_SECTION_ORDER_DEFAULT,
} from "@/entities/resume/constants/templateSections"
import { validateImportData } from "@/entities/resume/validation/import"
import { useInterfaceStore } from "@/shared/store/useInterfaceStore"

export type ResumeStore = ResumeData & {
    hasHydrated: boolean
    hasAcknowledgedPrivacy: boolean
    pollinationsApiKey: string
    hasUnmovedApiKey: boolean
    setHasHydrated: () => void
    setPrivacy: () => void
    updatePage: (value: ActivePage) => void
    updateDetails: <K extends keyof PersonalDetails>(field: K, value: PersonalDetails[K]) => void
    updateSkills: (value: string[]) => void
    updateConfig: <K extends keyof Configuration>(key: K, value: Configuration[K]) => void
    updateApiKey: (value: string) => void
    updateTemplate: <K extends keyof TemplateConfig, T extends keyof TemplateConfig[K]>(
        section: K,
        key: T,
        value: TemplateConfig[K][T]
    ) => void
    updateItemOrder: <K extends ItemSectionKey>(section: K, items: Array<SectionItemMap[K]>) => void
    updateItem: <K extends ItemSectionKey>(section: K, id: string, data: Partial<SectionItemMap[K]>) => void
    removeItem: <K extends ItemSectionKey>(section: K, id: string) => void
    addItem: <K extends ItemSectionKey>(
        section: K,
        data: Omit<SectionItemMap[K], "id"> & { id?: string }
    ) => void
    toggleRender: <K extends keyof RenderConfig>(key: K) => void
    setData: (data: ResumeImportData) => void
    resetData: () => void
}

type PersistedResumeState = ResumeImportData & {
    configuration: { pollinationsApiKey?: string }
    hasAcknowledgedPrivacy: boolean
}

const API_KEY_ENTRY = "pollinationsApiKey"

const INITIAL_STATE: ResumeData & Pick<ResumeStore, "hasHydrated" | "hasAcknowledgedPrivacy" | "pollinationsApiKey" | "hasUnmovedApiKey"> = {
    hasHydrated: false,
    hasAcknowledgedPrivacy: false,
    pollinationsApiKey: "",
    hasUnmovedApiKey: false,
    activePage: "",
    personalDetails: {
        fullName: "",
        jobTitle: "",
        defaultAddress: "",
        defaultEmail: "",
        defaultPhoneNumber: "",
        socialGithub: "",
        socialLinkedin: "",
        summary: "",
        profilePicture: "",
        knownLanguages: [],
    },
    education: [],
    references: [],
    softSkills: [],
    coreSkills: [],
    workExperiences: [],
    personalProjects: [],
    certificates: [],
    achievements: [],
    configuration: {
        template: "whitepaper",
        fontStyle: "Lora",
        fontSize: 12,
        pageSize: "A4",
    },
    enableInRender: {
        summary: true,
        workExperiences: false,
        personalProjects: false,
        certificates: false,
        education: false,
        coreSkills: false,
        references: false,
        softSkills: false,
        achievements: false,
        language: false,
    },
    template: {
        whitepaper: {
            blockSpace: 12,
            enablePicture: false,
            pictureSize: 100,
            bulletText: false,
            inlineInformation: true,
            sectionOrder: TEMPLATE_SECTION_ORDER_DEFAULT,
        },
        classic: {
            blockSpace: 12,
            bulletText: true,
            enablePicture: false,
            pictureSize: 100,
            inlineInformation: true,
            sectionOrder: TEMPLATE_SECTION_ORDER_DEFAULT,
        },
        modern: {
            blockSpace: 12,
            enablePicture: true,
            pictureSize: 88,
            bulletText: false,
            accentColor: "#1f4b99",
            sidebarSections: MODERN_SIDEBAR_SECTIONS_DEFAULT,
            mainSections: MODERN_MAIN_SECTIONS_DEFAULT,
        },
        "modern-alt": {
            blockSpace: 12,
            enablePicture: true,
            pictureSize: 92,
            bulletText: true,
            bannerColor: "#475569",
            sectionOrder: MODERN_ALT_SECTION_ORDER_DEFAULT,
        },
    },
}

type UnknownRecord = Record<string, unknown>

const isPlainObject = (value: unknown): value is UnknownRecord =>
    typeof value === "object" && value !== null && !Array.isArray(value)
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean"
const BACKUP_NAME = "resumeDataBackup"
const BACKUP_KEPT_NOTICE =
    "Saved data could not be loaded, so it was reset to defaults. A copy was kept in this browser: download it here."
const BACKUP_FAILED_NOTICE =
    "Saved data could not be loaded and no copy could be kept, so changes will not be saved until you reset. Download the saved data here."

const asObject = (value: unknown): UnknownRecord =>
    isPlainObject(value) ? value : {}

type HeldSaves = { kind: "held"; latest: (() => unknown) | null }
type SaveGate = { kind: "open" } | HeldSaves | { kind: "blocked" }

let lastLoadedRecord: string | null = null
let saveGate: SaveGate = { kind: "open" }

const resumeStorage: StateStorage = {
    getItem: async (name) => (lastLoadedRecord = await localforage.getItem<string>(name)),
    setItem: (name, value) => {
        if (saveGate.kind === "open") return localforage.setItem(name, value)
        if (saveGate.kind === "held") saveGate.latest = () => localforage.setItem(name, value)
    },
    removeItem: (name) => localforage.removeItem(name),
}

const keepUnreadableRecord = () => {
    const record = lastLoadedRecord
    const held: HeldSaves = { kind: "held", latest: null }
    saveGate = held
    const showNotice = (notice: string) => useInterfaceStore.getState().setHydrateNotice(notice, record)

    void localforage.setItem(BACKUP_NAME, record).then(
        () => {
            if (saveGate === held) {
                saveGate = { kind: "open" }
                held.latest?.()
            }
            showNotice(BACKUP_KEPT_NOTICE)
        },
        () => {
            if (saveGate === held) saveGate = { kind: "blocked" }
            showNotice(BACKUP_FAILED_NOTICE)
        }
    )
}

const loadApiKey = async (savedKeyRead: Promise<unknown>) => {
    const { pollinationsApiKey, hasUnmovedApiKey } = useResumeStore.getState()
    const savedKey = await savedKeyRead

    if (typeof savedKey === "string") {
        useResumeStore.setState({ pollinationsApiKey: savedKey, hasUnmovedApiKey: false })
    } else if (hasUnmovedApiKey) {
        const moved = await localforage.setItem(API_KEY_ENTRY, pollinationsApiKey).then(() => true, () => false)
        useResumeStore.setState({ hasUnmovedApiKey: !moved })
    }
}

export const useResumeStore = create<ResumeStore>()(
    persist(
        (set) => ({
            ...INITIAL_STATE,
            setHasHydrated: () => set({ hasHydrated: true }),
            setPrivacy: () => set({ hasAcknowledgedPrivacy: true }),
            updatePage: (value) => set({ activePage: value }),
            updateDetails: (field, value) => set(state => ({ personalDetails: { ...state.personalDetails, [field]: value, }, })),
            updateSkills: (value) => set({ softSkills: value }),
            updateConfig: (key, value) => set(state => ({ configuration: { ...state.configuration, [key]: value }, })),
            updateApiKey: (value) => {
                set({ pollinationsApiKey: value })
                void localforage.setItem(API_KEY_ENTRY, value)
            },
            updateTemplate: (section, key, value) => set(state => ({ template: { ...state.template, [section]: { ...state.template[section], [key]: value, } } })),
            updateItemOrder: (section, items) =>
                set(() => ({ [section]: items }) as Partial<ResumeStore>),
            updateItem: (section, id, data) => set(state => {
                const items = state[section] as Array<SectionItemMap[typeof section]>
                return { [section]: items.map(item => item.id === id ? { ...item, ...data } : item) } as Partial<ResumeStore>
            }),
            removeItem: (section, id) => set(state => {
                const items = state[section] as Array<SectionItemMap[typeof section]>
                return { [section]: items.filter(item => item.id !== id) } as Partial<ResumeStore>
            }),
            addItem: (section, data) => set(state => {
                const items = state[section] as Array<SectionItemMap[typeof section]>
                return { [section]: [...items, { id: nanoid(), ...data }] } as Partial<ResumeStore>
            }),
            toggleRender: (key) => set(state => ({ enableInRender: { ...state.enableInRender, [key]: !state.enableInRender[key] }, })),
            setData: (data) => set(() => data as Partial<ResumeStore>),
            resetData: () => {
                saveGate = { kind: "open" }
                void localforage.removeItem(BACKUP_NAME)
                useInterfaceStore.getState().setHydrateNotice(null)
                set(() => ({ ...INITIAL_STATE, activePage: "data", hasHydrated: true, hasAcknowledgedPrivacy: true, }))
                void localforage.removeItem(API_KEY_ENTRY)
            },
        }),
        {
            name: "resumeData",
            storage: createJSONStorage(() => resumeStorage),
            partialize: (state): PersistedResumeState => ({
                activePage: state.activePage,
                personalDetails: state.personalDetails,
                education: state.education,
                references: state.references,
                softSkills: state.softSkills,
                coreSkills: state.coreSkills,
                workExperiences: state.workExperiences,
                personalProjects: state.personalProjects,
                certificates: state.certificates,
                achievements: state.achievements,
                configuration: state.hasUnmovedApiKey
                    ? { ...state.configuration, pollinationsApiKey: state.pollinationsApiKey }
                    : state.configuration,
                enableInRender: state.enableInRender,
                template: state.template,
                hasAcknowledgedPrivacy: state.hasAcknowledgedPrivacy,
            }),
            merge: (persistedState, currentState) => {
                const state = persistedState as Partial<ResumeStore> | null
                if (!isPlainObject(state)) return currentState

                try {
                    const configuration = asObject(state.configuration)
                    const enableInRender = asObject(state.enableInRender)
                    const template = asObject(state.template)
                    const whitepaperTemplate = asObject(template.whitepaper)
                    const classicTemplate = asObject(template.classic)
                    const modernTemplate = asObject(template.modern)
                    const modernAltTemplate = asObject(template["modern-alt"])

                    const sanitizedData = validateImportData({
                        personalDetails: state.personalDetails ?? currentState.personalDetails,
                        education: state.education ?? currentState.education,
                        references: state.references ?? currentState.references,
                        softSkills: state.softSkills ?? currentState.softSkills,
                        coreSkills: state.coreSkills ?? currentState.coreSkills,
                        workExperiences: state.workExperiences ?? currentState.workExperiences,
                        personalProjects: state.personalProjects ?? currentState.personalProjects,
                        certificates: state.certificates ?? currentState.certificates,
                        achievements: state.achievements ?? currentState.achievements,
                        configuration: {
                            ...currentState.configuration,
                            ...configuration,
                        },
                        enableInRender: {
                            ...currentState.enableInRender,
                            ...enableInRender,
                        },
                        template: {
                            ...currentState.template,
                            ...template,
                            whitepaper: {
                                ...currentState.template.whitepaper,
                                ...whitepaperTemplate,
                            },
                            classic: {
                                ...currentState.template.classic,
                                ...classicTemplate,
                            },
                            modern: {
                                ...currentState.template.modern,
                                ...modernTemplate,
                            },
                            "modern-alt": {
                                ...currentState.template["modern-alt"],
                                ...modernAltTemplate,
                            },
                        },
                        ...(state.activePage !== undefined ? { activePage: state.activePage } : {}),
                    })

                    if (!sanitizedData) {
                        keepUnreadableRecord()
                        return currentState
                    }

                    const nextActivePage =
                        typeof state.activePage === "string" && isActivePage(state.activePage)
                            ? state.activePage
                            : currentState.activePage

                    const legacyApiKey = typeof configuration.pollinationsApiKey === "string" ? configuration.pollinationsApiKey : ""

                    return {
                        ...currentState,
                        ...sanitizedData,
                        pollinationsApiKey: legacyApiKey,
                        hasUnmovedApiKey: legacyApiKey !== "",
                        activePage: nextActivePage,
                        hasAcknowledgedPrivacy: isBoolean(state.hasAcknowledgedPrivacy)
                            ? state.hasAcknowledgedPrivacy
                            : currentState.hasAcknowledgedPrivacy,
                    }
                } catch {
                    keepUnreadableRecord()
                    return currentState
                }
            },
            onRehydrateStorage: () => {
                const savedKeyRead = localforage.getItem<unknown>(API_KEY_ENTRY).catch(() => null)
                return (state) => {
                    if (state) void loadApiKey(savedKeyRead).then(state.setHasHydrated)
                }
            },
        }
    )
)
