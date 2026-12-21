import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Bars3Icon } from "@heroicons/react/24/outline"
import { Switch } from "@mantine/core"
import type { ReactNode } from "react"
import { TEMPLATE_SECTION_LABELS } from "@/entities/resume/constants/templateSections"
import { TEMPLATE_SECTION_TOGGLE_KEYS } from "@/entities/resume/lib/templateSections"
import { useConfigurationHook } from "@/features/editor/hooks/useConfiguration"
import type { TemplateSectionKey } from "@/entities/resume/types"
import classes from "@/features/editor/panels/SectionRows.module.css"

type SectionRowProps = {
    id: TemplateSectionKey
    testId?: string
    children?: ReactNode
}

export default function SectionRow({ id, testId, children }: SectionRowProps) {
    const { render, toggle } = useConfigurationHook()
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
        useSortable({ id })
    const label = TEMPLATE_SECTION_LABELS[id]
    const toggleKey = TEMPLATE_SECTION_TOGGLE_KEYS[id]

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            data-testid={testId}
            data-dragging={isDragging || undefined}
            className={classes.row}
            {...listeners}
        >
            <button
                type="button"
                ref={setActivatorNodeRef}
                {...attributes}
                aria-label={`Reorder ${label}`}
                className={classes.handle}
            >
                <Bars3Icon aria-hidden className={classes.icon} />
            </button>
            <span className={classes.name}>{label}</span>
            <div
                className={classes.controls}
                onMouseDown={(event) => event.stopPropagation()}
                onTouchStart={(event) => event.stopPropagation()}
            >
                {children}
                <Switch aria-label={`Show ${label}`} checked={render[toggleKey]} onChange={() => toggle(toggleKey)} />
            </div>
        </div>
    )
}
