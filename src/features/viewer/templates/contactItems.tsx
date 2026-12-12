import type { ReactElement } from "react"
import Home from "@/features/viewer/components/icons/Home"
import Mail from "@/features/viewer/components/icons/Mail"
import Phone from "@/features/viewer/components/icons/Phone"
import Github from "@/features/viewer/components/icons/Github"
import Linkedin from "@/features/viewer/components/icons/Linkedin"
import type { PersonalDetails } from "@/entities/resume/types"

export type ContactKey = "address" | "email" | "phone" | "github" | "linkedin"

export type ContactItem = {
    key: ContactKey
    icon: ReactElement
    text: string
    href?: string
}

const DEFAULT_ORDER: readonly ContactKey[] = ["address", "email", "phone", "github", "linkedin"]

export function getContactItems(
    data: PersonalDetails,
    { color, order = DEFAULT_ORDER }: { color?: string; order?: readonly ContactKey[] } = {},
): ContactItem[] {
    const items: Record<ContactKey, ContactItem | null> = {
        address: data.defaultAddress
            ? { key: "address", icon: <Home color={color} />, text: data.defaultAddress }
            : null,
        email: data.defaultEmail ? { key: "email", icon: <Mail color={color} />, text: data.defaultEmail } : null,
        phone: data.defaultPhoneNumber
            ? { key: "phone", icon: <Phone color={color} />, text: `+${data.defaultPhoneNumber}` }
            : null,
        github: data.socialGithub
            ? {
                  key: "github",
                  icon: <Github color={color} />,
                  text: data.socialGithub,
                  href: `https://github.com/${data.socialGithub}`,
              }
            : null,
        linkedin: data.socialLinkedin
            ? {
                  key: "linkedin",
                  icon: <Linkedin color={color} />,
                  text: data.socialLinkedin,
                  href: `https://www.linkedin.com/in/${data.socialLinkedin}`,
              }
            : null,
    }
    return order.flatMap((key) => items[key] ?? [])
}
