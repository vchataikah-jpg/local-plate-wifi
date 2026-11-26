"use client";

import { useActionState } from "react";
import { redeemAction, type FormState } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: FormState = null;

export function RedeemForm({ preset = "" }: { preset?: string }) {
  const [state, action, pending] = useActionState(redeemAction, initial);
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="text-sm font-medium">Token code</span>
        <Input
          name="code"
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          defaultValue={preset}
          placeholder="WH-7K4M-9Q2P"
          aria-invalid={state?.error ? true : undefined}
          className="mt-1.5 h-14 text-center font-heading text-xl tracking-[0.18em] uppercase"
        />
      </label>
      {state?.error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="h-12 w-full text-base">
        {pending ? "Checking token…" : "Connect"}
      </Button>
    </form>
  );
}
