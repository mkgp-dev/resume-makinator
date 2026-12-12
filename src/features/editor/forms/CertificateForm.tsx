import { TextInput, Textarea } from "@mantine/core"
import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import classes from "@/features/editor/forms/EntryForm.module.css"
import type { CertificateItem } from "@/entities/resume/types"

type CertificateFormProps = {
    item: CertificateItem
}

export default function CertificateForm({ item }: CertificateFormProps) {
    const { edit } = useSectionItems("certificates")

    return (
        <div className={classes.fields}>
            <TextInput
                label="Name"
                value={item.certificateName}
                placeholder="CS50x: Introduction to Computer Science"
                onChange={(event) => edit(item.id, { certificateName: event.target.value })}
            />

            <div className={classes.pair}>
                <TextInput
                    label="Institution"
                    value={item.certificateIssuer}
                    placeholder="Harvard University"
                    onChange={(event) => edit(item.id, { certificateIssuer: event.target.value })}
                />

                <TextInput
                    label="Year issued"
                    value={item.yearIssued}
                    placeholder="January 2025"
                    onChange={(event) => edit(item.id, { yearIssued: event.target.value })}
                />
            </div>

            <Textarea
                label="Description"
                rows={4}
                value={item.certificateDescription}
                placeholder="Completed coursework in algorithms, data structures, and programming in C, Python, and SQL."
                onChange={(event) => edit(item.id, { certificateDescription: event.target.value })}
            />
        </div>
    )
}
