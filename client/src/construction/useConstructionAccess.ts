import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export interface ConstructionAccess {
  enabled: boolean;
  hasAccess: boolean;
  /** The person's CONSTRUCTION role (admin, project_manager, client ...), when they have access. */
  role?: string | null;
  jobTitle?: string | null;
  companyName?: string | null;
  constructionOnly: boolean;
  reason?: string;
}

/** What the signed-in person may do in Construction. Cheap (one small call, cached), so the menu can use it. */
export function useConstructionAccess(enabled = true) {
  return useQuery<ConstructionAccess>({
    queryKey: ["/api/construction-access"],
    queryFn: async () => (await apiRequest("/api/construction-access")).json(),
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}
