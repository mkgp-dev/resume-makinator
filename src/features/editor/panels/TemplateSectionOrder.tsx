import { DndContext, closestCenter } from "@dnd-kit/core"
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { useConfigurationHook } from "@/features/editor/hooks/useConfiguration"
import { useSectionRowDnd } from "@/features/editor/hooks/useSectionRowDnd"
import { normalizeTemplateSectionOrder } from "@/entities/resume/lib/templateSections"
import SectionCard from "@/shared/ui/SectionCard"
import SectionRow from "@/features/editor/panels/SectionRow"
import type { DragEndEvent } from "@dnd-kit/core"
import type { TemplateSectionKey } from "@/entities/resume/types"
import classes from "@/features/editor/panels/SectionRows.module.css"

type LinearTemplateId = "whitepaper" | "classic" | "modern-alt"

type TemplateSectionOrderProps = {
    templateId: LinearTemplateId
}

export default function TemplateSectionOrder({ templateId }: TemplateSectionOrderProps) {
    const { template, amendTemplate } = useConfigurationHook()
    const dnd = useSectionRowDnd()
    const normalizedOrder = normalizeTemplateSectionOrder(template[templateId].sectionOrder)

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event
        if (!over || active.id === over.id) return

        const activeId = active.id as TemplateSectionKey
        const overId = over.id as TemplateSectionKey
        const oldIndex = normalizedOrder.indexOf(activeId)
        const newIndex = normalizedOrder.indexOf(overId)

        if (oldIndex === -1 || newIndex === -1) return
        amendTemplate(templateId, "sectionOrder", arrayMove(normalizedOrder, oldIndex, newIndex))
    }

    return (
        <SectionCard>
            <fieldset className={classes.group}>
                <legend className={classes.legend}>Modify components</legend>
                <p className={classes.hint}>Drag to reorder, switch to show or hide.</p>

                <DndContext {...dnd} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={normalizedOrder} strategy={verticalListSortingStrategy}>
                        <div className={classes.list}>
                            {normalizedOrder.map((key) => (
                                <SectionRow key={key} id={key} />
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>
            </fieldset>
        </SectionCard>
    )
}
