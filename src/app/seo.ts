import { PAGE_NAMES, type ActivePage } from "@/shared/lib/navigation"

export const SITE_TITLE = "Resume Makinator | Free Online Resume Builder"

export const getDocumentTitle = (page: ActivePage) => {
    if (!page) return SITE_TITLE
    return `${PAGE_NAMES[page]} | Resume Makinator`
}
