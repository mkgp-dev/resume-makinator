import { useSkillHook } from "@/features/editor/hooks/useSkill"
import { SOFT_SKILL_OPTIONS } from "@/features/multiselect/constants/SoftSkills"
import SortableList from "@/features/sortable/List"
import SkillForm from "@/features/editor/forms/SkillForm"
import EditorSection from "@/shared/ui/EditorSection"
import TagsField from "@/shared/ui/TagsField"

const SOFT_SKILLS = SOFT_SKILL_OPTIONS.map((option) => option.label)

export default function Skill() {
    const { common, update } = useSkillHook()

    return (
        <>
            <EditorSection title="Common">
                <TagsField
                    label="Soft skills"
                    addLabel="Add a soft skill"
                    value={common}
                    data={SOFT_SKILLS}
                    onChange={(softskill) => update(softskill)}
                />
            </EditorSection>

            <SortableList
                header="Developer"
                section="coreSkills"
                addLabel="Add a core skill"
                addHint="Pick a language, then its frameworks"
                renderItem={(item) => <SkillForm item={item} />}
                getItemSummary={(item) => ({
                    title: item.devLanguage || "Untitled core skill",
                    subtitle: item.devFramework.length > 0 ? item.devFramework.join(", ") : undefined,
                })}
            />
        </>
    )
}
