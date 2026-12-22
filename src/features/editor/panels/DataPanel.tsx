import { Alert, Button, Divider, FileInput, List, Modal } from "@mantine/core"
import { ArrowDownCircleIcon, CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/outline"
import { useEffect, useRef } from "react"
import { useDataTransferHook } from "@/features/editor/hooks/useDataTransfer"
import EditorSection from "@/shared/ui/EditorSection"
import classes from "@/features/editor/panels/DataPanels.module.css"

export default function DataPanel() {
    const {
        dataStatus,
        setDataStatus,
        importData,
        exportData,
        isImporting,
        replacedSettings,
        hasPendingImport,
        confirmImportData,
        cancelImportData,
    } = useDataTransferHook()
    const resetFileRef = useRef<() => void>(null)

    useEffect(() => {
        setDataStatus(null)
    }, [setDataStatus])

    return (
        <EditorSection>
            <Modal
                opened={hasPendingImport}
                onClose={cancelImportData}
                title="Replace current resume data?"
                size="md"
                centered
                closeButtonProps={{ "aria-label": "Close" }}
                classNames={{ title: classes.title, body: classes.body }}
            >
                <p>
                    You already have resume information saved in this browser. Importing this JSON file will replace
                    the current data.
                </p>
                <p>I recommend downloading your current data first so you have a backup before continuing.</p>
                <div className={classes.actions}>
                    <Button variant="default" onClick={cancelImportData}>
                        Cancel
                    </Button>
                    <Button onClick={confirmImportData} disabled={isImporting}>
                        Proceed with import
                    </Button>
                </div>
            </Modal>

            <Button fullWidth leftSection={<ArrowDownCircleIcon width={18} height={18} />} onClick={exportData}>
                Download your data
            </Button>
            <p className={classes.helper}>
                Save a copy of your data to your device. If localStorage is ever reset or corrupted, you can quickly
                import this file to restore everything.
            </p>

            <Divider label="Or" labelPosition="center" classNames={{ label: classes.divider }} />

            <FileInput
                label="Import your data"
                description="Import is limited to JSON files that were previously downloaded from this app. Other JSON files are not supported."
                placeholder="No file selected"
                inputWrapperOrder={["label", "input", "description", "error"]}
                accept="application/json,.json"
                value={null}
                resetRef={resetFileRef}
                onChange={(file) => {
                    resetFileRef.current?.()
                    importData(file)
                }}
                disabled={isImporting}
                leftSection="Browse"
                leftSectionWidth={88}
                leftSectionPointerEvents="none"
                classNames={{ input: classes.file, section: classes.browse }}
            />

            {dataStatus === true && (
                <Alert color="gray" icon={<CheckCircleIcon width={20} height={20} />}>
                    {replacedSettings.length > 0 ? (
                        <>
                            Data import completed. These settings were replaced with defaults:
                            <List size="xs" className={classes.list}>
                                {replacedSettings.map((setting) => (
                                    <List.Item key={setting}>{setting}</List.Item>
                                ))}
                            </List>
                        </>
                    ) : (
                        "Data import completed without issues"
                    )}
                </Alert>
            )}

            {dataStatus === false && (
                <Alert color="gray" icon={<XCircleIcon width={20} height={20} />}>
                    The selected file does not match the required format
                </Alert>
            )}
        </EditorSection>
    )
}
