import { formatMoney, formatWhen } from "@/lib/format";
import { dailyReport, settings } from "@/lib/read";

export const metadata = { title: "Daily report" };

const methods: Record<string, string> = {
  cash: "Cash",
  mobile: "Mobile money",
  attendant: "Attendant confirmed",
};

export default async function ReportPage() {
  const [report, brand] = await Promise.all([dailyReport(), settings()]);
  const today = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Harare",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <p className="text-sm text-muted-foreground">{today}, Harare</p>
      <h1 className="font-heading text-4xl tracking-tight">Daily sales</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl bg-[#10233f] p-4 text-white">
          <p className="text-xs tracking-wide text-white/70 uppercase">Gross</p>
          <p className="mt-2 font-heading text-4xl">{formatMoney(report.revenue, brand.currency)}</p>
          <p className="mt-1 text-sm text-white/70">{report.sales} confirmed sales</p>
        </article>
        <article className="rounded-2xl border border-border bg-white p-4">
          <p className="text-xs tracking-wide text-muted-foreground uppercase">Unused stock</p>
          <p className="mt-2 font-heading text-4xl">{report.unused}</p>
        </article>
        <article className="rounded-2xl border border-border bg-white p-4">
          <p className="text-xs tracking-wide text-muted-foreground uppercase">Connected now</p>
          <p className="mt-2 font-heading text-4xl">{report.active}</p>
        </article>
        <article className="rounded-2xl border border-border bg-white p-4">
          <p className="text-xs tracking-wide text-muted-foreground uppercase">Expired today</p>
          <p className="mt-2 font-heading text-4xl">{report.expired}</p>
          <p className="mt-1 text-sm text-muted-foreground">{report.refunds} refunds</p>
        </article>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-4">
          <h2 className="font-heading text-2xl">By package</h2>
          {report.byPackage.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No confirmed sales yet today.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {report.byPackage.map((row) => (
                <li key={row.name} className="flex items-center justify-between py-3 text-sm">
                  <span>{row.name} · {row.count}</span>
                  <span>{formatMoney(Number(row.revenue), brand.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-2xl border border-border bg-white p-4">
          <h2 className="font-heading text-2xl">By payment</h2>
          {report.byMethod.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No confirmed sales yet today.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {report.byMethod.map((row) => (
                <li key={row.method} className="flex items-center justify-between py-3 text-sm">
                  <span>{methods[row.method] ?? row.method} · {row.count}</span>
                  <span>{formatMoney(Number(row.revenue), brand.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <section className="mt-4 rounded-2xl border border-border bg-white p-4">
        <h2 className="font-heading text-2xl">Recent desk actions</h2>
        {report.activity.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nothing has been changed yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {report.activity.map((row, index) => (
              <li key={`${row.action}-${index}`} className="flex items-center justify-between py-3 text-sm">
                <span>
                  <span className="capitalize">{row.action}</span>
                  <span className="text-muted-foreground"> · {row.actor ?? "Desk"} · {row.detail ?? ""}</span>
                </span>
                <span className="text-muted-foreground">{formatWhen(row.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
