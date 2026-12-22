import { ColorPicker, Input, TextInput } from "@mantine/core"
import { useState } from "react"
import { isHexColor } from "@/entities/resume/validation/template"
import classes from "@/features/editor/panels/ColorField.module.css"
import motion from "@/shared/ui/motion.module.css"

const COLORS = [
    { name: "Blue", value: "#1f4b99" },
    { name: "Slate", value: "#475569" },
    { name: "Black", value: "#111827" },
    { name: "Teal", value: "#0f766e" },
    { name: "Green", value: "#166534" },
    { name: "Red", value: "#9f1239" },
    { name: "Purple", value: "#5b21b6" },
    { name: "Brown", value: "#9a3412" },
]

type ColorFieldProps = {
    label: string
    value: string
    onChange: (value: string) => void
}

export default function ColorField({ label, value, onChange }: ColorFieldProps) {
    const [draft, setDraft] = useState<string | null>(null)
    const [isMixing, setIsMixing] = useState(false)

    const handlePick = (color: string) => {
        setDraft(null)
        onChange(color)
    }

    const handleType = (text: string) => {
        setDraft(text)
        const color = `#${text.trim().replace(/^#/, "")}`.toLowerCase()
        if (isHexColor(color)) onChange(color)
    }

    return (
        <Input.Wrapper label={label} labelElement="div">
            <div className={classes.line}>
                <div role="group" aria-label="Ready-made colors" className={classes.swatches}>
                    {COLORS.map((color) => (
                        <button
                            key={color.value}
                            type="button"
                            title={color.name}
                            aria-label={color.name}
                            aria-pressed={color.value === value.toLowerCase()}
                            className={classes.swatch}
                            style={{ backgroundColor: color.value }}
                            onClick={() => handlePick(color.value)}
                        />
                    ))}
                    <button
                        type="button"
                        title="Mix your own"
                        aria-label="Mix your own"
                        aria-expanded={isMixing}
                        className={classes.more}
                        onClick={() => setIsMixing(!isMixing)}
                    >
                        +
                    </button>
                </div>

                <TextInput
                    aria-label={label}
                    value={draft ?? value}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    leftSection={<span className={classes.sample} style={{ backgroundColor: value }} />}
                    classNames={{ root: classes.hex, input: classes.hexInput }}
                    onChange={(event) => handleType(event.currentTarget.value)}
                    onBlur={() => setDraft(null)}
                />
            </div>

            {isMixing ? (
                <div className={motion.panelEnter}>
                    <ColorPicker
                        value={value}
                        onChange={handlePick}
                        fullWidth
                        saturationLabel="Shade"
                        hueLabel="Hue"
                        classNames={{
                            wrapper: classes.mixer,
                            saturation: classes.square,
                            saturationOverlay: classes.square,
                            sliderOverlay: classes.square,
                            thumb: classes.square,
                        }}
                    />
                </div>
            ) : null}
        </Input.Wrapper>
    )
}
