import { Alert, FileInput, Textarea, TextInput } from "@mantine/core"
import { CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/outline"
import { useBackgroundHook } from "@/features/editor/hooks/useBackground"
import { LANGUAGE_OPTIONS } from "@/features/multiselect/constants/Languages"
import EditorSection from "@/shared/ui/EditorSection"
import TagsField from "@/shared/ui/TagsField"

const LANGUAGES = LANGUAGE_OPTIONS.map((option) => option.label)

export default function AboutForm() {
    const { details, update, handleImage } = useBackgroundHook()

    return (
        <EditorSection>
            <TextInput
                label="Name"
                value={details.fullName}
                placeholder="Mark Kenneth Pelayo"
                onChange={(event) => update("fullName", event.target.value)}
            />

            <TextInput
                label="Position (Optional)"
                value={details.jobTitle}
                placeholder="Web Developer"
                onChange={(event) => update("jobTitle", event.target.value)}
            />

            <TagsField
                label="Languages"
                value={details.knownLanguages}
                data={LANGUAGES}
                placeholder="Tagalog, English"
                onChange={(value) => update("knownLanguages", value)}
            />

            <Textarea
                label="Summary"
                value={details.summary}
                placeholder="Tell me something about yourself"
                onChange={(event) => update("summary", event.target.value)}
                rows={2}
            />

            <FileInput
                label="Profile picture"
                placeholder="Choose an image"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImage}
            />
            <Alert
                color="gray"
                icon={
                    details.profilePicture ? (
                        <CheckCircleIcon width={20} height={20} />
                    ) : (
                        <XCircleIcon width={20} height={20} />
                    )
                }
            >
                {details.profilePicture
                    ? "You have uploaded your profile picture"
                    : "You have not yet uploaded your profile picture"}
            </Alert>
        </EditorSection>
    )
}
