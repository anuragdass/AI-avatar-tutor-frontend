import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

type Props = {
  title: string
  text: string
  onRetry?: () => void
  children?: ReactNode
}

/** Fills a page or a panel that has nothing to show because something went wrong. */
export function Problem({ title, text, onRetry, children }: Props) {
  return (
    <Empty role="alert">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
        {children}
      </EmptyContent>
    </Empty>
  )
}
