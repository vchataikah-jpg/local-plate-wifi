import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { savePackageAction } from "@/lib/actions";
import { formatMoney, mbpsLabel } from "@/lib/format";
import { listPackages, settings } from "@/lib/read";

export const metadata = { title: "Packages" };

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const params = await searchParams;
  const [packages, brand] = await Promise.all([listPackages(false), settings()]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="font-heading text-4xl tracking-tight">Packages</h1>
      <p className="mt-1 text-muted-foreground">Prices here are what customers see. Changing a price does not rewrite tokens already printed.</p>
      <div className="mt-4">
        <Notice notice={params.notice} error={params.error} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {packages.map((plan) => (
          <form key={plan.id} action={savePackageAction} className="space-y-3 rounded-2xl border border-border bg-white p-4">
            <input type="hidden" name="id" value={plan.id} />
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl">{plan.name}</h2>
              <p className="text-sm text-muted-foreground">{mbpsLabel(plan.downloadKbps)} down</p>
            </div>
            <label className="block text-sm">
              Name
              <Input name="name" defaultValue={plan.name} className="mt-1 h-11" required />
            </label>
            <label className="block text-sm">
              Description
              <Input name="description" defaultValue={plan.description} className="mt-1 h-11" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                Minutes
                <Input name="duration" type="number" min={1} defaultValue={plan.durationMinutes} className="mt-1 h-11" required />
              </label>
              <label className="text-sm">
                Price ({brand.currency})
                <Input name="price" defaultValue={(plan.priceCents / 100).toFixed(2)} className="mt-1 h-11" required />
              </label>
              <label className="text-sm">
                Download Mbps
                <Input name="down" defaultValue={(plan.downloadKbps / 1000).toString()} className="mt-1 h-11" required />
              </label>
              <label className="text-sm">
                Upload Mbps
                <Input name="up" defaultValue={(plan.uploadKbps / 1000).toString()} className="mt-1 h-11" required />
              </label>
            </div>
            <label className="block text-sm">
              Device limit
              <Input name="devices" type="number" min={1} max={10} defaultValue={plan.deviceLimit} className="mt-1 h-11" required />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked={plan.active} className="size-4" />
              Show on the customer portal
            </label>
            <Button type="submit">Save package</Button>
            <p className="text-xs text-muted-foreground">Current price {formatMoney(plan.priceCents, plan.currency)}</p>
          </form>
        ))}
        <form action={savePackageAction} className="space-y-3 rounded-2xl border border-dashed border-border bg-white p-4">
          <h2 className="font-heading text-2xl">New package</h2>
          <label className="block text-sm">
            Name
            <Input name="name" className="mt-1 h-11" required />
          </label>
          <label className="block text-sm">
            Description
            <Input name="description" className="mt-1 h-11" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              Minutes
              <Input name="duration" type="number" min={1} defaultValue={60} className="mt-1 h-11" required />
            </label>
            <label className="text-sm">
              Price ({brand.currency})
              <Input name="price" defaultValue="1.00" className="mt-1 h-11" required />
            </label>
            <label className="text-sm">
              Download Mbps
              <Input name="down" defaultValue="3" className="mt-1 h-11" required />
            </label>
            <label className="text-sm">
              Upload Mbps
              <Input name="up" defaultValue="1" className="mt-1 h-11" required />
            </label>
          </div>
          <label className="block text-sm">
            Device limit
            <Input name="devices" type="number" min={1} max={10} defaultValue={1} className="mt-1 h-11" required />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked className="size-4" />
            Show on the customer portal
          </label>
          <Button type="submit">Create package</Button>
        </form>
      </div>
    </div>
  );
}
