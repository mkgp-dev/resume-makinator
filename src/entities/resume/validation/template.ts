import type { TemplateId } from "@/entities/resume/types"
import { DEFAULT_RESUME } from "@/entities/resume/constants/defaultResume"

type TemplateOption = {
    name: string
    value: TemplateId
}

export const TEMPLATE_OPTIONS: TemplateOption[] = [
    { name: "Simple Whitepaper", value: "whitepaper" },
    { name: "Classic", value: "classic" },
    { name: "Modern", value: "modern" },
    { name: "Modern Alt", value: "modern-alt" },
]

export const isTemplateId = (value: string): value is TemplateId =>
    TEMPLATE_OPTIONS.some((option) => option.value === value)
export const normalizeTemplateId = (value: string): TemplateId =>
    isTemplateId(value) ? value : DEFAULT_RESUME.configuration.template

export const isHexColor = (value: unknown): value is string =>
    typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value)
