import { listPackages } from "@/lib/read";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const packages = await listPackages(true);
  return Response.json({ packages });
}
