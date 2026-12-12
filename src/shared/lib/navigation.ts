import { useSyncExternalStore } from "react"

export type PageId =
    | "about"
    | "information"
    | "education"
    | "skill"
    | "work"
    | "project"
    | "certificate"
    | "achievement"
    | "reference"
    | "config"
    | "data"

export type ActivePage = PageId | ""

export const PAGE_IDS: PageId[] = [
    "about",
    "information",
    "education",
    "skill",
    "work",
    "project",
    "certificate",
    "achievement",
    "reference",
    "config",
    "data",
]

export const PAGE_NAMES: Record<PageId, string> = {
    about: "About You",
    information: "Contact Info",
    education: "Education",
    skill: "Skills",
    work: "Work Experience",
    project: "Personal Projects",
    certificate: "Certificates",
    achievement: "Achievements",
    reference: "References",
    config: "Template Settings",
    data: "Transfer Data",
}

export const pageToPath = (page: ActivePage) => `/${page}`

export const pathToPage = (pathname: string): ActivePage => {
    const segment = pathname.replace(/^\/|\/$/g, "")
    return PAGE_IDS.find((id) => id === segment) ?? ""
}

const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
    listeners.add(listener)
    window.addEventListener("popstate", listener)
    return () => {
        listeners.delete(listener)
        window.removeEventListener("popstate", listener)
    }
}

const getActivePage = () => pathToPage(window.location.pathname)

export const navigate = (page: PageId) => {
    if (getActivePage() === page) return
    window.history.pushState(null, "", pageToPath(page))
    listeners.forEach((listener) => listener())
}

export const useActivePage = () => useSyncExternalStore(subscribe, getActivePage)
