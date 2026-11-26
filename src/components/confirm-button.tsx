"use client";

import { Button } from "@/components/ui/button";

export function ConfirmButton({
  action,
  fields,
  label,
  message,
  variant = "outline",
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  label: string;
  message: string;
  variant?: "outline" | "destructive" | "default";
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" variant={variant} size="sm">
        {label}
      </Button>
    </form>
  );
}
