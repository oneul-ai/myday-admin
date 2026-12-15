import client from "./client";

// 리워드(이슬 Dew / 별 Star) 운영 API — 전부 슈퍼 어드민 전용 (myday-api docs/rewards.md).

/** 정책값. 키는 서버 app_settings 의 reward. 접두사를 뺀 이름이다. */
export type RewardSettingValue = number | boolean | string | string[] | number[] | Record<string, number>;
export type RewardSettingValues = Record<string, RewardSettingValue>;

export interface RewardSettings {
  /** 서버 환경변수 REWARD_ENABLED. 읽기 전용 — 어드민에서 바꿀 수 없다. */
  enabled: boolean;
  values: RewardSettingValues;
  defaults: RewardSettingValues;
}

export type RewardCurrency = "dew" | "star";

export interface RewardStats {
  days: number;
  wallets: number;
  dew_balance_total: number;
  star_balance_total: number;
  daily: {
    date: string;
    dew_earned: number;
    /** 전환으로 얻은 별은 빼고 star_converted 에 따로 담긴다. */
    star_earned: number;
    star_converted: number;
    active_users: number;
  }[];
  by_reason: { reason: string; currency: RewardCurrency; amount: number; count: number }[];
  reviews: Record<RewardReviewStatus, number>;
}

export interface RewardUser {
  wallet: {
    dew_balance: number;
    star_balance: number;
    dew_capa: number;
    last_converted_on: string | null;
    activated_at: string;
  } | null;
  plan: string;
  boosts: {
    id: number;
    amount: number;
    ad_unit: string | null;
    granted_at: string;
    expires_at: string;
    active: boolean;
  }[];
  /** 원장 합계와 지갑 잔액의 대조. matches 가 false 면 잔액이 깨진 것이다. */
  ledger: { dew_sum: number; star_sum: number; matches: boolean };
}

export interface RewardEntry {
  id: number;
  currency: RewardCurrency;
  /** 실제 증감. Capa · 한도로 못 받은 적립은 0. */
  amount: number;
  requested_amount: number;
  balance_after: number;
  reason: string;
  idempotency_key: string;
  plan: string;
  ref_date: string;
  task_id: number | null;
  expires_at: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

export type RewardReviewStatus = "pending" | "done" | "failed";

export interface RewardReview {
  id: number;
  user_uid: string;
  flow_id: number;
  status: RewardReviewStatus;
  score: number | null;
  bonus_star: number | null;
  attempts: number;
  created_at: string;
  reviewed_at: string | null;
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

export async function getRewardEntries(
  uid: string,
  params: { cursor?: number; limit?: number; currency?: RewardCurrency },
) {
  const { data } = await client.get<CursorPage<RewardEntry>>(
    `/rewards/users/${encodeURIComponent(uid)}/entries`,
    { params },
  );
  return data;
}

export async function getRewardReviews(params: {
  status: RewardReviewStatus;
  cursor?: number;
  limit?: number;
}) {
  const { data } = await client.get<CursorPage<RewardReview>>("/rewards/reviews", { params });
  return data;
}

export async function retryRewardReview(id: number) {
  await client.post(`/rewards/reviews/${id}/retry`);
}
