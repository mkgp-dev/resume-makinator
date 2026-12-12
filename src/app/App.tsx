import { Suspense, lazy, useEffect } from "react"
import Default from "@/widgets/layout/Default"
import { getDocumentTitle } from "@/app/seo"
import { useActivePage } from "@/shared/lib/navigation"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"

const Editor = lazy(() => import("@/app/Editor"))

const spinner = (
    <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
    </div>
)

export default function App() {
    const page = useActivePage()
    const hasHydrated = useResumeStore((state) => state.hasHydrated)

    useEffect(() => {
        if (!hasHydrated) return
        document.title = getDocumentTitle(page)
    }, [hasHydrated, page])

    if (!hasHydrated) return spinner

    if (!page) return <Default />

    return (
        <Suspense fallback={spinner}>
            <Editor page={page} />
        </Suspense>
    )
}
