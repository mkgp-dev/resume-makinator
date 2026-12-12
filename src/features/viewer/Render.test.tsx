import { describe, expect, it } from "vitest"
import { pdf } from "@react-pdf/renderer"
import "@/features/viewer/components/fonts/FontRegister"
import Render from "@/features/viewer/Render"
import { TEMPLATE_REGISTRY } from "@/features/viewer/templates"
import { validateImportData } from "@/entities/resume/validation/import"

const fixtures = Object.values(
    import.meta.glob<unknown>("/test/fixtures/*.json", { eager: true, import: "default" }),
).map((fixture) => validateImportData(fixture))

describe.each(Object.keys(TEMPLATE_REGISTRY))("the %s template", (templateId) => {
    it("renders its fixture to a non-empty PDF", async () => {
        const data = fixtures.find((fixture) => fixture?.configuration.template === templateId)
        if (!data) throw new Error(`no fixture in test/fixtures uses the ${templateId} template`)

        const blob = await pdf(<Render data={data} />).toBlob()
        const bytes = new Uint8Array(await blob.arrayBuffer())

        expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe("%PDF-")
        expect(bytes.length).toBeGreaterThan(1000)
    }, 30_000)
})
