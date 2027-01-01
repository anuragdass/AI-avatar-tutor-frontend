import type { ReactNode } from "react"

type Props = {
  title: string
  description: string
  children?: ReactNode
  footer?: ReactNode
}

export function AuthCard({ title, description, children, footer }: Props) {
  return (
    <div className="grid gap-8 [&_[data-slot=button]]:h-11 [&_[data-slot=input]]:h-11">
      <div className="grid gap-2">
        <h1 className="font-heading text-3xl font-semibold">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>
      {children && <div className="grid gap-4">{children}</div>}
      {footer && <div className="text-sm text-muted-foreground">{footer}</div>}
    </div>
  )
}
