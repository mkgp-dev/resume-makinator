import { KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"
import { TEMPLATE_SECTION_LABELS } from "@/entities/resume/constants/templateSections"
import type { Announcements, UniqueIdentifier } from "@dnd-kit/core"

const NAMES: Record<string, string> = { ...TEMPLATE_SECTION_LABELS, sidebar: "the sidebar", main: "the main content" }

const name = (id: UniqueIdentifier) => NAMES[String(id)] ?? String(id)

const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
    onDragOver: ({ active, over }) =>
        over ? `${name(active.id)} is over ${name(over.id)}.` : `${name(active.id)} is over no section.`,
    onDragEnd: ({ active, over }) =>
        over ? `${name(active.id)} dropped over ${name(over.id)}.` : `${name(active.id)} dropped.`,
    onDragCancel: ({ active }) => `Move cancelled. ${name(active.id)} stays in place.`,
}

export function useSectionRowDnd() {
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )
    return { sensors, accessibility: { announcements } }
}
