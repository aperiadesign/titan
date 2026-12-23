"use client"

import * as React from "react"

import { Button, Field, FieldError, FieldLabel, Input, Spinner } from "aperia-ds5"
import { login } from "./actions"

export function LoginForm({ returnTo }: { returnTo: string }) {
  const [password, setPassword] = React.useState("")
  const [error, setError] = React.useState("")
  const [failure, setFailure] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const input = React.useRef<HTMLInputElement>(null)

  function refuse(message: string) {
    setError(message)
    setPending(false)
    input.current?.focus()
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setFailure("")
    if (!password) return refuse("Enter the password.")

    setPending(true)
    try {
      if (!(await login(password))) return refuse("The password is incorrect.")
    } catch {
      setFailure("The server could not be reached. Try again.")
      return setPending(false)
    }
    // A full page load, so the router keeps no redirect from before the login. The button stays pending until it ends.
    window.location.replace(returnTo)
  }

  return (
    // method="post" keeps the password out of the address if the form is sent before the page's script runs.
    <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-6">
      <Field>
        <FieldLabel htmlFor="password">Password</FieldLabel>
        <Input
          ref={input}
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          aria-invalid={!!error}
          onChange={(event) => {
            setPassword(event.target.value)
            setError("")
          }}
        />
        <FieldError>{error}</FieldError>
      </Field>
      {/* No field is at fault, so the message sits above the button and the password stays plain. */}
      <FieldError>{failure}</FieldError>
      <Button type="submit" size="lg" className="w-full" disabled={pending} aria-busy={pending}>
        {pending && <Spinner data-icon="inline-start" />}
        Log In
      </Button>
    </form>
  )
}
