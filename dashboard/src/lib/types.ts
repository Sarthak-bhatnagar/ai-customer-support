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
