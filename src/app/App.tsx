import { Suspense, lazy, useEffect } from "react"
import Default from "@/widgets/layout/Default"
import { getDocumentTitle } from "@/app/seo"
import { useActivePage } from "@/shared/lib/navigation"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import classes from "@/app/App.module.css"

const savedResumeRead = () =>
    new Promise<void>((resolve) => {
        if (useResumeStore.getState().hasHydrated) return resolve()
        const stop = useResumeStore.subscribe((state) => {
            if (!state.hasHydrated) return
            stop()
            resolve()
        })
    })

const Editor = lazy(async () => {
    const [editor] = await Promise.all([import("@/app/Editor"), savedResumeRead()])
    return editor
})

const spinner = (
    <div className={classes.loading}>
        <span className={classes.spinner} />
    </div>
)

export default function App() {
    const page = useActivePage()

    useEffect(() => {
        document.title = getDocumentTitle(page)
    }, [page])

    if (!page) return <Default />

    return (
        <Suspense fallback={spinner}>
            <Editor page={page} />
        </Suspense>
    )
}
