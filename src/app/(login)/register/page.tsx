import { redirect } from "next/navigation"
import { authorizationServer } from "@/api/oidc/server"
export default function Register() {
  redirect(new URL("/register", authorizationServer).href)
}
