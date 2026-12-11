import { Svg, Path } from "@react-pdf/renderer"

type MailProps = {
    color?: string
}

export default function Mail({ color = "#000000" }: MailProps) {
    const styles = {
        width: 15,
        height: 15,
    }

    return (
        <Svg style={styles} viewBox="0 0 24 24">
            <Path
                d="M1.5 8.67v8.58a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3V8.67l-8.928 5.493a3 3 0 0 1-3.144 0L1.5 8.67Z"
                fill={color}
            />
            <Path
                d="M22.5 6.908V6.75a3 3 0 0 0-3-3h-15a3 3 0 0 0-3 3v.158l9.714 5.978a1.5 1.5 0 0 0 1.572 0L22.5 6.908Z"
                fill={color}
            />
        </Svg>
    )
}
