import { Suspense, lazy, useState } from "react"
import { Bars3Icon, DocumentTextIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline"
import { Drawer } from "@mantine/core"
import { useMediaQuery } from "@mantine/hooks"
import Tab from "@/widgets/layout/Tab"
import Navigation from "@/widgets/layout/Navigation"
import Toast from "@/shared/ui/Toast"
import PrivacyModal from "@/widgets/modals/Privacy"
import Footer from "@/widgets/layout/Footer"
import { useInterfaceStore } from "@/shared/store/useInterfaceStore"
import { PAGE_NAMES } from "@/shared/lib/navigation"
import type { PageId } from "@/shared/lib/navigation"
import "@/app/mantine.css"
import classes from "@/widgets/layout/Shell.module.css"

const Preview = lazy(() => import("@/features/viewer/Preview"))

const downloadUnreadableRecord = (record: string) => {
    const url = URL.createObjectURL(new Blob([record], { type: "application/json" }))
    const a = document.createElement("a")
    a.href = url
    a.download = `resume-data-backup-${Math.floor(Date.now() / 1000)}.json`
    a.click()
    URL.revokeObjectURL(url)
}

export default function Editor({ page }: { page: PageId }) {
    const hydrateNotice = useInterfaceStore((state) => state.hydrateNotice)
    const unreadableRecord = useInterfaceStore((state) => state.unreadableRecord)
    const setHydrateNotice = useInterfaceStore((state) => state.setHydrateNotice)
    const [navOpened, setNavOpened] = useState(false)
    const [previewOpened, setPreviewOpened] = useState(false)
    const previewInline = useMediaQuery("(min-width: 75em)", undefined, { getInitialValueInEffect: false })
    const title = PAGE_NAMES[page]

    const preview = (onClose?: () => void) => (
        <Suspense
            fallback={
                <div className="flex flex-1 items-center justify-center">
                    <span className="loading loading-spinner loading-lg text-primary" />
                </div>
            }
        >
            <Preview onClose={onClose} />
        </Suspense>
    )

    const previewButton = (className: string) => (
        <button type="button" className={className} onClick={() => setPreviewOpened(true)}>
            <DocumentTextIcon className={classes.icon} aria-hidden="true" />
            Preview
        </button>
    )

    return (
        <div className={classes.app}>
            <PrivacyModal />
            <Toast
                items={
                    hydrateNotice
                        ? [
                              {
                                  id: "hydrate-failsafe",
                                  text: hydrateNotice,
                                  icon: <ExclamationTriangleIcon className="size-6 shrink-0" />,
                                  variant: "warning",
                                  action: unreadableRecord
                                      ? {
                                            label: "Download copy",
                                            onClick: () => downloadUnreadableRecord(unreadableRecord),
                                        }
                                      : undefined,
                                  onClose: () => setHydrateNotice(null),
                              },
                          ]
                        : []
                }
                placement="top-end"
            />
            <header className={classes.topbar}>
                <button
                    type="button"
                    className={classes.iconButton}
                    aria-label="Open sections"
                    onClick={() => setNavOpened(true)}
                >
                    <Bars3Icon className={classes.icon} aria-hidden="true" />
                </button>
                <span className={classes.topbarTitle} aria-hidden="true">
                    {title}
                </span>
                {previewInline ? null : previewButton(classes.chip)}
            </header>
            <div className={classes.row}>
                <Navigation active={page} opened={navOpened} onClose={() => setNavOpened(false)} />
                <main className={classes.editor}>
                    <div className={classes.sectionHead}>
                        <h1 className={classes.title}>{title}</h1>
                        {previewInline ? null : previewButton(`${classes.chip} ${classes.headPreview}`)}
                    </div>
                    <Tab active={page} />
                </main>
                {previewInline ? (
                    <section data-testid="editor-preview-panel" aria-label="Resume preview" className={classes.preview}>
                        {preview()}
                    </section>
                ) : (
                    <Drawer
                        opened={previewOpened}
                        onClose={() => setPreviewOpened(false)}
                        position="right"
                        title="Resume preview"
                        closeButtonProps={{ "aria-label": "Close preview" }}
                        classNames={{
                            root: classes.drawerRoot,
                            content: classes.drawerContent,
                            header: `${classes.drawerHeader} ${classes.previewHeader}`,
                            title: classes.drawerTitle,
                            body: `${classes.drawerBody} ${classes.previewBody}`,
                        }}
                    >
                        {preview(() => setPreviewOpened(false))}
                    </Drawer>
                )}
            </div>
            <Footer />
        </div>
    )
}
