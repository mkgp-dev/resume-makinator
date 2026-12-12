import { REQUIRED_DATA_KEYS, RENDER_SECTION_KEYS } from "@/entities/resume/constants/sectionKeys"
import { TEMPLATE_SECTION_ORDER_DEFAULT } from "@/entities/resume/constants/templateSections"
import { DEFAULT_RESUME } from "@/entities/resume/constants/defaultResume"
import { normalizeModernSectionZones } from "@/entities/resume/lib/templateSections"
import { TEMPLATE_OPTIONS, isTemplateId } from "@/entities/resume/validation/template"
import type {
    AchievementItem,
    CertificateItem,
    ModernAltTemplateConfig,
    ModernTemplateConfig,
    Configuration,
    CoreSkillItem,
    EducationItem,
    FontStyle,
    PageSize,
    PersonalDetails,
    ProjectItem,
    ReferenceItem,
    RenderConfig,
    ResumeImportData,
    SharedTemplateConfig,
    TemplateConfig,
    TemplateId,
    TemplateSectionKey,
    WorkExperienceItem,
} from "@/entities/resume/types"
import { isActivePage } from "@/shared/lib/navigation"

type UnknownRecord = Record<string, unknown>
type ReportReplaced = (setting: string) => void

export const MAX_IMPORT_SIZE_BYTES = 5 * 1024 * 1024
export const MAX_PROFILE_PICTURE_CHARS = 3 * 1024 * 1024

export const isJsonFile = (file: File) =>
    file.type === "application/json" || file.type === "text/json" || file.name.toLowerCase().endsWith(".json")

const isPlainObject = (value: unknown): value is UnknownRecord =>
    typeof value === "object" && value !== null && !Array.isArray(value)
const hasOwn = (value: UnknownRecord, key: string) => Object.prototype.hasOwnProperty.call(value, key)
const isString = (value: unknown): value is string => typeof value === "string"
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean"
const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every(isString)
const hasKeys = (value: UnknownRecord, keys: string[]) => keys.every((key) => hasOwn(value, key))
const isProfilePicture = (value: unknown): value is string =>
    isString(value) && value.length <= MAX_PROFILE_PICTURE_CHARS && (!value || value.startsWith("data:image/"))
const isHexColor = (value: unknown): value is string => isString(value) && /^#[0-9A-Fa-f]{6}$/.test(value)
const isSectionKey = (value: unknown): value is TemplateSectionKey =>
    TEMPLATE_SECTION_ORDER_DEFAULT.some((key) => key === value)
const toString = (value: unknown, fallback = "") => (isString(value) ? value : fallback)

const toPositiveNumber = (value: unknown) => {
    const parsed = typeof value === "number" ? value : isString(value) && value.trim() ? Number(value) : NaN
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}
const toBoolean = (value: unknown) => (isBoolean(value) ? value : undefined)
const toHexColor = (value: unknown) => (isHexColor(value) ? value : undefined)
const toSectionOrder = (value: unknown) => (Array.isArray(value) && value.every(isSectionKey) ? value : undefined)
const toSectionList = (value: unknown) => (Array.isArray(value) ? value.filter(isSectionKey) : undefined)
const toTemplateId = (value: unknown) => (isString(value) && isTemplateId(value) ? value : undefined)
const oneOf =
    <T>(options: readonly T[]) =>
    (value: unknown) =>
        options.find((option) => option === value)
const toFontStyle = oneOf<FontStyle>(["Lora", "Playfair-Display", "Helvetica", "Montserrat"])
const toKnownPageSize = oneOf<PageSize>(["A4", "LETTER"])
const toPageSize = (value: unknown) => (value === "Letter" ? "LETTER" : toKnownPageSize(value))

type Fields<T> = { [K in keyof T]-?: (value: unknown) => value is T[K] }

const readRecord = <T>(value: unknown, fields: Fields<T>): T | null => {
    if (!isPlainObject(value)) return null
    const result: Partial<T> = {}
    for (const key of Object.keys(fields) as Array<keyof T & string>) {
        const field = value[key]
        if (!hasOwn(value, key) || !fields[key](field)) return null
        result[key] = field
    }
    return result as T
}

const readList = <T>(value: unknown, read: (item: unknown) => T | null): T[] | null => {
    if (!Array.isArray(value)) return null
    const items = value.map(read)
    return items.every((item): item is T => item !== null) ? items : null
}

type ReadSetting = <T>(key: string, parse: (value: unknown) => T | undefined, fallback: T, label: string) => T

const settingReader =
    (source: UnknownRecord, onReplace: ReportReplaced): ReadSetting =>
    (key, parse, fallback, label) => {
        if (!hasOwn(source, key)) return fallback
        const parsed = parse(source[key])
        if (parsed !== undefined) return parsed
        onReplace(label)
        return fallback
    }

const DEFAULT_TEMPLATE_CONFIG = DEFAULT_RESUME.template

const normalizeRenderConfig = (value: unknown): RenderConfig | null => {
    if (!isPlainObject(value)) return null

    const result: RenderConfig = { ...DEFAULT_RESUME.enableInRender }

    for (const key of RENDER_SECTION_KEYS) {
        if (hasOwn(value, key)) {
            if (!isBoolean(value[key])) return null
            result[key as keyof RenderConfig] = value[key] as boolean
        }
    }

    return result
}

const templateSettingReader = (value: unknown, id: TemplateId, onReplace: ReportReplaced): ReadSetting | null => {
    const name = TEMPLATE_OPTIONS.find((option) => option.value === id)?.name ?? id
    if (!isPlainObject(value)) {
        if (value !== undefined) onReplace(`${name} settings`)
        return null
    }
    return settingReader(value, (label) => onReplace(`${name} ${label}`))
}

const readSharedTemplate = (
    value: unknown,
    id: "whitepaper" | "classic",
    onReplace: ReportReplaced,
): SharedTemplateConfig => {
    const defaults = DEFAULT_TEMPLATE_CONFIG[id]
    const read = templateSettingReader(value, id, onReplace)
    if (!read) return defaults

    return {
        blockSpace: read("blockSpace", toPositiveNumber, defaults.blockSpace, "component spacing"),
        enablePicture: read("enablePicture", toBoolean, defaults.enablePicture, "profile picture"),
        pictureSize: read("pictureSize", toPositiveNumber, defaults.pictureSize, "profile picture size"),
        bulletText: read("bulletText", toBoolean, defaults.bulletText, "bullets"),
        inlineInformation: read("inlineInformation", toBoolean, defaults.inlineInformation, "inline information"),
        sectionOrder: read("sectionOrder", toSectionOrder, defaults.sectionOrder, "section order"),
    }
}

const readModernTemplate = (value: unknown, onReplace: ReportReplaced): ModernTemplateConfig => {
    const defaults = DEFAULT_TEMPLATE_CONFIG.modern
    const read = templateSettingReader(value, "modern", onReplace)
    if (!read) return defaults

    const zones = normalizeModernSectionZones(
        read("sidebarSections", toSectionList, undefined, "sidebar sections"),
        read("mainSections", toSectionList, undefined, "main sections"),
    )

    return {
        blockSpace: read("blockSpace", toPositiveNumber, defaults.blockSpace, "component spacing"),
        enablePicture: read("enablePicture", toBoolean, defaults.enablePicture, "profile picture"),
        pictureSize: read("pictureSize", toPositiveNumber, defaults.pictureSize, "profile picture size"),
        bulletText: read("bulletText", toBoolean, defaults.bulletText, "bullets"),
        accentColor: read("accentColor", toHexColor, defaults.accentColor, "accent color"),
        sidebarSections: zones.sidebar,
        mainSections: zones.main,
    }
}

const readModernAltTemplate = (value: unknown, onReplace: ReportReplaced): ModernAltTemplateConfig => {
    const defaults = DEFAULT_TEMPLATE_CONFIG["modern-alt"]
    const read = templateSettingReader(value, "modern-alt", onReplace)
    if (!read) return defaults

    return {
        blockSpace: read("blockSpace", toPositiveNumber, defaults.blockSpace, "component spacing"),
        enablePicture: read("enablePicture", toBoolean, defaults.enablePicture, "profile picture"),
        pictureSize: read("pictureSize", toPositiveNumber, defaults.pictureSize, "profile picture size"),
        bulletText: read("bulletText", toBoolean, defaults.bulletText, "bullets"),
        bannerColor: read("bannerColor", toHexColor, defaults.bannerColor, "banner color"),
        sectionOrder: read("sectionOrder", toSectionOrder, defaults.sectionOrder, "section order"),
    }
}

const readTemplateConfig = (value: unknown, onReplace: ReportReplaced): TemplateConfig => {
    if (!isPlainObject(value)) {
        if (value !== undefined) onReplace("Template settings")
        return DEFAULT_TEMPLATE_CONFIG
    }

    return {
        whitepaper: readSharedTemplate(value.whitepaper, "whitepaper", onReplace),
        classic: readSharedTemplate(value.classic, "classic", onReplace),
        modern: readModernTemplate(value.modern, onReplace),
        "modern-alt": readModernAltTemplate(value["modern-alt"], onReplace),
    }
}

const readConfiguration = (value: unknown, onReplace: ReportReplaced): Configuration | null => {
    if (!isPlainObject(value) || !hasKeys(value, ["template", "fontStyle", "fontSize", "pageSize"])) return null
    if (!isString(value.template) || !isString(value.fontStyle) || !isString(value.pageSize)) return null
    if (hasOwn(value, "pollinationsApiKey") && !isString(value.pollinationsApiKey)) return null
    const fontSize = toPositiveNumber(value.fontSize)
    if (fontSize === undefined) return null

    const read = settingReader(value, onReplace)
    return {
        template: read("template", toTemplateId, DEFAULT_RESUME.configuration.template, "Theme"),
        fontStyle: read("fontStyle", toFontStyle, "Lora", "Font style"),
        fontSize,
        pageSize: read("pageSize", toPageSize, "A4", "Paper size"),
    }
}

const PERSONAL_DETAILS_FIELDS: Fields<PersonalDetails> = {
    fullName: isString,
    jobTitle: isString,
    defaultAddress: isString,
    defaultEmail: isString,
    defaultPhoneNumber: isString,
    socialGithub: isString,
    socialLinkedin: isString,
    summary: isString,
    profilePicture: isProfilePicture,
    knownLanguages: isStringArray,
}

const EDUCATION_FIELDS: Fields<EducationItem> = {
    id: isString,
    schoolName: isString,
    courseDegree: isString,
    startYear: isString,
    endYear: isString,
    currentEnrolled: isBoolean,
}

const REFERENCE_FIELDS: Fields<ReferenceItem> = {
    id: isString,
    fullName: isString,
    jobTitle: isString,
    companyName: isString,
    defaultPhoneNumber: isString,
    defaultEmail: isString,
}

const CORE_SKILL_FIELDS: Fields<CoreSkillItem> = {
    id: isString,
    devLanguage: isString,
    devFramework: isStringArray,
}

const WORK_EXPERIENCE_FIELDS: Fields<WorkExperienceItem> = {
    id: isString,
    companyName: isString,
    jobTitle: isString,
    briefSummary: isString,
    startYear: isString,
    endYear: isString,
    currentlyHired: isBoolean,
    bulletType: isBoolean,
    bulletSummary: isStringArray,
}

const CERTIFICATE_FIELDS: Fields<CertificateItem> = {
    id: isString,
    certificateName: isString,
    certificateIssuer: isString,
    yearIssued: isString,
    certificateDescription: isString,
}

const ACHIEVEMENT_FIELDS: Fields<AchievementItem> = {
    id: isString,
    achievementName: isString,
    achievementIssuer: isString,
    yearIssued: isString,
    achievementDescription: isString,
}

const getLegacyProjectSubtitle = (value: UnknownRecord) => {
    if (isString(value.projectSubtitle)) return value.projectSubtitle
    if (isString(value.projectFramework)) return value.projectFramework
    if (isString(value.projectFrameworks)) return value.projectFrameworks
    if (isStringArray(value.projectFrameworks)) return value.projectFrameworks.join(", ")
    return ""
}

const normalizeProjectItem = (value: unknown): ProjectItem | null => {
    if (!isPlainObject(value)) return null
    if (!isString(value.id) || !isString(value.projectName)) return null

    return {
        id: value.id,
        projectName: value.projectName,
        projectSubtitle: getLegacyProjectSubtitle(value),
        preview: isString(value.preview) ? value.preview : "",
        briefSummary: isString(value.briefSummary) ? value.briefSummary : toString(value.projectDescription),
        bulletType: isBoolean(value.bulletType) ? value.bulletType : false,
        bulletSummary: isStringArray(value.bulletSummary) ? value.bulletSummary : [],
    }
}

export const validateImportData = (data: unknown, onReplace: ReportReplaced = () => {}): ResumeImportData | null => {
    if (!isPlainObject(data)) return null
    if (!hasKeys(data, REQUIRED_DATA_KEYS)) return null
    if (data.activePage !== undefined && (!isString(data.activePage) || !isActivePage(data.activePage))) return null

    const personalDetails = readRecord(data.personalDetails, PERSONAL_DETAILS_FIELDS)
    const education = readList(data.education, (item) => readRecord(item, EDUCATION_FIELDS))
    const references = readList(data.references, (item) => readRecord(item, REFERENCE_FIELDS))
    const softSkills = isStringArray(data.softSkills) ? data.softSkills : null
    const coreSkills = readList(data.coreSkills, (item) => readRecord(item, CORE_SKILL_FIELDS))
    const workExperiences = readList(data.workExperiences, (item) => readRecord(item, WORK_EXPERIENCE_FIELDS))
    const personalProjects = readList(data.personalProjects, normalizeProjectItem)
    const certificates = readList(data.certificates, (item) => readRecord(item, CERTIFICATE_FIELDS))
    const achievements = readList(data.achievements, (item) => readRecord(item, ACHIEVEMENT_FIELDS))
    const enableInRender = normalizeRenderConfig(data.enableInRender)
    if (
        !personalDetails ||
        !education ||
        !references ||
        !softSkills ||
        !coreSkills ||
        !workExperiences ||
        !personalProjects ||
        !certificates ||
        !achievements ||
        !enableInRender
    )
        return null

    const configuration = readConfiguration(data.configuration, onReplace)
    if (!configuration) return null

    const sanitized: ResumeImportData = {
        personalDetails,
        education,
        references,
        softSkills,
        coreSkills,
        workExperiences,
        personalProjects,
        certificates,
        achievements,
        configuration,
        enableInRender,
        template: readTemplateConfig(data.template, onReplace),
    }

    if (isString(data.activePage) && isActivePage(data.activePage)) {
        sanitized.activePage = data.activePage
    }

    return sanitized
}
