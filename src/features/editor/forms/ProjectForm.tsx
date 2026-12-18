import { Checkbox, TextInput, Textarea } from "@mantine/core"
import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import LineList from "@/shared/ui/LineList"
import type { ProjectItem } from "@/entities/resume/types"
import classes from "@/features/editor/forms/EntryForm.module.css"
import motion from "@/shared/ui/motion.module.css"

type ProjectFormProps = {
    item: ProjectItem
}

export default function ProjectForm({ item }: ProjectFormProps) {
    const { edit } = useSectionItems("personalProjects")

    return (
        <div className={classes.fields}>
            <div className={classes.pair}>
                <TextInput
                    label="Project name"
                    value={item.projectName}
                    placeholder="Resume Makinator"
                    onChange={(event) => edit(item.id, { projectName: event.currentTarget.value })}
                />
                <TextInput
                    label="Project subtitle"
                    value={item.projectSubtitle}
                    placeholder="Modern resume builder"
                    onChange={(event) => edit(item.id, { projectSubtitle: event.currentTarget.value })}
                />
            </div>

            <TextInput
                label="Preview link (optional)"
                value={item.preview}
                placeholder="https://project-demo.com"
                onChange={(event) => edit(item.id, { preview: event.currentTarget.value })}
            />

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
                        placeholder="List of your project's highlights"
                    />
                ) : (
                    <Textarea
                        label="Brief summary"
                        rows={4}
                        value={item.briefSummary}
                        placeholder="A brief description of your project"
                        onChange={(event) => edit(item.id, { briefSummary: event.currentTarget.value })}
                    />
                )}
            </div>
        </div>
    )
}
