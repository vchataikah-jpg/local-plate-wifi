import { clientIp, deviceCookie, deviceLabel, setGuestSession } from "@/lib/auth";
import { redeemCode } from "@/lib/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Enter the token code." }, { status: 400 });
  }
  const code =
    typeof body === "object" && body !== null && "code" in body && typeof body.code === "string"
      ? body.code
      : "";
  const result = await redeemCode({
    code: code.slice(0, 40),
    ip: clientIp(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip")),
    deviceId: await deviceCookie(),
    deviceLabel: deviceLabel(request.headers.get("user-agent")),
  });
  if (!result.ok) return Response.json({ error: result.message }, { status: 400 });
  await setGuestSession(result.sessionId);
  return Response.json({ sessionId: result.sessionId, reconnected: result.reconnected });
}
