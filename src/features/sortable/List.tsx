import { useSectionItems } from "@/features/editor/hooks/useSectionItems"
import EditorSection from "@/shared/ui/EditorSection"
import EntryList from "@/shared/ui/EntryList"
import type { ReactNode } from "react"
import type { ItemSectionKey, SectionItemMap } from "@/entities/resume/types"
import type { EntrySummary } from "@/shared/ui/EntryList"

type SortableListProps<K extends ItemSectionKey> = {
    header?: string
    section: K
    addLabel: string
    addHint: string
    renderItem: (item: SectionItemMap[K]) => ReactNode
    getItemSummary: (item: SectionItemMap[K]) => EntrySummary
}

export default function SortableList<K extends ItemSectionKey>({
    header,
    section,
    addLabel,
    addHint,
    renderItem,
    getItemSummary,
}: SortableListProps<K>) {
    const { items, newId, add, remove, reorder } = useSectionItems(section)

    return (
        <EditorSection title={header} testId={`editor-section-${section}`}>
            <EntryList
                items={items}
                newId={newId}
                addLabel={addLabel}
                addHint={addHint}
                getSummary={getItemSummary}
                renderItem={renderItem}
                onAdd={add}
                onRemove={remove}
                onMove={reorder}
            />
        </EditorSection>
    )
}
