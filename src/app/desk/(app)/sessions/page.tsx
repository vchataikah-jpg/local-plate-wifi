import { ConfirmButton } from "@/components/confirm-button";
import { Notice } from "@/components/notice";
import { StatusPill } from "@/components/status-pill";
import { disconnectAction, expireAction } from "@/lib/actions";
import { maskCode } from "@/lib/codes";
import { formatBytes, formatWhen } from "@/lib/format";
import { listSessions } from "@/lib/read";

export const metadata = { title: "Connections" };

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const params = await searchParams;
  const sessions = await listSessions();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="font-heading text-4xl tracking-tight">Connections</h1>
      <p className="mt-1 text-muted-foreground">Disconnecting a phone does not give the time back. Ending the token does.</p>
      <div className="mt-4">
        <Notice notice={params.notice} error={params.error} />
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-border text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Token</th>
              <th className="px-4 py-3 font-medium">Package</th>
              <th className="px-4 py-3 font-medium">Device</th>
              <th className="px-4 py-3 font-medium">Started</th>
              <th className="px-4 py-3 font-medium">Ends</th>
              <th className="px-4 py-3 font-medium">Use</th>
              <th className="px-4 py-3 font-medium">Profile</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {sessions.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-muted-foreground">No one has connected yet.</td>
              </tr>
            ) : (
              sessions.map((session) => (
                <tr key={session.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-mono">{maskCode(session.code)}</td>
                  <td className="px-4 py-3">{session.name}</td>
                  <td className="px-4 py-3">{session.device_label ?? "Device"}</td>
                  <td className="px-4 py-3">{formatWhen(session.started_at)}</td>
                  <td className="px-4 py-3">{formatWhen(session.expires_at)}</td>
                  <td className="px-4 py-3">
                    {formatBytes(Number(session.download_bytes))} / {formatBytes(Number(session.upload_bytes))}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{session.rate_limit ?? "—"}</td>
                  <td className="px-4 py-3"><StatusPill status={session.status} /></td>
                  <td className="px-4 py-3">
                    {session.status === "connected" ? (
                      <div className="flex gap-2">
                        <ConfirmButton
                          action={disconnectAction}
                          fields={{ id: session.id }}
                          label="Disconnect"
                          message="Disconnect this device? Their remaining time stays the same."
                        />
                        <ConfirmButton
                          action={expireAction}
                          fields={{ code: session.code }}
                          label="End token"
                          message="End this token now? The customer will need to buy another."
                          variant="destructive"
                        />
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
