import { Notice } from "@/components/notice";
import { StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveHotspotAction, saveSupportAction } from "@/lib/actions";
import { gatewayLabel } from "@/lib/hotspot";
import { listLocations, settings } from "@/lib/read";

export const metadata = { title: "Hotspot" };

export default async function HotspotPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const params = await searchParams;
  const [places, brand] = await Promise.all([listLocations(), settings()]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="font-heading text-4xl tracking-tight">Hotspot</h1>
      <p className="mt-1 max-w-2xl text-muted-foreground">
        Starlink brings the internet in. A hotspot router decides who may use it. This trial uses a {gatewayLabel().toLowerCase()} and stores the rate limit and session timeout a MikroTik Access-Accept would carry. The customer page never talks to the router.
      </p>
      <div className="mt-4">
        <Notice notice={params.notice} error={params.error} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {places.map((place) => (
          <form key={place.id} action={saveHotspotAction} className="space-y-3 rounded-2xl border border-border bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl">{place.name}</h2>
              <StatusPill status={place.status} />
            </div>
            <input type="hidden" name="id" value={place.id} />
            <label className="block text-sm">
              Name
              <Input name="name" defaultValue={place.name} className="mt-1 h-11" required />
            </label>
            <label className="block text-sm">
              Wi-Fi name
              <Input name="ssid" defaultValue={place.ssid} className="mt-1 h-11" required />
            </label>
            <label className="block text-sm">
              City
              <Input name="city" defaultValue={place.city} className="mt-1 h-11" required />
            </label>
            <label className="block text-sm">
              Status
              <select name="status" defaultValue={place.status} className="mt-1 h-11 w-full rounded-lg border border-input bg-white px-3">
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </select>
            </label>
            <Button type="submit">Save hotspot</Button>
          </form>
        ))}
        <form action={saveHotspotAction} className="space-y-3 rounded-2xl border border-dashed border-border bg-white p-4">
          <h2 className="font-heading text-2xl">Add a location</h2>
          <label className="block text-sm">
            Name
            <Input name="name" className="mt-1 h-11" required />
          </label>
          <label className="block text-sm">
            Wi-Fi name
            <Input name="ssid" className="mt-1 h-11" required />
          </label>
          <label className="block text-sm">
            City
            <Input name="city" className="mt-1 h-11" required />
          </label>
          <input type="hidden" name="status" value="online" />
          <Button type="submit">Add hotspot</Button>
        </form>
        <form action={saveSupportAction} className="space-y-3 rounded-2xl border border-border bg-white p-4">
          <h2 className="font-heading text-2xl">What customers see</h2>
          <label className="block text-sm">
            Business name
            <Input name="business" defaultValue={brand.business_name} className="mt-1 h-11" required />
          </label>
          <label className="block text-sm">
            Help note
            <Input name="support" defaultValue={brand.support_note} className="mt-1 h-11" required />
          </label>
          <Button type="submit">Save note</Button>
        </form>
      </div>
    </div>
  );
}
