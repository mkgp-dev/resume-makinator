import { Suspense, lazy } from "react"
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline"
import Tab from "@/widgets/layout/Tab"
import Navigation from "@/widgets/layout/Navigation"
import Card from "@/shared/ui/Card"
import Toast from "@/shared/ui/Toast"
import PrivacyModal from "@/widgets/modals/Privacy"
import Footer from "@/widgets/layout/Footer"
import { useInterfaceStore } from "@/shared/store/useInterfaceStore"
import type { PageId } from "@/shared/lib/navigation"
import "@/app/mantine.css"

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
    return (
        <div className="editor-app-shell">
            <div className="mx-auto flex min-h-screen w-full max-w-[1700px] flex-col px-4 pb-5 pt-4 sm:px-6 lg:h-screen lg:gap-4 lg:pl-28 lg:pr-6 lg:pt-6 xl:pl-32">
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
                <Navigation active={page} />
                <main className="flex flex-1 flex-col gap-5 lg:min-h-0 lg:flex-row lg:gap-6">
                    <section className="editor-panel-surface editor-left-pane relative overflow-hidden rounded-[0.65rem] px-4 py-4 sm:px-5 lg:min-h-0 lg:w-[min(44vw,37rem)] lg:flex-none lg:px-6 lg:py-5">
                        <div className="relative lg:h-full">
                            <div className="primary-scroll -mx-1 px-1 overflow-visible lg:h-full lg:overflow-x-hidden lg:overflow-y-auto lg:pb-6 lg:pr-3">
                                <Tab active={page} />
                            </div>
                        </div>
                    </section>

                    <section data-testid="editor-preview-panel" className="min-h-[24rem] flex-1 lg:min-h-0">
                        <Card noPadding={true} isPreview={true}>
                            <Suspense
                                fallback={
                                    <div className="flex h-full min-h-[24rem] items-center justify-center text-sm text-slate-500">
                                        L<span className="loading loading-spinner loading-lg text-primary" />
                                    </div>
                                }
                            >
                                <Preview />
                            </Suspense>
                        </Card>
                    </section>
                </main>

                <Footer />
            </div>
        </div>
    )
}
