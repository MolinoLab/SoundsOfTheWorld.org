import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { Admin } from "./Admin"
import App from "./App"
import { LocaleProvider } from "./LocaleContext"
import "./styles.css"

const path = window.location.pathname.replace(/\/+$/, "") || "/"
const screen = path === "/admin" ? <Admin /> : <App />

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LocaleProvider>{screen}</LocaleProvider>
  </StrictMode>,
)
