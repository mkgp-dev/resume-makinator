import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import BulletList from "@/shared/ui/Bullet"
import Checkbox from "@/shared/ui/Checkbox"
import Input from "@/shared/ui/Input"
import Textarea from "@/shared/ui/Textarea"
import type { WorkExperienceItem } from "@/entities/resume/types"

type WorkFormProps = {
    item: WorkExperienceItem
}

export default function WorkForm({ item }: WorkFormProps) {
    const { edit } = useSectionItems("workExperiences")

    return (
        <div className="flex flex-col">
            <div className="grid grid-cols-1 md:grid-cols-2 md:gap-4 items-start">
                <Input
                    label="Position"
                    value={item.jobTitle}
                    placeholder="Junior Web Developer"
                    onChange={(event) => edit(item.id, { jobTitle: event.target.value })}
                    isStretch={true}
                />

                <Input
                    label="Company"
                    value={item.companyName}
                    placeholder="Google"
                    onChange={(event) => edit(item.id, { companyName: event.target.value })}
                    isStretch={true}
                />
            </div>

            <div className="mt-1">
                <Checkbox
                    label="Use bullet points"
                    isChecked={item.bulletType}
                    onChange={(event) => edit(item.id, { bulletType: event.target.checked })}
                />
            </div>
            <div key={item.bulletType ? "bullets" : "summary"} className="editor-panel-enter">
                {!item.bulletType ? (
                    <Textarea
                        label="Brief summary"
                        rows={4}
                        value={item.briefSummary}
                        placeholder="Tell me something about your achievements or experiences"
                        onChange={(event) => edit(item.id, { briefSummary: event.target.value })}
                        isStretch={true}
                    />
                ) : (
                    <BulletList
                        items={item.bulletSummary}
                        onChange={(bulletSummary) => edit(item.id, { bulletSummary })}
                    />
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 md:gap-4">
                <Input
                    label="Year started"
                    value={item.startYear}
                    placeholder="October 2021"
                    onChange={(event) => edit(item.id, { startYear: event.target.value })}
                    isStretch={true}
                />
                <div className="flex flex-col">
                    <Input
                        label="Year ended"
                        value={item.endYear}
                        placeholder="November 2022"
                        onChange={(event) => edit(item.id, { endYear: event.target.value })}
                        isStretch={true}
                        isDisabled={item.currentlyHired}
                    />

                    <Checkbox
                        label="Present"
                        isChecked={item.currentlyHired}
                        onChange={(event) =>
                            edit(item.id, {
                                currentlyHired: event.target.checked,
                                endYear: event.target.checked ? "Present" : "",
                            })
                        }
                    />
                </div>
            </div>
        </div>
    )
}
