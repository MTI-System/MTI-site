import { redirect } from "next/navigation"
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; error?: string }>
}) {
  const params = await searchParams
  if (params.error)
    return (
      <div className="text-text-main p-8 text-center">
        Не удалось войти.{" "}
        <a className="underline" href="/api/auth/login">
          Повторить вход
        </a>
      </div>
    )
  redirect("/api/auth/login?redirect=" + encodeURIComponent(params.redirect || "/tournaments"))
}
