import type { ReactNode } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"

type Props = {
  title: string
  description: string
  children?: ReactNode
  footer?: ReactNode
}

export function AuthCard({ title, description, children, footer }: Props) {
  return (
    <Card>
      <CardHeader>
        <h1 className="font-heading text-lg font-medium">{title}</h1>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children && <CardContent className="grid gap-4">{children}</CardContent>}
      {footer && (
        <CardFooter className="text-sm text-muted-foreground">
          {footer}
        </CardFooter>
      )}
    </Card>
  )
}
