import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { createBrowserRouter } from "react-router"
import { App } from "@/app/app"
import { routes } from "@/app/routes"
import { createStore } from "@/app/store"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App router={createBrowserRouter(routes)} store={createStore()} />
  </StrictMode>
)
