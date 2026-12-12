import Whitepaper from "@/features/viewer/templates/whitepaper/Whitepaper"
import Classic from "@/features/viewer/templates/classic/Classic"
import Modern from "@/features/viewer/templates/modern/Modern"
import ModernAlt from "@/features/viewer/templates/modern-alt/ModernAlt"
import type { ReactElement } from "react"
import type { ResumePreviewData, TemplateId } from "@/entities/resume/types"

type TemplateComponent = (props: { data: ResumePreviewData }) => ReactElement

type TemplateEntry = {
    id: TemplateId
    Component: TemplateComponent
}

export const TEMPLATE_REGISTRY: Record<TemplateId, TemplateEntry> = {
    whitepaper: {
        id: "whitepaper",
        Component: Whitepaper,
    },
    classic: {
        id: "classic",
        Component: Classic,
    },
    modern: {
        id: "modern",
        Component: Modern,
    },
    "modern-alt": {
        id: "modern-alt",
        Component: ModernAlt,
    },
}

export const getTemplateComponent = (templateId: TemplateId): TemplateComponent =>
    TEMPLATE_REGISTRY[templateId]?.Component || TEMPLATE_REGISTRY.whitepaper.Component
