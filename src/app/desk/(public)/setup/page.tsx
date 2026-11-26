import Link from "next/link";
import { redirect } from "next/navigation";
import { SetupForm } from "@/components/login-form";
import { getStaff, staffExists } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { title: "Open the desk" };

export default async function SetupPage() {
  if (await getStaff()) redirect("/desk");
  if (await staffExists()) redirect("/desk/login");
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="text-sm tracking-[0.16em] text-primary uppercase">First-time setup</p>
      <h1 className="mt-2 font-heading text-4xl">You are the owner.</h1>
      <p className="mt-2 text-muted-foreground">
        There is no default password. The first person to save one runs the desk. Customers never need an account.
      </p>
      <div className="mt-6 rounded-3xl border border-border bg-white p-5">
        <SetupForm />
      </div>
      <Link href="/" className="mt-6 text-sm text-primary underline-offset-4 hover:underline">
        Back to the customer portal
      </Link>
    </div>
  );
}
