import type { ComponentProps } from "react"
import { Provider } from "react-redux"
import { RouterProvider } from "react-router/dom"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { AppStore } from "./store"

type Props = {
  router: ComponentProps<typeof RouterProvider>["router"]
  store: AppStore
}

export function App({ router, store }: Props) {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <TooltipProvider>
          <RouterProvider router={router} />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </Provider>
  )
}
