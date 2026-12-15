import { useQuery } from "@tanstack/react-query";
import { listProducts } from "../services/store-service";
export const useCatalog = (live: boolean) =>
  useQuery({
    queryKey: ["catalog"],
    queryFn: listProducts,
    enabled: live,
    retry: 1,
  });
