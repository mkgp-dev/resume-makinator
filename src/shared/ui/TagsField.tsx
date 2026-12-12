import { TagsInput, type TagsInputProps } from "@mantine/core"

type TagsFieldProps = Pick<TagsInputProps, "label" | "placeholder"> & {
    value: string[]
    data: string[]
    onChange: (value: string[]) => void
}

export default function TagsField({ data, onChange, ...props }: TagsFieldProps) {
    const handleChange = (tags: string[]) => {
        const matched = tags.map((tag) => data.find((item) => item.toLowerCase() === tag.toLowerCase()) ?? tag)
        onChange(
            matched.filter(
                (tag, index) => matched.findIndex((other) => other.toLowerCase() === tag.toLowerCase()) === index,
            ),
        )
    }

    return <TagsInput {...props} data={data} onChange={handleChange} />
}
