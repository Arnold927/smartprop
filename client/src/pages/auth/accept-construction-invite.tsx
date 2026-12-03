/**
 * pages/construction/accept.tsx — the page an outside client or subcontractor lands on from a Construction invitation.
 * They set a name and password; the account that results can open Construction and nothing else in SmartProp.
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle, AlertCircle, Check, Circle, Eye, EyeOff, HardHat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const ROLE_WORDS: Record<string, string> = {
  admin: "an administrator", project_manager: "a project manager", architect: "an architect", engineer: "an engineer",
  quantity_surveyor: "a quantity surveyor", field_worker: "a site team member", subcontractor: "a subcontractor", client: "the client",
};

const message = (e: any) => { try { return JSON.parse(e?.message ?? "")?.message ?? e?.message; } catch { return e?.message; } };

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-background flex items-center justify-center p-4"><div className="w-full max-w-md">{children}</div></div>;
}

export default function AcceptConstructionInvitePage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const token = (window.location.pathname.split("/construction/accept/")[1] ?? "").split(/[/?#]/)[0];
  const [f, setF] = useState({ firstName: "", lastName: "", phone: "", companyName: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);

  const invite = useQuery<{ email: string; role: string; organizationName: string; projectName: string | null }>({
    queryKey: [`/api/construction-invite/${token}`], enabled: !!token, retry: false,
  });

  const rules = [
    { ok: f.password.length >= 8, label: "At least 8 characters" },
    { ok: /[A-Z]/.test(f.password), label: "An uppercase letter" },
    { ok: /[0-9]/.test(f.password), label: "A number" },
    { ok: /[^A-Za-z0-9]/.test(f.password), label: "A special character (e.g. ! @ #)" },
  ];
  const strong = rules.every((r) => r.ok);

  const accept = useMutation({
    mutationFn: async () => (await apiRequest("/api/construction-invite/accept", { method: "POST", data: {
      token, firstName: f.firstName.trim(), lastName: f.lastName.trim(), password: f.password,
      ...(f.phone.trim() ? { phone: f.phone.trim() } : {}), ...(f.companyName.trim() ? { companyName: f.companyName.trim() } : {}),
    } })).json(),
    onSuccess: () => { setDone(true); toast({ title: "Account ready", description: "Sign in to open your project." }); },
    onError: (e: any) => toast({ title: "Could not create your account", description: message(e) || "Please try again.", variant: "destructive" }),
  });

  if (invite.isLoading) return <Shell><div className="flex justify-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" /></div></Shell>;
  if (invite.isError || !invite.data) {
    return (
      <Shell><Card><CardContent className="py-10 text-center space-y-3">
        <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
        <p className="font-semibold">This invitation is no longer valid</p>
        <p className="text-sm text-muted-foreground">It may have been used already or have expired. Ask the person who invited you to send a new one.</p>
        <Button variant="outline" onClick={() => navigate("/auth")}>Go to sign in</Button>
      </CardContent></Card></Shell>
    );
  }
  if (done) {
    return (
      <Shell><Card><CardContent className="py-10 text-center space-y-3">
        <CheckCircle className="h-10 w-10 text-primary mx-auto" />
        <p className="font-semibold">You're all set</p>
        <p className="text-sm text-muted-foreground">Sign in with <strong>{invite.data.email}</strong> and your new password.</p>
        <Button onClick={() => navigate("/auth")}>Sign in</Button>
      </CardContent></Card></Shell>
    );
  }

  const { email, role, organizationName, projectName } = invite.data;
  const can = f.firstName.trim() && f.lastName.trim() && strong && f.password === f.confirm;
  return (
    <Shell>
      <Card>
        <CardHeader className="text-center">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2"><HardHat className="h-6 w-6 text-primary" /></div>
          <CardTitle>Join {organizationName}</CardTitle>
          <CardDescription>
            You've been invited as {ROLE_WORDS[role] ?? "a team member"}{projectName ? <> on <strong>{projectName}</strong></> : null}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (can) accept.mutate(); }}>
            <div className="space-y-1.5"><Label>Email</Label><Input value={email} disabled /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label htmlFor="fn">First name</Label><Input id="fn" autoComplete="given-name" value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="ln">Last name</Label><Input id="ln" autoComplete="family-name" value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} /></div>
            </div>
            <div className="space-y-1.5"><Label htmlFor="co">Company <span className="text-muted-foreground font-normal">(optional)</span></Label><Input id="co" autoComplete="organization" value={f.companyName} onChange={(e) => setF({ ...f, companyName: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="ph">Phone <span className="text-muted-foreground font-normal">(optional)</span></Label><Input id="ph" type="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            <div className="space-y-1.5">
              <Label htmlFor="pw">Password</Label>
              <div className="relative">
                <Input id="pw" type={show ? "text" : "password"} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className="pr-10" />
                <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 grid place-items-center text-muted-foreground">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
              <ul className="text-xs space-y-0.5 pt-1">
                {rules.map((r) => <li key={r.label} className={`flex items-center gap-1.5 ${r.ok ? "text-primary" : "text-muted-foreground"}`}>{r.ok ? <Check className="h-3 w-3" /> : <Circle className="h-3 w-3" />}{r.label}</li>)}
              </ul>
            </div>
            <div className="space-y-1.5"><Label htmlFor="pw2">Confirm password</Label><Input id="pw2" type={show ? "text" : "password"} autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
              {f.confirm && f.password !== f.confirm && <p className="text-xs text-destructive">The passwords don't match.</p>}</div>
            <Button type="submit" className="w-full h-11" disabled={!can || accept.isPending}>{accept.isPending ? "Creating your account…" : "Create my account"}</Button>
          </form>
        </CardContent>
      </Card>
    </Shell>
  );
}
