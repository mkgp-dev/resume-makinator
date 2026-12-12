import type { Configuration, TemplateConfig } from "@/entities/resume/types"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import { useShallow } from "zustand/react/shallow"

type NumberConfigKey = {
    [K in keyof Configuration]: Configuration[K] extends number ? K : never
}[keyof Configuration]

type TemplateNumberKey<K extends keyof TemplateConfig> = {
    [Key in keyof TemplateConfig[K]]: TemplateConfig[K][Key] extends number ? Key : never
}[keyof TemplateConfig[K]]

export function useConfigurationHook() {
    const toNumber = (value: unknown) => {
        if (typeof value === "number") return value
        if (typeof value === "string" && value.trim()) return Number(value)
        return NaN
    }

    const toPositiveNumber = (value: unknown, fallback: number) => {
        const parsed = toNumber(value)
        return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
    }

    const { config, updateConfig, apiKey, updateApiKey, render, toggle, template, amendTemplate } = useResumeStore(
        useShallow((state) => ({
            config: state.configuration,
            updateConfig: state.updateConfig,
            apiKey: state.pollinationsApiKey,
            updateApiKey: state.updateApiKey,
            render: state.enableInRender,
            toggle: state.toggleRender,
            template: state.template,
            amendTemplate: state.updateTemplate,
        })),
    )

    const updateNumberConfig = (key: NumberConfigKey, value: unknown) =>
        updateConfig(key, toPositiveNumber(value, config[key]))
    const updateTemplateNumber = <K extends keyof TemplateConfig>(
        section: K,
        key: TemplateNumberKey<K>,
        value: unknown,
    ) => {
        const fallback = template[section][key] as number
        const next = toPositiveNumber(value, fallback)
        amendTemplate(section, key, next as TemplateConfig[K][TemplateNumberKey<K>])
    }

    return {
        config,
        render,
        template,
        updateConfig,
        apiKey,
        updateApiKey,
        amendTemplate,
        toggle,
        updateNumberConfig,
        updateTemplateNumber,
    }
}
