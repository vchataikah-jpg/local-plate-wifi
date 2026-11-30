import Link from "next/link";
import { defaultSsid } from "@/lib/brand";
import { listLocations, settings } from "@/lib/read";

export const metadata = { title: "Help" };

const steps = [
  ["Join the network", `On your phone, open Wi-Fi and choose ${defaultSsid}. There is no Wi-Fi password. Internet stays closed until a token is accepted.`],
  ["Open this page", "The portal should appear on its own. If it does not, ask the attendant for the portal link."],
  ["Get a token", "Tell the attendant which pass you want and pay them. You do not need an account."],
  ["Enter the code", "Type the code exactly as printed. A rejected code says why, in plain language."],
  ["Browse", "The clock starts at that moment and keeps going if you disconnect or close the page."],
  ["When it ends", "Access stops. The old token cannot be reused. Buy another pass."],
];

export default async function HelpPage() {
  const [brand, places] = await Promise.all([settings(), listLocations()]);
  const spot = places[0];

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <p className="text-sm tracking-[0.16em] text-primary uppercase">Help</p>
      <h1 className="mt-2 font-heading text-4xl tracking-tight">Getting online</h1>
      <p className="mt-3 text-muted-foreground">
        Network: {spot?.ssid ?? defaultSsid}
        {spot ? ` · ${spot.city}` : ""}.
      </p>
      <ol className="mt-8 space-y-4">
        {steps.map(([title, body], index) => (
          <li key={title} className="rounded-2xl border border-border bg-white p-4">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Step {index + 1}</p>
            <h2 className="mt-1 font-heading text-2xl">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 rounded-2xl bg-[#10233f] px-5 py-4 text-white">
        <p className="text-sm text-white/70">Attendant</p>
        <p className="mt-1 text-lg">{brand.support_note}</p>
      </div>
      <Link href="/enter" className="mt-6 inline-block text-primary underline-offset-4 hover:underline">
        Enter a token
      </Link>
    </div>
  );
}
