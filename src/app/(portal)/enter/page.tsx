import Link from "next/link";
import { RedeemForm } from "@/components/redeem-form";
import { formatMoney } from "@/lib/format";
import { listPackages } from "@/lib/read";

export const metadata = { title: "Enter token" };

export default async function EnterPage({
  searchParams,
}: {
  searchParams: Promise<{ package?: string }>;
}) {
  const params = await searchParams;
  const packages = await listPackages(true);
  const selected = packages.find((plan) => plan.id === params.package);

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <p className="text-sm tracking-[0.16em] text-primary uppercase">Already have a token</p>
      <h1 className="mt-2 font-heading text-4xl tracking-tight">Enter the code on your card.</h1>
      <p className="mt-3 text-muted-foreground">
        {selected
          ? `${selected.name} is ${formatMoney(selected.priceCents, selected.currency)}. The clock starts when this code is accepted.`
          : "The clock starts when the code is accepted. Closing this page does not reset it."}
      </p>
      <div className="mt-6 rounded-3xl border border-border bg-white p-4 shadow-sm sm:p-5">
        <RedeemForm />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        No token yet? Ask the attendant, then come back.{" "}
        <Link href="/help" className="text-primary underline-offset-4 hover:underline">
          What to do if it fails
        </Link>
      </p>
    </div>
  );
}
