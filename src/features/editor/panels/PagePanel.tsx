import { useConfigurationHook } from "@/features/editor/hooks/useConfiguration"
import Input from "@/shared/ui/Input"
import Select from "@/shared/ui/Select"
import ModernSectionLayout from "@/features/editor/panels/ModernSectionLayout"
import TemplateSectionOrder from "@/features/editor/panels/TemplateSectionOrder"
import { normalizeTemplateId } from "@/entities/resume/validation/template"
import type { Configuration } from "@/entities/resume/types"

export default function PagePanel() {
    const { config, updateConfig, updateNumberConfig } = useConfigurationHook()
    const activeTemplateId = normalizeTemplateId(config.template)

    const pageSize = [
        { name: "A4", value: "A4" },
        { name: "Letter", value: "LETTER" },
    ]

    const fontStyle = [
        { name: "Lora", value: "Lora" },
        { name: "Playfair Display", value: "Playfair-Display" },
        { name: "Helvetica", value: "Helvetica" },
        { name: "Montserrat", value: "Montserrat" },
    ]

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
                <Select
                    label="Paper size"
                    value={config.pageSize}
                    options={pageSize}
                    onChange={(value) => updateConfig("pageSize", value as Configuration["pageSize"])}
                />

                <Select
                    label="Font style"
                    value={config.fontStyle}
                    options={fontStyle}
                    onChange={(value) => updateConfig("fontStyle", value as Configuration["fontStyle"])}
                />

                <Input
                    type="number"
                    label="Font size"
                    value={config.fontSize}
                    placeholder="11 is recommended"
                    onChange={(event) => updateNumberConfig("fontSize", event.target.value)}
                    isStretch={true}
                />
            </div>

            <div className="flex flex-col">
                {activeTemplateId === "modern" ? (
                    <ModernSectionLayout />
                ) : (
                    <TemplateSectionOrder templateId={activeTemplateId} />
                )}
            </div>
        </div>
    )
}
