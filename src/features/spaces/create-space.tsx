import type { ReactNode } from "react"
import { useState } from "react"
import { useNavigate } from "react-router"
import { useCreateSpaceMutation } from "@/api"
import { NameDialog } from "@/components/app/name-dialog"

/** `children` gets a function that opens the dialog, so that any button can use it. */
export function CreateSpace({
  children,
}: {
  children: (open: () => void) => ReactNode
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [createSpace] = useCreateSpaceMutation()
  const navigate = useNavigate()
  return (
    <>
      {children(() => setIsOpen(true))}
      <NameDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="New space"
        description="A space holds the files for one thing you want to learn."
        submitLabel="Create"
        onSubmit={async (name) => {
          const space = await createSpace({ spaceWrite: { name } }).unwrap()
          await navigate(`/spaces/${space.id}`)
        }}
      />
    </>
  )
}
