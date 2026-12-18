import { expect, test as base } from "@playwright/test"

export const test = base.extend<{ strictStyles: void }>({
    strictStyles: [
        async ({ context }, run) => {
            const breaches: string[] = []
            await context.exposeBinding("__reportStyleBreach", (_source, breach: string) => {
                breaches.push(breach)
            })
            await context.addInitScript(() => {
                const report = (breach: string) =>
                    (window as unknown as { __reportStyleBreach: (breach: string) => void }).__reportStyleBreach(breach)
                document.addEventListener("securitypolicyviolation", (event) =>
                    report(
                        `${event.effectiveDirective} ${event.blockedURI} at ${event.sourceFile}:${event.lineNumber}`,
                    ),
                )
                new MutationObserver(() => {
                    for (const style of document.querySelectorAll("style:not([data-vite-dev-id])"))
                        report(`<style> element: ${style.outerHTML.slice(0, 200)}`)
                }).observe(document, { childList: true, subtree: true })
            })

            await run()

            for (const page of context.pages()) await page.evaluate(() => new Promise(requestAnimationFrame))
            expect(breaches, "CSP violations and <style> elements").toEqual([])
        },
        { auto: true },
    ],
})
