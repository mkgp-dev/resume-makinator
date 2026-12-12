import { Checkbox, TextInput } from "@mantine/core"
import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import classes from "@/features/editor/forms/EntryForm.module.css"
import type { EducationItem } from "@/entities/resume/types"

type EducationFormProps = {
    item: EducationItem
}

export default function EducationForm({ item }: EducationFormProps) {
    const { edit } = useSectionItems("education")

    return (
        <div className={classes.fields}>
            <TextInput
                label="Degree"
                value={item.courseDegree}
                placeholder="Bachelor of Science in Computer Science"
                onChange={(event) => edit(item.id, { courseDegree: event.target.value })}
            />

            <TextInput
                label="School name"
                value={item.schoolName}
                placeholder="Harvard University"
                onChange={(event) => edit(item.id, { schoolName: event.target.value })}
            />

            <div className={classes.pair}>
                <TextInput
                    label="Year started"
                    value={item.startYear}
                    placeholder="June 2018"
                    onChange={(event) => edit(item.id, { startYear: event.target.value })}
                />
                <div className={classes.endYear}>
                    <TextInput
                        label="Year ended"
                        value={item.endYear}
                        placeholder="October 2021"
                        onChange={(event) => edit(item.id, { endYear: event.target.value })}
                        disabled={item.currentEnrolled}
                    />

                    <Checkbox
                        label="Present"
                        checked={item.currentEnrolled}
                        onChange={(event) =>
                            edit(item.id, {
                                currentEnrolled: event.target.checked,
                                endYear: event.target.checked ? "Present" : "",
                            })
                        }
                    />
                </div>
            </div>
        </div>
    )
}
