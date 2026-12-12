import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core"
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers"
import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Bars3Icon, ChevronDownIcon, ChevronRightIcon, PlusCircleIcon, TrashIcon } from "@heroicons/react/24/outline"
import clsx from "clsx"
import { useEffect, useMemo, useRef, useState } from "react"
import type { ReactNode } from "react"
import type { Announcements, DragEndEvent, Modifier, UniqueIdentifier } from "@dnd-kit/core"
import Button from "@/shared/ui/Button"

export type EntrySummary = {
    title: string
    subtitle?: string
}

type EntryListProps<T extends { id: string }> = {
    items: readonly T[]
    newId?: string | null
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

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            data-testid="sortable-item"
            data-expanded={isExpanded ? "true" : "false"}
            data-state={isRemoving ? "removing" : isActiveDrag ? "dragging" : "idle"}
            className={clsx(
                "relative rounded-[0.45rem] border border-slate-500/24 bg-base-200/30 px-3 py-3 transition-[transform,border-color,box-shadow,background-color,opacity] duration-180",
                isFadeIn && "editor-item-enter",
                isRemoving && "editor-item-removing",
                isActiveDrag && "z-30 border-sky-300/38 bg-slate-800/86 shadow-[0_22px_46px_rgba(2,6,23,0.38)]",
            )}
        >
            <div className="flex min-w-0 items-start gap-3">
                <div
                    ref={setActivatorNodeRef}
                    {...attributes}
                    {...listeners}
                    data-testid="sortable-handle"
                    aria-label="Drag item"
                    className="flex h-8 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-[0.35rem] text-slate-400 transition-[background-color,color,transform] duration-150 hover:bg-base-100/70 hover:text-slate-100 active:cursor-grabbing active:scale-95 active:text-slate-50"
                >
                    <Bars3Icon className="size-5" />
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                    <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={onToggle}
                        disabled={isActiveDrag}
                        className={clsx(
                            "flex w-full items-start gap-3 px-0 py-0.5 text-left transition-colors duration-150",
                            isActiveDrag ? "cursor-default text-slate-100" : "text-slate-100 hover:text-slate-50",
                        )}
                    >
                        <span className="pt-0.5 text-slate-400">
                            <Chevron className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate font-manrope text-sm font-semibold text-inherit">
                                {summary.title}
                            </span>
                            {summary.subtitle ? (
                                <span className="block truncate pt-0.5 text-xs tracking-[0.08em] text-slate-400 uppercase">
                                    {summary.subtitle}
                                </span>
                            ) : null}
                        </span>
                    </button>
                </div>

                <button
                    type="button"
                    onClick={onDelete}
                    aria-label="Delete item"
                    className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.35rem] text-slate-400 transition-[background-color,color,transform] duration-150 hover:bg-red-500/10 hover:text-red-300 active:scale-95"
                >
                    <TrashIcon className="size-5" />
                </button>
            </div>

            {isExpanded && !isActiveDrag && !isBodyHidden ? (
                <div className="editor-panel-enter mt-3 border-t border-slate-500/16 pt-3 transition-opacity duration-150">
                    {children}
                </div>
            ) : null}
        </div>
    )
}

export default function EntryList<T extends { id: string }>({
    items,
    newId = null,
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
        <>
            <Button
                ref={addRef}
                variant="surface"
                text="Add an item"
                icon={<PlusCircleIcon className="size-5" />}
                onClick={() => setExpandedId(onAdd())}
                isStretch={true}
                className="h-12 justify-start border-slate-500/34 bg-base-200/28 px-4 hover:border-slate-400/45"
            />

            {items.length === 0 ? (
                <div className="animate-fade-in rounded-[0.35rem] border border-dashed border-slate-500/30 bg-base-200/28 px-4 py-8 text-center text-sm text-slate-400">
                    Add an item to make a list.
                </div>
            ) : (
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
                        <div ref={listRef} className="space-y-3">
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
        </>
    )
}
