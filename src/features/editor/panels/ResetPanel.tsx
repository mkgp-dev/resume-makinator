import { Button, Modal } from "@mantine/core"
import { useDisclosure } from "@mantine/hooks"
import { TrashIcon } from "@heroicons/react/24/outline"
import { useDataTransferHook } from "@/features/editor/hooks/useDataTransfer"
import SectionCard from "@/shared/ui/SectionCard"
import classes from "@/features/editor/panels/DataPanels.module.css"

export default function ResetPanel() {
    const { reset } = useDataTransferHook()
    const [opened, { open, close }] = useDisclosure(false)

    const handleConfirm = () => {
        reset()
        close()
    }

    return (
        <SectionCard>
            <Button color="red" fullWidth leftSection={<TrashIcon width={18} height={18} />} onClick={open}>
                Reset
            </Button>
            <p className={classes.warning}>This action will delete all your saved data and cannot be undone.</p>

            <Modal
                opened={opened}
                onClose={close}
                title="Reset everything?"
                size="md"
                centered
                closeButtonProps={{ "aria-label": "Close" }}
                classNames={{ title: classes.title, body: classes.body }}
            >
                <p>
                    This will clear all saved resume information from this browser and reset the editor to its original
                    state.
                </p>
                <p>This action cannot be undone unless you have already exported your data.</p>
                <div className={classes.actions}>
                    <Button variant="default" onClick={close}>
                        Cancel
                    </Button>
                    <Button color="red" onClick={handleConfirm}>
                        Reset
                    </Button>
                </div>
            </Modal>
        </SectionCard>
    )
}
