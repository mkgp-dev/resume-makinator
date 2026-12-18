import type { ReactNode } from "react"
import classes from "@/shared/ui/EditorSection.module.css"

type EditorSectionProps = {
    title?: string
    children: ReactNode
    testId?: string
}

export default function EditorSection({ title, children, testId }: EditorSectionProps) {
    return (
        <section data-testid={testId} className={classes.section}>
            {title ? (
                <div className={classes.header}>
                    <h2 className={classes.title}>{title}</h2>
                    <div aria-hidden="true" className={classes.rule} />
                </div>
            ) : null}
            {children}
        </section>
    )
}
