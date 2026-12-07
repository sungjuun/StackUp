import { useQuery } from "@tanstack/react-query";
import { api, Card, User } from "./api";

type DailyFeed = {
  day: string;
  refreshAfterMs: number;
  assigned: number;
  completed: number;
  items: Card[];
};

export function useDaily(user: User) {
  return useQuery({
    queryKey: ["daily", user.email],
    queryFn: () => api<DailyFeed>("/daily"),
    staleTime: 0,
    refetchInterval: ({ state }) => {
      if (!state.data || state.error) return 60_000;
      const remaining =
        state.dataUpdatedAt + state.data.refreshAfterMs - Date.now();
      return Math.min(60_000, Math.max(250, remaining));
    },
  });
}
