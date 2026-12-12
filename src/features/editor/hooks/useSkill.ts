import { useResumeStore } from "@/entities/resume/store/useResumeStore"

export function useSkillHook() {
    const common = useResumeStore((state) => state.softSkills)
    const update = useResumeStore((state) => state.updateSkills)

    return { common, update }
}
