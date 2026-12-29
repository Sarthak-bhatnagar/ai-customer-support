import { useMemo, useState } from "react"
import { Activity, Check, Copy, Inbox, Search, X } from "lucide-react"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatRelativeTime, type SupportEvent } from "@/lib/types"
import { cn } from "cn"

interface EventsPageProps {
  events: SupportEvent[]
  statusFilter: string
  onStatusFilterChange: (status: string) => void
  onCheckInbox: () => void
  checking: boolean
}

const EVENT_FILTERS = [
  { value: "all", label: "All" },
  { value: "processed", label: "Processed" },
  { value: "skipped", label: "Skipped" },
  { value: "failed", label: "Failed" },
  { value: "processing", label: "Processing" },
]

export function EventsPage({
  events,
  statusFilter,
  onStatusFilterChange,
  onCheckInbox,
  checking,
}: EventsPageProps) {
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [copiedError, setCopiedError] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return events.filter((event) => {
      if (statusFilter !== "all" && event.status !== statusFilter) return false
      if (!q) return true
      return (
        String(event.id).includes(q) ||
        event.gmail_message_id.toLowerCase().includes(q) ||
        (event.error ?? "").toLowerCase().includes(q) ||
        JSON.stringify(event.result ?? {}).toLowerCase().includes(q)
      )
    })
  }, [events, statusFilter, search])

  const selected = useMemo(
    () => events.find((e) => e.id === selectedId) ?? filtered[0] ?? null,
    [events, selectedId, filtered]
  )

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text)
    setCopiedError(true)
    window.setTimeout(() => setCopiedError(false), 1500)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onCheckInbox} disabled={checking} size="sm">
            <Inbox className={checking ? "animate-pulse" : ""} />
            {checking ? "Checking..." : "Check inbox now"}
          </Button>

          <div className="relative min-w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, error, or result..."
              className="h-8 pr-8 pl-8"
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
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {EVENT_FILTERS.map((item) => {
            const count =
              item.value === "all"
                ? events.length
                : events.filter((e) => e.status === item.value).length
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

      {/* Table + Inspector */}
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.95fr]">
        <Card className="gap-0 overflow-hidden py-0">
          <div className="max-h-[36rem] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                      No inbox events match the current filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((event) => {
                    const summary =
                      event.error ||
                      (event.result?.reason as string | undefined) ||
                      (event.result?.action as string | undefined) ||
                      event.gmail_message_id
                    return (
                      <TableRow
                        key={event.id}
                        onClick={() => setSelectedId(event.id)}
                        data-state={event.id === selected?.id ? "selected" : undefined}
                        className="cursor-pointer"
                      >
                        <TableCell className="font-mono text-xs">#{event.id}</TableCell>
                        <TableCell>
                          <StatusBadge status={event.status} />
                        </TableCell>
                        <TableCell className="tabular-nums">{event.attempts}</TableCell>
                        <TableCell className="max-w-56 truncate text-xs text-muted-foreground">
                          {summary}
                        </TableCell>
                        <TableCell
                          className="text-xs text-muted-foreground"
                          title={formatDate(event.created_at)}
                        >
                          {formatRelativeTime(event.created_at)}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Card className="gap-0 py-0">
          {selected ? (
            <>
              <CardHeader className="border-b py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span className="font-mono">Event #{selected.id}</span>
                  </CardTitle>
                  <StatusBadge status={selected.status} />
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 py-4 text-sm">
                <dl className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Gmail Message ID</dt>
                    <dd className="mt-0.5 font-mono break-all">{selected.gmail_message_id}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Attempts</dt>
                    <dd className="mt-0.5 font-medium tabular-nums">{selected.attempts}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="mt-0.5">{formatDate(selected.created_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Processed</dt>
                    <dd className="mt-0.5">
                      {selected.processed_at ? formatDate(selected.processed_at) : "—"}
                    </dd>
                  </div>
                </dl>

                {selected.error && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-destructive">Error Details</span>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => void copyText(selected.error ?? "")}
                      >
                        {copiedError ? (
                          <>
                            <Check className="size-3 text-emerald-500" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" /> Copy
                          </>
                        )}
                      </Button>
                    </div>
                    <pre className="max-h-48 overflow-auto rounded-lg border border-destructive/30 bg-destructive/10 p-3 font-mono text-xs whitespace-pre-wrap text-destructive">
                      {selected.error}
                    </pre>
                  </div>
                )}

                {selected.result && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-muted-foreground">
                      Decision Result
                    </span>
                    <pre className="max-h-64 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-xs whitespace-pre-wrap">
                      {JSON.stringify(selected.result, null, 2)}
                    </pre>
                  </div>
                )}

                {!selected.error && !selected.result && (
                  <p className="text-xs text-muted-foreground">
                    No error or result payload recorded for this event.
                  </p>
                )}
              </CardContent>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-20 text-center text-sm text-muted-foreground">
              <Activity className="size-8 opacity-40" />
              <p>Select an event row to inspect its full payload and errors.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
