import client from "./client";

// 리워드(별) 운영 API — 전부 슈퍼 어드민 전용 (myday-api docs/rewards.md).

/** 정책값. 키는 서버 app_settings 의 reward. 접두사를 뺀 이름이다. */
export type RewardSettingValue = number | string | Record<string, number>;
export type RewardSettingValues = Record<string, RewardSettingValue>;

export interface RewardSettings {
  /** 서버 환경변수 REWARD_ENABLED. 읽기 전용 — 어드민에서 바꿀 수 없다. */
  enabled: boolean;
  values: RewardSettingValues;
  defaults: RewardSettingValues;
}

/** 게이지를 올리는 네 차원 — 의도 · 실행 · 몰입 · 조율. */
export type RewardDimensions = Record<"intent" | "execution" | "focus" | "harmony", number>;

export interface RewardDaily {
  date: string;
  active_users: number;
  avg_score: number;
  /** 게이지가 "최고"인 유저. */
  full_users: number;
  check_out_users: number;
  missed_users: number;
  star: number;
}

export interface RewardStats {
  days: number;
  wallets: number;
  star_balance_total: number;
  daily: RewardDaily[];
  by_reason: { reason: string; amount: number; count: number }[];
  /** 게이지 구간(10점 단위, 마지막은 90~100)별 날짜 수와 차원 평균. 없는 구간은 빠진다. */
  scores: ({ score_from: number; days: number } & RewardDimensions)[];
}

export interface RewardUser {
  wallet: { star_balance: number; activated_at: string } | null;
  plan: string;
  /** 원장 합계. ledger_matches 가 false 면 지갑 잔액이 깨진 것이다. */
  ledger_star: number;
  ledger_matches: boolean;
}

export interface RewardDay extends RewardDimensions {
  date: string;
  /** 그날 최고점. 정산한 뒤에도 오를 수 있다. */
  score: number;
  planned_count: number;
  done_count: number;
  postponed_count: number;
  settled_at: string | null;
  settled_by: "check_out" | "missed" | null;
  settled_score: number | null;
  review_score: number | null;
  review_star: number | null;
  star: number | null;
}

export interface RewardEntry {
  id: number;
  /** 0 이면 지급 없이 키만 소모한 행(지갑을 만들 때 이미 캘린더를 연동한 유저). */
  amount: number;
  balance_after: number;
  reason: string;
  idempotency_key: string;
  plan: string;
  ref_date: string;
  expires_at: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

/** 전체 유저의 지급 내역 한 줄. 별이 0 인 행은 서버가 뺀다. */
export interface RewardGrant {
  id: number;
  user_uid: string;
  amount: number;
  /** 지급한 뒤의 별 잔액. */
  balance_after: number;
  reason: string;
  /** 지급 당시 플랜. */
  plan: string;
  /** 어느 날 몫인지 (유저 현지 날짜). 지급 시각과 다를 수 있다. */
  ref_date: string;
  created_at: string;
}

export interface CursorPage<T> {
  items: T[];
  next_cursor: number | null;
}

export async function getRewardSettings() {
  const { data } = await client.get<RewardSettings>("/rewards/settings");
  return data;
}

/** 바꾼 키만 보낸다. 하나라도 잘못되면 서버가 전부 거절한다. */
export async function updateRewardSettings(values: RewardSettingValues) {
  const { data } = await client.put<RewardSettings>("/rewards/settings", { values });
  return data;
}

export async function getRewardStats(days: number) {
  const { data } = await client.get<RewardStats>("/rewards/stats", { params: { days } });
  return data;
}

export async function getRewardUser(uid: string) {
  const { data } = await client.get<RewardUser>(`/rewards/users/${encodeURIComponent(uid)}`);
  return data;
}

export async function getRewardDays(uid: string) {
  const { data } = await client.get<{ items: RewardDay[] }>(
    `/rewards/users/${encodeURIComponent(uid)}/days`,
  );
  return data.items;
}

export async function getRewardEntries(uid: string, params: { cursor?: number; limit?: number }) {
  const { data } = await client.get<CursorPage<RewardEntry>>(
    `/rewards/users/${encodeURIComponent(uid)}/entries`,
    { params },
  );
  return data;
}

/** 전체 유저의 별 지급 내역 (최신순). */
export async function getRewardGrants(params: {
  cursor?: number;
  limit?: number;
  reason?: string;
}) {
  const { data } = await client.get<CursorPage<RewardGrant>>("/rewards/entries", { params });
  return data;
}
