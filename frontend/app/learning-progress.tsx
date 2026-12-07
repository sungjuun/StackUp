import { useQuery } from "@tanstack/react-query";
import { api, User } from "./api";
import { Progress } from "./components/ui/progress";

type LearningProgress = {
  totalXp: number;
  level: number;
  xpInLevel: number;
  xpPerLevel: number;
};

export function LearningProgress({ user }: { user: User }) {
  const query = useQuery({
    queryKey: ["learning-progress", user.email],
    queryFn: () => api<LearningProgress>("/progress"),
    staleTime: 0,
  });
  const data = query.data;
  return (
    <section className="panel section">
      {query.error ? (
        <>
          <p role="alert">학습 레벨을 불러오지 못했습니다.</p>
          <button disabled={query.isFetching} onClick={() => query.refetch()}>
            레벨 다시 불러오기
          </button>
        </>
      ) : data ? (
        <>
          <h2>레벨 {data.level.toLocaleString("ko-KR")}</h2>
          <p>
            누적 {data.totalXp.toLocaleString("ko-KR")} XP · 다음 레벨까지{" "}
            {data.xpPerLevel - data.xpInLevel} XP
          </p>
          <Progress
            max={data.xpPerLevel}
            value={data.xpInLevel}
            aria-label="다음 레벨 진행률"
            aria-valuetext={data.xpInLevel + " / " + data.xpPerLevel + " XP"}
          />
        </>
      ) : (
        <p role="status">학습 레벨을 불러오는 중…</p>
      )}
    </section>
  );
}
