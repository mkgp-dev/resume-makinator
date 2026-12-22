import { TextInput, Textarea } from "@mantine/core"
import { useBackgroundHook } from "@/features/editor/hooks/useBackground"
import EditorSection from "@/shared/ui/EditorSection"
import classes from "@/features/editor/forms/InformationForm.module.css"

export default function InformationForm() {
    const { details, update } = useBackgroundHook()

    return (
        <EditorSection>
            <Textarea
                label="Address"
                value={details.defaultAddress}
                placeholder="Street, State, City, Zipcode, Country"
                onChange={(event) => update("defaultAddress", event.target.value)}
                rows={2}
            />

            <TextInput
                label="Email"
                value={details.defaultEmail}
                placeholder="mkgpdev@gmail.com"
                onChange={(event) => update("defaultEmail", event.target.value)}
            />

            <TextInput
                type="number"
                label="Phone number"
                value={details.defaultPhoneNumber}
                placeholder="639123456789"
                onChange={(event) => update("defaultPhoneNumber", event.target.value)}
            />

            <div className={classes.profiles}>
                <TextInput
                    label="Github (Optional)"
                    value={details.socialGithub}
                    placeholder="mkgp-dev"
                    onChange={(event) => update("socialGithub", event.target.value)}
                />

                <TextInput
                    label="Linkedin (Optional)"
                    value={details.socialLinkedin}
                    placeholder="mkgp-dev"
                    onChange={(event) => update("socialLinkedin", event.target.value)}
                />
            </div>
        </EditorSection>
    )
}
