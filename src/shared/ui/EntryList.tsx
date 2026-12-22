import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core"
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers"
import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Bars3Icon, ChevronDownIcon, ChevronRightIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline"
import { useEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"
import type { ReactNode } from "react"
import type { Announcements, DragEndEvent, Modifier, UniqueIdentifier } from "@dnd-kit/core"
import classes from "@/shared/ui/EntryList.module.css"
import motion from "@/shared/ui/motion.module.css"

export type EntrySummary = {
    title: string
    subtitle?: string
}

type EntryListProps<T extends { id: string }> = {
    items: readonly T[]
    newId?: string | null
    addLabel: string
    addHint: string
    getSummary: (item: T) => EntrySummary
    renderItem: (item: T) => ReactNode
    onAdd: () => string
    onRemove: (id: string) => void
    onMove: (activeId: string, overId: string) => void
}

type EntryProps = {
    id: string
    summary: EntrySummary
    isExpanded: boolean
    isDragging: boolean
    isBodyHidden: boolean
    isRemoving: boolean
    isFadeIn: boolean
    onToggle: () => void
    onDelete: () => void
    children: ReactNode
}

const EXIT_DURATION_MS = 180
const SUMMARY_SELECTOR = "button[aria-expanded]"

function EntryBody({ isExpanded, children }: { isExpanded: boolean; children: ReactNode }) {
    const [wasExpanded, setWasExpanded] = useState(isExpanded)
    const [isMoving, setIsMoving] = useState(isExpanded)
    if (isExpanded !== wasExpanded) {
        setWasExpanded(isExpanded)
        setIsMoving(true)
    }
    if (!isExpanded && !isMoving) return null

    return (
        <div
            className={`${motion.rows} ${isExpanded ? (isMoving ? motion.reveal : "") : motion.collapse}`}
            inert={!isExpanded}
            aria-hidden={!isExpanded}
            onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) setIsMoving(false)
            }}
        >
            <div>
                <div className={classes.body}>{children}</div>
            </div>
        </div>
    )
}

function Entry({
    id,
    summary,
    isExpanded,
    isDragging,
    isBodyHidden,
    isRemoving,
    isFadeIn,
    onToggle,
    onDelete,
    children,
}: EntryProps) {
    const {
        attributes,
        listeners,
        isDragging: isSortableDragging,
        setActivatorNodeRef,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id, transition: { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" } })
    const isActiveDrag = isDragging || isSortableDragging
    const Chevron = isExpanded ? ChevronDownIcon : ChevronRightIcon
    const [isEntering, setIsEntering] = useState(isFadeIn)

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            data-testid="sortable-item"
            data-expanded={isExpanded ? "true" : "false"}
            data-state={isRemoving ? "removing" : isActiveDrag ? "dragging" : "idle"}
            className={`${classes.slot} ${motion.rows} ${isRemoving ? motion.collapse : isEntering ? motion.reveal : ""}`}
            onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) setIsEntering(false)
            }}
        >
            <div>
                <div className={classes.entry}>
                    <div className={classes.head}>
                        <div
                            ref={setActivatorNodeRef}
                            {...attributes}
                            {...listeners}
                            data-testid="sortable-handle"
                            aria-label="Drag item"
                            className={classes.handle}
                        >
                            <Bars3Icon className={classes.icon} />
                        </div>

                        <div className={classes.summary}>
                            <button
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={onToggle}
                                disabled={isActiveDrag}
                                className={classes.toggle}
                            >
                                <Chevron className={classes.chevron} />
                                <span className={classes.text}>
                                    <span className={classes.title}>{summary.title}</span>
                                    {summary.subtitle ? (
                                        <span className={classes.subtitle}>{summary.subtitle}</span>
                                    ) : null}
                                </span>
                            </button>
                        </div>

                        <button type="button" onClick={onDelete} aria-label="Delete item" className={classes.delete}>
                            <TrashIcon className={classes.icon} />
                        </button>
                    </div>

                    {isActiveDrag || isBodyHidden ? null : <EntryBody isExpanded={isExpanded}>{children}</EntryBody>}
                </div>
            </div>
        </div>
    )
}

export default function EntryList<T extends { id: string }>({
    items,
    newId = null,
    addLabel,
    addHint,
    getSummary,
    renderItem,
    onAdd,
    onRemove,
    onMove,
}: EntryListProps<T>) {
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )
    const [expandedId, setExpandedId] = useState<string | null>(null)
    const [drag, setDrag] = useState<{ id: string; byKeyboard: boolean } | null>(null)
    const [removingIds, setRemovingIds] = useState<ReadonlySet<string>>(new Set())
    const addRef = useRef<HTMLButtonElement>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const lastOverRef = useRef<UniqueIdentifier | null>(null)
    const removeTimersRef = useRef<number[]>([])
    const ids = items.map((item) => item.id)
    const isEmpty = ids.every((id) => removingIds.has(id))
    const openId = expandedId !== null && ids.includes(expandedId) ? expandedId : ids.length === 1 ? ids[0] : null

    useEffect(() => {
        const timers = removeTimersRef.current
        return () => timers.forEach((timer) => window.clearTimeout(timer))
    }, [])

    const restrictToListTop = useMemo<Modifier>(
        () =>
            ({ draggingNodeRect, transform }) => {
                const listRect = listRef.current?.getBoundingClientRect()
                if (!draggingNodeRect || !listRect) return transform
                return { ...transform, y: Math.max(transform.y, listRect.top - draggingNodeRect.top) }
            },
        [],
    )

    const titleOf = (id: UniqueIdentifier) => {
        const item = items.find((entry) => entry.id === id)
        return item ? getSummary(item).title : "Item"
    }
    const positionOf = (id: UniqueIdentifier) => `position ${ids.indexOf(String(id)) + 1} of ${ids.length}`
    const announcements: Announcements = {
        onDragStart: ({ active }) => {
            lastOverRef.current = active.id
            return `Picked up ${titleOf(active.id)}, ${positionOf(active.id)}.`
        },
        onDragOver: ({ active, over }) => {
            if (!over || over.id === lastOverRef.current) return undefined
            lastOverRef.current = over.id
            return `${titleOf(active.id)} moved to ${positionOf(over.id)}.`
        },
        onDragEnd: ({ active, over }) => `${titleOf(active.id)} dropped at ${positionOf(over?.id ?? active.id)}.`,
        onDragCancel: ({ active }) => `Move cancelled. ${titleOf(active.id)} stays at ${positionOf(active.id)}.`,
    }

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        setDrag(null)
        if (over) onMove(String(active.id), String(over.id))
    }

    const handleAdd = () => {
        flushSync(() => setExpandedId(onAdd()))
        const entry = listRef.current?.lastElementChild
        if (!entry) return

        entry.querySelector("input")?.focus({ preventScroll: true })
        const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        void Promise.allSettled(entry.getAnimations().map(({ finished }) => finished)).then(() =>
            entry.scrollIntoView({ block: "nearest", behavior: isStill ? "auto" : "smooth" }),
        )
    }

    const handleDelete = (id: string, index: number) => {
        if (removingIds.has(id)) return

        const above =
            index > 0 ? listRef.current?.children[index - 1]?.querySelector<HTMLElement>(SUMMARY_SELECTOR) : null
        ;(above ?? addRef.current)?.focus()

        setRemovingIds((current) => new Set(current).add(id))
        const timer = window.setTimeout(() => {
            removeTimersRef.current = removeTimersRef.current.filter((current) => current !== timer)
            setRemovingIds((current) => {
                const next = new Set(current)
                next.delete(id)
                return next
            })
            onRemove(id)
        }, EXIT_DURATION_MS)
        removeTimersRef.current.push(timer)
    }

    return (
        <div>
            {items.length === 0 ? null : (
                <DndContext
                    sensors={sensors}
                    accessibility={{ announcements }}
                    modifiers={[restrictToVerticalAxis, restrictToParentElement, restrictToListTop]}
                    collisionDetection={closestCenter}
                    onDragStart={({ active, activatorEvent }) =>
                        setDrag({ id: String(active.id), byKeyboard: activatorEvent instanceof KeyboardEvent })
                    }
                    onDragCancel={() => setDrag(null)}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                        <div ref={listRef}>
                            {items.map((item, index) => (
                                <Entry
                                    key={item.id}
                                    id={item.id}
                                    summary={getSummary(item)}
                                    isExpanded={openId === item.id}
                                    isDragging={drag?.id === item.id}
                                    isBodyHidden={drag?.byKeyboard === true}
                                    isRemoving={removingIds.has(item.id)}
                                    isFadeIn={item.id === newId}
                                    onToggle={() => setExpandedId(openId === item.id ? null : item.id)}
                                    onDelete={() => handleDelete(item.id, index)}
                                >
                                    {renderItem(item)}
                                </Entry>
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>
            )}

            <button ref={addRef} type="button" className={classes.add} data-empty={isEmpty} onClick={handleAdd}>
                <PlusIcon className={classes.plus} aria-hidden="true" />
                <span>
                    <span className={classes.addLabel}>{addLabel}</span>
                    {isEmpty ? <span className={classes.hint}>{addHint}</span> : null}
                </span>
            </button>
        </div>
    )
}
