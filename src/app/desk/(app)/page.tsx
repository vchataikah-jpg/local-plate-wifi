import Link from "next/link";
import { gatewayLabel } from "@/lib/hotspot";
import { formatMoney } from "@/lib/format";
import { dashboard, settings } from "@/lib/read";

export const metadata = { title: "Today" };

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <article className="rounded-2xl border border-border bg-white p-4">
      <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-2 font-heading text-3xl tracking-tight">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
    </article>
  );
}

export default async function DeskHome() {
  const [data, brand] = await Promise.all([dashboard(), settings()]);
  const online = data.locations.filter((place) => place.status === "online").length;
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{brand.business_name}</p>
          <h1 className="font-heading text-4xl tracking-tight">Today</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/desk/sales" className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">
            New sale
          </Link>
          <Link href="/desk/vouchers" className="rounded-full border border-border bg-white px-4 py-2 text-sm">
            Tokens
          </Link>
        </div>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Sales today" value={String(data.salesToday)} hint={formatMoney(data.revenueToday, brand.currency)} />
        <Metric label="This week" value={formatMoney(data.revenueWeek, brand.currency)} hint="Confirmed payments" />
        <Metric label="This month" value={formatMoney(data.revenueMonth, brand.currency)} hint="Confirmed payments" />
        <Metric label="Unused tokens" value={String(data.unused)} hint="Ready to sell" />
        <Metric label="In use" value={String(data.active)} hint="Clock already started" />
        <Metric label="Connected" value={String(data.connected)} hint="Devices online now" />
        <Metric label="Expired" value={String(data.expired)} hint="Finished tokens" />
        <Metric label="Hotspots" value={String(online)} hint={gatewayLabel()} />
      </div>
      <section className="mt-6 rounded-2xl border border-border bg-white p-4">
        <h2 className="font-heading text-2xl">Locations</h2>
        <ul className="mt-3 divide-y divide-border">
          {data.locations.map((place) => (
            <li key={place.id} className="flex items-center justify-between py-3 text-sm">
              <span>
                <span className="font-medium">{place.name}</span>
                <span className="text-muted-foreground"> · {place.ssid} · {place.city}</span>
              </span>
              <span className="capitalize text-muted-foreground">{place.status}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
