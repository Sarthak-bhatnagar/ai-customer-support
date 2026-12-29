import { useCallback, useEffect, useState } from "react"
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Inbox,
  LogOut,
  MessageSquare,
  Moon,
  RefreshCw,
  ShieldAlert,
  Shirt,
  Sun,
  Tag,
} from "lucide-react"
import { MatchdayCrest, normalizeSectionKey } from "@/components/matchday-crest"
import { useTheme } from "@/components/theme-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api, isLoggedIn, logout } from "@/lib/api"
import type { Entry, SupportEvent, Ticket } from "@/lib/types"
import { EventsPage } from "@/pages/events"
import { KnowledgeBasePage } from "@/pages/knowledge-base"
import { LoginPage } from "@/pages/login"
import { TicketsPage } from "@/pages/tickets"

type TabValue = "tickets" | "events" | "knowledge-base"

export default function App() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn())
  const { theme, setTheme } = useTheme()

  const [activeTab, setActiveTab] = useState<TabValue>("tickets")
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>("all")
  const [eventStatusFilter, setEventStatusFilter] = useState<string>("all")

  const [events, setEvents] = useState<SupportEvent[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [loadingAll, setLoadingAll] = useState(false)
  const [polling, setPolling] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [pollNotice, setPollNotice] = useState<string | null>(null)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)

  const fetchDashboardData = useCallback(async () => {
    const [ev, tk, kb] = await Promise.all([
      api<SupportEvent[]>("/events"),
      api<Ticket[]>("/tickets"),
      api<Entry[]>("/knowledge-base"),
    ])
    setEvents(ev)
    setTickets(tk)
    setEntries(kb)
  }, [])

  const refreshAll = useCallback(async () => {
    setLoadingAll(true)
    setErrorBanner(null)
    try {
      await fetchDashboardData()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load dashboard data"
      if (message === "Wrong username or password") {
        setLoggedIn(false)
      } else {
        setErrorBanner(message)
      }
    } finally {
      setLoadingAll(false)
    }
  }, [fetchDashboardData])

  useEffect(() => {
    if (!loggedIn) return
    let cancelled = false
    Promise.all([
      api<SupportEvent[]>("/events"),
      api<Ticket[]>("/tickets"),
      api<Entry[]>("/knowledge-base"),
    ])
      .then(([ev, tk, kb]) => {
        if (cancelled) return
        setEvents(ev)
        setTickets(tk)
        setEntries(kb)
      })
      .catch((err) => {
        if (cancelled) return
        const message = err instanceof Error ? err.message : "Failed to load dashboard data"
        if (message === "Wrong username or password") {
          setLoggedIn(false)
        } else {
          setErrorBanner(message)
        }
      })
    return () => {
      cancelled = true
    }
  }, [loggedIn])

  useEffect(() => {
    if (!loggedIn || !autoRefresh) return
    const id = window.setInterval(() => {
      void refreshAll()
    }, 30_000)
    return () => window.clearInterval(id)
  }, [loggedIn, autoRefresh, refreshAll])

  async function checkInboxNow() {
    setPolling(true)
    setErrorBanner(null)
    setPollNotice(null)
    try {
      const result = await api<{ messages: number }>("/poll", { method: "POST" })
      setPollNotice(
        result.messages === 0
          ? "Inbox checked — no new customer emails"
          : `Inbox checked — processed ${result.messages} new message${result.messages === 1 ? "" : "s"}`
      )
      await refreshAll()
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Inbox poll failed")
    } finally {
      setPolling(false)
    }
  }

  if (!loggedIn) {
    return <LoginPage onLogin={() => setLoggedIn(true)} />
  }

  function logOut() {
    logout()
    setLoggedIn(false)
  }

  function toggleTheme() {
    const isDark =
      theme === "dark" ||
      (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    setTheme(isDark ? "light" : "dark")
  }

  const totalTickets = tickets.length
  const escalatedCount = tickets.filter((t) => t.status === "escalated").length
  const answeredCount = tickets.filter((t) => t.status === "answered").length
  const openCount = tickets.filter((t) => t.status === "open").length
  const autoRate = totalTickets > 0 ? Math.round((answeredCount / totalTickets) * 100) : 0

  const failedEvents = events.filter((e) => e.status === "failed").length
  const processedEvents = events.filter((e) => e.status === "processed").length
  const jerseyTickets = tickets.filter(
    (t) => normalizeSectionKey(t.category ?? "") === "jerseys"
  ).length
  const accessoryTickets = tickets.filter(
    (t) => normalizeSectionKey(t.category ?? "") === "accessories"
  ).length
  const kbSections = new Set(entries.map((e) => e.section)).size

  const answeredPct = totalTickets > 0 ? (answeredCount / totalTickets) * 100 : 0
  const escalatedPct = totalTickets > 0 ? (escalatedCount / totalTickets) * 100 : 0

  return (
    <div className="min-h-svh bg-background">
      {/* Matchday top banner */}
      <header className="pitch-stripes border-b bg-card/85 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20">
              <MatchdayCrest className="size-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight">Matchday Locker</h1>
                <Badge
                  variant="outline"
                  className="border-primary/30 bg-primary/10 text-primary"
                >
                  2026/27 Season
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Football Jerseys &amp; Accessories Support Desk
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={checkInboxNow} disabled={polling} size="sm">
              <Inbox className={polling ? "animate-pulse" : ""} />
              {polling ? "Checking inbox..." : "Check inbox now"}
            </Button>

            <Button
              variant={autoRefresh ? "secondary" : "outline"}
              size="sm"
              onClick={() => setAutoRefresh((prev) => !prev)}
              title="Automatically refresh dashboard every 30 seconds"
            >
              <RefreshCw className={autoRefresh || loadingAll ? "animate-spin" : ""} />
              {autoRefresh ? "Live (30s)" : "Auto-refresh"}
            </Button>

            <Button
              variant="outline"
              size="icon-sm"
              onClick={toggleTheme}
              title="Toggle light/dark theme (shortcut: D)"
              aria-label="Toggle theme"
            >
              <Sun className="size-4 dark:hidden" />
              <Moon className="hidden size-4 dark:block" />
            </Button>

            <Button variant="outline" size="sm" onClick={logOut}>
              <LogOut />
              Log out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-5 px-6 py-6">
        {pollNotice && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-900 dark:text-emerald-200">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
              {pollNotice}
            </span>
            <button
              onClick={() => setPollNotice(null)}
              className="text-xs underline underline-offset-4 opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
            <span>{errorBanner}</span>
            <button
              onClick={() => setErrorBanner(null)}
              className="text-xs underline underline-offset-4 opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Matchday Scoreboard KPI strip */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card
            size="sm"
            onClick={() => {
              setTicketStatusFilter("all")
              setActiveTab("tickets")
            }}
            className="cursor-pointer transition-all hover:ring-primary/40"
          >
            <CardContent className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Fan Tickets</span>
                <MessageSquare className="size-4 text-primary" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums">{totalTickets}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Shirt className="size-3" /> {jerseyTickets}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Tag className="size-3" /> {accessoryTickets}
                  </span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className="flex h-full">
                  <div
                    className="bg-emerald-500 transition-all"
                    style={{ width: `${answeredPct}%` }}
                  />
                  <div
                    className="bg-amber-500 transition-all"
                    style={{ width: `${escalatedPct}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card
            size="sm"
            onClick={() => {
              setTicketStatusFilter("escalated")
              setActiveTab("tickets")
            }}
            className="cursor-pointer transition-all hover:ring-amber-500/50"
          >
            <CardContent className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Needs Human Review</span>
                <ShieldAlert
                  className={
                    escalatedCount > 0 ? "size-4 text-amber-500" : "size-4 text-muted-foreground"
                  }
                />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums">{escalatedCount}</span>
                <span className="text-xs text-muted-foreground">
                  {openCount > 0 ? `${openCount} open` : "Click to triage"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Refunds, faulty gear &amp; custom kit orders
              </p>
            </CardContent>
          </Card>

          <Card
            size="sm"
            onClick={() => {
              setTicketStatusFilter("answered")
              setActiveTab("tickets")
            }}
            className="cursor-pointer transition-all hover:ring-primary/40"
          >
            <CardContent className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Auto-Answered Rate</span>
                <CheckCircle2 className="size-4 text-emerald-500" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums">{autoRate}%</span>
                <span className="text-xs text-muted-foreground">
                  {answeredCount} of {totalTickets}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Resolved directly from store playbook
              </p>
            </CardContent>
          </Card>

          <Card
            size="sm"
            onClick={() => {
              if (failedEvents > 0) {
                setEventStatusFilter("failed")
                setActiveTab("events")
              } else {
                setActiveTab("knowledge-base")
              }
            }}
            className="cursor-pointer transition-all hover:ring-primary/40"
          >
            <CardContent className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>{failedEvents > 0 ? "Sync Alerts" : "Store Playbook"}</span>
                {failedEvents > 0 ? (
                  <Activity className="size-4 text-destructive" />
                ) : (
                  <BookOpen className="size-4 text-primary" />
                )}
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums">
                  {failedEvents > 0 ? failedEvents : entries.length}
                </span>
                <span className="text-xs text-muted-foreground">
                  {failedEvents > 0
                    ? `${processedEvents} processed`
                    : `${kbSections} sections`}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {failedEvents > 0
                  ? "Failed inbox events — click to inspect"
                  : "Kits, accessories, shipping & rules"}
              </p>
            </CardContent>
          </Card>
        </section>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as TabValue)}
          className="gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList>
              <TabsTrigger value="tickets" className="gap-1.5 px-3">
                <MessageSquare className="size-3.5" />
                Tickets
                {escalatedCount > 0 && (
                  <Badge className="ml-1 h-4 bg-amber-500 px-1.5 text-[10px] text-white">
                    {escalatedCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="events" className="gap-1.5 px-3">
                <Activity className="size-3.5" />
                Inbox Events
                {failedEvents > 0 && (
                  <Badge variant="destructive" className="ml-1 h-4 px-1.5 text-[10px]">
                    {failedEvents}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="knowledge-base" className="gap-1.5 px-3">
                <BookOpen className="size-3.5" />
                Kit &amp; Policy Playbook
              </TabsTrigger>
            </TabsList>

            <span className="text-xs text-muted-foreground">
              Press <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px]">D</kbd> to toggle pitch light/dark mode
            </span>
          </div>

          <TabsContent value="tickets">
            <TicketsPage
              tickets={tickets}
              statusFilter={ticketStatusFilter}
              onStatusFilterChange={setTicketStatusFilter}
            />
          </TabsContent>

          <TabsContent value="events">
            <EventsPage
              events={events}
              statusFilter={eventStatusFilter}
              onStatusFilterChange={setEventStatusFilter}
              onCheckInbox={checkInboxNow}
              checking={polling}
            />
          </TabsContent>

          <TabsContent value="knowledge-base">
            <KnowledgeBasePage
              entries={entries}
              onEntryUpdated={(updated) =>
                setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
              }
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
