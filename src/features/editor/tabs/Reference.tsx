import ReferenceForm from "@/features/editor/forms/ReferenceForm"
import SortableList from "@/features/sortable/List"

export default function Reference() {
    return (
        <SortableList
            section="references"
            addLabel="Add a reference"
            addHint="Someone who can vouch for your work"
            renderItem={(item) => <ReferenceForm item={item} />}
            getItemSummary={(item) => ({
                title: item.fullName || "Untitled reference",
                subtitle: item.companyName || item.jobTitle || undefined,
            })}
        />
    )
}
