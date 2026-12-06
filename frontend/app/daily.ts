import { useQuery } from "@tanstack/react-query";
import { api, Card, daily, User } from "./api";

export function useDaily(user: User) {
  return useQuery({
    queryKey: ["daily", user.email, user.today, user.goal],
    queryFn: async () => {
      const ids = daily(
        await api<number[]>("/catalog/ids"),
        user.today,
        user.goal,
      );
      if (!ids.length) return [];
      const cards = await api<Card[]>("/catalog?ids=" + ids.join(","));
      return ids.flatMap((id) => cards.filter((card) => card.id === id));
    },
  });
}
