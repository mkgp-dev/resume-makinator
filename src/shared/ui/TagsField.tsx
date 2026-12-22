import { Combobox, Input, useCombobox } from "@mantine/core"
import { useEffect, useState } from "react"
import classes from "@/shared/ui/TagsField.module.css"

type TagsFieldProps = {
    label: string
    addLabel: string
    value: string[]
    data: string[]
    onChange: (value: string[]) => void
}

const isSame = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

const countBefore = (value: string[], index: number) =>
    value.slice(0, index).filter((tag) => tag === value[index]).length

const findOptions = (data: string[], value: string[], query: string) => {
    const free = data.filter((option) => !value.some((tag) => isSame(tag, option)))
    if (!query) return free

    const text = query.toLowerCase()
    const matches = free.filter((option) => option.toLowerCase().includes(text))
    const starting = matches.filter((option) => option.toLowerCase().startsWith(text))
    const isKnown = [...data, ...value].some((option) => isSame(option, query))
    return [
        ...starting.filter((option) => isSame(option, query)),
        ...starting.filter((option) => !isSame(option, query)),
        ...(isKnown ? [] : [query]),
        ...matches.filter((option) => !starting.includes(option)),
    ]
}

export default function TagsField({ label, addLabel, value, data, onChange }: TagsFieldProps) {
    const [search, setSearch] = useState("")
    const combobox = useCombobox({
        onDropdownOpen: () => combobox.focusSearchInput(),
        onDropdownClose: (source) => {
            setSearch("")
            combobox.resetSelectedOption()
            if (source === "keyboard") combobox.focusTarget()
        },
    })
    const { selectFirstOption, resetSelectedOption } = combobox
    const query = search.trim()
    const options = findOptions(data, value, query)

    const isPicked = value.some((tag) => isSame(tag, query))
    const topMatch =
        query && !isPicked && options[0]?.toLowerCase().startsWith(query.toLowerCase()) ? options[0] : undefined

    useEffect(() => {
        if (topMatch) selectFirstOption()
        else resetSelectedOption()
    }, [query, topMatch, selectFirstOption, resetSelectedOption])

    const add = (texts: string[]) => {
        const next = [...value]
        for (const text of texts.map((entry) => entry.trim()).filter(Boolean)) {
            const tag = data.find((option) => isSame(option, text)) ?? text
            if (!next.some((other) => isSame(other, tag))) next.push(tag)
        }
        onChange(next)
        setSearch("")
        resetSelectedOption()
    }

    const remove = (index: number) => {
        onChange(value.filter((_, other) => other !== index))
        combobox.focusTarget()
    }

    return (
        <Input.Wrapper
            label={label}
            labelElement="div"
            role="group"
            aria-label={label}
            onBlur={({ currentTarget, relatedTarget }) => {
                if (relatedTarget && !currentTarget.contains(relatedTarget)) combobox.closeDropdown()
            }}
        >
            <Combobox
                store={combobox}
                position="bottom-start"
                width="min(16.25rem, 100%)"
                withinPortal={false}
                onOptionSubmit={(option) => add([option])}
            >
                <Combobox.DropdownTarget>
                    <ul
                        className={classes.tags}
                        onKeyDown={(event) => {
                            if (event.key === "Escape") combobox.closeDropdown("keyboard")
                        }}
                    >
                        {value.map((tag, index) => (
                            <li key={`${tag} ${countBefore(value, index)}`} className={classes.tag}>
                                <span className={classes.text}>{tag}</span>
                                <button
                                    type="button"
                                    aria-label={`Remove ${tag}`}
                                    className={classes.remove}
                                    onClick={() => remove(index)}
                                >
                                    ×
                                </button>
                            </li>
                        ))}
                        <li>
                            <Combobox.EventsTarget
                                targetType="button"
                                withKeyboardNavigation={false}
                                withAriaAttributes={false}
                            >
                                <button
                                    type="button"
                                    aria-label={addLabel}
                                    aria-haspopup="listbox"
                                    aria-expanded={combobox.dropdownOpened}
                                    className={classes.add}
                                    onClick={() => combobox.toggleDropdown()}
                                >
                                    + Add
                                </button>
                            </Combobox.EventsTarget>
                        </li>
                    </ul>
                </Combobox.DropdownTarget>

                <Combobox.Dropdown className={classes.dropdown}>
                    <Combobox.Search
                        role="combobox"
                        aria-label={label}
                        aria-expanded={combobox.dropdownOpened}
                        value={search}
                        placeholder="Search or type your own"
                        onChange={(event) => {
                            const text = event.currentTarget.value
                            if (text.includes(",")) add(text.split(","))
                            else setSearch(text)
                        }}
                    />
                    <Combobox.Options className={classes.options}>
                        {options.map((option) => (
                            <Combobox.Option key={option} value={option}>
                                {data.includes(option) ? option : `Add “${option}”`}
                            </Combobox.Option>
                        ))}
                        {options.length === 0 ? <Combobox.Empty>Already added</Combobox.Empty> : null}
                    </Combobox.Options>
                </Combobox.Dropdown>
            </Combobox>
        </Input.Wrapper>
    )
}
