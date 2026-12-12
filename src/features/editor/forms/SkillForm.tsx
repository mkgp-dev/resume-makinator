import { Autocomplete } from "@mantine/core"
import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import { DEV_LANGUAGE_OPTIONS } from "@/features/multiselect/constants/DevLanguages"
import { FRAMEWORK_OPTIONS } from "@/features/multiselect/constants/Frameworks"
import TagsField from "@/shared/ui/TagsField"
import classes from "@/features/editor/forms/SkillForm.module.css"
import type { CoreSkillItem } from "@/entities/resume/types"

const DEV_LANGUAGES = DEV_LANGUAGE_OPTIONS.map((option) => option.label)
const FRAMEWORKS = FRAMEWORK_OPTIONS.map((option) => option.label)

type SkillFormProps = {
    item: CoreSkillItem
}

export default function SkillForm({ item }: SkillFormProps) {
    const { edit } = useSectionItems("coreSkills")

    return (
        <div className={classes.fields}>
            <Autocomplete
                label="Language"
                value={item.devLanguage}
                data={DEV_LANGUAGES}
                placeholder="JavaScript"
                onChange={(value) =>
                    edit(item.id, {
                        devLanguage:
                            DEV_LANGUAGES.find((language) => language.toLowerCase() === value.toLowerCase()) ?? value,
                    })
                }
            />

            <TagsField
                label="Frameworks"
                value={item.devFramework}
                data={FRAMEWORKS}
                placeholder="Webpack, React, Node.js, Express"
                onChange={(value) => edit(item.id, { devFramework: value })}
            />
        </div>
    )
}
