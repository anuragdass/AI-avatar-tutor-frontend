import { useEffect, useLayoutEffect, useRef } from "react"

const NEAR_PX = 80

/** Follow new content, unless the user has scrolled up to read something. */
export function useStickToEnd(contentKey: string) {
  const ref = useRef<HTMLDivElement>(null)
  const isAtEnd = useRef(true)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const onScroll = () => {
      const { scrollHeight, scrollTop, clientHeight } = element
      isAtEnd.current = scrollHeight - scrollTop - clientHeight < NEAR_PX
    }
    element.addEventListener("scroll", onScroll, { passive: true })
    return () => element.removeEventListener("scroll", onScroll)
  })

  useLayoutEffect(() => {
    const element = ref.current
    if (element && isAtEnd.current) element.scrollTop = element.scrollHeight
  }, [contentKey])

  return ref
}
