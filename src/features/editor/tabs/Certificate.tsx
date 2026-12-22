import CertificateForm from "@/features/editor/forms/CertificateForm"
import SortableList from "@/features/sortable/List"

export default function Certificate() {
    return (
        <SortableList
            section="certificates"
            addLabel="Add a certificate"
            addHint="Start with your most recent one"
            renderItem={(item) => <CertificateForm item={item} />}
            getItemSummary={(item) => ({
                title: item.certificateName || "Untitled certificate",
                subtitle: item.certificateIssuer || undefined,
            })}
        />
    )
}
