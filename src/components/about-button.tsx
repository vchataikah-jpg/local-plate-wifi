"use client";

import packageJson from "../../package.json";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { brandName } from "@/lib/brand";
import { cn } from "@/lib/utils";

const pdfHref = "/how-i-created-local-plate-wifi.pdf";

export function AboutButton({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <Dialog>
      <DialogTrigger
        className={
          tone === "dark"
            ? "text-sm text-white/80 hover:text-white"
            : "text-sm text-foreground/80 hover:text-foreground"
        }
      >
        About
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{brandName}</DialogTitle>
          <DialogDescription>Version {packageJson.version}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          How this token desk was built, the languages and tools behind it, and what the restaurant uses it for.
        </p>
        <a
          href={pdfHref}
          download="How I created Local Plate WiFi.pdf"
          className={cn(buttonVariants(), "h-11 w-full")}
        >
          Download the PDF
        </a>
      </DialogContent>
    </Dialog>
  );
}
