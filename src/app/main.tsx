import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { MantineProvider } from "@mantine/core"
import "@/app/index.css"
import "@/app/theme.css"
import "@/app/tokens.css"
import "@/app/fonts.css"
import App from "@/app/App"
import { theme } from "@/app/theme"

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <MantineProvider
            theme={theme}
            defaultColorScheme="dark"
            forceColorScheme="dark"
            withCssVariables={false}
            withGlobalClasses={false}
        >
            <App />
        </MantineProvider>
    </StrictMode>,
)
