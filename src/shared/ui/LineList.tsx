import { PlusIcon, XMarkIcon } from "@heroicons/react/24/outline"
import { ActionIcon, Button, TextInput } from "@mantine/core"
import { useEffect, useRef, useState } from "react"
import classes from "@/shared/ui/LineList.module.css"

type LineListProps = {
    lines: readonly string[]
    onChange: (lines: string[]) => void
    placeholder?: string
    addLabel?: string
}

const EXIT_DURATION_MS = 180

export default function LineList({
    lines,
    onChange,
    placeholder = "List of your achievements or experiences",
    addLabel = "Add a bullet",
}: LineListProps) {
    const [removing, setRemoving] = useState<ReadonlySet<number>>(new Set())
    const [addedIndex, setAddedIndex] = useState<number | null>(null)
    const linesRef = useRef(lines)
    const onChangeRef = useRef(onChange)
    const panelRef = useRef<HTMLDivElement>(null)
    const addRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        linesRef.current = lines
        onChangeRef.current = onChange
    })

    useEffect(() => {
        if (removing.size === 0) return
        const timer = window.setTimeout(() => {
            onChangeRef.current(linesRef.current.filter((_, index) => !removing.has(index)))
            setRemoving(new Set())
        }, EXIT_DURATION_MS)
        return () => window.clearTimeout(timer)
    }, [removing])

    const add = () => {
        setAddedIndex(lines.length)
        onChange([...lines, ""])
    }

    const remove = (index: number) => {
        const above = index > 0 ? panelRef.current?.querySelectorAll("input")[index - 1] : addRef.current
        above?.focus()
        setRemoving((current) => new Set(current).add(index))
    }

    return (
        <div ref={panelRef} data-testid="bullet-list-panel" className={`editor-panel-enter ${classes.panel}`}>
            <Button
                ref={addRef}
                variant="default"
                size="xs"
                leftSection={<PlusIcon className={classes.icon} />}
                onClick={add}
                className={classes.add}
            >
                {addLabel}
            </Button>
            {lines.map((line, index) => (
                <div
                    key={index}
                    data-testid="bullet-row"
                    data-state={removing.has(index) ? "removing" : "idle"}
                    className={[
                        classes.row,
                        removing.has(index) ? "editor-item-removing" : index === addedIndex ? "editor-item-enter" : "",
                    ].join(" ")}
                >
                    <TextInput
                        className={classes.field}
                        aria-label={`Bullet ${index + 1}`}
                        value={line.replace(/\s*\n\s*/g, " ")}
                        placeholder={placeholder}
                        onChange={(event) =>
                            onChange(lines.map((current, i) => (i === index ? event.currentTarget.value : current)))
                        }
                    />
                    <ActionIcon
                        variant="subtle"
                        color="red"
                        size="input-sm"
                        aria-label="Delete bullet"
                        onClick={() => remove(index)}
                    >
                        <XMarkIcon className={classes.icon} />
                    </ActionIcon>
                </div>
            ))}
        </div>
    )
}
