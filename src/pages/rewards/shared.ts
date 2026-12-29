import dayjs from "dayjs";

export const REASON_LABELS: Record<string, string> = {
  onboarding: "온보딩",
  onboarding_plus_delta: "온보딩 PLUS 추가 별",
  check_in: "체크인",
  check_out: "하루 게이지 (체크아웃함)",
  check_out_bonus: "체크아웃 배수로 늘어난 몫",
  check_out_min: "체크아웃 최소 별",
  check_out_review: "체크아웃 회고 평가",
  day_missed: "하루 게이지 (체크아웃 안 함)",
  calendar_connect: "캘린더 최초 연동",
  streak_milestone: "Streak 마일스톤",
  convert: "이슬 전환 (옛 정책)",
};

export const reasonLabel = (reason: string) => REASON_LABELS[reason] ?? reason;

export const DIMENSIONS = [
  { key: "intent", label: "의도" },
  { key: "execution", label: "실행" },
  { key: "focus", label: "몰입" },
  { key: "harmony", label: "조율" },
] as const;

export const formatTime = (iso: string | null) =>
  iso ? dayjs(iso).format("YYYY-MM-DD HH:mm") : "-";

/** 서버 오류의 detail 을 사람이 읽을 문자열로. detail 은 문자열이거나 키별 사유를 담은 객체다. */
export function errorText(err: unknown, fallback: string): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return detail ? JSON.stringify(detail) : fallback;
}
