import type { ComponentProps } from "react"
import { useId } from "react"
import type {
  FieldError as FormFieldError,
  UseFormRegisterReturn,
} from "react-hook-form"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type Props = Omit<ComponentProps<typeof Input>, "name"> & {
  label: string
  hint?: string
  error?: FormFieldError
  /** What `register` of React Hook Form returns. */
  field: UseFormRegisterReturn
}

export function TextField({ label, hint, error, field, ...props }: Props) {
  const id = useId()
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...props}
        {...field}
      />
      {error ? (
        <FieldError id={`${id}-note`}>{error.message}</FieldError>
      ) : (
        hint && <FieldDescription id={`${id}-note`}>{hint}</FieldDescription>
      )}
    </Field>
  )
}
