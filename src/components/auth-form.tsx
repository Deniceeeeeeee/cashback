"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));
    let supabase;
    try {
      supabase = createSupabaseBrowserClient();
    } catch (setupError) {
      setBusy(false);
      setError(setupError instanceof Error ? setupError.message : "Supabase is not configured.");
      return;
    }
    const result = mode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <Card>
      <div className="font-display text-3xl font-bold">{mode === "login" ? "Log in" : "Create account"}</div>
      <p className="mt-2 text-sm text-slate-400">Email and password only for V1.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><Label>Email</Label><Input name="email" type="email" required /></div>
        <div><Label>Password</Label><Input name="password" type="password" required minLength={8} /></div>
        {error ? <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</div> : null}
        <Button className="w-full" disabled={busy}>{busy ? "Please wait" : mode === "login" ? "Log in" : "Register"}</Button>
      </form>
    </Card>
  );
}
