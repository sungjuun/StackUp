import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, User } from "./api";

type Day = { date: string; lessons: number };
type Activity = {
  day: string;
  currentStreak: number;
  longestStreak: number;
  days: Day[];
};

const weekdays = ["월", "화", "수", "목", "금", "토", "일"];

function dayLabel(day: Day) {
  return `${day.date} · 학습 ${day.lessons}개`;
}

function Calendar({ activity }: { activity: Activity }) {
  const { days } = activity;
  const [selection, select] = useState<string | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const selected =
    days.find((day) => day.date === selection) ?? days[days.length - 1];
  const leading = (new Date(days[0].date + "T00:00:00Z").getUTCDay() + 6) % 7;
  const weekCount = Math.ceil((leading + days.length) / 7);
  const weeks = Array.from({ length: weekCount }, (_, week) => week);
  const months: { month: string; span: number }[] = [];
  for (const week of weeks) {
    const lastDay = days[Math.min(week * 7 + 6 - leading, days.length - 1)];
    const month = lastDay.date.slice(0, 7);
    const previous = months.at(-1);
    if (previous?.month === month) previous.span += 1;
    else months.push({ month, span: 1 });
  }

  useEffect(() => {
    if (scroll.current) scroll.current.scrollLeft = scroll.current.scrollWidth;
  }, []);

  function move(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
    weekday: number,
  ) {
    const moves = {
      ArrowLeft: index - 7,
      ArrowRight: index + 7,
      ArrowUp: weekday > 0 ? index - 1 : index,
      ArrowDown: weekday < 6 ? index + 1 : index,
      Home: 0,
      End: days.length - 1,
    };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    const destination = days[moves[event.key as keyof typeof moves]];
    if (!destination) return;
    select(destination.date);
    scroll.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${destination.date}"]`)
      ?.focus();
  }

  return (
    <>
      <div className="activity-scroll" ref={scroll}>
        <table
          role="grid"
          aria-label="최근 365일 학습 기록"
          className="activity-calendar"
        >
          <thead>
            <tr>
              <td />
              {months.map(({ month, span }) => (
                <th key={month} scope="colgroup" colSpan={span}>
                  {Number(month.slice(5))}월
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weekdays.map((label, weekday) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {weeks.map((week) => {
                  const index = week * 7 + weekday - leading;
                  const day = days[index];
                  return (
                    <td key={week}>
                      {day && (
                        <button
                          type="button"
                          className="activity-day"
                          data-date={day.date}
                          data-count={Math.min(day.lessons, 4)}
                          aria-label={dayLabel(day)}
                          aria-pressed={day.date === selected.date}
                          tabIndex={day.date === selected.date ? 0 : -1}
                          title={dayLabel(day)}
                          onFocus={() => select(day.date)}
                          onClick={() => select(day.date)}
                          onKeyDown={(event) => move(event, index, weekday)}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="activity-selected" role="status">
        {dayLabel(selected)}
      </p>
    </>
  );
}

export function LearningActivity({ user, day }: { user: User; day: string }) {
  const query = useQuery({
    queryKey: ["learning-activity", user.email, day],
    queryFn: () => api<Activity>("/activity"),
    staleTime: 0,
  });
  return (
    <section className="panel section" aria-label="연속 학습과 잔디">
      <div className="row">
        <h2>학습 잔디</h2>
        <small className="push">최근 365일</small>
      </div>
      {query.error ? (
        <>
          <p role="alert">학습 활동을 불러오지 못했습니다.</p>
          <button disabled={query.isFetching} onClick={() => query.refetch()}>
            학습 잔디 다시 불러오기
          </button>
        </>
      ) : query.data ? (
        <>
          <p className="activity-streaks">
            <span>
              현재 연속 <strong>{query.data.currentStreak}일</strong>
            </span>
            <span>
              최장 연속 <strong>{query.data.longestStreak}일</strong>
            </span>
          </p>
          <Calendar activity={query.data} />
        </>
      ) : (
        <p role="status">학습 활동을 불러오는 중…</p>
      )}
    </section>
  );
}
