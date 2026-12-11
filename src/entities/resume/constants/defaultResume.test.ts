import { describe, expect, it } from "vitest"
import { DEFAULT_RESUME } from "@/entities/resume/constants/defaultResume"
import { createResumeImportData } from "@/entities/resume/lib/importExport"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import { validateImportData } from "@/entities/resume/validation/import"
import fixture from "../../../../test/fixtures/resume-import-valid.json"

const SECTION_ORDER = [
    "summary",
    "coreSkills",
    "workExperiences",
    "personalProjects",
    "certificates",
    "achievements",
    "softSkills",
    "education",
    "knownLanguages",
    "references",
]

const TODAYS_DEFAULTS = {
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
    configuration: { template: "whitepaper", fontStyle: "Lora", fontSize: 12, pageSize: "A4" },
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
            sectionOrder: SECTION_ORDER,
        },
        classic: {
            blockSpace: 12,
            bulletText: true,
            enablePicture: false,
            pictureSize: 100,
            inlineInformation: true,
            sectionOrder: SECTION_ORDER,
        },
        modern: {
            blockSpace: 12,
            enablePicture: true,
            pictureSize: 88,
            bulletText: false,
            accentColor: "#1f4b99",
            sidebarSections: ["summary", "knownLanguages", "softSkills", "achievements", "references"],
            mainSections: ["coreSkills", "workExperiences", "personalProjects", "certificates", "education"],
        },
        "modern-alt": {
            blockSpace: 12,
            enablePicture: true,
            pictureSize: 92,
            bulletText: true,
            bannerColor: "#475569",
            sectionOrder: [
                "summary",
                "workExperiences",
                "education",
                "coreSkills",
                "softSkills",
                "knownLanguages",
                "achievements",
                "references",
                "certificates",
                "personalProjects",
            ],
        },
    },
}

describe("the default resume", () => {
    it("holds today's values", () => {
        expect(DEFAULT_RESUME).toEqual(TODAYS_DEFAULTS)
    })

    it("is the store's initial state", () => {
        expect(createResumeImportData(useResumeStore.getState())).toEqual(TODAYS_DEFAULTS)
    })

    it("fills the validator's fallbacks", () => {
        const result = validateImportData({
            ...fixture,
            configuration: { ...fixture.configuration, template: "unknown" },
            enableInRender: {},
            template: null,
        })

        expect(result?.configuration.template).toBe(TODAYS_DEFAULTS.configuration.template)
        expect(result?.enableInRender).toEqual(TODAYS_DEFAULTS.enableInRender)
        expect(result?.template).toEqual(TODAYS_DEFAULTS.template)
    })
})
