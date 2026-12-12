import { View, Text, StyleSheet } from "@react-pdf/renderer"
import Dot from "@/features/viewer/components/icons/Dot"
import type { TemplateId } from "@/entities/resume/types"

type BulletSummaryProps = {
    lines: string[]
    variant: TemplateId
    baseFontSize: number
}

export default function BulletSummary({ lines, variant, baseFontSize }: BulletSummaryProps) {
    const isClassic = variant === "classic"

    const styles = StyleSheet.create({
        list: {
            flexDirection: "column",
            ...(isClassic ? { marginTop: 3 } : {}),
        },
        listItem: {
            flexDirection: "row",
            alignItems: isClassic ? "flex-start" : undefined,
            gap: isClassic ? undefined : 2,
            marginBottom: isClassic ? 2 : 0,
        },
        bullet: {
            width: Math.round(baseFontSize * 0.6) + 4,
            textAlign: "center",
        },
        dot: {
            marginTop: 5,
            marginRight: 4,
        },
        listText: {
            flex: 1,
        },
    })

    return (
        <View style={styles.list}>
            {lines
                .filter((line) => line.trim().length > 0)
                .map((line, lineIndex) => (
                    <View key={lineIndex} style={styles.listItem}>
                        {isClassic ? <Dot style={styles.dot} /> : <Text style={styles.bullet}>•</Text>}
                        <Text style={styles.listText}>{line}</Text>
                    </View>
                ))}
        </View>
    )
}
