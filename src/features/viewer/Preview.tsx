import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import { useState, useEffect, useRef, useCallback } from "react"
import { useDebouncedValue } from "@mantine/hooks"
import PdfViewer from "@/features/viewer/PdfViewer"
import PdfFallback from "@/features/viewer/PdfFallback"
import { useShallow } from "zustand/react/shallow"
import type { ResumeStore } from "@/entities/resume/store/useResumeStore"
import type { ResumePreviewData } from "@/entities/resume/types"

const DEBOUNCE_MS = 300

const loadPdfModules = async () => {
    globalThis.Buffer = (await import("buffer")).Buffer
    await import("@/features/viewer/components/fonts/FontRegister")

    const [{ pdf }, { default: Render }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/features/viewer/Render"),
    ])

    return { pdf, Render }
}

const previewDataSelector = (state: ResumeStore): ResumePreviewData => ({
    personalDetails: state.personalDetails,
    education: state.education,
    references: state.references,
    softSkills: state.softSkills,
    coreSkills: state.coreSkills,
    workExperiences: state.workExperiences,
    personalProjects: state.personalProjects,
    certificates: state.certificates,
    achievements: state.achievements,
    configuration: state.configuration,
    enableInRender: state.enableInRender,
    template: state.template,
})

export default function Preview({ onClose }: { onClose?: () => void }) {
    const previewData = useResumeStore(useShallow(previewDataSelector))
    const [debouncedData] = useDebouncedValue(previewData, DEBOUNCE_MS)
    const empty = debouncedData.personalDetails.fullName.trim() === ""
    const [pdfUrl, setPdfUrl] = useState<string | null>(null)
    const [isGenerating, setIsGenerating] = useState(false)
    const [hasFailed, setHasFailed] = useState(false)
    const [viewerUnavailable, setViewerUnavailable] = useState(false)
    const [fallbackPdfData, setFallbackPdfData] = useState<ResumePreviewData | null>(null)
    const requestIdRef = useRef(0)
    const pdfUrlRef = useRef<string | null>(null)
    const markViewerUnavailable = useCallback(() => setViewerUnavailable(true), [])

    useEffect(() => {
        pdfUrlRef.current = pdfUrl
    }, [pdfUrl])

    useEffect(() => {
        return () => {
            requestIdRef.current += 1
            if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current)
        }
    }, [])

    const generateDocument = async (data: ResumePreviewData) => {
        const requestId = ++requestIdRef.current
        setIsGenerating(true)
        setHasFailed(false)

        try {
            const { pdf, Render } = await loadPdfModules()
            const blob = await pdf(<Render data={data} />).toBlob()
            const nextObjectUrl = URL.createObjectURL(blob)

            if (requestId !== requestIdRef.current) {
                URL.revokeObjectURL(nextObjectUrl)
                return null
            }

            setPdfUrl((currentUrl) => {
                if (currentUrl) URL.revokeObjectURL(currentUrl)
                return nextObjectUrl
            })

            return nextObjectUrl
        } catch (error) {
            if (requestId === requestIdRef.current) setHasFailed(true)
            console.error("An error has occurred", error)
            return null
        } finally {
            if (requestId === requestIdRef.current) setIsGenerating(false)
        }
    }

    useEffect(() => {
        if (viewerUnavailable || empty) return

        const frameId = window.requestAnimationFrame(() => {
            void generateDocument(debouncedData)
        })

        return () => {
            window.cancelAnimationFrame(frameId)
        }
    }, [debouncedData, viewerUnavailable, empty])

    if (viewerUnavailable) {
        return (
            <PdfFallback
                url={fallbackPdfData === previewData ? pdfUrl : null}
                generating={isGenerating}
                failed={hasFailed}
                onGenerate={() => {
                    void generateDocument(previewData).then((url) => {
                        if (url) setFallbackPdfData(previewData)
                    })
                }}
                onClose={onClose}
            />
        )
    }

    return (
        <PdfViewer
            url={pdfUrl}
            rendering={isGenerating}
            failed={hasFailed}
            empty={empty}
            onRetry={() => void generateDocument(debouncedData)}
            onUnavailable={markViewerUnavailable}
            onClose={onClose}
        />
    )
}
