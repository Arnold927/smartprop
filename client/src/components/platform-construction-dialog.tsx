/**
 * Platform admin: switch the Construction add-on on or off for one organisation, and say whether the organisation
 * builds for others (contractor) or builds to keep and manage (developer — the handover to property management applies).
 */
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HardHat } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

type Row = { id: number; enabled: boolean; switch: boolean | null; orgType: "contractor" | "developer" | null };

export function ConstructionSwitchDialog({ org, onOpenChange }: { org: { id: number; name: string } | null; onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const list = useQuery<Row[]>({
    queryKey: ["/api/platform/construction/organizations"],
    queryFn: async () => (await apiRequest("/api/platform/construction/organizations")).json(),
    enabled: !!org,
  });
  const row = list.data?.find((r) => r.id === org?.id);
  const [on, setOn] = useState(false);
  const [orgType, setOrgType] = useState<"contractor" | "developer">("developer");
  useEffect(() => { if (row) { setOn(row.switch ?? row.enabled); setOrgType(row.orgType ?? "developer"); } }, [row?.id, row?.switch, row?.orgType]);

  const save = useMutation({
    mutationFn: async () => (await apiRequest(`/api/platform/construction/organizations/${org!.id}`, { method: "PUT", data: { enabled: on, orgType } })).json(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/platform/construction/organizations"] });
      toast({ title: on ? "Construction switched on" : "Construction switched off", description: org?.name });
      onOpenChange(false);
    },
    onError: (e: any) => {
      let m = e?.message; try { m = JSON.parse(m).message ?? m; } catch { /* plain text */ }
      toast({ title: "Could not save", description: m, variant: "destructive" });
    },
  });

  return (
    <Dialog open={!!org} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><HardHat className="h-5 w-5 text-primary" /> Construction</DialogTitle>
          <DialogDescription>{org?.name} — the building and project-control add-on.</DialogDescription>
        </DialogHeader>
        {list.isLoading ? (
          <div className="py-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
        ) : (
          <div className="space-y-5 py-1">
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
              <div>
                <Label htmlFor="cw-switch" className="text-sm font-medium">Construction add-on</Label>
                <p className="text-xs text-muted-foreground mt-0.5">When on, admins and managers see Construction in their menu and can invite site teams and clients.</p>
              </div>
              <Switch id="cw-switch" checked={on} onCheckedChange={setOn} />
            </div>
            <div className="space-y-1.5">
              <Label>This organisation</Label>
              <Select value={orgType} onValueChange={(v) => setOrgType(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="developer">Develops to keep or sell (hands finished buildings to property management)</SelectItem>
                  <SelectItem value="contractor">Builds for clients (contractor)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {row && !row.enabled && row.switch && (
              <p className="text-xs text-amber-600">The switch is on, but the organisation's plan or subscription is not active, so Construction stays closed until that is sorted.</p>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || list.isLoading}>{save.isPending ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
