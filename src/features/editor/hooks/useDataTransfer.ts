import { useState, type ChangeEvent } from "react"
import { useInterfaceStore } from "@/shared/store/useInterfaceStore"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import { readResumeFile, writeResumeFile } from "@/entities/resume/lib/importExport"
import { MAX_IMPORT_SIZE_BYTES, isJsonFile } from "@/entities/resume/validation/import"
import { useShallow } from "zustand/react/shallow"

const hasText = (value: unknown) => typeof value === "string" && value.trim().length > 0

const hasExistingResumeContent = () => {
    const state = useResumeStore.getState()
    const details = state.personalDetails

    return (
        hasText(details.fullName) ||
        hasText(details.jobTitle) ||
        hasText(details.defaultAddress) ||
        hasText(details.defaultEmail) ||
        hasText(details.defaultPhoneNumber) ||
        hasText(details.socialGithub) ||
        hasText(details.socialLinkedin) ||
        hasText(details.summary) ||
        hasText(details.profilePicture) ||
        details.knownLanguages.length > 0 ||
        state.education.length > 0 ||
        state.references.length > 0 ||
        state.softSkills.length > 0 ||
        state.coreSkills.length > 0 ||
        state.workExperiences.length > 0 ||
        state.personalProjects.length > 0 ||
        state.certificates.length > 0 ||
        state.achievements.length > 0
    )
}

export function useDataTransferHook() {
    const [isImporting, setIsImporting] = useState(false)
    const [pendingImportFile, setPendingImportFile] = useState<File | null>(null)
    const [replacedSettings, setReplacedSettings] = useState<string[]>([])

    const { setData, reset } = useResumeStore(
        useShallow((state) => ({
            setData: state.setData,
            reset: state.resetData,
        })),
    )

    const { dataStatus, setDataStatus } = useInterfaceStore(
        useShallow((state) => ({
            dataStatus: state.dataStatus,
            setDataStatus: state.updateStatus,
        })),
    )

    const exportData = () => {
        const timestamp = Math.floor(Date.now() / 1000)
        const fileName = `resume-data-${timestamp}.json`

        const file = new Blob([writeResumeFile(useResumeStore.getState())], {
            type: "application/json",
        })
        const url = URL.createObjectURL(file)

        const a = document.createElement("a")
        a.href = url
        a.download = fileName
        a.click()

        URL.revokeObjectURL(url)
    }

    const readImportFile = (file: File) => {
        setIsImporting(true)
        if (!isJsonFile(file) || file.size > MAX_IMPORT_SIZE_BYTES) {
            setDataStatus(false)
            setIsImporting(false)
            setPendingImportFile(null)
            return
        }

        const reader = new FileReader()
        reader.onload = (e: ProgressEvent<FileReader>) => {
            try {
                const replaced: string[] = []
                const sanitized = readResumeFile(e.target?.result as string, (setting) => {
                    replaced.push(setting)
                })

                if (!sanitized) {
                    setDataStatus(false)
                    return
                }

                setData(sanitized)
                setReplacedSettings(replaced)
                setDataStatus(true)
            } catch {
                setDataStatus(false)
            } finally {
                setIsImporting(false)
                setPendingImportFile(null)
            }
        }
        reader.onerror = () => {
            setDataStatus(false)
            setIsImporting(false)
            setPendingImportFile(null)
        }
        reader.readAsText(file)
    }

    const importData = (event: ChangeEvent<HTMLInputElement>) => {
        const input = event.target
        const file = event.target.files?.[0]
        if (!file) return
        input.value = ""

        if (hasExistingResumeContent()) {
            setPendingImportFile(file)
            return
        }

        readImportFile(file)
    }

    const confirmImportData = () => {
        if (!pendingImportFile) return
        readImportFile(pendingImportFile)
    }

    const cancelImportData = () => {
        setPendingImportFile(null)
    }

    return {
        dataStatus,
        setDataStatus,
        reset,
        importData,
        exportData,
        isImporting,
        replacedSettings,
        hasPendingImport: pendingImportFile !== null,
        confirmImportData,
        cancelImportData,
    }
}
