import { ArrowRightIcon } from "@heroicons/react/24/outline"
import { useDefaultHook } from "@/features/editor/hooks/useDefault"
import classes from "@/widgets/layout/Default.module.css"

export default function Default() {
    const { buttonStart } = useDefaultHook()

    return (
        <main className={classes.page}>
            <section className={classes.copy} aria-labelledby="landing-title">
                <h1 id="landing-title" className={classes.title}>
                    This is <span className={classes.name}>Resume Makinator</span>
                </h1>
                <p className={classes.pitch}>
                    A simple free resume builder with structured editing and a live preview.
                </p>
                <button type="button" className={classes.start} onClick={buttonStart}>
                    Get started
                    <ArrowRightIcon className={classes.arrow} aria-hidden="true" />
                </button>
                <ul className={classes.facts}>
                    <li>No signup</li>
                    <li>Live preview</li>
                    <li>PDF export</li>
                </ul>
            </section>
        </main>
    )
}
