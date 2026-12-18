import { NativeSelect, TextInput } from "@mantine/core"
import { useConfigurationHook } from "@/features/editor/hooks/useConfiguration"
import SectionCard from "@/shared/ui/SectionCard"
import ModernSectionLayout from "@/features/editor/panels/ModernSectionLayout"
import TemplateSectionOrder from "@/features/editor/panels/TemplateSectionOrder"
import { normalizeTemplateId } from "@/entities/resume/validation/template"
import type { Configuration } from "@/entities/resume/types"
import classes from "@/features/editor/panels/ConfigurationPanels.module.css"

const PAGE_SIZES = [
    { label: "A4", value: "A4" },
    { label: "Letter", value: "LETTER" },
]

const FONT_STYLES = [
    { label: "Lora", value: "Lora" },
    { label: "Playfair Display", value: "Playfair-Display" },
    { label: "Helvetica", value: "Helvetica" },
    { label: "Montserrat", value: "Montserrat" },
]

export default function PagePanel() {
    const { config, updateConfig, updateNumberConfig } = useConfigurationHook()
    const activeTemplateId = normalizeTemplateId(config.template)

    return (
        <div className="flex flex-col gap-4">
            <SectionCard>
                <div className={classes.pair}>
                    <NativeSelect
                        label="Paper size"
                        value={config.pageSize}
                        data={PAGE_SIZES}
                        onChange={(event) =>
                            updateConfig("pageSize", event.currentTarget.value as Configuration["pageSize"])
                        }
                    />

                    <NativeSelect
                        label="Font style"
                        value={config.fontStyle}
                        data={FONT_STYLES}
                        onChange={(event) =>
                            updateConfig("fontStyle", event.currentTarget.value as Configuration["fontStyle"])
                        }
                    />
                </div>

                <TextInput
                    type="number"
                    label="Font size"
                    value={config.fontSize}
                    placeholder="11 is recommended"
                    onChange={(event) => updateNumberConfig("fontSize", event.target.value)}
                />
            </SectionCard>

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
