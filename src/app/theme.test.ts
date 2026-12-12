import { DEFAULT_THEME, convertCssVariables, defaultCssVariablesResolver, mergeMantineTheme } from "@mantine/core"
import { expect, it } from "vitest"
import { theme } from "@/app/theme"

it("theme.css holds every CSS variable Mantine derives from the theme for the dark scheme", async () => {
    const { variables, dark } = defaultCssVariablesResolver(mergeMantineTheme(DEFAULT_THEME, theme))
    const css = convertCssVariables({ variables, dark, light: {} }, ":root")

    await expect(css).toMatchFileSnapshot("./theme.css")
})
