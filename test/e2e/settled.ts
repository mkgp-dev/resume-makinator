import type { Page } from "@playwright/test"

export const settled = (page: Page) =>
    page.evaluate(
        () =>
            new Promise<void>((resolve) => {
                let last = ""
                let sameFrames = 0
                const check = () => {
                    const boxes = [...document.querySelectorAll("[data-testid=sortable-item]")].map((item) => {
                        const { top, height } = item.getBoundingClientRect()
                        return `${top} ${height}`
                    })
                    sameFrames = boxes.join() === last ? sameFrames + 1 : 0
                    last = boxes.join()
                    if (sameFrames === 5) resolve()
                    else requestAnimationFrame(check)
                }
                check()
            }),
    )
