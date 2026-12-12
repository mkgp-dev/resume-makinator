import { version } from "../../../package.json"
import classes from "@/widgets/layout/Shell.module.css"

export default function Footer() {
    return (
        <footer className={classes.footer}>
            <span>RESUME MAKINATOR · v{version}</span>
            <span className={classes.copy}>
                © 2025 Resume Makinator — Developed by Mark Kenneth Pelayo (
                <a href="https://github.com/mkgp-dev" target="_blank" rel="noopener noreferrer">
                    mkgp-dev
                </a>
                )
            </span>
        </footer>
    )
}
