import { arrayMove } from "@dnd-kit/sortable"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import { useInterfaceStore } from "@/shared/store/useInterfaceStore"
import type { ItemSectionKey, SectionItemMap } from "@/entities/resume/types"

export function useSectionItems<K extends ItemSectionKey>(section: K) {
    const items = useResumeStore((state) => state[section]) as Array<SectionItemMap[K]>
    const newId = useInterfaceStore((state) => state.newItem)

    const add = () => {
        const id = useResumeStore.getState().addItem(section)
        useInterfaceStore.getState().updateItem(id)
        return id
    }

    const edit = (id: string, patch: Partial<SectionItemMap[K]>) =>
        useResumeStore.getState().updateItem(section, id, patch)

    const remove = (id: string) => useResumeStore.getState().removeItem(section, id)

    const reorder = (activeId: string, overId: string) => {
        const oldIndex = items.findIndex((item) => item.id === activeId)
        const newIndex = items.findIndex((item) => item.id === overId)
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return

        useResumeStore.getState().updateItemOrder(section, arrayMove(items, oldIndex, newIndex))
    }

    return { items, newId, add, edit, remove, reorder }
}
