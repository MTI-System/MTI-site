import "@/styles/loading.css"

export default function Loading() {
  return (
    <div role="status" className="text-text-alt flex min-h-40 w-full items-center justify-center gap-3 py-8">
      <span className="loader" aria-hidden="true" />
      Загрузка…
    </div>
  )
}
