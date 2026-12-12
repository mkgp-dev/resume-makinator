import type { ReactNode } from "react"
import classes from "@/shared/ui/SectionCard.module.css"

export default function SectionCard({ children }: { children: ReactNode }) {
    return <section className={classes.card}>{children}</section>
}
