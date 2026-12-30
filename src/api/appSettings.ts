import client from "./client";

export interface AdSettings {
  my_tab: boolean;
  tab_bar: boolean;
  performance_tab: boolean;
  focus_tab: boolean;
  checkout_interstitial: boolean;
}

export async function getAdSettings() {
  const { data } = await client.get<AdSettings>("/app-settings/ad");
  return data;
}

export async function updateAdSettings(body: Partial<AdSettings>) {
  const { data } = await client.put<AdSettings>("/app-settings/ad", body);
  return data;
}

/** 체크인 카드 · 앱 첫 화면 인사말을 유저마다 미리 만드는 기능의 설정 (API docs/flow-messages.md). */
export interface FlowMessageSettings {
  enabled: boolean;
  llm_enabled: boolean;
  llm_reason_required: boolean;
  card_details: boolean;
  active_days: number;
  done_min: number;
  app_wait_seconds: number;
  llm_concurrency: number;
  prepare_ahead_minutes: number;
  check_out_enabled: boolean;
  prompt_cache: boolean;
}

export async function getFlowMessageSettings() {
  const { data } = await client.get<FlowMessageSettings>(
    "/app-settings/flow-messages",
  );
  return data;
}

export async function updateFlowMessageSettings(
  body: Partial<FlowMessageSettings>,
) {
  const { data } = await client.put<FlowMessageSettings>(
    "/app-settings/flow-messages",
    body,
  );
  return data;
}

/** 언어별 오버라이드 — 항목이 있으면 이미지·랜딩이 통째로 적용된다 (기본값과 섞지 않음). */
export interface MarketingInAppLocalization {
  image_url: string;
  landing_url: string | null;
}

/** 인앱 마케팅 캠페인 하나. 서버 리스트 순서가 곧 노출 우선순위다. */
export interface MarketingCampaign {
  /** 클라이언트가 노출/닫음 이력을 구분하는 식별자. 언어와 무관하게 하나. */
  id: string;
  enabled: boolean;
  /** 기본(한국어) 값 — 언어별 설정이 없는 언어에 폴백으로 내려간다. */
  image_url: string | null;
  landing_url: string | null;
  /** 언어별 오버라이드. key 는 ko 제외 지원 locale (en | ja | zh-Hans | zh-Hant). */
  localizations: Record<string, MarketingInAppLocalization>;
  /** 노출 조건 (null = 제한 없음). 서버가 /awake 시점에 평가한다. */
  min_app_version: string | null;
  max_app_version: string | null;
  /** ISO 8601 (offset 포함). 이 시각까지만 노출. */
  ends_at: string | null;
  /** ISO 8601 (offset 포함). 이 시각 전에 가입한 로그인 유저에게만 노출. */
  joined_before: string | null;
}

/** 서버 응답 — 우선순위 순 캠페인 리스트. 갱신/삭제도 전체 리스트를 돌려준다. */
export interface MarketingCampaignList {
  campaigns: MarketingCampaign[];
}

export async function getMarketingCampaigns() {
  const { data } = await client.get<MarketingCampaignList>(
    "/app-settings/marketing-in-app",
  );
  return data;
}

/** id 기준 부분 갱신 — 없으면 생성(맨 뒤에 추가). position(0-base)으로 우선순위 이동. */
export async function upsertMarketingCampaign(
  id: string,
  body: Partial<Omit<MarketingCampaign, "id">> & { position?: number },
) {
  const { data } = await client.put<MarketingCampaignList>(
    `/app-settings/marketing-in-app/${encodeURIComponent(id)}`,
    body,
  );
  return data;
}

export async function deleteMarketingCampaign(id: string) {
  const { data } = await client.delete<MarketingCampaignList>(
    `/app-settings/marketing-in-app/${encodeURIComponent(id)}`,
  );
  return data;
}

/** 인앱 마케팅 카드 이미지를 myday-api 를 통해 GCS 공개 버킷에 올리고 공개 URL 을 받는다. */
export async function uploadMarketingInAppImage(file: File) {
  const fd = new FormData();
  fd.append("image", file);
  const { data } = await client.post<{ url: string }>(
    "/app-settings/marketing-in-app/images",
    fd,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data;
}

/** 원격 설정 — /awake 의 remote_config 섹션으로 그대로 내려가는 key-value.
 * 값은 임의 JSON. key 는 언제든 삭제될 수 있으므로 클라이언트 계약상 항상 optional. */
export type RemoteConfig = Record<string, unknown>;

export async function getRemoteConfig() {
  const { data } = await client.get<RemoteConfig>("/app-settings/remote-config");
  return data;
}

/** 항목 추가/갱신 — 갱신된 전체 map 을 반환한다. */
export async function setRemoteConfigEntry(key: string, value: unknown) {
  const { data } = await client.put<RemoteConfig>(
    `/app-settings/remote-config/${encodeURIComponent(key)}`,
    { value },
  );
  return data;
}

export async function deleteRemoteConfigEntry(key: string) {
  const { data } = await client.delete<RemoteConfig>(
    `/app-settings/remote-config/${encodeURIComponent(key)}`,
  );
  return data;
}

/** 앱 링크 하나 — url 은 기본(한국어) 값, localizations 는 {locale: url} 오버라이드. */
export interface AppLinkSetting {
  url: string | null;
  localizations: Record<string, string>;
}

/** /awake 의 links 섹션으로 내려가는 앱 링크들 (이용가이드·업데이트 내역). */
export interface AppLinksSettings {
  usage_guide: AppLinkSetting;
  release_notes: AppLinkSetting;
}

export async function getAppLinksSettings() {
  const { data } = await client.get<AppLinksSettings>("/app-settings/links");
  return data;
}

export async function updateAppLinksSettings(body: Partial<AppLinksSettings>) {
  const { data } = await client.put<AppLinksSettings>(
    "/app-settings/links",
    body,
  );
  return data;
}

/** 플랫폼 하나의 앱 버전 정책. 둘 다 null 이면 미설정 — 서버가 폴백을 적용한다. */
export interface AppVersionPlatformPolicy {
  /** "1.2" / "1.2.3" 형태. 이보다 낮은 X-App-Version 은 강제 업데이트 대상. */
  min_supported_version: string | null;
  /** 강제 업데이트 시 열 스토어 URL. null 이면 플랫폼 기본 URL. */
  store_url: string | null;
}

export type AppPlatform = "ios" | "android";

/** /awake 의 update 섹션(force_update·store_url) 근거. 서버는 X-Platform(없으면 User-Agent, 기본 iOS)으로
 * 플랫폼을 정하고, 저장값이 없으면 fallback(환경변수 최소 버전·기본 스토어 URL)을 쓴다. */
export interface AppVersionPolicySettings {
  ios: AppVersionPlatformPolicy;
  android: AppVersionPlatformPolicy;
  fallback: {
    /** 서버 환경변수 MIN_SUPPORTED_APP_VERSION. 플랫폼 값이 비어 있을 때 적용. */
    min_supported_version: string | null;
    store_url: Record<AppPlatform, string>;
  };
}

export async function getAppVersionPolicy() {
  const { data } = await client.get<AppVersionPolicySettings>(
    "/app-settings/app-version",
  );
  return data;
}

/** 플랫폼 단위 통째 교체 — body 에 포함된 플랫폼만 바꾼다. */
export async function updateAppVersionPolicy(
  body: Partial<Record<AppPlatform, Partial<AppVersionPlatformPolicy>>>,
) {
  const { data } = await client.put<AppVersionPolicySettings>(
    "/app-settings/app-version",
    body,
  );
  return data;
}

/** 페이월 캠페인 — 연간 할인 이벤트. 할인가는 App Store 의 별도 연간 상품으로 구현하고,
 * 그 상품을 "언제·어느 스토어에" 보여줄지를 이 설정이 정한다 (myday-api docs/paywall-campaigns.md).
 * 서버 리스트 순서가 곧 우선순위 — 클라이언트는 자기 스토어프론트에 맞는 첫 캠페인을 쓴다. */
export type PaywallBadge = "earlybird" | "newyear";

export const PAYWALL_BADGE_OPTIONS: { value: PaywallBadge; label: string }[] = [
  { value: "earlybird", label: "얼리버드" },
  { value: "newyear", label: "새해 이벤트" },
];

export interface PaywallCampaign {
  id: string;
  enabled: boolean;
  /** 어드민 메모 — 클라이언트에 내려가지 않는다. */
  name: string | null;
  /** App Store Connect 의 할인 연간 상품 id (예: myday_plus_yearly_earlybird) — iOS 앱에 내려간다. */
  yearly_product_id: string | null;
  /**
   * Google Play 의 할인 연간 **기본 요금제 id**(구독 상품 하나 안의 base plan, 예: myday-prod-plus-yearly-earlybird) —
   * Android 앱에는 이 값이 yearly_product_id 자리에 내려간다. 필드 이름은 product 지만 Play 에서는 요금제 id 다.
   * null 이면 Android 에는 이 캠페인이 내려가지 않는다(정가 페이월).
   */
  yearly_product_id_android: string | null;
  /** 배지 종류 — 문구·색은 앱 리소스. */
  badge: PaywallBadge | null;
  /** ISO 8601 (offset 포함). null 이면 그쪽 경계 없음. */
  starts_at: string | null;
  ends_at: string | null;
  /** ISO 3166-1 alpha-3 스토어프론트 리스트 (예: ["KOR","JPN"]). null 이면 전체 스토어. */
  storefronts: string[] | null;
  min_app_version: string | null;
  max_app_version: string | null;
  /** 마이 탭 PLUS 유도 배너 설정. null 이면 배너 없음. */
  banner: PaywallBanner | null;
  /** 페이월 헤더 바로 아래 마케팅 문구. null 이면 문구 없음(앱이 줄을 감춘다). */
  headline: PaywallHeadline | null;
}

/** 페이월 헤더 아래 마케팅 문구 — text 는 ko 기본값, localizations 는 {locale: text} 오버라이드. */
export interface PaywallHeadline {
  text: string | null;
  localizations: Record<string, string>;
}

export interface PaywallBannerLocalization {
  title: string | null;
  subtitle: string | null;
}

/** 배너의 기간별 문구 한 구간 — starts_at(offset 포함 ISO 8601)부터 다음 구간 시작(또는 캠페인 종료)까지 쓰인다.
 * title/subtitle 을 비우면 배너 기본 문구로 폴백한다. */
export interface PaywallBannerScheduleItem {
  starts_at: string;
  title: string | null;
  subtitle: string | null;
  localizations: Record<string, PaywallBannerLocalization>;
}

/** 마이 탭 배너 — days_before_end 가 null 이면 캠페인 기간 내내, n 이면 마감 n일 전부터 노출.
 * title/subtitle 은 ko 기본값이고 비우면 앱 기본 문구. {percent}·{deadline} 자리표시자를 쓸 수 있다.
 * schedule 은 기간별 문구(시작 시각 오름차순) — 지금 시각 이전에 시작한 마지막 구간의 문구가 기본 문구를 대신한다.
 * 구간은 서버가 고른다: 앱에는 /awake 시점의 문구가 title/subtitle 자리에 내려가므로 앱 버전과 무관하게 적용된다.
 * schedule 을 모르는 옛 서버는 이 키를 내려주지 않고, 보내면 400 으로 거절한다 — 그래서 옵셔널이다. */
export interface PaywallBanner {
  enabled: boolean;
  days_before_end: number | null;
  title: string | null;
  subtitle: string | null;
  localizations: Record<string, PaywallBannerLocalization>;
  schedule?: PaywallBannerScheduleItem[];
}

export interface PaywallCampaignList {
  campaigns: PaywallCampaign[];
}

export async function getPaywallCampaigns() {
  const { data } = await client.get<PaywallCampaignList>("/app-settings/paywall");
  return data;
}

/** id 기준 부분 갱신 — 없으면 생성(맨 뒤에 추가). position(0-base)으로 우선순위 이동. */
export async function upsertPaywallCampaign(
  id: string,
  body: Partial<Omit<PaywallCampaign, "id">> & { position?: number },
) {
  const { data } = await client.put<PaywallCampaignList>(
    `/app-settings/paywall/${encodeURIComponent(id)}`,
    body,
  );
  return data;
}

export async function deletePaywallCampaign(id: string) {
  const { data } = await client.delete<PaywallCampaignList>(
    `/app-settings/paywall/${encodeURIComponent(id)}`,
  );
  return data;
}
