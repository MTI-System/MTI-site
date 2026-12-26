"use client"
import { usePathname, useSearchParams } from "next/navigation"
import { FaSignInAlt } from "react-icons/fa"

export default function ProfilePicture({ className }: { className: string }) {
  const search = useSearchParams().toString()
  const path = usePathname() + (search ? "?" + search : "")
  return (
    <a
      className="hover:bg-hover flex aspect-square h-16 items-center justify-center rounded-full border-2"
      aria-label="Войти"
      href={"/api/auth/login?redirect=" + encodeURIComponent(path)}
    >
      <FaSignInAlt className={className} />
    </a>
  )
}
