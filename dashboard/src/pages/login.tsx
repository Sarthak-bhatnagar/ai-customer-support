import { useState } from "react"
import { Eye, EyeOff, Loader2, Shield, Shirt, Tag } from "lucide-react"
import { MatchdayCrest } from "@/components/matchday-crest"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api, logout, saveLogin } from "@/lib/api"

export function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setLoading(true)
    saveLogin(username, password)
    try {
      await api("/login")
      onLogin()
    } catch {
      logout()
      setError("Wrong username or password")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="pitch-stripes relative flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
            <MatchdayCrest className="size-10" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Matchday Locker</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Football Jerseys &amp; Fan Accessories Support Desk
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 rounded-full border bg-card px-2.5 py-0.5">
              <Shirt className="size-3 text-primary" /> Match Kits
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border bg-card px-2.5 py-0.5">
              <Tag className="size-3 text-primary" /> Scarves &amp; Gear
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border bg-card px-2.5 py-0.5">
              <Shield className="size-3 text-primary" /> 15+ Top Clubs
            </span>
          </div>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Locker Room Sign In</CardTitle>
            <CardDescription>
              Access customer threads, inbox sync events, and the store playbook.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  autoComplete="username"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-9"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-2.5 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              {error && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Signing in...
                  </>
                ) : (
                  "Enter Support Desk"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
