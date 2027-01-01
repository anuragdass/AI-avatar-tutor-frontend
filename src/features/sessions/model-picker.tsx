import { useListModelsQuery } from "@/api"
import { useAppDispatch, useAppSelector } from "@/app/store"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { modelChosen, selectModel } from "@/features/preferences/slice"

export function ModelPicker() {
  const { data: catalog } = useListModelsQuery()
  const chosen = useAppSelector(selectModel)
  const dispatch = useAppDispatch()

  const providers =
    catalog?.providers.filter(({ models }) => models.length > 0) ?? []
  const offered = providers.flatMap(({ models }) =>
    models.map((model) => model.id)
  )
  if (!catalog || offered.length === 0) return null

  // A model that is no longer offered would make every message fail.
  const isOffered = chosen !== null && offered.includes(chosen)
  return (
    <Select
      value={isOffered ? chosen : catalog.default}
      onValueChange={(id) => dispatch(modelChosen(id))}
    >
      <SelectTrigger
        aria-label="Model"
        className="max-w-36 rounded-full border-0 bg-transparent text-muted-foreground shadow-none hover:bg-muted sm:max-w-56 dark:bg-transparent"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start">
        {providers.map((provider) => (
          <SelectGroup key={provider.id}>
            <SelectLabel>{provider.label}</SelectLabel>
            {provider.models.map((model) => (
              <SelectItem key={model.id} value={model.id}>
                {model.label}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  )
}
