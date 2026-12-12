import { TextInput } from "@mantine/core"
import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import classes from "@/features/editor/forms/EntryForm.module.css"
import type { ReferenceItem } from "@/entities/resume/types"

type ReferenceFormProps = {
    item: ReferenceItem
}

export default function ReferenceForm({ item }: ReferenceFormProps) {
    const { edit } = useSectionItems("references")

    return (
        <div className={classes.fields}>
            <TextInput
                label="Name"
                value={item.fullName}
                placeholder="John Doe"
                onChange={(event) => edit(item.id, { fullName: event.target.value })}
            />

            <div className={classes.pair}>
                <TextInput
                    label="Position"
                    value={item.jobTitle}
                    placeholder="Senior Software Engineer"
                    onChange={(event) => edit(item.id, { jobTitle: event.target.value })}
                />

                <TextInput
                    label="Company"
                    value={item.companyName}
                    placeholder="Google"
                    onChange={(event) => edit(item.id, { companyName: event.target.value })}
                />
            </div>

            <div className={classes.pair}>
                <TextInput
                    label="Email"
                    value={item.defaultEmail}
                    placeholder="john.doe@example.com"
                    onChange={(event) => edit(item.id, { defaultEmail: event.target.value })}
                />

                <TextInput
                    type="number"
                    label="Phone number"
                    value={item.defaultPhoneNumber}
                    placeholder="639123456789"
                    onChange={(event) => edit(item.id, { defaultPhoneNumber: event.target.value })}
                />
            </div>
        </div>
    )
}
