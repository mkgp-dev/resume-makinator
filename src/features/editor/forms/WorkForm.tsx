import { Checkbox, TextInput, Textarea } from "@mantine/core"
import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import LineList from "@/shared/ui/LineList"
import type { WorkExperienceItem } from "@/entities/resume/types"
import classes from "@/features/editor/forms/EntryForm.module.css"
import motion from "@/shared/ui/motion.module.css"

type WorkFormProps = {
    item: WorkExperienceItem
}

export default function WorkForm({ item }: WorkFormProps) {
    const { edit } = useSectionItems("workExperiences")

    return (
        <div className={classes.fields}>
            <div className={classes.pair}>
                <TextInput
                    label="Position"
                    value={item.jobTitle}
                    placeholder="Junior Web Developer"
                    onChange={(event) => edit(item.id, { jobTitle: event.currentTarget.value })}
                />
                <TextInput
                    label="Company"
                    value={item.companyName}
                    placeholder="Google"
                    onChange={(event) => edit(item.id, { companyName: event.currentTarget.value })}
                />
            </div>

            <Checkbox
                label="Use bullet points"
                checked={item.bulletType}
                onChange={(event) => edit(item.id, { bulletType: event.currentTarget.checked })}
            />
            <div key={item.bulletType ? "bullets" : "summary"} className={motion.panelEnter}>
                {item.bulletType ? (
                    <LineList
                        lines={item.bulletSummary}
                        onChange={(bulletSummary) => edit(item.id, { bulletSummary })}
                    />
                ) : (
                    <Textarea
                        label="Brief summary"
                        rows={4}
                        value={item.briefSummary}
                        placeholder="Tell me something about your achievements or experiences"
                        onChange={(event) => edit(item.id, { briefSummary: event.currentTarget.value })}
                    />
                )}
            </div>

            <div className={classes.pair}>
                <TextInput
                    label="Year started"
                    value={item.startYear}
                    placeholder="October 2021"
                    onChange={(event) => edit(item.id, { startYear: event.currentTarget.value })}
                />
                <div className={classes.endYear}>
                    <TextInput
                        label="Year ended"
                        value={item.endYear}
                        placeholder="November 2022"
                        onChange={(event) => edit(item.id, { endYear: event.currentTarget.value })}
                        disabled={item.currentlyHired}
                    />
                    <Checkbox
                        label="Present"
                        checked={item.currentlyHired}
                        onChange={(event) =>
                            edit(item.id, {
                                currentlyHired: event.currentTarget.checked,
                                endYear: event.currentTarget.checked ? "Present" : "",
                            })
                        }
                    />
                </div>
            </div>
        </div>
    )
}
