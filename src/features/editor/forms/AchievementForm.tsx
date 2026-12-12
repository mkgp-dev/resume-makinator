import { TextInput, Textarea } from "@mantine/core"
import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import classes from "@/features/editor/forms/EntryForm.module.css"
import type { AchievementItem } from "@/entities/resume/types"

type AchievementFormProps = {
    item: AchievementItem
}

export default function AchievementForm({ item }: AchievementFormProps) {
    const { edit } = useSectionItems("achievements")

    return (
        <div className={classes.fields}>
            <TextInput
                label="Name"
                value={item.achievementName}
                placeholder="Academic Excellence Award"
                onChange={(event) => edit(item.id, { achievementName: event.target.value })}
            />

            <div className={classes.pair}>
                <TextInput
                    label="Institution"
                    value={item.achievementIssuer}
                    placeholder="Maritime Studies"
                    onChange={(event) => edit(item.id, { achievementIssuer: event.target.value })}
                />

                <TextInput
                    label="Year issued"
                    value={item.yearIssued}
                    placeholder="October 2021"
                    onChange={(event) => edit(item.id, { yearIssued: event.target.value })}
                />
            </div>

            <Textarea
                label="Description"
                rows={4}
                value={item.achievementDescription}
                placeholder="Honored for outstanding scholastic performance, ranking within the Top 8 of the class."
                onChange={(event) => edit(item.id, { achievementDescription: event.target.value })}
            />
        </div>
    )
}
