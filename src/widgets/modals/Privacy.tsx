import { Button, Modal } from "@mantine/core"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import classes from "@/widgets/modals/Privacy.module.css"

type PrivacyModalProps = {
    reopened: boolean
    onClose: () => void
}

export default function PrivacyModal({ reopened, onClose }: PrivacyModalProps) {
    const acknowledged = useResumeStore((state) => state.hasAcknowledgedPrivacy)
    const acknowledge = useResumeStore((state) => state.setPrivacy)

    const handleAcknowledge = () => {
        acknowledge()
        onClose()
    }

    return (
        <Modal
            opened={!acknowledged || reopened}
            onClose={onClose}
            title="Privacy & Security Notice"
            size="lg"
            centered
            closeOnEscape={acknowledged}
            closeOnClickOutside={acknowledged}
            withCloseButton={acknowledged}
            closeButtonProps={{ "aria-label": "Close privacy notice" }}
            classNames={{ title: classes.title, body: classes.body }}
        >
            <p>
                I do not <strong>store</strong> your resume information on my server. Your resume data is kept locally
                in your browser’s storage, so your information stays on your device and under your control. This design
                greatly reduces the risk of data exposure from my side, because there is no central database for anyone
                to hack or leak.
            </p>

            <p>
                However, <strong>local storage is still part of your browser</strong>, which means your data can be at
                risk if:
            </p>

            <ul>
                <li>
                    Your device is infected with malware (especially <strong>browser-stealer</strong> tools that can
                    grab saved data, cookies, autofill info, or local storage).
                </li>
                <li>You use this tool on a shared or public computer.</li>
                <li>You install untrusted browser extensions that can read or modify page data.</li>
            </ul>

            <p>Please keep your device and browser secure.</p>

            <ul>
                <li>Use a trusted, up-to-date browser.</li>
                <li>Avoid untrusted extensions or software.</li>
                <li>Don’t use this tool on public or shared machines if your data is sensitive.</li>
            </ul>

            <div className={classes.actions}>
                <Button onClick={handleAcknowledge}>I understand</Button>
            </div>
        </Modal>
    )
}
