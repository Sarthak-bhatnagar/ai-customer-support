export interface SupportEvent {
  id: number;
  gmail_message_id: string;
  status: "processing" | "processed" | "skipped" | "failed";
  attempts: number;
  error: string | null;
  result: Record<string, unknown> | null;
  created_at: string;
  processed_at: string | null;
}

export interface Ticket {
  id: number;
  gmail_thread_id: string;
  customer_email: string;
  subject: string;
  category: string | null;
  status: "open" | "answered" | "escalated";
  proposed_action: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: number;
  ticket_id: number;
  gmail_message_id: string;
  direction: "in" | "out";
  from_address: string;
  body: string;
  created_at: string;
}

export interface Entry {
  id: number;
  section: string;
  title: string;
  content: string;
  updated_at: string;
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleString();
}

export function formatRelativeTime(value: string): string {
  const diffMs = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diffMs)) return value;
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
}
