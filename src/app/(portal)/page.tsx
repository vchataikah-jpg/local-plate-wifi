import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { defaultSsid } from "@/lib/brand";
import { formatMoney, mbpsLabel } from "@/lib/format";
import { listLocations, listPackages, sampleTokens, settings } from "@/lib/read";
import { cn } from "@/lib/utils";

export const metadata = { title: "Get connected" };

export default async function HomePage() {
  const [packages, place, brand, samples] = await Promise.all([
    listPackages(true),
    listLocations(),
    settings(),
    sampleTokens(),
  ]);
  const spot = place[0];

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
      <section>
        <p className="text-sm tracking-[0.18em] text-primary uppercase">Connect. Pay. Access.</p>
        <h1 className="mt-3 max-w-xl font-heading text-5xl leading-[1.02] tracking-tight sm:text-6xl">
          Internet by the hour, from the desk beside you.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Join <span className="text-foreground">{spot?.ssid ?? defaultSsid}</span>. Ask the attendant for a token, enter it, and the clock starts then. Not when the card was printed.
        </p>
        <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
          <div>
            <dt className="text-xs tracking-wide text-muted-foreground uppercase">Where</dt>
            <dd className="mt-1 font-heading text-2xl">{spot?.city ?? "Harare"}</dd>
          </div>
          <div>
            <dt className="text-xs tracking-wide text-muted-foreground uppercase">Packages</dt>
            <dd className="mt-1 font-heading text-2xl">{packages.length}</dd>
          </div>
          <div>
            <dt className="text-xs tracking-wide text-muted-foreground uppercase">Clock</dt>
            <dd className="mt-1 font-heading text-2xl">On use</dd>
          </div>
        </dl>
        <p className="mt-8 max-w-xl text-sm text-muted-foreground">{brand.support_note}</p>
      </section>

      <section className="rounded-[1.8rem] bg-[#10233f] p-2 shadow-xl">
        <div className="rounded-[1.4rem] bg-white p-4 sm:p-5">
          <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Choose a pass</p>
          <div className="mt-3 space-y-3">
            {packages.length === 0 ? (
              <p className="rounded-2xl bg-muted px-4 py-6 text-sm text-muted-foreground">
                The attendant has not published a package yet.
              </p>
            ) : (
              packages.map((plan) => (
                <article key={plan.id} className="rounded-2xl border border-border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-2xl">{plan.name}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                    </div>
                    <p className="font-heading text-3xl tracking-tight">{formatMoney(plan.priceCents, plan.currency)}</p>
                  </div>
                  <p className="mt-3 text-sm text-foreground/80">
                    {plan.durationMinutes >= 1440
                      ? `${Math.round(plan.durationMinutes / 60)} hours`
                      : `${plan.durationMinutes} minutes`}
                    {" · "}
                    {mbpsLabel(plan.downloadKbps)} down
                    {" · "}
                    {plan.deviceLimit} {plan.deviceLimit === 1 ? "device" : "devices"}
                  </p>
                  <Link
                    href={`/enter?package=${plan.id}`}
                    className={cn(buttonVariants(), "mt-4 h-11 w-full")}
                  >
                    I have this token
                  </Link>
                </article>
              ))
            )}
          </div>
          <Link href="/enter" className={cn(buttonVariants({ variant: "outline" }), "mt-3 h-11 w-full")}>
            Enter a token
          </Link>
          {samples.length > 0 ? (
            <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <p className="font-medium">Sample tokens for this trial</p>
              <ul className="mt-2 space-y-1 font-mono">
                {samples.map((token) => (
                  <li key={token.code}>
                    {token.code} · {token.name}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs">Disable these before a live router is connected.</p>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
