import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { Notice } from "@/components/notice";
import { StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { disableAction, generateAction } from "@/lib/actions";
import { formatMoney, formatWhen } from "@/lib/format";
import { listBatch, listLocations, listPackages, listVouchers } from "@/lib/read";

export const metadata = { title: "Tokens" };

export default async function VouchersPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string; q?: string; batch?: string }>;
}) {
  const params = await searchParams;
  const [packages, locations, vouchers, batch] = await Promise.all([
    listPackages(false),
    listLocations(),
    listVouchers(params.q ?? ""),
    listBatch(params.batch ?? ""),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl tracking-tight">Tokens</h1>
          <p className="mt-1 text-muted-foreground">Codes are random. The timer starts on first use, not when you print them.</p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link href="/desk/vouchers/print" className="underline-offset-4 hover:underline">Print unused</Link>
          <Link href="/desk/vouchers/export" className="underline-offset-4 hover:underline">Export CSV</Link>
        </div>
      </div>
      <div className="mt-4">
        <Notice notice={params.notice} error={params.error} />
      </div>
      {batch.length > 0 ? (
        <section className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <h2 className="font-heading text-2xl">New batch</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {batch.map((token) => (
              <li key={token.code} className="rounded-xl bg-white px-3 py-2 font-mono text-sm">
                {token.code}
                <span className="ml-2 font-sans text-muted-foreground">{token.name}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <form action={generateAction} className="mt-6 grid gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-4">
        <label className="text-sm">
          Package
          <select name="packageId" className="mt-1 h-11 w-full rounded-lg border border-input bg-white px-3" required>
            {packages.map((plan) => (
              <option key={plan.id} value={plan.id}>{plan.name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Hotspot
          <select name="locationId" className="mt-1 h-11 w-full rounded-lg border border-input bg-white px-3" required>
            {locations.map((place) => (
              <option key={place.id} value={place.id}>{place.name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Quantity
          <Input name="quantity" type="number" min={1} max={100} defaultValue={10} className="mt-1 h-11" required />
        </label>
        <div className="flex items-end">
          <Button type="submit" className="h-11 w-full">Generate</Button>
        </div>
      </form>
      <form className="mt-4 flex gap-2" action="/desk/vouchers">
        <Input name="q" defaultValue={params.q ?? ""} placeholder="Search code or package" className="h-11" />
        <Button type="submit" variant="outline" className="h-11">Search</Button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-border text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Package</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Created</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {vouchers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-muted-foreground">No tokens match that search.</td>
              </tr>
            ) : (
              vouchers.map((token) => (
                <tr key={token.code} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-mono">{token.code}</td>
                  <td className="px-4 py-3">{token.name}</td>
                  <td className="px-4 py-3">{formatMoney(Number(token.price_cents), token.currency)}</td>
                  <td className="px-4 py-3"><StatusPill status={token.status} /></td>
                  <td className="px-4 py-3 text-muted-foreground">{formatWhen(token.created_at)}</td>
                  <td className="px-4 py-3">
                    {token.status === "available" || token.status === "sold" || token.status === "active" ? (
                      <ConfirmButton
                        action={disableAction}
                        fields={{ code: token.code }}
                        label="Disable"
                        message="Disable this token? The customer will lose access."
                        variant="destructive"
                      />
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Showing the latest 100.</p>
    </div>
  );
}
