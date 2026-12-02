"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AboutButton } from "@/components/about-button";
import { logoutAction } from "@/lib/actions";
import { brandName } from "@/lib/brand";

const links = [
  ["/desk", "Today"],
  ["/desk/packages", "Packages"],
  ["/desk/vouchers", "Tokens"],
  ["/desk/sales", "Sales"],
  ["/desk/sessions", "Connections"],
  ["/desk/report", "Report"],
  ["/desk/hotspot", "Hotspot"],
];

export function DeskNav({ name }: { name: string }) {
  const pathname = usePathname();
  return (
    <div className="bg-[#10233f] text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/desk" className="font-heading text-xl tracking-tight">
          {brandName}
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-white/70 sm:inline">{name}</span>
          <AboutButton tone="dark" />
          <form action={logoutAction}>
            <button type="submit" className="rounded-full border border-white/20 px-3 py-1 hover:bg-white/10">
              Sign out
            </button>
          </form>
        </div>
      </div>
      <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-3">
        {links.map(([href, label]) => {
          const active = href === "/desk" ? pathname === "/desk" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${active ? "bg-white text-[#10233f]" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
