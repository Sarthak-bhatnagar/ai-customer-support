import {
  BookOpen,
  HelpCircle,
  MessageSquareHeart,
  RotateCcw,
  Shield,
  ShieldAlert,
  Shirt,
  Tag,
  Truck,
} from "lucide-react"

export function MatchdayCrest({ className = "size-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M22 2L40 8.5V22.5C40 34 32.2 42.2 22 46C11.8 42.2 4 34 4 22.5V8.5L22 2Z"
        className="fill-primary stroke-primary"
        strokeWidth="2"
      />
      <path
        d="M22 5.2L36.8 10.6V22.2C36.8 31.8 30.4 38.9 22 42.4C13.6 38.9 7.2 31.8 7.2 22.2V10.6L22 5.2Z"
        className="stroke-amber-300/80"
        strokeWidth="1.25"
      />
      {/* Stylized football jersey inside shield */}
      <path
        d="M16.5 14L19.5 12.5C20.5 14 23.5 14 24.5 12.5L27.5 14L31.5 18.2L29 21L27 19.3V31.5H17V19.3L15 21L12.5 18.2L16.5 14Z"
        className="fill-primary-foreground"
      />
      <path
        d="M21 17.5V28.5M23 17.5V28.5"
        className="stroke-primary/40"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function normalizeSectionKey(section: string): string {
  return section.replace(/^\d+-/, "").toLowerCase()
}

export function formatSectionLabel(section: string): string {
  const clean = normalizeSectionKey(section)
  return clean
    .split("-")
    .map((word) => (word === "and" ? "&" : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ")
}

export function SectionIcon({
  section,
  className = "size-4",
}: {
  section: string | null | undefined
  className?: string
}) {
  switch (normalizeSectionKey(section ?? "")) {
    case "jerseys":
      return <Shirt className={className} />
    case "accessories":
      return <Tag className={className} />
    case "returns-and-warranty":
      return <RotateCcw className={className} />
    case "shipping":
      return <Truck className={className} />
    case "brand-and-tone":
      return <MessageSquareHeart className={className} />
    case "escalation-rules":
      return <ShieldAlert className={className} />
    case "clubs-and-kits":
      return <Shield className={className} />
    case "other":
      return <HelpCircle className={className} />
    default:
      return <BookOpen className={className} />
  }
}
