import type { ReactNode } from "react"

type Props = {
  title: string
  above?: ReactNode
  actions?: ReactNode
  children: ReactNode
}

/** A page with a fixed header. The content decides how it scrolls. */
export function Page({ title, above, actions, children }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex min-h-16 items-center gap-2 border-b py-2 pr-4 pl-14 md:pl-6">
        <div className="min-w-0 flex-1">
          {above}
          <h1 className="truncate font-heading text-lg leading-tight font-semibold">
            {title}
          </h1>
        </div>
        {actions}
      </header>
      {children}
    </div>
  )
}
