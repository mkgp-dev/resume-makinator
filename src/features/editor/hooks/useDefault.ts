import { navigate } from "@/shared/lib/navigation"

export function useDefaultHook() {
    const buttonStart = () => navigate("about")

    return { buttonStart }
}
