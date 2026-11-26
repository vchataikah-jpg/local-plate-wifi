import { DeskNav } from "@/components/desk-nav";
import { requireStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function DeskAppLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  return (
    <div className="min-h-screen">
      <DeskNav name={staff.name} />
      {children}
    </div>
  );
}
