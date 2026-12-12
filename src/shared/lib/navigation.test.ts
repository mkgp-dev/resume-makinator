import { describe, expect, it } from "vitest"
import { PAGE_IDS, pageToPath, pathToPage } from "@/shared/lib/navigation"

describe("section paths", () => {
    it("gives each section the path /<id>", () => {
        expect(pageToPath("about")).toBe("/about")
        expect(pageToPath("education")).toBe("/education")
        expect(pageToPath("data")).toBe("/data")
    })

    it.each(PAGE_IDS)("reads %s back from its path", (page) => {
        expect(pathToPage(pageToPath(page))).toBe(page)
    })

    it("maps the landing page to / and back", () => {
        expect(pageToPath("")).toBe("/")
        expect(pathToPage("/")).toBe("")
    })

    it("reads a section path with a trailing slash", () => {
        expect(pathToPage("/education/")).toBe("education")
    })

    it.each(["/nowhere", "/about/extra", "/About", ""])("shows the landing page for %j", (pathname) => {
        expect(pathToPage(pathname)).toBe("")
    })
})
