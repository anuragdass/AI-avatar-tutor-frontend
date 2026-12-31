import { useState } from "react"
import { useUploadDocumentMutation } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { getFileProblem } from "./files"

/** Uploads files one after the other, and keeps what went wrong until the next try. */
export function useUploads(spaceId: string) {
  const [upload] = useUploadDocumentMutation()
  const [waiting, setWaiting] = useState<string[]>([])
  const [problems, setProblems] = useState<string[]>([])

  async function start(files: File[]) {
    const checked = files.map((file) => ({
      file,
      problem: getFileProblem(file),
    }))
    const accepted = checked
      .filter(({ problem }) => !problem)
      .map(({ file }) => file)
    setProblems(
      checked.flatMap(({ file, problem }) =>
        problem ? [`${file.name}: ${problem}`] : []
      )
    )
    setWaiting((names) => [...names, ...accepted.map((file) => file.name)])
    for (const file of accepted) {
      const { error } = await upload({ spaceId, file })
      if (error) {
        setProblems((all) => [
          ...all,
          `${file.name}: ${getErrorMessage(error)}`,
        ])
      }
      setWaiting((names) => names.toSpliced(names.indexOf(file.name), 1))
    }
  }

  return { start, waiting, problems }
}
