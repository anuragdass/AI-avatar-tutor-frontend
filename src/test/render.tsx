import { render } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter } from "react-router"
import { App } from "@/app/app"
import { routes } from "@/app/routes"
import { createStore } from "@/app/store"

/** Open the whole app at an address, as a person would. */
export function openApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const store = createStore()
  render(<App router={router} store={store} />)
  return { user: userEvent.setup(), router, store }
}
