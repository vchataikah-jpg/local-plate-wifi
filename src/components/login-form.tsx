"use client";

import { useActionState } from "react";
import { loginAction, setupAction, type FormState } from "@/lib/actions";
import { brandName, supportNote } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null as FormState);
  return (
    <form action={action} className="space-y-4">
      {state?.error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.error}
        </p>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" autoComplete="username" required className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-11" />
      </div>
      <Button type="submit" disabled={pending} className="h-11 w-full">
        {pending ? "Checking…" : "Sign in"}
      </Button>
    </form>
  );
}

export function SetupForm() {
  const [state, action, pending] = useActionState(setupAction, null as FormState);
  return (
    <form action={action} className="space-y-4">
      {state?.error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.error}
        </p>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="setupCode">Setup code</Label>
        <Input id="setupCode" name="setupCode" type="password" autoComplete="off" required minLength={8} className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="owner">Your name</Label>
        <Input id="owner" name="name" autoComplete="name" required className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="business">Business name</Label>
        <Input id="business" name="business" defaultValue={brandName} className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="support">Note customers will see</Label>
        <Input id="support" name="support" defaultValue={supportNote} className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirm">Confirm password</Label>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} className="h-11" />
      </div>
      <Button type="submit" disabled={pending} className="h-11 w-full">
        {pending ? "Saving…" : "Open the desk"}
      </Button>
    </form>
  );
}
