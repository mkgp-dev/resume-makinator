import type { ChangeEventHandler } from "react"
import { useResumeStore } from "@/entities/resume/store/useResumeStore"
import { validateProfileImage } from "@/entities/resume/validation/image"
import { normalizeTemplateId } from "@/entities/resume/validation/template"

export function useBackgroundHook() {
    const details = useResumeStore((state) => state.personalDetails)
    const update = useResumeStore((state) => state.updateDetails)
    const config = useResumeStore((state) => state.configuration)
    const template = useResumeStore((state) => state.updateTemplate)

    const handleImage: ChangeEventHandler<HTMLInputElement> = (event) => {
        const file = event.target.files?.[0]
        if (!file || !validateProfileImage(file)) return

        const reader = new FileReader()
        reader.onload = () => {
            if (typeof reader.result !== "string") return
            update("profilePicture", reader.result)
            template(normalizeTemplateId(config.template), "enablePicture", true)
        }
        reader.readAsDataURL(file)
    }

    return { details, update, handleImage }
}
