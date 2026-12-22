import { DndContext, closestCenter, pointerWithin, useDroppable } from "@dnd-kit/core"
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline"
import { Button } from "@mantine/core"
import { useState } from "react"
import { TEMPLATE_SECTION_LABELS } from "@/entities/resume/constants/templateSections"
import { useConfigurationHook } from "@/features/editor/hooks/useConfiguration"
import { useSectionRowDnd } from "@/features/editor/hooks/useSectionRowDnd"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import SectionCard from "@/shared/ui/SectionCard"
import SectionRow from "@/features/editor/panels/SectionRow"
import type { DragEndEvent, DragOverEvent, UniqueIdentifier } from "@dnd-kit/core"
import type { TemplateSectionKey } from "@/entities/resume/types"
import classes from "@/features/editor/panels/SectionRows.module.css"

type SectionZone = "sidebar" | "main"

type SectionColumnProps = {
    container: SectionZone
    label: string
    items: TemplateSectionKey[]
    onMove: (id: TemplateSectionKey, container: SectionZone) => void
}

type SectionZones = {
    sidebar: TemplateSectionKey[]
    main: TemplateSectionKey[]
}

function SectionColumn({ container, label, items, onMove }: SectionColumnProps) {
    const { setNodeRef, isOver } = useDroppable({
        id: container,
    })

    const target = container === "sidebar" ? "main" : "sidebar"
    const moveLabel = target === "main" ? "Move to main content" : "Move to sidebar"
    const MoveIcon = target === "main" ? ArrowRightIcon : ArrowLeftIcon

    return (
        <div className={classes.zone}>
            <h3 className={classes.zoneLabel}>{label}</h3>
            <div
                ref={setNodeRef}
                data-testid={`modern-${container}-sections`}
                data-over={isOver || undefined}
                className={classes.list}
            >
                <SortableContext items={items} strategy={verticalListSortingStrategy}>
                    {items.map((item) => (
                        <SectionRow key={item} id={item} testId={`modern-section-${item}`}>
                            <Button
                                variant="default"
                                size="compact-xs"
                                justify="flex-start"
                                className={classes.move}
                                leftSection={<MoveIcon aria-hidden className={classes.icon} />}
                                onClick={() => onMove(item, container)}
                                data-testid={`modern-move-${item}`}
                                aria-label={`${moveLabel}: ${TEMPLATE_SECTION_LABELS[item]}`}
                            >
                                {target === "main" ? "To main" : "To sidebar"}
                            </Button>
                        </SectionRow>
                    ))}
                </SortableContext>
            </div>
        </div>
    )
}

export default function ModernSectionLayout() {
    const { template } = useConfigurationHook()
    const updateModernSections = useResumeStore((state) => state.updateModernSections)
    const dnd = useSectionRowDnd()
    const [draftZones, setDraftZones] = useState<SectionZones | null>(null)
    const zones = draftZones ?? { sidebar: template.modern.sidebarSections, main: template.modern.mainSections }

    const findContainer = (id: UniqueIdentifier, currentZones: SectionZones): SectionZone | null => {
        if (id === "sidebar" || id === "main") return id
        if (currentZones.sidebar.includes(id as TemplateSectionKey)) return "sidebar"
        if (currentZones.main.includes(id as TemplateSectionKey)) return "main"
        return null
    }

    const moveBetweenContainers = (
        currentZones: SectionZones,
        activeId: TemplateSectionKey,
        activeContainer: SectionZone,
        overContainer: SectionZone,
        overId: UniqueIdentifier,
    ) => {
        const sourceItems = [...currentZones[activeContainer]]
        const targetItems = [...currentZones[overContainer]]
        const sourceIndex = sourceItems.indexOf(activeId)

        if (sourceIndex === -1) return currentZones

        sourceItems.splice(sourceIndex, 1)

        const targetIndex =
            overId === overContainer ? targetItems.length : targetItems.indexOf(overId as TemplateSectionKey)

        if (targetIndex === -1) {
            targetItems.push(activeId)
        } else {
            targetItems.splice(targetIndex, 0, activeId)
        }

        return {
            ...currentZones,
            [activeContainer]: sourceItems,
            [overContainer]: targetItems,
        }
    }

    const moveSection = (id: TemplateSectionKey, container: SectionZone) => {
        const targetContainer = container === "sidebar" ? "main" : "sidebar"
        updateModernSections(moveBetweenContainers(zones, id, container, targetContainer, targetContainer))
        setDraftZones(null)
    }

    const handleDragOver = ({ active, over }: DragOverEvent) => {
        if (!over) return

        const activeId = active.id as TemplateSectionKey
        const activeContainer = findContainer(active.id, zones)
        const overContainer = findContainer(over.id, zones)

        if (!activeContainer || !overContainer) return
        if (activeContainer === overContainer) return

        setDraftZones(moveBetweenContainers(zones, activeId, activeContainer, overContainer, over.id))
    }

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over) {
            setDraftZones(null)
            return
        }

        const activeId = active.id as TemplateSectionKey
        const currentZones = zones
        const activeContainer = findContainer(active.id, currentZones)
        const overContainer = findContainer(over.id, currentZones)

        if (!activeContainer || !overContainer) {
            setDraftZones(null)
            return
        }

        let nextZones = currentZones

        if (activeContainer === overContainer) {
            const items = currentZones[activeContainer]
            const oldIndex = items.indexOf(activeId)
            const newIndex = over.id === overContainer ? items.length - 1 : items.indexOf(over.id as TemplateSectionKey)

            if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
                nextZones = {
                    ...currentZones,
                    [activeContainer]: arrayMove(items, oldIndex, newIndex),
                }
            }
        } else {
            nextZones = moveBetweenContainers(currentZones, activeId, activeContainer, overContainer, over.id)
        }

        updateModernSections(nextZones)
        setDraftZones(null)
    }

    return (
        <SectionCard>
            <fieldset className={classes.group}>
                <legend className={classes.legend}>Section layout</legend>
                <p className={classes.hint}>
                    Drag to reorder or to move between the sidebar and the main content, switch to show or hide.
                </p>

                <DndContext
                    {...dnd}
                    collisionDetection={(args) => {
                        const collisions = pointerWithin(args)
                        return collisions.length > 0 ? collisions : closestCenter(args)
                    }}
                    onDragOver={handleDragOver}
                    onDragEnd={handleDragEnd}
                    onDragCancel={() => setDraftZones(null)}
                >
                    <div className={classes.zones}>
                        <SectionColumn
                            container="sidebar"
                            label="Sidebar sections"
                            items={zones.sidebar}
                            onMove={moveSection}
                        />
                        <SectionColumn
                            container="main"
                            label="Main content sections"
                            items={zones.main}
                            onMove={moveSection}
                        />
                    </div>
                </DndContext>
            </fieldset>
        </SectionCard>
    )
}
