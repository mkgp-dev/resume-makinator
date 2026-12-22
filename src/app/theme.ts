import { createTheme, defaultVariantColorsResolver } from "@mantine/core"
import classes from "@/app/theme.module.css"

export const theme = createTheme({
    fontFamily: '"Inter Variable", sans-serif',
    fontFamilyMonospace: '"JetBrains Mono", monospace',
    headings: { fontFamily: '"JetBrains Mono", monospace' },
    defaultRadius: 0,
    primaryColor: "accent",
    colors: {
        accent: [
            "#eafcff",
            "#d3f5fd",
            "#a8ebfb",
            "#7dd3fc",
            "#5cc2f5",
            "#38bdf8",
            "#1fa8e0",
            "#0f8fc4",
            "#0576a3",
            "#004f75",
        ],
        dark: [
            "#e8ebf1",
            "#b5b9c0",
            "#848a92",
            "#54585f",
            "#2d333d",
            "#1a2028",
            "#0b1016",
            "#06090f",
            "#060a11",
            "#04060a",
        ],
    },
    variantColorResolver: (input) => {
        const colors = defaultVariantColorsResolver(input)
        if (input.variant === "filled" && input.color === "red") {
            return {
                ...colors,
                background: "var(--rm-danger)",
                hover: "var(--rm-danger-hover)",
                color: "var(--rm-danger-text)",
                hoverColor: "var(--rm-danger-text)",
            }
        }
        const isPrimary = (input.color ?? input.theme.primaryColor) === input.theme.primaryColor
        if (input.variant !== "filled" || !isPrimary) return colors
        return {
            ...colors,
            background: "var(--rm-accent-strong)",
            hover: "var(--mantine-color-accent-4)",
            color: "var(--rm-accent-text)",
            hoverColor: "var(--rm-accent-text)",
        }
    },
    components: {
        Button: { defaultProps: { radius: 0, variant: "filled" }, classNames: { root: classes.button } },
        Input: { classNames: { input: classes.input } },
        InputWrapper: { classNames: { label: classes.label } },
        TextInput: { defaultProps: { radius: 0 } },
        Textarea: { defaultProps: { radius: 0 } },
        Select: { defaultProps: { radius: 0 } },
        Pill: { defaultProps: { radius: 0 } },
        TagsInput: { defaultProps: { comboboxProps: { withinPortal: false, keepMounted: false } } },
        Autocomplete: { defaultProps: { comboboxProps: { withinPortal: false, keepMounted: false } } },
        Switch: {
            defaultProps: { withThumbIndicator: false },
            classNames: { track: classes.switchTrack, thumb: classes.switchThumb, label: classes.switchLabel },
        },
        Checkbox: {
            classNames: { input: classes.checkboxInput, icon: classes.checkboxIcon, label: classes.checkboxLabel },
        },
        CheckboxIndicator: { defaultProps: { radius: 0 } },
        Alert: {
            classNames: { root: classes.alert, title: classes.alertTitle, message: classes.alertMessage },
        },
        Modal: { defaultProps: { radius: 0, lockScroll: false } },
        Drawer: {
            defaultProps: { radius: 0, lockScroll: false, attributes: { header: { role: "presentation" } } },
        },
    },
})
