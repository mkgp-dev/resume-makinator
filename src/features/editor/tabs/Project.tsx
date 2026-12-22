import ProjectForm from "@/features/editor/forms/ProjectForm"
import SortableList from "@/features/sortable/List"

export default function Project() {
    return (
        <SortableList
            section="personalProjects"
            addLabel="Add a project"
            addHint="Start with your best one"
            renderItem={(item) => <ProjectForm item={item} />}
            getItemSummary={(item) => ({
                title: item.projectName || "Untitled project",
                subtitle: item.projectSubtitle || undefined,
            })}
        />
    )
}
