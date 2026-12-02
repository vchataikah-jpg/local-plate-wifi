import Link from "next/link";
import { AboutButton } from "@/components/about-button";
import { brandName } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="shrink-0 whitespace-nowrap font-heading text-sm tracking-tight text-primary sm:text-xl">
            {brandName}
          </Link>
          <nav className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm">
            <Link href="/enter" className="text-foreground/80 hover:text-foreground">
              Enter token
            </Link>
            <Link href="/help" className="text-foreground/80 hover:text-foreground">
              Help
            </Link>
            <AboutButton />
            <Link href="/desk" className="rounded-full bg-primary px-3 py-1.5 text-primary-foreground">
              Attendant
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
