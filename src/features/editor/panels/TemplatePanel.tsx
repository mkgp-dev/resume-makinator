import { Checkbox, NativeSelect, TextInput } from "@mantine/core"
import { useConfigurationHook } from "@/features/editor/hooks/useConfiguration"
import SectionCard from "@/shared/ui/SectionCard"
import { normalizeTemplateId, TEMPLATE_OPTIONS } from "@/entities/resume/validation/template"
import classes from "@/features/editor/panels/ConfigurationPanels.module.css"

const TEMPLATE_CAPABILITIES = {
    whitepaper: {
        picture: true,
        bullets: true,
        inlineInformation: true,
        accentColor: false,
    },
    classic: {
        picture: true,
        bullets: true,
        inlineInformation: true,
        accentColor: false,
    },
    modern: {
        picture: true,
        bullets: true,
        inlineInformation: false,
        accentColor: true,
    },
    "modern-alt": {
        picture: true,
        bullets: true,
        inlineInformation: false,
        accentColor: true,
    },
} as const

const THEMES = TEMPLATE_OPTIONS.map((option) => ({ label: option.name, value: option.value }))

function TemplateCheckbox({
    label,
    checked,
    onChange,
}: {
    label: string
    checked: boolean
    onChange: (checked: boolean) => void
}) {
    return (
        <Checkbox.Card className={classes.check} checked={checked} onChange={onChange}>
            <Checkbox.Indicator />
            <span>{label}</span>
        </Checkbox.Card>
    )
}

export default function TemplatePanel() {
    const { config, template, updateConfig, amendTemplate, updateTemplateNumber } = useConfigurationHook()
    const activeTemplateId = normalizeTemplateId(config.template)
    const activeTemplate = template[activeTemplateId] || template.whitepaper
    const capabilities = TEMPLATE_CAPABILITIES[activeTemplateId]
    const supportsInlineInformation = activeTemplateId === "whitepaper" || activeTemplateId === "classic"
    const inlineTemplate = supportsInlineInformation ? template[activeTemplateId] : null
    const colorField =
        activeTemplateId === "modern"
            ? {
                  label: "Accent color",
                  value: template.modern.accentColor,
                  onChange: (value: string) => amendTemplate("modern", "accentColor", value),
              }
            : activeTemplateId === "modern-alt"
              ? {
                    label: "Banner color",
                    value: template["modern-alt"].bannerColor,
                    onChange: (value: string) => amendTemplate("modern-alt", "bannerColor", value),
                }
              : null

    return (
        <SectionCard>
            <NativeSelect
                label="Select your theme"
                value={activeTemplateId}
                data={THEMES}
                onChange={(event) => updateConfig("template", normalizeTemplateId(event.currentTarget.value))}
            />

            {activeTemplate && (
                <>
                    <div className={classes.pair}>
                        <TextInput
                            label="Component spacing"
                            value={activeTemplate.blockSpace}
                            placeholder="12 is recommended"
                            onChange={(event) =>
                                updateTemplateNumber(activeTemplateId, "blockSpace", event.target.value)
                            }
                        />

                        {capabilities.picture ? (
                            <TextInput
                                label="Profile picture size"
                                value={activeTemplate.pictureSize}
                                placeholder="100 is 1x1"
                                onChange={(event) =>
                                    updateTemplateNumber(activeTemplateId, "pictureSize", event.target.value)
                                }
                                disabled={!activeTemplate.enablePicture}
                            />
                        ) : null}
                    </div>

                    {capabilities.accentColor && colorField ? (
                        <TextInput
                            type="color"
                            label={colorField.label}
                            value={colorField.value}
                            onChange={(event) => colorField.onChange(event.target.value)}
                            classNames={{ input: classes.color }}
                        />
                    ) : null}

                    <div className={classes.checks}>
                        {capabilities.picture ? (
                            <TemplateCheckbox
                                label="Enable profile picture"
                                checked={activeTemplate.enablePicture}
                                onChange={(checked) => amendTemplate(activeTemplateId, "enablePicture", checked)}
                            />
                        ) : null}

                        {capabilities.bullets ? (
                            <TemplateCheckbox
                                label="Enable bullets"
                                checked={activeTemplate.bulletText}
                                onChange={(checked) => amendTemplate(activeTemplateId, "bulletText", checked)}
                            />
                        ) : null}

                        {capabilities.inlineInformation ? (
                            <TemplateCheckbox
                                label="Inline information"
                                checked={inlineTemplate?.inlineInformation ?? false}
                                onChange={(checked) => {
                                    if (!supportsInlineInformation) return
                                    amendTemplate(activeTemplateId, "inlineInformation", checked)
                                }}
                            />
                        ) : null}
                    </div>
                </>
            )}
        </SectionCard>
    )
}
