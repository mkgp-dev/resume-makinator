import { MantineProvider } from "@mantine/core"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import Editor from "@/app/Editor"
import { getDocumentTitle } from "@/app/seo"
import { theme } from "@/app/theme"
import type { PageId } from "@/shared/lib/navigation"

const SECTION_NAMES: [PageId, string][] = [
    ["about", "About You"],
    ["information", "Contact Info"],
    ["education", "Education"],
    ["skill", "Skills"],
    ["work", "Work Experience"],
    ["project", "Personal Projects"],
    ["certificate", "Certificates"],
    ["achievement", "Achievements"],
    ["reference", "References"],
    ["config", "Template Settings"],
    ["data", "Transfer Data"],
]

it.each(SECTION_NAMES)("the %s section's nav label, heading and tab title all read %s", (page, name) => {
    const html = renderToStaticMarkup(
        <MantineProvider theme={theme} forceColorScheme="dark" withCssVariables={false} withGlobalClasses={false}>
            <Editor page={page} />
        </MantineProvider>,
    )
    const navLabels = [...html.matchAll(/<button[^>]*aria-label="([^"]*)"[^>]*aria-current="page"/g)].map(
        ([, label]) => label,
    )
    const headings = [...html.matchAll(/<h1[^>]*>([^<]*)<\/h1>/g)].map(([, heading]) => heading)

    expect({ navLabels, headings, title: getDocumentTitle(page) }).toEqual({
        navLabels: [name],
        headings: [name],
        title: `${name} | Resume Makinator`,
    })
})
