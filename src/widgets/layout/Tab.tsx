import { Suspense, lazy } from "react"
import { Loader } from "@mantine/core"
import type { ActivePage } from "@/shared/lib/navigation"
import type { PageId } from "@/shared/lib/navigation"
import motion from "@/shared/ui/motion.module.css"
import classes from "@/widgets/layout/Shell.module.css"

type TabProps = {
    active: ActivePage
}

const TAB_COMPONENTS: Record<PageId, ReturnType<typeof lazy>> = {
    about: lazy(() => import("@/features/editor/tabs/About")),
    information: lazy(() => import("@/features/editor/tabs/Information")),
    education: lazy(() => import("@/features/editor/tabs/Education")),
    skill: lazy(() => import("@/features/editor/tabs/Skill")),
    work: lazy(() => import("@/features/editor/tabs/Work")),
    project: lazy(() => import("@/features/editor/tabs/Project")),
    certificate: lazy(() => import("@/features/editor/tabs/Certificate")),
    achievement: lazy(() => import("@/features/editor/tabs/Achievement")),
    reference: lazy(() => import("@/features/editor/tabs/Reference")),
    config: lazy(() => import("@/features/editor/tabs/Configuration")),
    data: lazy(() => import("@/features/editor/tabs/Data")),
}

export default function Tab({ active }: TabProps) {
    if (!active) return null

    const ActiveTab = TAB_COMPONENTS[active]

    return (
        <div key={active} className={`${classes.tab} ${motion.fadeIn}`}>
            <Suspense
                fallback={
                    <div className={classes.tabLoading}>
                        <Loader size="sm" />
                    </div>
                }
            >
                <ActiveTab />
            </Suspense>
        </div>
    )
}
