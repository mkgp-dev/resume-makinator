import { Button } from "@mantine/core"
import {
    ArrowDownTrayIcon,
    ArrowTopRightOnSquareIcon,
    DocumentTextIcon,
    InformationCircleIcon,
    XMarkIcon,
} from "@heroicons/react/24/outline"
import classes from "@/features/viewer/PdfViewer.module.css"

type PdfFallbackProps = {
    url: string | null
    generating: boolean
    failed: boolean
    onGenerate: () => void
    onClose?: () => void
}

export default function PdfFallback({ url, generating, failed, onGenerate, onClose }: PdfFallbackProps) {
    return (
        <div className={classes.viewer}>
            <div className={classes.toolbar} role="toolbar" aria-label="Preview controls">
                <div className={classes.group}>
                    {onClose ? (
                        <button type="button" className={classes.tool} aria-label="Close preview" onClick={onClose}>
                            <XMarkIcon aria-hidden="true" />
                        </button>
                    ) : null}
                    <span className={classes.toolbarLabel}>PDF preview</span>
                </div>
            </div>

            <div className={classes.paperArea}>
                {url ? (
                    <div className={`${classes.notice} ${classes.fallback}`} role="status">
                        <DocumentTextIcon aria-hidden="true" />
                        <h2>PDF ready</h2>
                        <p>Edit your resume and generate again to refresh it.</p>
                        <Button
                            component="a"
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            fullWidth
                            leftSection={
                                <ArrowTopRightOnSquareIcon className={classes.buttonIcon} aria-hidden="true" />
                            }
                        >
                            Open in a new tab
                        </Button>
                        <Button
                            component="a"
                            href={url}
                            download="resume.pdf"
                            variant="default"
                            fullWidth
                            leftSection={<ArrowDownTrayIcon className={classes.buttonIcon} aria-hidden="true" />}
                        >
                            Download PDF
                        </Button>
                    </div>
                ) : (
                    <div className={`${classes.notice} ${classes.fallback}`}>
                        <InformationCircleIcon aria-hidden="true" />
                        <h2>Preview not available here</h2>
                        <p>
                            This browser can&apos;t show the preview. Generate the PDF once, then open it in a new tab
                            or download it.
                        </p>
                        {failed ? <p role="alert">The PDF could not be generated. Try again.</p> : null}
                        <Button fullWidth loading={generating} onClick={onGenerate}>
                            Generate PDF
                        </Button>
                    </div>
                )}
            </div>
        </div>
    )
}
