import Image from "next/image"
import Link from "next/link"

export function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="flex min-h-11 items-center gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Image src="/logo.svg" alt="" width={34} height={34} priority />
      <span className="text-xl font-semibold tracking-tight">UtilBEE</span>
    </Link>
  )
}
