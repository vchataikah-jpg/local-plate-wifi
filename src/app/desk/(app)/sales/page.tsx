import { Notice } from "@/components/notice";
import { StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sellAction } from "@/lib/actions";
import { formatMoney, formatWhen } from "@/lib/format";
import { sql } from "@/lib/db";
import { listPackages, listSales } from "@/lib/read";

export const metadata = { title: "Sales" };

const methods: Record<string, string> = {
  cash: "Cash",
  mobile: "Mobile money, checked",
  attendant: "Attendant confirmed",
};

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const params = await searchParams;
  const [packages, sales, stock] = await Promise.all([
    listPackages(false),
    listSales(),
    sql<{ name: string; count: number }>(
      `select p.name, count(v.id)::int as count
       from packages p
       left join vouchers v on v.package_id = p.id and v.status = 'available'
       group by p.name, p.duration_minutes
       order by p.duration_minutes`,
    ),
  ]);
  const newest = params.notice === "sold" ? sales[0] : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="font-heading text-4xl tracking-tight">Sales</h1>
      <p className="mt-1 text-muted-foreground">
        Take the payment yourself, then record it. A sold token cannot be sold again. Unused now:{" "}
        {stock.map((row) => `${row.name} ${row.count}`).join(" · ")}.
      </p>
      <div className="mt-4">
        <Notice notice={params.notice} error={params.error} />
      </div>
      {newest ? (
        <section className="mt-4 rounded-3xl bg-[#10233f] px-5 py-6 text-white">
          <p className="text-sm text-white/70">Read this code to the customer</p>
          <p className="mt-2 font-mono text-3xl tracking-wide">{newest.code}</p>
          <p className="mt-2 text-sm text-white/80">
            {newest.name} · {formatMoney(Number(newest.amount_cents), newest.currency)} · {methods[newest.method] ?? newest.method}
          </p>
        </section>
      ) : null}
      <form action={sellAction} className="mt-6 grid gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-2">
        <label className="text-sm">
          Package
          <select name="packageId" className="mt-1 h-11 w-full rounded-lg border border-input bg-white px-3" required>
            {packages.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} · {formatMoney(plan.priceCents, plan.currency)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Payment
          <select name="method" className="mt-1 h-11 w-full rounded-lg border border-input bg-white px-3" required>
            <option value="cash">Cash</option>
            <option value="mobile">Mobile money, checked by you</option>
            <option value="attendant">Attendant confirmed</option>
          </select>
        </label>
        <label className="text-sm">
          Amount taken
          <Input name="amount" placeholder="Leave blank to use the package price" className="mt-1 h-11" />
        </label>
        <label className="text-sm">
          Specific code, optional
          <Input name="code" placeholder="WH-····" className="mt-1 h-11 uppercase" />
        </label>
        <label className="text-sm sm:col-span-2">
          Note
          <Input name="note" className="mt-1 h-11" />
        </label>
        <div>
          <Button type="submit" className="h-11">Record sale</Button>
        </div>
      </form>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-border text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Token</th>
              <th className="px-4 py-3 font-medium">Package</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {sales.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-muted-foreground">No sales yet.</td>
              </tr>
            ) : (
              sales.map((sale) => (
                <tr key={sale.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">{formatWhen(sale.created_at)}</td>
                  <td className="px-4 py-3 font-mono">{sale.code}</td>
                  <td className="px-4 py-3">{sale.name}</td>
                  <td className="px-4 py-3">{formatMoney(Number(sale.amount_cents), sale.currency)}</td>
                  <td className="px-4 py-3">{methods[sale.method] ?? sale.method}</td>
                  <td className="px-4 py-3"><StatusPill status={sale.status} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
