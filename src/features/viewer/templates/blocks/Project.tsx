import { View, Text, StyleSheet, Link } from "@react-pdf/renderer"
import BulletSummary from "@/features/viewer/templates/blocks/BulletSummary"
import type { ProjectItem, TemplateId } from "@/entities/resume/types"

type ProjectProps = {
    items: ProjectItem[]
    variant: TemplateId
    baseFontSize: number
}

export default function Project({ items, variant, baseFontSize }: ProjectProps) {
    const isClassic = variant === "classic"

    const styles = StyleSheet.create({
        container: {
            marginBottom: isClassic ? 6 : 10,
        },
        name: {
            fontSize: isClassic ? 14 : baseFontSize + 2,
            fontWeight: isClassic ? "bold" : "medium",
            textDecoration: "none",
            color: "#000000",
        },
        nameLink: {
            textDecoration: "none",
            color: "#000000",
        },
        subtitle: {
            color: "#6F6F7D",
            ...(isClassic ? { fontSize: 10 } : {}),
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
            <Text style={styles.name}>
                {item.preview ? (
                    <Link src={item.preview} style={styles.nameLink}>
                        {item.projectName}
                    </Link>
                ) : (
                    item.projectName
                )}
            </Text>
            {item.projectSubtitle ? <Text style={styles.subtitle}>{item.projectSubtitle}</Text> : null}
            {item.bulletType ? (
                <BulletSummary lines={item.bulletSummary} variant={variant} baseFontSize={baseFontSize} />
            ) : (
                <Text>{item.briefSummary}</Text>
            )}
        </View>
    ))
}
