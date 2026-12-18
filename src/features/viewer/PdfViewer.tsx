import { useCallback, useEffect, useRef, useState } from "react"
import { Button, Menu } from "@mantine/core"
import { useDebouncedValue, useElementSize, useMediaQuery, useMergedRef } from "@mantine/hooks"
import {
    ArrowDownTrayIcon,
    ArrowPathIcon,
    ArrowTopRightOnSquareIcon,
    CheckIcon,
    ChevronDownIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    DocumentTextIcon,
    ExclamationTriangleIcon,
    XMarkIcon,
} from "@heroicons/react/24/outline"
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import type { PDFDocumentProxy, PDFPageProxy, PDFWorker } from "pdfjs-dist"
import classes from "@/features/viewer/PdfViewer.module.css"

type ZoomMode = "page" | "width" | 50 | 75 | 100 | 125 | 150

type LoadedDocument = { url: string; pdf: PDFDocumentProxy; pages: PDFPageProxy[] }

type PdfViewerProps = {
    url: string | null
    rendering: boolean
    failed: boolean
    empty: boolean
    onRetry: () => void
    onClose?: () => void
}

const ZOOM_LABELS: Record<ZoomMode, string> = {
    page: "Fit page",
    width: "Fit width",
    50: "50%",
    75: "75%",
    100: "100%",
    125: "125%",
    150: "150%",
}

const PERCENT_ZOOMS = [50, 75, 100, 125, 150] as const

const CSS_PX_PER_PT = 96 / 72

const paperStyle = (zoom: ZoomMode, page: PDFPageProxy) => {
    const { width, height } = page.getViewport({ scale: 1 })
    const cssWidth =
        zoom === "page"
            ? `min(100cqw, ${(100 * width) / height}cqh)`
            : zoom === "width"
              ? "100cqw"
              : `${(width * CSS_PX_PER_PT * zoom) / 100}px`
    return { width: cssWidth, aspectRatio: `${width} / ${height}` }
}

let sharedWorker: Promise<PDFWorker> | null = null

const startWorker = (Pdfjs: typeof PDFWorker) =>
    (sharedWorker ??= new Promise<PDFWorker>((resolve, reject) => {
        const worker = new Worker(workerUrl, { type: "module" })
        worker.addEventListener("message", () => resolve(Pdfjs.create({ port: worker })), { once: true })
        worker.addEventListener(
            "error",
            () => {
                worker.terminate()
                sharedWorker = null
                reject(new Error("The PDF worker did not load"))
            },
            { once: true },
        )
    }))

const loadDocument = async (url: string): Promise<LoadedDocument> => {
    const { getDocument, PDFWorker } = await import("pdfjs-dist")
    const pdf = await getDocument({ url, worker: await startWorker(PDFWorker) }).promise
    const pages = await Promise.all(Array.from({ length: pdf.numPages }, (_, index) => pdf.getPage(index + 1)))
    return { url, pdf, pages }
}

function PageCanvas({ page, onFailed }: { page: PDFPageProxy; onFailed: () => void }) {
    const { ref: sizeRef, width } = useElementSize()
    const [renderWidth] = useDebouncedValue(width, 150, { leading: true })
    const holderRef = useRef<HTMLDivElement>(null)
    const ref = useMergedRef(sizeRef, holderRef)

    useEffect(() => {
        const holder = holderRef.current
        if (!holder || renderWidth === 0) return
        const canvas = document.createElement("canvas")
        const scale = (renderWidth * window.devicePixelRatio) / page.getViewport({ scale: 1 }).width
        const viewport = page.getViewport({ scale })
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        const task = page.render({ canvas, viewport })
        task.promise.then(
            () => holder.replaceChildren(canvas),
            (error: unknown) => {
                if (!(error instanceof Error && error.name === "RenderingCancelledException")) onFailed()
            },
        )
        return () => task.cancel()
    }, [page, renderWidth, onFailed])

    return <div ref={ref} className={classes.canvasHolder} />
}

export default function PdfViewer({ url, rendering, failed, empty, onRetry, onClose }: PdfViewerProps) {
    const [doc, setDoc] = useState<LoadedDocument | null>(null)
    const [failedUrl, setFailedUrl] = useState<string | null>(null)
    const [zoom, setZoom] = useState<ZoomMode>("page")
    const wide = useMediaQuery("(min-width: 48em)", undefined, { getInitialValueInEffect: false })
    const fit = wide ? zoom : "width"
    const [currentPage, setCurrentPage] = useState(1)
    const areaRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!url) return
        let active = true
        loadDocument(url).then(
            (next) => {
                if (active) setDoc(next)
                else void next.pdf.loadingTask.destroy()
            },
            (error: unknown) => {
                console.error("The preview could not be drawn", error)
                if (active) setFailedUrl(url)
            },
        )
        return () => {
            active = false
        }
    }, [url])

    useEffect(() => () => void doc?.pdf.loadingTask.destroy(), [doc])

    const markFailed = useCallback(() => setFailedUrl(url), [url])
    const pageCount = doc?.pages.length ?? 0
    const shownPage = Math.min(currentPage, pageCount)
    const drawFailed = url !== null && failedUrl === url
    const busy = rendering || (url !== null && doc?.url !== url && !drawFailed)
    const state = empty ? "empty" : failed || drawFailed ? "failed" : doc ? "rendered" : "loading"
    const hasDocument = state === "rendered" && url !== null

    const papers = () => areaRef.current?.querySelectorAll<HTMLElement>("article") ?? []

    const goToPage = (pageNumber: number) => {
        setCurrentPage(pageNumber)
        papers()[pageNumber - 1]?.scrollIntoView({ block: "start" })
    }

    const syncPageWithScroll = () => {
        const area = areaRef.current
        if (!area) return
        let visible = 1
        papers().forEach((paper, index) => {
            if (paper.offsetTop <= area.scrollTop + area.clientHeight / 2) visible = index + 1
        })
        setCurrentPage(visible)
    }

    return (
        <div className={classes.viewer}>
            <div className={classes.toolbar} role="toolbar" aria-label="Preview controls">
                <div className={classes.group}>
                    {onClose ? (
                        <>
                            <button type="button" className={classes.tool} aria-label="Close preview" onClick={onClose}>
                                <XMarkIcon aria-hidden="true" />
                            </button>
                            <span className={classes.separator} />
                        </>
                    ) : null}
                    {wide ? (
                        <button
                            type="button"
                            className={classes.tool}
                            aria-label="Previous page"
                            disabled={!hasDocument || shownPage <= 1}
                            onClick={() => goToPage(shownPage - 1)}
                        >
                            <ChevronLeftIcon aria-hidden="true" />
                        </button>
                    ) : null}
                    <span className={classes.pageNumber}>
                        <span className={classes.visuallyHidden}>Page </span>
                        {hasDocument ? `${shownPage} / ${pageCount}` : "– / –"}
                    </span>
                    {wide ? (
                        <button
                            type="button"
                            className={classes.tool}
                            aria-label="Next page"
                            disabled={!hasDocument || shownPage >= pageCount}
                            onClick={() => goToPage(shownPage + 1)}
                        >
                            <ChevronRightIcon aria-hidden="true" />
                        </button>
                    ) : null}
                </div>

                {wide ? (
                    <Menu
                        position="bottom"
                        width={152}
                        withinPortal={false}
                        withInitialFocusPlaceholder={false}
                        classNames={{ dropdown: classes.menu, item: classes.menuItem }}
                    >
                        <Menu.Target>
                            <button
                                type="button"
                                className={classes.zoom}
                                aria-label={`Zoom: ${ZOOM_LABELS[zoom]}`}
                                disabled={!hasDocument}
                            >
                                <span className={classes.zoomFace}>
                                    {ZOOM_LABELS[zoom]}
                                    <ChevronDownIcon aria-hidden="true" />
                                </span>
                            </button>
                        </Menu.Target>
                        <Menu.Dropdown aria-label="Zoom">
                            {(["page", "width"] as const).map((mode) => (
                                <ZoomItem key={mode} mode={mode} selected={zoom === mode} onSelect={setZoom} />
                            ))}
                            <Menu.Divider />
                            {PERCENT_ZOOMS.map((mode) => (
                                <ZoomItem key={mode} mode={mode} selected={zoom === mode} onSelect={setZoom} />
                            ))}
                        </Menu.Dropdown>
                    </Menu>
                ) : null}

                <div className={`${classes.group} ${classes.actions}`}>
                    {hasDocument ? (
                        <>
                            <a className={classes.tool} href={url} download="resume.pdf" aria-label="Download PDF">
                                <ArrowDownTrayIcon aria-hidden="true" />
                            </a>
                            <a
                                className={classes.tool}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Open PDF in a new tab"
                            >
                                <ArrowTopRightOnSquareIcon aria-hidden="true" />
                            </a>
                        </>
                    ) : (
                        <>
                            <button type="button" className={classes.tool} aria-label="Download PDF" disabled>
                                <ArrowDownTrayIcon aria-hidden="true" />
                            </button>
                            <button type="button" className={classes.tool} aria-label="Open PDF in a new tab" disabled>
                                <ArrowTopRightOnSquareIcon aria-hidden="true" />
                            </button>
                        </>
                    )}
                </div>

                {busy && !empty ? (
                    <div className={classes.progress} role="progressbar" aria-label="Rendering preview" />
                ) : null}
            </div>

            <div
                ref={areaRef}
                className={classes.paperArea}
                role="region"
                aria-label="Resume pages"
                tabIndex={0}
                onScroll={syncPageWithScroll}
            >
                {state === "rendered" && doc ? (
                    doc.pages.map((page) => (
                        <article
                            key={`${page.pageNumber}`}
                            className={classes.paper}
                            aria-label={`Page ${page.pageNumber}`}
                            style={paperStyle(fit, page)}
                        >
                            <PageCanvas page={page} onFailed={markFailed} />
                        </article>
                    ))
                ) : (
                    <div className={classes.ghost}>
                        {state === "loading" ? (
                            <div className={classes.notice} role="status">
                                <h2>Rendering preview</h2>
                                <p>The first page appears in a moment.</p>
                            </div>
                        ) : state === "empty" ? (
                            <div className={classes.notice}>
                                <DocumentTextIcon aria-hidden="true" />
                                <h2>Nothing to preview yet</h2>
                                <p>Add your name in About You and the first page appears here.</p>
                            </div>
                        ) : (
                            <div className={classes.notice} role="alert">
                                <ExclamationTriangleIcon aria-hidden="true" />
                                <h2>Preview failed</h2>
                                <p>The PDF could not be rendered. Your resume data was not changed.</p>
                                <Button
                                    leftSection={<ArrowPathIcon className={classes.buttonIcon} aria-hidden="true" />}
                                    onClick={onRetry}
                                >
                                    Retry
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

function ZoomItem({
    mode,
    selected,
    onSelect,
}: {
    mode: ZoomMode
    selected: boolean
    onSelect: (mode: ZoomMode) => void
}) {
    return (
        <Menu.Item
            aria-current={selected ? "true" : undefined}
            rightSection={<CheckIcon className={classes.check} aria-hidden="true" />}
            onClick={() => onSelect(mode)}
        >
            {ZOOM_LABELS[mode]}
        </Menu.Item>
    )
}
