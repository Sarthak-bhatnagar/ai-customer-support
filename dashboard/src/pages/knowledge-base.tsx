import { useMemo, useState } from "react"
import {
  BookOpen,
  Check,
  Columns2,
  Eye,
  Pencil,
  RotateCcw,
  Save,
  Search,
  X,
} from "lucide-react"
import {
  SectionIcon,
  formatSectionLabel,
} from "@/components/matchday-crest"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { formatDate, type Entry } from "@/lib/types"
import { cn } from "cn"

interface KnowledgeBasePageProps {
  entries: Entry[]
  onEntryUpdated: (entry: Entry) => void
}

type ViewMode = "edit" | "split" | "preview"

function MarkdownPreview({ text }: { text: string }) {
  const blocks = useMemo(() => text.split(/\n{2,}/), [text])

  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed">
      {blocks.map((block, index) => {
        const trimmed = block.trim()
        if (!trimmed) return null
        const lines = trimmed.split("\n")

        // Markdown table
        if (
          lines.length >= 2 &&
          lines[0].trim().startsWith("|") &&
          lines[1].includes("---")
        ) {
          const headers = lines[0]
            .split("|")
            .map((c) => c.trim())
            .filter(Boolean)
          const rows = lines.slice(2).map((line) =>
            line
              .split("|")
              .map((c) => c.trim())
              .filter(Boolean)
          )
          return (
            <div key={index} className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/50 font-medium">
                  <tr>
                    {headers.map((header, i) => (
                      <th key={i} className="px-3 py-2">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((cells, rIdx) => (
                    <tr key={rIdx} className="hover:bg-muted/30">
                      {cells.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-1.5">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }

        // Bullet list
        if (lines.every((line) => line.trim().startsWith("- "))) {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {lines.map((line, i) => (
                <li key={i}>{line.trim().slice(2)}</li>
              ))}
            </ul>
          )
        }

        // Mixed paragraph / heading / lines
        return (
          <div key={index} className="space-y-1">
            {lines.map((line, i) => {
              if (line.startsWith("### ")) {
                return (
                  <h4 key={i} className="font-semibold">
                    {line.slice(4)}
                  </h4>
                )
              }
              if (line.startsWith("## ")) {
                return (
                  <h3 key={i} className="text-base font-semibold">
                    {line.slice(3)}
                  </h3>
                )
              }
              if (line.trim().startsWith("- ")) {
                return (
                  <p key={i} className="pl-3 before:mr-2 before:content-['•']">
                    {line.trim().slice(2)}
                  </p>
                )
              }
              return <p key={i}>{line}</p>
            })}
          </div>
        )
      })}
    </div>
  )
}

export function KnowledgeBasePage({
  entries,
  onEntryUpdated,
}: KnowledgeBasePageProps) {
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [draftTitle, setDraftTitle] = useState<string | null>(null)
  const [draftContent, setDraftContent] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>("split")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return entries
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.content.toLowerCase().includes(q) ||
        e.section.toLowerCase().includes(q)
    )
  }, [entries, search])

  const sections = useMemo(
    () => [...new Set(filteredEntries.map((entry) => entry.section))],
    [filteredEntries]
  )

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? entries[0] ?? null,
    [entries, selectedId]
  )

  const title = draftTitle ?? selectedEntry?.title ?? ""
  const content = draftContent ?? selectedEntry?.content ?? ""

  function select(entry: Entry) {
    setSelectedId(entry.id)
    setDraftTitle(null)
    setDraftContent(null)
    setSaved(false)
    setSaveError(null)
  }

  const isDirty =
    selectedEntry !== null &&
    (title !== selectedEntry.title || content !== selectedEntry.content)

  const wordCount = useMemo(() => {
    const words = content.trim().split(/\s+/).filter(Boolean)
    return words.length
  }, [content])

  async function save() {
    if (!selectedEntry) return
    setSaving(true)
    setSaveError(null)
    try {
      const updated = await api<Entry>(`/knowledge-base/${selectedEntry.id}`, {
        method: "PUT",
        body: JSON.stringify({ title, content }),
      })
      onEntryUpdated(updated)
      setDraftTitle(null)
      setDraftContent(null)
      setSaved(true)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save entry")
    } finally {
      setSaving(false)
    }
  }

  function resetDraft() {
    setDraftTitle(null)
    setDraftContent(null)
    setSaved(false)
    setSaveError(null)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[290px_1fr]">
      {/* Section & Entry browser */}
      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clubs, kits, rules..."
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
        </CardHeader>

        <nav className="flex max-h-[38rem] flex-col gap-4 overflow-y-auto p-3">
          {sections.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              {entries.length === 0
                ? "No knowledge base entries found. Run seed_knowledge_base to populate."
                : "No entries match your search."}
            </p>
          ) : (
            sections.map((section) => {
              const sectionEntries = filteredEntries.filter(
                (entry) => entry.section === section
              )
              return (
                <div key={section} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between px-2 py-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    <span className="inline-flex items-center gap-1.5">
                      <SectionIcon section={section} className="size-3.5 text-primary" />
                      {formatSectionLabel(section)}
                    </span>
                    <span className="rounded bg-muted px-1.5 py-0.2 text-[10px]">
                      {sectionEntries.length}
                    </span>
                  </div>
                  {sectionEntries.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => select(entry)}
                      className={cn(
                        "block w-full rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                        entry.id === selectedEntry?.id &&
                          "bg-accent font-medium text-accent-foreground ring-1 ring-primary/25"
                      )}
                    >
                      {entry.title}
                    </button>
                  ))}
                </div>
              )
            })
          )}
        </nav>
      </Card>

      {/* Editor + Live Preview */}
      <Card className="gap-0 py-0">
        {selectedEntry === null ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-24 text-center text-sm text-muted-foreground">
            <BookOpen className="size-8 opacity-40" />
            <p>Select a playbook entry to view or edit it.</p>
          </div>
        ) : (
          <>
            <CardHeader className="border-b py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="gap-1">
                    <SectionIcon
                      section={selectedEntry.section}
                      className="size-3 text-primary"
                    />
                    {formatSectionLabel(selectedEntry.section)}
                  </Badge>
                  <CardTitle className="text-base">{selectedEntry.title}</CardTitle>
                  {isDirty && (
                    <Badge className="bg-amber-500 text-white">Unsaved changes</Badge>
                  )}
                </div>

                <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-0.5">
                  <Button
                    size="xs"
                    variant={viewMode === "edit" ? "secondary" : "ghost"}
                    onClick={() => setViewMode("edit")}
                  >
                    <Pencil className="size-3" /> Edit
                  </Button>
                  <Button
                    size="xs"
                    variant={viewMode === "split" ? "secondary" : "ghost"}
                    onClick={() => setViewMode("split")}
                  >
                    <Columns2 className="size-3" /> Split
                  </Button>
                  <Button
                    size="xs"
                    variant={viewMode === "preview" ? "secondary" : "ghost"}
                    onClick={() => setViewMode("preview")}
                  >
                    <Eye className="size-3" /> Preview
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-3 py-4">
              {viewMode !== "preview" && (
                <Input
                  value={title}
                  onChange={(e) => {
                    setDraftTitle(e.target.value)
                    setSaved(false)
                  }}
                  placeholder="Entry title"
                  className="font-medium"
                />
              )}

              <div
                className={cn(
                  "grid gap-4",
                  viewMode === "split" && "lg:grid-cols-2"
                )}
              >
                {viewMode !== "preview" && (
                  <Textarea
                    value={content}
                    onChange={(e) => {
                      setDraftContent(e.target.value)
                      setSaved(false)
                    }}
                    className="min-h-96 font-mono text-sm leading-relaxed"
                  />
                )}

                {viewMode !== "edit" && (
                  <div className="min-h-96 overflow-y-auto rounded-lg border bg-muted/25 p-4">
                    <MarkdownPreview text={content} />
                  </div>
                )}
              </div>

              {saveError && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {saveError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{wordCount} words</span>
                  <span>•</span>
                  <span>Last updated {formatDate(selectedEntry.updated_at)}</span>
                </div>

                <div className="flex items-center gap-2">
                  {saved && (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                      <Check className="size-3.5" /> Saved to database
                    </span>
                  )}
                  {isDirty && (
                    <Button size="sm" variant="outline" onClick={resetDraft}>
                      <RotateCcw /> Reset
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => void save()}
                    disabled={saving || !isDirty}
                  >
                    <Save />
                    {saving ? "Saving..." : "Save changes"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  )
}
