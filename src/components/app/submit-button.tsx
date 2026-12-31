import type { ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

type Props = ComponentProps<typeof Button> & { isBusy: boolean }

export function SubmitButton({ isBusy, children, ...props }: Props) {
  return (
    <Button type="submit" disabled={isBusy} {...props}>
      {isBusy && <Spinner data-icon="inline-start" />}
      {children}
    </Button>
  )
}
