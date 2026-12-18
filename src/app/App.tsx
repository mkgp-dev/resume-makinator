import { Suspense, lazy, useEffect } from "react"
import Default from "@/widgets/layout/Default"
import { getDocumentTitle } from "@/app/seo"
import { useActivePage } from "@/shared/lib/navigation"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import classes from "@/app/App.module.css"

const Editor = lazy(() => import("@/app/Editor"))

const spinner = (
    <div className={classes.loading}>
        <span className={classes.spinner} />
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
