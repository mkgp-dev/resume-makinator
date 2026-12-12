import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import MultiSelect from "@/features/multiselect/MultiSelect"
import type { CoreSkillItem } from "@/entities/resume/types"

type SkillFormProps = {
    item: CoreSkillItem
}

export default function SkillForm({ item }: SkillFormProps) {
    const { edit } = useSectionItems("coreSkills")

    return (
        <div className="flex flex-col">
            <MultiSelect
                label="Language"
                mode="devLanguage"
                value={item.devLanguage}
                placeholder="JavaScript"
                onChange={(value) => edit(item.id, { devLanguage: value })}
                allowMultiple={false}
            />

            <div className="mb-1">
                <MultiSelect
                    label="Frameworks"
                    mode="framework"
                    value={item.devFramework}
                    placeholder="Webpack, React, Node.js, Express"
                    onChange={(value) => edit(item.id, { devFramework: value })}
                />
            </div>
        </div>
    )
}
