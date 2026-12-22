import { redirect } from "next/navigation"
import { issuer } from "@/api/oidc/server"
export default function Register() {
  redirect(new URL("/register", issuer).href)
}
