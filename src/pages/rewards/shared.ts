import dayjs from "dayjs";

export const REASON_LABELS: Record<string, string> = {
  task_create: "할 일 직접 생성",
  task_import: "연동 할 일 자동 생성",
  task_complete: "할 일 완료",
  bonus_on_time: "제시간 보너스",
  bonus_focus: "집중 보너스",
  bonus_habit: "습관 보너스",
  dew_recovered: "못 받은 이슬 되찾기",
  onboarding: "온보딩",
  onboarding_plus_delta: "온보딩 구독 차액",
  check_in: "체크인",
  check_out: "체크아웃",
  check_out_quality: "회고 평가 추가",
  calendar_connect: "캘린더 최초 연동",
  streak_milestone: "Streak 마일스톤",
  convert: "이슬 → 별 전환",
};

export const reasonLabel = (reason: string) => REASON_LABELS[reason] ?? reason;

export const currencyLabel = (currency: string) => (currency === "dew" ? "이슬" : "별");

export const formatTime = (iso: string | null) =>
  iso ? dayjs(iso).format("YYYY-MM-DD HH:mm") : "-";

/** 서버 오류의 detail 을 사람이 읽을 문자열로. detail 은 문자열이거나 키별 사유를 담은 객체다. */
export function errorText(err: unknown, fallback: string): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return detail ? JSON.stringify(detail) : fallback;
}
