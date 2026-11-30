import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { brandName } from "@/lib/brand";
import { getStaff, staffExists } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { title: "Attendant sign in" };

export default async function LoginPage() {
  if (await getStaff()) redirect("/desk");
  if (!(await staffExists())) redirect("/desk/setup");
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="text-sm tracking-[0.16em] text-primary uppercase">{brandName}</p>
      <h1 className="mt-2 font-heading text-4xl">Sign in</h1>
      <p className="mt-2 text-muted-foreground">The attendant desk is separate from the customer portal.</p>
      <div className="mt-6 rounded-3xl border border-border bg-white p-5">
        <LoginForm />
      </div>
      <Link href="/" className="mt-6 text-sm text-primary underline-offset-4 hover:underline">
        Back to the customer portal
      </Link>
    </div>
  );
}
