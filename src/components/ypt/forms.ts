import type { FormEvent } from "react"
import type { Operation } from "@/api/ypt/operations"
import type { Kind, Tournament } from "@/api/ypt/model"
export type Submit = (
  op: Operation,
  variables: Record<string, unknown>,
  confirmText?: string,
  reset?: HTMLFormElement,
) => void
export type EditorProps = { kind: Kind; t: Tournament; submit: Submit }
export function form(handler: (data: FormData, element: HTMLFormElement) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    handler(new FormData(e.currentTarget), e.currentTarget)
  }
}
export const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim()
