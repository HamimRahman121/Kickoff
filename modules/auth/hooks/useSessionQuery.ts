import { useQuery } from "@tanstack/react-query";
import { currentUser } from "../services/session-service";
export function useSessionQuery(enabled: boolean) {
  return useQuery({
    queryKey: ["session"],
    queryFn: currentUser,
    enabled,
    retry: false,
    refetchOnWindowFocus: "always",
  });
}
