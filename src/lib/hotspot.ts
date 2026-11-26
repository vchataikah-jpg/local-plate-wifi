export type GrantRequest = {
  code: string;
  downloadKbps: number;
  uploadKbps: number;
  expiresAt: Date;
  deviceLimit: number;
  now: Date;
};

export type GrantResult =
  | { ok: true; ref: string; rateLimit: string; sessionTimeout: number; simultaneousUse: number }
  | { ok: false; reason: "router_denied" };

export interface HotspotGateway {
  grant(request: GrantRequest): Promise<GrantResult>;
  disconnect(ref: string): Promise<void>;
}

export function formatMikrotikRate(kbps: number): string {
  if (kbps <= 0) return "0";
  if (kbps % 1000 === 0) return `${kbps / 1000}M`;
  return `${Math.round(kbps)}k`;
}

// MikroTik rx is the client's upload. tx is the client's download.
export function mikrotikRateLimit(downloadKbps: number, uploadKbps: number): string {
  return `${formatMikrotikRate(uploadKbps)}/${formatMikrotikRate(downloadKbps)}`;
}

export function sessionTimeoutSeconds(expiresAt: Date, now: Date): number {
  return Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
}

export function accessAccept(request: GrantRequest) {
  return {
    "Session-Timeout": sessionTimeoutSeconds(request.expiresAt, request.now),
    "Mikrotik-Rate-Limit": mikrotikRateLimit(request.downloadKbps, request.uploadKbps),
    "Simultaneous-Use": request.deviceLimit,
  };
}

export class MockGateway implements HotspotGateway {
  async grant(request: GrantRequest): Promise<GrantResult> {
    const accept = accessAccept(request);
    return {
      ok: true,
      ref: `mock:${request.code}`,
      rateLimit: accept["Mikrotik-Rate-Limit"],
      sessionTimeout: accept["Session-Timeout"],
      simultaneousUse: accept["Simultaneous-Use"],
    };
  }

  async disconnect(): Promise<void> {}
}

export class RadiusGateway implements HotspotGateway {
  async grant(): Promise<GrantResult> {
    return { ok: false, reason: "router_denied" };
  }

  async disconnect(): Promise<void> {}
}

export function createGateway(): HotspotGateway {
  const mode = (process.env.WIFIHUB_HOTSPOT ?? "mock").trim();
  if (mode === "radius") return new RadiusGateway();
  if (mode === "down") {
    return {
      async grant() {
        return { ok: false, reason: "router_denied" };
      },
      async disconnect() {},
    };
  }
  return new MockGateway();
}

export function gatewayLabel(): string {
  const mode = (process.env.WIFIHUB_HOTSPOT ?? "mock").trim() || "mock";
  if (mode === "radius") return "MikroTik RADIUS";
  if (mode === "down") return "Router unreachable";
  return "Simulated hotspot";
}
