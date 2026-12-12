import { View, Text, StyleSheet, Image, Link } from "@react-pdf/renderer"
import { getContactItems } from "@/features/viewer/templates/contactItems"
import type { PersonalDetails, SharedTemplateConfig } from "@/entities/resume/types"

type HeaderProps = {
    data: PersonalDetails
    config: SharedTemplateConfig
    baseFontSize: number
}

export default function Header({ data, config, baseFontSize }: HeaderProps) {
    const styles = StyleSheet.create({
        container: {
            paddingBottom: 4,
            borderBottomWidth: 1,
            borderBottomColor: "#9E9EA8",
        },
        headerRow: {
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-end",
        },
        left: {
            flex: 1,
        },
        name: {
            fontSize: baseFontSize + 10,
            fontWeight: "bold",
            color: "#000000",
        },
        title: {
            fontSize: baseFontSize + 2,
            marginTop: -5,
        },
        row: {
            flexDirection: "row",
            alignItems: "center",
            gap: 14,
            marginTop: 2,
        },
        column: {
            flexDirection: "column",
            gap: 2,
            marginTop: 2,
        },
        item: {
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
        },
        link: {
            textDecoration: "none",
            color: "#000000",
        },
    })

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <View style={styles.left}>
                    <Text style={styles.name}>{data.fullName}</Text>
                    {data.jobTitle ? <Text style={styles.title}>{data.jobTitle}</Text> : null}

                    <View style={config.inlineInformation ? styles.row : styles.column}>
                        {getContactItems(data).map((item) => (
                            <View key={item.key} style={styles.item}>
                                {item.icon}
                                {item.href ? (
                                    <Link src={item.href} style={styles.link}>
                                        {item.text}
                                    </Link>
                                ) : (
                                    <Text>{item.text}</Text>
                                )}
                            </View>
                        ))}
                    </View>
                </View>

                {config.enablePicture && data.profilePicture ? (
                    <View style={{ borderWidth: 1, borderStyle: "solid", borderColor: "#000000" }}>
                        <Image
                            src={data.profilePicture}
                            style={{
                                width: config.pictureSize,
                                height: config.pictureSize,
                                objectFit: "cover",
                            }}
                        />
                    </View>
                ) : null}
            </View>
        </View>
    )
}
