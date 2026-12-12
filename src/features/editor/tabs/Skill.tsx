import { useSkillHook } from "@/features/editor/hooks/useSkill"
import { SOFT_SKILL_OPTIONS } from "@/features/multiselect/constants/SoftSkills"
import SortableList from "@/features/sortable/List"
import SkillForm from "@/features/editor/forms/SkillForm"
import EditorSection from "@/shared/ui/EditorSection"
import SectionCard from "@/shared/ui/SectionCard"
import TagsField from "@/shared/ui/TagsField"

const SOFT_SKILLS = SOFT_SKILL_OPTIONS.map((option) => option.label)

export default function Skill() {
    const { common, update } = useSkillHook()

    return (
        <div className="space-y-8">
            <EditorSection title="Common">
                <SectionCard>
                    <TagsField
                        label="Soft skills"
                        value={common}
                        data={SOFT_SKILLS}
                        placeholder="Leadership, Teamwork, Management"
                        onChange={(softskill) => update(softskill)}
                    />
                </SectionCard>
            </EditorSection>

            <SortableList
                header="Developer"
                section="coreSkills"
                renderItem={(item) => <SkillForm item={item} />}
                getItemSummary={(item) => ({
                    title: item.devLanguage || "Untitled core skill",
                    subtitle: item.devFramework.length > 0 ? item.devFramework.join(", ") : undefined,
                })}
            />
        </div>
    )
}
