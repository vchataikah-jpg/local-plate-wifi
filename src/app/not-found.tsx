import Link from "next/link";
import { brandName } from "@/lib/brand";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <p className="text-sm tracking-[0.16em] text-primary uppercase">{brandName}</p>
      <h1 className="mt-3 font-heading text-4xl">That page is not on the network.</h1>
      <p className="mt-3 text-muted-foreground">Go back to the packages, or ask the attendant if you were sent here by mistake.</p>
      <Link href="/" className="mt-6 inline-block text-primary underline-offset-4 hover:underline">
        Back to {brandName}
      </Link>
    </div>
  );
}
