import type { Metadata } from "next"
import { CircleAlert } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "aperia-ds5"
import { AppLogo } from "@/components/titan/app-logo"
import { returnPath } from "@/lib/site-password"
import { LoginForm } from "./login-form"

export const metadata: Metadata = { title: "Login" }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams

  return (
    <main className="bg-sidebar flex min-h-svh flex-col items-center justify-center gap-6 p-4">
      <AppLogo />
      <div className="bg-background flex w-full max-w-sm flex-col gap-6 rounded-xl p-6 shadow-lg">
        <h1 className="text-xl font-semibold">Login</h1>
        {process.env.SITE_PASSWORD ? <LoginForm returnTo={returnPath(next)} /> : <PasswordNotSet />}
      </div>
    </main>
  )
}

function PasswordNotSet() {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>Login Not Available</AlertTitle>
      <AlertDescription>The site has no password. Set SITE_PASSWORD in Vercel, then redeploy.</AlertDescription>
    </Alert>
  )
}
