import { useEffect, useMemo, useState } from "react"
import {
  Check,
  Copy,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldAlert,
  User,
  X,
} from "lucide-react"
import {
  MatchdayCrest,
  SectionIcon,
  formatSectionLabel,
  normalizeSectionKey,
} from "@/components/matchday-crest"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { formatDate, formatRelativeTime, type Message, type Ticket } from "@/lib/types"
import { cn } from "cn"

interface TicketsPageProps {
  tickets: Ticket[]
  statusFilter: string
  onStatusFilterChange: (status: string) => void
}

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "escalated", label: "Needs human" },
  { value: "answered", label: "Answered" },
  { value: "open", label: "Open" },
]

export function TicketsPage({
  tickets,
  statusFilter,
  onStatusFilterChange,
}: TicketsPageProps) {
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [messagesByTicket, setMessagesByTicket] = useState<Record<number, Message[]>>({})
  const [loadingTicketId, setLoadingTicketId] = useState<number | null>(null)
  const [copiedEmail, setCopiedEmail] = useState(false)

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const ticket of tickets) {
      if (ticket.category) {
        set.add(normalizeSectionKey(ticket.category))
      }
    }
    return [...set].sort()
  }, [tickets])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((ticket) => {
      if (statusFilter !== "all" && ticket.status !== statusFilter) return false
      if (
        categoryFilter !== "all" &&
        normalizeSectionKey(ticket.category ?? "") !== categoryFilter
      ) {
        return false
      }
      if (!q) return true
      return (
        ticket.subject.toLowerCase().includes(q) ||
        ticket.customer_email.toLowerCase().includes(q) ||
        (ticket.proposed_action ?? "").toLowerCase().includes(q) ||
        (ticket.category ?? "").toLowerCase().includes(q)
      )
    })
  }, [tickets, statusFilter, categoryFilter, search])

  const selected = useMemo(
    () => tickets.find((t) => t.id === selectedId) ?? filtered[0] ?? null,
    [tickets, selectedId, filtered]
  )

  const messages = selected ? (messagesByTicket[selected.id] ?? []) : []
  const loadingMessages = selected !== null && loadingTicketId === selected.id

  async function reloadMessages(ticketId: number) {
    setLoadingTicketId(ticketId)
    try {
      const thread = await api<Message[]>(`/tickets/${ticketId}/messages`)
      setMessagesByTicket((prev) => ({ ...prev, [ticketId]: thread }))
    } finally {
      setLoadingTicketId((curr) => (curr === ticketId ? null : curr))
    }
  }

  useEffect(() => {
    if (!selected) return
    const ticketId = selected.id
    if (messagesByTicket[ticketId]) return
    let cancelled = false
    api<Message[]>(`/tickets/${ticketId}/messages`).then((thread) => {
      if (!cancelled) {
        setMessagesByTicket((prev) => ({ ...prev, [ticketId]: thread }))
      }
    })
    return () => {
      cancelled = true
    }
  }, [selected, messagesByTicket])

  function openTicket(ticket: Ticket) {
    setSelectedId(ticket.id)
    if (!messagesByTicket[ticket.id]) {
      void reloadMessages(ticket.id)
    }
  }

  async function copyEmail(email: string) {
    await navigator.clipboard.writeText(email)
    setCopiedEmail(true)
    window.setTimeout(() => setCopiedEmail(false), 1500)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, customer email, or proposed action..."
              className="pr-8 pl-8"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((item) => {
              const count =
                item.value === "all"
                  ? tickets.length
                  : tickets.filter((t) => t.status === item.value).length
              const active = statusFilter === item.value
              return (
                <Button
                  key={item.value}
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() => onStatusFilterChange(item.value)}
                >
                  {item.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0 text-[11px] tabular-nums",
                      active ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                </Button>
              )
            })}
          </div>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t pt-2.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">Category:</span>
            <Button
              size="xs"
              variant={categoryFilter === "all" ? "secondary" : "ghost"}
              onClick={() => setCategoryFilter("all")}
            >
              All topics
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat}
                size="xs"
                variant={categoryFilter === cat ? "secondary" : "ghost"}
                onClick={() => setCategoryFilter(cat)}
                className="gap-1"
              >
                <SectionIcon section={cat} className="size-3" />
                {formatSectionLabel(cat)}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Split queue + thread conversation */}
      <div className="grid gap-4 lg:grid-cols-[minmax(320px,0.95fr)_1.25fr]">
        <Card className="gap-0 py-0">
          <CardHeader className="border-b py-3">
            <CardTitle className="flex items-center justify-between text-sm">
              <span>Customer Queue</span>
              <span className="text-xs font-normal text-muted-foreground">
                {filtered.length} shown
              </span>
            </CardTitle>
          </CardHeader>
          <div className="max-h-[38rem] divide-y overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-12 text-center text-sm text-muted-foreground">
                <MessageSquare className="size-8 opacity-40" />
                <p>No tickets match the current filters.</p>
                {(search || statusFilter !== "all" || categoryFilter !== "all") && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setSearch("")
                      onStatusFilterChange("all")
                      setCategoryFilter("all")
                    }}
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            ) : (
              filtered.map((ticket) => {
                const isSelected = ticket.id === selected?.id
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => void openTicket(ticket)}
                    className={cn(
                      "flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                      isSelected && "bg-accent/70 ring-1 ring-primary/30 ring-inset"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="line-clamp-1 font-medium">
                        {ticket.subject || "(No subject)"}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatRelativeTime(ticket.updated_at)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="truncate">{ticket.customer_email}</span>
                      <StatusBadge status={ticket.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {ticket.category && (
                        <Badge variant="outline" className="gap-1 text-[11px] font-normal">
                          <SectionIcon section={ticket.category} className="size-3 text-primary" />
                          {formatSectionLabel(ticket.category)}
                        </Badge>
                      )}
                      {ticket.proposed_action && (
                        <Badge
                          variant="secondary"
                          className="gap-1 text-[11px] font-normal text-amber-800 dark:text-amber-300"
                        >
                          Action: {ticket.proposed_action}
                        </Badge>
                      )}
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </Card>

        <Card className="gap-0 py-0">
          {selected ? (
            <>
              <CardHeader className="border-b py-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base">
                      {selected.subject || "(No subject)"}
                    </CardTitle>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{selected.customer_email}</span>
                      <button
                        type="button"
                        onClick={() => void copyEmail(selected.customer_email)}
                        className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] hover:bg-muted"
                        title="Copy customer email"
                      >
                        {copiedEmail ? (
                          <>
                            <Check className="size-3 text-emerald-500" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" /> Copy
                          </>
                        )}
                      </button>
                      <span>•</span>
                      <span>Updated {formatDate(selected.updated_at)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={selected.status} />
                    <Button
                      size="icon-sm"
                      variant="outline"
                      onClick={() => void reloadMessages(selected.id)}
                      title="Reload thread messages"
                    >
                      <RefreshCw className={loadingMessages ? "animate-spin" : ""} />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex max-h-[34rem] flex-col gap-3 overflow-y-auto py-4">
                {selected.proposed_action && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <p className="font-medium text-amber-900 dark:text-amber-200">
                        Recommended next step: {selected.proposed_action}
                      </p>
                      <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                        This thread is flagged with the needs-human label in Gmail.
                      </p>
                    </div>
                  </div>
                )}

                {loadingMessages ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> Loading conversation...
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No messages recorded for this ticket yet.
                  </p>
                ) : (
                  messages.map((message) => {
                    const outbound = message.direction === "out"
                    return (
                      <div
                        key={message.id}
                        className={cn(
                          "flex flex-col gap-1.5 rounded-xl p-3.5 text-sm",
                          outbound
                            ? "ml-8 bg-primary text-primary-foreground"
                            : "mr-8 border bg-muted/40"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs opacity-80">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            {outbound ? (
                              <>
                                <MatchdayCrest className="size-4" />
                                Matchday Locker Support
                              </>
                            ) : (
                              <>
                                <User className="size-3.5" />
                                {message.from_address}
                              </>
                            )}
                          </span>
                          <span>{formatDate(message.created_at)}</span>
                        </div>
                        <p className="leading-relaxed whitespace-pre-wrap">{message.body}</p>
                      </div>
                    )
                  })
                )}
              </CardContent>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-20 text-center text-sm text-muted-foreground">
              <MatchdayCrest className="size-10 opacity-40" />
              <p>Select a ticket from the queue to inspect the conversation.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
