import { View, Text, StyleSheet } from "@react-pdf/renderer"
import BulletSummary from "@/features/viewer/templates/blocks/BulletSummary"
import type { TemplateId, WorkExperienceItem } from "@/entities/resume/types"

type ExperienceProps = {
    items: WorkExperienceItem[]
    variant: TemplateId
    baseFontSize: number
}

export default function Experience({ items, variant, baseFontSize }: ExperienceProps) {
    const isClassic = variant === "classic"

    const styles = StyleSheet.create({
        container: {
            marginBottom: isClassic ? 6 : 10,
        },
        header: {
            flexDirection: "row",
            alignItems: isClassic ? "baseline" : "center",
            justifyContent: "space-between",
            gap: 2,
        },
        title: {
            fontSize: isClassic ? undefined : baseFontSize + 2,
            fontWeight: isClassic ? "bold" : "medium",
        },
        subheader: {
            color: "#6F6F7D",
            ...(isClassic ? { fontSize: 10 } : {}),
        },
        company: {
            ...(isClassic ? { fontSize: 10, marginTop: 1 } : {}),
        },
        lastChild: {
            marginBottom: 0,
        },
    })

    return items.map((item, index) => (
        <View
            key={item.id}
            style={index === items.length - 1 ? [styles.container, styles.lastChild] : styles.container}
        >
            <View style={styles.header}>
                <Text style={styles.title}>{item.jobTitle}</Text>
                <Text style={styles.subheader}>
                    {item.startYear} - {item.endYear}
                </Text>
            </View>
            {item.companyName ? (
                <Text style={isClassic ? styles.company : styles.subheader}>{item.companyName}</Text>
            ) : null}
            {item.bulletType ? (
                <BulletSummary lines={item.bulletSummary} variant={variant} baseFontSize={baseFontSize} />
            ) : (
                <Text>{item.briefSummary}</Text>
            )}
        </View>
    ))
}
