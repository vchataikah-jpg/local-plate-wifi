const tones: Record<string, string> = {
  available: "bg-sky-50 text-sky-900",
  sold: "bg-amber-50 text-amber-950",
  active: "bg-emerald-50 text-emerald-900",
  connected: "bg-emerald-50 text-emerald-900",
  online: "bg-emerald-50 text-emerald-900",
  confirmed: "bg-emerald-50 text-emerald-900",
  pending: "bg-amber-50 text-amber-950",
  disconnected: "bg-amber-50 text-amber-950",
  expired: "bg-stone-100 text-stone-600",
  disabled: "bg-red-50 text-red-800",
  revoked: "bg-red-50 text-red-800",
  refunded: "bg-stone-100 text-stone-600",
  offline: "bg-red-50 text-red-800",
  failed: "bg-red-50 text-red-800",
  cancelled: "bg-stone-100 text-stone-600",
};

export function StatusPill({ status }: { status: string }) {
  const tone = tones[status] ?? "bg-stone-100 text-stone-700";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${tone}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}
