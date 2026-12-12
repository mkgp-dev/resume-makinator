import ProjectForm from "@/features/editor/forms/ProjectForm"
import SortableList from "@/features/sortable/List"

export default function Project() {
    return (
        <SortableList
            header="Personal Project"
            section="personalProjects"
            renderItem={(item) => <ProjectForm item={item} />}
            getItemSummary={(item) => ({
                title: item.projectName || "Untitled project",
                subtitle: item.projectSubtitle || undefined,
            })}
        />
    )
}
