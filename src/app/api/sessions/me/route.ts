import { guestSessionId } from "@/lib/auth";
import { guestSession } from "@/lib/read";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const id = await guestSessionId();
  if (!id) return Response.json({ error: "Enter a token to see your session." }, { status: 401 });
  const session = await guestSession(id);
  if (!session) return Response.json({ error: "Enter a token to see your session." }, { status: 401 });
  return Response.json({ session });
}
