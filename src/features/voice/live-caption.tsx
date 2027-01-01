import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import type { Caption } from "./speaker"

const UPDATE_MS = 80

/** The sentence that the tutor is saying. Each word lights up as it is spoken. */
export function LiveCaption({
  getCaption,
}: {
  getCaption: () => Caption | null
}) {
  const [caption, setCaption] = useState(getCaption)
  useEffect(() => {
    const timer = setInterval(() => {
      const next = getCaption()
      setCaption((shown) =>
        shown?.text === next?.text && shown?.spokenChars === next?.spokenChars
          ? shown
          : next
      )
    }, UPDATE_MS)
    return () => clearInterval(timer)
  }, [getCaption])

  if (!caption) return null
  return (
    <p
      dir="auto"
      className="font-heading text-2xl leading-snug font-medium text-balance md:text-3xl"
    >
      {splitWords(caption.text).map(({ word, start }) => (
        <span
          key={start}
          className={cn(
            "transition-opacity duration-200",
            start > caption.spokenChars && "opacity-40"
          )}
        >
          {word}
        </span>
      ))}
    </p>
  )
}

function splitWords(text: string) {
  return [...text.replace(/[*_#`]/g, " ").matchAll(/\s*\S+/g)].map((match) => ({
    word: match[0],
    start: match.index,
  }))
}
