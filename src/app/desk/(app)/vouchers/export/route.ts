import { requireStaff } from "@/lib/auth";
import { sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  await requireStaff();
  const rows = await sql<{
    code: string;
    status: string;
    name: string;
    price_cents: number;
    currency: string;
    duration_minutes: number;
  }>(
    `select v.code, v.status, p.name, v.price_cents, v.currency, v.duration_minutes
     from vouchers v
     join packages p on p.id = v.package_id
     order by v.created_at desc
     limit 500`,
  );
  const header = "code,package,minutes,price,currency,status";
  const lines = rows.map((row) =>
    [row.code, row.name, row.duration_minutes, (Number(row.price_cents) / 100).toFixed(2), row.currency, row.status]
      .map((value) => `"${String(value).replaceAll('"', '""')}"`)
      .join(","),
  );
  return new Response([header, ...lines].join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=\"local-plate-tokens.csv\"",
    },
  });
}
