import Link from "next/link";
import { TimeRemaining } from "@/components/time-remaining";
import { buttonVariants } from "@/components/ui/button";
import { guestSessionId } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { guestSession, settings } from "@/lib/read";
import { cn } from "@/lib/utils";

export const metadata = { title: "Your session" };

export default async function SessionPage() {
  const id = await guestSessionId();
  const session = id ? await guestSession(id) : null;
  const brand = await settings();

  if (!session || !session.expiresAt) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="font-heading text-4xl">No session on this phone yet.</h1>
        <p className="mt-3 text-muted-foreground">Enter a token to start the clock.</p>
        <Link href="/enter" className={cn(buttonVariants(), "mt-6 h-11")}>
          Enter token
        </Link>
      </div>
    );
  }

  const expired = session.voucherStatus === "expired" || new Date(session.expiresAt).getTime() <= Date.now();
  if (expired) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <p className="text-sm tracking-[0.16em] text-red-700 uppercase">Time is up</p>
        <h1 className="mt-2 font-heading text-4xl">{session.packageName} has ended.</h1>
        <p className="mt-3 text-muted-foreground">
          This token cannot be started again. Ask the attendant for a new one.
        </p>
        <Link href="/" className={cn(buttonVariants(), "mt-6 h-11")}>
          See packages
        </Link>
      </div>
    );
  }

  const connected = session.status === "connected";

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className={`rounded-[1.8rem] p-2 ${connected ? "bg-emerald-700" : "bg-amber-600"}`}>
        <div className="rounded-[1.4rem] bg-white p-5">
          <p className={`text-sm font-medium ${connected ? "text-emerald-800" : "text-amber-800"}`}>
            {connected ? "You are connected" : "Time is still running"}
          </p>
          <h1 className="mt-2 font-heading text-3xl">{session.packageName}</h1>
          <div className="mt-6">
            <TimeRemaining expiresAt={session.expiresAt} />
            <p className="mt-1 text-sm text-muted-foreground">remaining, Harare time</p>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Started</dt>
              <dd className="mt-1 font-medium">{formatWhen(session.startedAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Ends</dt>
              <dd className="mt-1 font-medium">{formatWhen(session.expiresAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Device</dt>
              <dd className="mt-1 font-medium">{session.deviceLabel}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd className="mt-1 font-medium capitalize">{connected ? "Connected" : "Disconnected"}</dd>
            </div>
          </dl>
          <p className="mt-6 text-sm text-muted-foreground">
            This trial records the session for {brand.business_name} and keeps the speed and timeout a MikroTik router would enforce
            {session.rateLimit ? ` (${session.rateLimit})` : ""}. Reconnecting does not restart the clock.
          </p>
          <Link href="/enter" className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-11 w-full")}>
            Reconnect with the same token
          </Link>
          <p className="mt-4 text-sm text-muted-foreground">{brand.support_note}</p>
        </div>
      </div>
    </div>
  );
}
