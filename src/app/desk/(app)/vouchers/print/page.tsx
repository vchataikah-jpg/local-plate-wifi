import Link from "next/link";
import { formatMoney } from "@/lib/format";
import { printableTokens, settings } from "@/lib/read";

export const metadata = { title: "Print tokens" };

export default async function PrintPage() {
  const [tokens, brand] = await Promise.all([printableTokens(), settings()]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="font-heading text-4xl">Unused tokens</h1>
        <Link href="/desk/vouchers" className="text-sm underline-offset-4 hover:underline">Back</Link>
      </div>
      <p className="mt-2 text-sm text-muted-foreground print:hidden">Cut these into cards. The clock does not start until the customer enters the code.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tokens.length === 0 ? (
          <p className="text-muted-foreground">No unused tokens. Generate a batch first.</p>
        ) : (
          tokens.map((token) => (
            <article key={token.code} className="rounded-2xl border border-dashed border-[#10233f] bg-white p-4">
              <p className="font-heading text-xl text-[#10233f]">{brand.business_name}</p>
              <p className="mt-3 font-mono text-lg tracking-wide">{token.code}</p>
              <p className="mt-2 text-sm">{token.name}</p>
              <p className="text-sm text-muted-foreground">
                {token.duration_minutes >= 1440 ? `${Math.round(Number(token.duration_minutes) / 60)} hours` : `${token.duration_minutes} minutes`}
                {" · "}
                {formatMoney(Number(token.price_cents), token.currency)}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
