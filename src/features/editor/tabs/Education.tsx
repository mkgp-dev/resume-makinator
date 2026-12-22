import EducationForm from "@/features/editor/forms/EducationForm"
import SortableList from "@/features/sortable/List"

export default function Education() {
    return (
        <SortableList
            section="education"
            addLabel="Add education"
            addHint="Start with your most recent school"
            renderItem={(item) => <EducationForm item={item} />}
            getItemSummary={(item) => ({
                title: item.courseDegree || "Untitled education",
                subtitle: item.schoolName || undefined,
            })}
        />
    )
}
