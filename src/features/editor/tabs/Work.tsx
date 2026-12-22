import SortableList from "@/features/sortable/List"
import WorkForm from "@/features/editor/forms/WorkForm"

export default function Work() {
    return (
        <SortableList
            section="workExperiences"
            addLabel="Add work experience"
            addHint="Start with your most recent job"
            renderItem={(item) => <WorkForm item={item} />}
            getItemSummary={(item) => ({
                title: item.jobTitle || "Untitled work experience",
                subtitle: item.companyName || undefined,
            })}
        />
    )
}
