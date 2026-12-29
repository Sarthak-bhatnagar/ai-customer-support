import { AlertTriangle, CheckCircle2, Clock, MinusCircle, ShieldAlert } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "cn"

const STATUS_CONFIG: Record<
  string,
  { label: string; className: string; Icon: typeof Clock }
> = {
  escalated: {
    label: "Needs human",
    className:
      "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300",
    Icon: ShieldAlert,
  },
  failed: {
    label: "Failed",
    className:
      "border-destructive/40 bg-destructive/15 text-destructive",
    Icon: AlertTriangle,
  },
  answered: {
    label: "Answered",
    className:
      "border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
    Icon: CheckCircle2,
  },
  processed: {
    label: "Processed",
    className:
      "border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
    Icon: CheckCircle2,
  },
  open: {
    label: "Open",
    className:
      "border-sky-500/35 bg-sky-500/15 text-sky-800 dark:text-sky-300",
    Icon: Clock,
  },
  processing: {
    label: "Processing",
    className:
      "border-sky-500/35 bg-sky-500/15 text-sky-800 dark:text-sky-300",
    Icon: Clock,
  },
  skipped: {
    label: "Skipped",
    className:
      "border-border bg-muted text-muted-foreground",
    Icon: MinusCircle,
  },
}

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    className: "border-border bg-muted text-foreground",
    Icon: Clock,
  }
  const { Icon } = cfg

  return (
    <Badge
      variant="outline"
      className={cn("gap-1 font-medium capitalize", cfg.className)}
    >
      <Icon className="size-3" />
      {cfg.label}
    </Badge>
  )
}
