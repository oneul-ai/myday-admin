import {
  Alert,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
  message,
} from "antd";
import { ArrowLeftOutlined, DeleteOutlined, PlusOutlined, TranslationOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import dayjs, { type Dayjs } from "dayjs";
import {
  PAYWALL_BADGE_OPTIONS,
  type PaywallBanner,
  type PaywallBannerScheduleItem,
  type PaywallCampaign,
  type PaywallHeadline,
  getPaywallCampaigns,
  upsertPaywallCampaign,
} from "../../api/appSettings";
import { translateTexts } from "../../api/i18n";
import { OVERRIDE_LOCALES } from "../../constants/locales";

// Form 에서는 기간을 DatePicker 값(Dayjs)으로 다루고 저장 시 offset 포함
// ISO 8601 로 보낸다. offset 은 이 브라우저의 시간대 — 서울에서 쓰면 +09:00 이며
// 한국·일본 스토어 모두 같은 시간대라 그대로 쓴다. 저장되는 값은 피커 아래에 표시한다.
type BannerLocalizationsForm = Record<
  string,
  { title?: string | null; subtitle?: string | null } | undefined
>;

type CampaignFormValues = Omit<
  PaywallCampaign,
  "id" | "starts_at" | "ends_at" | "storefronts" | "banner" | "headline"
> & {
  id?: string;
  starts_at: Dayjs | null;
  ends_at: Dayjs | null;
  storefronts: string[];
  /** 폼에서는 모든 언어 필드를 노출하므로 빈 문자열이 섞인 partial 형태 — 저장 시 정리한다. */
  banner: {
    enabled: boolean;
    days_before_end: number | null;
    title?: string | null;
    subtitle?: string | null;
    localizations: BannerLocalizationsForm;
    /** 기간별 문구 — 시작 일시는 캠페인 기간과 같이 Dayjs 로 다루고 저장 시 offset 포함 ISO 8601 로 보낸다. */
    schedule: {
      starts_at: Dayjs | null;
      title?: string | null;
      subtitle?: string | null;
      localizations?: BannerLocalizationsForm;
    }[];
  };
  headline: {
    text?: string | null;
    localizations: Record<string, string | undefined>;
  };
};

/** 폼의 헤더 문구 값 → 서버 포맷. 기본·언어별 문구가 모두 비면 null(문구 없음). */
function toHeadlinePayload(values: CampaignFormValues["headline"]): PaywallHeadline | null {
  const localizations: PaywallHeadline["localizations"] = {};
  for (const { code } of OVERRIDE_LOCALES) {
    const text = values.localizations?.[code]?.trim();
    if (text) localizations[code] = text;
  }
  const text = values.text?.trim() || null;
  return !text && Object.keys(localizations).length === 0 ? null : { text, localizations };
}

/** 폼의 언어별 배너 문구 → 서버 포맷. 제목·부제가 모두 빈 언어는 뺀다. */
function toBannerLocalizations(values?: BannerLocalizationsForm): PaywallBanner["localizations"] {
  const localizations: PaywallBanner["localizations"] = {};
  for (const { code } of OVERRIDE_LOCALES) {
    const entry = values?.[code];
    const title = entry?.title?.trim() || null;
    const subtitle = entry?.subtitle?.trim() || null;
    if (title || subtitle) localizations[code] = { title, subtitle };
  }
  return localizations;
}

/**
 * 폼의 배너 값 → 서버 포맷. 켜져 있지 않고 문구도 없으면 null(배너 없음).
 * schedule 은 구간이 있거나 서버가 이미 그 키를 내려준 배너일 때만 싣는다 — schedule 을 모르는
 * 옛 서버는 모르는 필드를 400 으로 거절하므로, 어드민이 API 보다 먼저 배포돼도 기존 저장이 깨지지 않게.
 */
function toBannerPayload(
  values: CampaignFormValues["banner"],
  serverKnowsSchedule: boolean,
): PaywallBanner | null {
  const localizations = toBannerLocalizations(values.localizations);
  const schedule: PaywallBannerScheduleItem[] = (values.schedule ?? [])
    .filter((item) => item?.starts_at)
    .map((item) => ({
      starts_at: item.starts_at!.format(),
      title: item.title?.trim() || null,
      subtitle: item.subtitle?.trim() || null,
      localizations: toBannerLocalizations(item.localizations),
    }));
  const banner: PaywallBanner = {
    enabled: values.enabled,
    days_before_end: values.days_before_end ?? null,
    title: values.title?.trim() || null,
    subtitle: values.subtitle?.trim() || null,
    localizations,
    ...(schedule.length > 0 || serverKnowsSchedule ? { schedule } : {}),
  };
  const isEmpty =
    !banner.enabled && banner.days_before_end === null && !banner.title && !banner.subtitle
    && Object.keys(localizations).length === 0 && schedule.length === 0;
  return isEmpty ? null : banner;
}

/** 서버의 배너 값 → 폼 초기값. 기간별 문구의 시작 일시를 Dayjs 로 바꾼다. */
function toBannerFormValues(banner: PaywallBanner | null): CampaignFormValues["banner"] {
  if (!banner) return { enabled: false, days_before_end: null, localizations: {}, schedule: [] };
  return {
    ...banner,
    schedule: (banner.schedule ?? []).map((item) => ({
      ...item,
      starts_at: item.starts_at ? dayjs(item.starts_at) : null,
    })),
  };
}

// 번역 지침 — 이름이 곧 맥락(키)이고, 배너 자리표시자는 그대로 둬야 앱이 채운다.
const TRANSLATE_DESCRIPTIONS: Record<string, string> = {
  "headline.text": "구독 페이월 헤더 바로 아래 짧은 프로모션 문구(한 줄, 해요체 톤의 친근한 마케팅 카피)",
  "banner.title": "마이 탭 PLUS 구독 유도 배너 제목. {percent}·{deadline} 자리표시자는 번역하지 말고 그대로 둔다",
  "banner.subtitle": "마이 탭 PLUS 구독 유도 배너 부제. {percent}·{deadline} 자리표시자는 번역하지 말고 그대로 둔다",
};

// 자주 쓰는 스토어프론트 — 자유 입력도 허용한다(ISO 3166-1 alpha-3 대문자).
const STOREFRONT_PRESETS = [
  { value: "KOR", label: "KOR (한국)" },
  { value: "JPN", label: "JPN (일본)" },
  { value: "USA", label: "USA (미국)" },
  { value: "TWN", label: "TWN (대만)" },
  { value: "HKG", label: "HKG (홍콩)" },
];

function errorDetail(err: unknown) {
  return (err as { response?: { data?: { detail?: string } } })?.response?.data
    ?.detail;
}

/** 한국어 문구를 나머지 언어로 AI 번역해 빈 칸을 채운다. */
function TranslateButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <Space style={{ marginBottom: 16 }}>
      <Button icon={<TranslationOutlined />} loading={loading} onClick={onClick}>
        나머지 언어 AI 번역
      </Button>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        비어 있는 언어 칸만 채워요. 확인 후 저장하세요.
      </Typography.Text>
    </Space>
  );
}

function StoredIsoHint({ value }: { value?: Dayjs | null }) {
  return value ? (
    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
      저장값: <Typography.Text code>{value.format()}</Typography.Text>
    </Typography.Text>
  ) : null;
}

function CampaignForm({
  campaign,
  onCreated,
}: {
  /** null 이면 신규 작성 폼 — 캠페인 ID 필드를 입력받는다. */
  campaign: PaywallCampaign | null;
  onCreated?: (id: string) => void;
}) {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<CampaignFormValues>();
  const startsAt = Form.useWatch("starts_at", form);
  const endsAt = Form.useWatch("ends_at", form);

  // 한국어 문구 → 나머지 언어 AI 번역. 비어 있는 언어 칸만 채운다(손본 번역을 덮지 않게) — 저장은 "저장" 버튼.
  const translateMutation = useMutation({
    mutationFn: ({
      texts,
    }: {
      section: "headline" | "banner";
      /** 번역할 문구 묶음의 폼 경로 — ["headline"] · ["banner"] · ["banner", "schedule", n]. */
      basePath: (string | number)[];
      texts: Record<string, string>;
    }) => translateTexts(texts, TRANSLATE_DESCRIPTIONS),
    onSuccess: ({ translations }, { section, basePath }) => {
      let filled = 0;
      for (const [name, byLocale] of Object.entries(translations)) {
        // 이름은 "headline.text" · "banner.title" · "banner.subtitle" — 폼 경로로 되돌린다.
        const field = name.split(".")[1];
        for (const { code } of OVERRIDE_LOCALES) {
          const value = byLocale[code];
          if (!value) continue;
          const path = section === "headline"
            ? [...basePath, "localizations", code]
            : [...basePath, "localizations", code, field];
          // 경로를 문자열 배열로 조립하므로 Form 의 경로 타입을 건너뛴다(값은 모두 문자열 칸).
          if (!form.getFieldValue(path as never)) {
            form.setFieldValue(path as never, value as never);
            filled += 1;
          }
        }
      }
      message.success(
        filled > 0
          ? `${filled}개 칸을 채웠어요. 확인 후 저장하세요`
          : "비어 있는 언어 칸이 없어요. 다시 번역하려면 해당 칸을 비우세요",
      );
    },
    onError: (err: unknown) => {
      message.error(errorDetail(err) ?? "번역 실패");
    },
  });

  // basePath 를 주면 그 묶음(배너의 기간별 문구 한 구간)을 번역한다 — 번역 지침은 section 것을 그대로 쓴다.
  const translateSection = (
    section: "headline" | "banner",
    basePath: (string | number)[] = [section],
  ) => {
    const names = section === "headline" ? ["text"] : ["title", "subtitle"];
    const texts: Record<string, string> = {};
    for (const name of names) {
      const value = (form.getFieldValue([...basePath, name] as never) as string | null | undefined)?.trim();
      if (value) texts[`${section}.${name}`] = value;
    }
    if (Object.keys(texts).length === 0) {
      message.warning("먼저 한국어 문구를 입력하세요");
      return;
    }
    translateMutation.mutate({ section, basePath, texts });
  };

  const isTranslating = (basePath: (string | number)[]) =>
    translateMutation.isPending
    && translateMutation.variables?.basePath.join(".") === basePath.join(".");

  const upsertMutation = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Parameters<typeof upsertPaywallCampaign>[1];
    }) => upsertPaywallCampaign(id, body),
    onSuccess: (list, { id }) => {
      queryClient.setQueryData(["paywall-campaigns"], list);
      message.success("저장되었습니다");
      if (!campaign) onCreated?.(id);
    },
    onError: (err: unknown) => {
      message.error(errorDetail(err) ?? "저장 실패");
    },
  });

  const handleSave = (values: CampaignFormValues) => {
    upsertMutation.mutate({
      id: campaign?.id ?? values.id!.trim(),
      body: {
        enabled: values.enabled,
        name: values.name?.trim() || null,
        yearly_product_id: values.yearly_product_id?.trim() || null,
        yearly_product_id_android: values.yearly_product_id_android?.trim() || null,
        badge: values.badge ?? null,
        starts_at: values.starts_at ? values.starts_at.format() : null,
        ends_at: values.ends_at ? values.ends_at.format() : null,
        storefronts: values.storefronts?.length ? values.storefronts : null,
        min_app_version: values.min_app_version || null,
        max_app_version: values.max_app_version || null,
        banner: toBannerPayload(values.banner, campaign?.banner?.schedule !== undefined),
        headline: toHeadlinePayload(values.headline),
      },
    });
  };

  const requiredWhenEnabled = {
    validator: (_: unknown, value: unknown) =>
      form.getFieldValue("enabled") && !value
        ? Promise.reject(new Error("노출 상태에서는 필수입니다"))
        : Promise.resolve(),
  };

  // 상품 id 는 스토어마다 따로 — 한 스토어에만 여는 캠페인도 있으니 노출 상태에서는 둘 중 하나만 있으면 된다.
  const productIdRequiredWhenEnabled = {
    validator: () =>
      form.getFieldValue("enabled") &&
      !form.getFieldValue("yearly_product_id")?.trim() &&
      !form.getFieldValue("yearly_product_id_android")?.trim()
        ? Promise.reject(new Error("노출 상태에서는 iOS 상품 ID 와 Android 기본 요금제 ID 중 하나는 필수입니다"))
        : Promise.resolve(),
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSave}
      initialValues={
        campaign
          ? {
              ...campaign,
              storefronts: campaign.storefronts ?? [],
              starts_at: campaign.starts_at ? dayjs(campaign.starts_at) : null,
              ends_at: campaign.ends_at ? dayjs(campaign.ends_at) : null,
              banner: toBannerFormValues(campaign.banner),
              headline: campaign.headline ?? { text: null, localizations: {} },
            }
          : {
              enabled: false,
              storefronts: [],
              starts_at: null,
              ends_at: null,
              banner: toBannerFormValues(null),
              headline: { text: null, localizations: {} },
            }
      }
    >
      {!campaign && (
        <Form.Item
          name="id"
          label="캠페인 ID"
          extra="분석 이벤트에 그대로 실리는 식별자 (예: earlybird-2026). 저장 후에는 수정할 수 없습니다."
          rules={[{ required: true, whitespace: true, message: "필수입니다" }]}
        >
          <Input placeholder="earlybird-2026" />
        </Form.Item>
      )}
      <Form.Item name="name" label="이름 (어드민 메모)">
        <Input placeholder="얼리버드 (출시 ~ 11/30, 한국·일본)" />
      </Form.Item>
      <Form.Item
        name="enabled"
        label="노출"
        valuePropName="checked"
        extra="켜면 기간 안에서 앱 실행 시 /awake 로 내려갑니다. 상품이 스토어(App Store Connect · Google Play Console)에 아직 없거나 그 스토어에서 팔지 않으면 앱은 정가 연간으로 조용히 폴백합니다."
      >
        <Switch />
      </Form.Item>
      <Form.Item
        name="yearly_product_id"
        label="iOS 연간 상품 ID (App Store)"
        dependencies={["enabled", "yearly_product_id_android"]}
        extra="App Store Connect 의 할인 연간 상품 id. iOS 앱에 내려갑니다. 비우면 iOS 에는 이 캠페인이 내려가지 않습니다. 월간은 캠페인 대상이 아닙니다."
        rules={[
          productIdRequiredWhenEnabled,
          {
            pattern: /^[A-Za-z0-9][A-Za-z0-9._]{0,99}$/,
            message: "영숫자·점·밑줄만 쓸 수 있습니다",
          },
        ]}
      >
        <Input placeholder="myday_plus_yearly_earlybird" />
      </Form.Item>
      <Form.Item
        name="yearly_product_id_android"
        label="Android 연간 기본 요금제 ID (Google Play)"
        dependencies={["enabled", "yearly_product_id"]}
        extra="Google Play 는 구독 상품 하나(마이데이 PLUS) 안에 기본 요금제를 여러 개 둡니다 — 상품 ID 가 아니라 그 안의 할인 연간 기본 요금제 ID 를 넣으세요(하이픈 사용, 밑줄 불가). Android 앱에 내려갑니다. 비우면 Android 에는 이 캠페인이 내려가지 않습니다."
        rules={[
          productIdRequiredWhenEnabled,
          {
            pattern: /^[a-z0-9][a-z0-9._-]{0,39}$/,
            message: "소문자·숫자·하이픈·점·밑줄만, 40자까지 쓸 수 있습니다",
          },
        ]}
      >
        <Input placeholder="myday-prod-plus-yearly-earlybird" />
      </Form.Item>
      <Form.Item
        name="badge"
        label="배지"
        extra="플랜 카드 위 배지 종류. 문구·할인율(월간×12 대비)·색은 앱이 가격으로 계산해 그립니다."
        rules={[requiredWhenEnabled]}
      >
        <Select
          allowClear
          options={PAYWALL_BADGE_OPTIONS}
          placeholder="선택"
          style={{ width: 200 }}
        />
      </Form.Item>

      <Typography.Title level={5} style={{ marginTop: 24 }}>
        노출 범위
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        기간은 서버가 앱 실행 시점에 판정하고, 스토어는 앱이 자기 App Store
        스토어프론트와 맞춰 봅니다. 기간을 비우면 그쪽 경계가 없고, 스토어를
        비우면 전체 스토어입니다. 단 App Store Connect 의 상품 국가 가용성이 상위
        제약이라 거기서 팔지 않는 나라에는 어차피 보이지 않습니다.
      </Typography.Paragraph>
      <Space size="large" align="start" wrap>
        <Form.Item name="starts_at" label="시작 일시">
          <DatePicker showTime format="YYYY-MM-DD HH:mm" />
        </Form.Item>
        <Form.Item
          name="ends_at"
          label="종료 일시"
          dependencies={["starts_at"]}
          extra='앱의 "~11/30까지" 표기에 쓰입니다. 23:59 로 두면 그날까지 노출됩니다.'
          rules={[
            {
              validator: (_: unknown, value: Dayjs | null) => {
                const start = form.getFieldValue("starts_at") as Dayjs | null;
                return value && start && !start.isBefore(value)
                  ? Promise.reject(new Error("종료가 시작보다 뒤여야 합니다"))
                  : Promise.resolve();
              },
            },
          ]}
        >
          <DatePicker showTime format="YYYY-MM-DD HH:mm" />
        </Form.Item>
      </Space>
      <Space direction="vertical" size={0} style={{ marginBottom: 16 }}>
        <StoredIsoHint value={startsAt} />
        <StoredIsoHint value={endsAt} />
      </Space>
      <Form.Item
        name="storefronts"
        label="스토어 (ISO 3166-1 alpha-3)"
        extra="비우면 전체 스토어. 목록에 없는 나라는 코드 세 글자를 직접 입력해 추가합니다."
        rules={[
          {
            validator: (_: unknown, value: string[]) =>
              value?.some((code) => !/^[A-Z]{3}$/.test(code))
                ? Promise.reject(new Error("대문자 세 글자 코드만 쓸 수 있습니다 (예: KOR)"))
                : Promise.resolve(),
          },
        ]}
      >
        <Select
          mode="tags"
          options={STOREFRONT_PRESETS}
          placeholder="전체 스토어"
          tokenSeparators={[",", " "]}
          onChange={(value: string[]) =>
            form.setFieldValue(
              "storefronts",
              value.map((v) => v.trim().toUpperCase()),
            )
          }
        />
      </Form.Item>

      <Typography.Title level={5} style={{ marginTop: 24 }}>
        페이월 헤더 문구 (옵셔널)
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        페이월 헤더(&quot;하루를 더 잘 챙겨주는 마이데이 PLUS&quot;) 바로 아래 빨간 마케팅 문구예요. 이 캠페인이 적용될 때만
        보이고, 비우면 그 줄을 감춰요. 언어별 문구를 비우면 기본(한국어) 문구가 나가요.
      </Typography.Paragraph>
      <Form.Item name={["headline", "text"]} label="문구 (기본 · 한국어)">
        <Input placeholder="지금만 만날 수 있는 특별한 가격이에요" />
      </Form.Item>
      <TranslateButton
        loading={isTranslating(["headline"])}
        onClick={() => translateSection("headline")}
      />
      {OVERRIDE_LOCALES.map(({ code, label }) => (
        <Form.Item name={["headline", "localizations", code]} label={`문구 · ${label}`} key={code}>
          <Input placeholder="비우면 기본(한국어) 문구" />
        </Form.Item>
      ))}

      <Typography.Title level={5} style={{ marginTop: 24 }}>
        마이 탭 배너 (옵셔널)
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        FREE·게스트의 마이 탭 프로필 아래에 뜨는 PLUS 유도 배너예요. 켜면 캠페인 기간 안에서 노출되고,
        &quot;마감 n일 전부터&quot;를 두면 그때부터만 보여요. 문구를 비우면 앱 기본 문구(배지 종류별 &quot;얼리버드 45% 할인&quot; /
        &quot;11/30까지 구독하면 평생 이 가격으로&quot;)를 쓰고, 직접 쓸 때는 <Typography.Text code>{"{percent}"}</Typography.Text>
        (월간 대비 할인율)·<Typography.Text code>{"{deadline}"}</Typography.Text>(마감 M/d) 자리표시자를 넣을 수 있어요.
      </Typography.Paragraph>
      <Space size="large" align="start" wrap>
        <Form.Item name={["banner", "enabled"]} label="배너 노출" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item
          name={["banner", "days_before_end"]}
          label="마감 n일 전부터"
          extra="비우면 캠페인 기간 내내 노출. 종료 일시가 없는 캠페인에는 적용되지 않아요."
        >
          <InputNumber min={1} max={365} placeholder="예: 7" style={{ width: 120 }} />
        </Form.Item>
      </Space>
      <Form.Item name={["banner", "title"]} label="제목 (기본 · 한국어)">
        <Input placeholder="얼리버드 {percent}% 할인" />
      </Form.Item>
      <Form.Item name={["banner", "subtitle"]} label="부제 (기본 · 한국어)">
        <Input placeholder="{deadline}까지 구독하면 평생 이 가격으로" />
      </Form.Item>
      <TranslateButton
        loading={isTranslating(["banner"])}
        onClick={() => translateSection("banner")}
      />
      {OVERRIDE_LOCALES.map(({ code, label }) => (
        <Card size="small" title={`배너 문구 · ${label}`} key={code} style={{ marginBottom: 12 }}>
          <Form.Item name={["banner", "localizations", code, "title"]} label="제목">
            <Input placeholder="비우면 기본(한국어) 문구" />
          </Form.Item>
          <Form.Item name={["banner", "localizations", code, "subtitle"]} label="부제" style={{ marginBottom: 0 }}>
            <Input placeholder="비우면 기본(한국어) 문구" />
          </Form.Item>
        </Card>
      ))}

      <Typography.Title level={5} style={{ marginTop: 24 }}>
        마이 탭 배너 · 기간별 문구 (옵셔널)
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        날짜에 따라 배너 문구를 바꿀 때 써요. 구간의 시작 일시가 되면 위 기본 문구 대신 그 구간의 문구가 나오고,
        다음 구간이 시작되거나 캠페인이 끝날 때까지 이어져요. 첫 구간 전에는 기본 문구가 나와요. 구간에서 비워 둔
        제목·부제는 기본 문구를 그대로 써요. 배너가 보이는 시기(&quot;마감 n일 전부터&quot;)는 바뀌지 않아요.
        구간은 서버가 고르므로 앱 업데이트 없이 적용되고, 앱을 실행하거나 다시 열 때 바뀐 문구를 받아 가요.
      </Typography.Paragraph>
      <Form.List name={["banner", "schedule"]}>
        {(fields, { add, remove }) => (
          <>
            {fields.map((field, index) => (
              <Card
                size="small"
                key={field.key}
                title={`구간 ${index + 1}`}
                style={{ marginBottom: 12 }}
                extra={
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => remove(field.name)}
                  >
                    삭제
                  </Button>
                }
              >
                <Form.Item
                  name={[field.name, "starts_at"]}
                  label="시작 일시"
                  dependencies={[["banner", "schedule"], "starts_at", "ends_at"]}
                  rules={[
                    { required: true, message: "필수입니다" },
                    {
                      validator: (_: unknown, value: Dayjs | null) => {
                        if (!value) return Promise.resolve();
                        const items = (form.getFieldValue(["banner", "schedule"]) ?? []) as
                          CampaignFormValues["banner"]["schedule"];
                        const previous = items[index - 1]?.starts_at;
                        if (previous && !previous.isBefore(value)) {
                          return Promise.reject(new Error("앞 구간의 시작 일시보다 뒤여야 합니다"));
                        }
                        const start = form.getFieldValue("starts_at") as Dayjs | null;
                        const end = form.getFieldValue("ends_at") as Dayjs | null;
                        if ((start && value.isBefore(start)) || (end && !value.isBefore(end))) {
                          return Promise.reject(new Error("캠페인 기간 안이어야 합니다"));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <DatePicker showTime format="YYYY-MM-DD HH:mm" />
                </Form.Item>
                <Form.Item name={[field.name, "title"]} label="제목 (한국어)">
                  <Input placeholder="얼리버드 {percent}% 할인, 곧 끝나요" />
                </Form.Item>
                <Form.Item name={[field.name, "subtitle"]} label="부제 (한국어)">
                  <Input placeholder="비우면 기본 부제" />
                </Form.Item>
                <TranslateButton
                  loading={isTranslating(["banner", "schedule", field.name])}
                  onClick={() => translateSection("banner", ["banner", "schedule", field.name])}
                />
                {OVERRIDE_LOCALES.map(({ code, label }) => (
                  <Space key={code} size="middle" align="start" style={{ display: "flex" }}>
                    <Form.Item
                      name={[field.name, "localizations", code, "title"]}
                      label={`제목 · ${label}`}
                      style={{ width: 270 }}
                    >
                      <Input placeholder="비우면 한국어 문구" />
                    </Form.Item>
                    <Form.Item
                      name={[field.name, "localizations", code, "subtitle"]}
                      label={`부제 · ${label}`}
                      style={{ width: 270 }}
                    >
                      <Input placeholder="비우면 한국어 문구" />
                    </Form.Item>
                  </Space>
                ))}
              </Card>
            ))}
            <Button
              icon={<PlusOutlined />}
              onClick={() => add({ starts_at: null, localizations: {} })}
              disabled={fields.length >= 20}
              style={{ marginBottom: 16 }}
            >
              구간 추가
            </Button>
          </>
        )}
      </Form.List>

      <Typography.Title level={5} style={{ marginTop: 24 }}>
        앱 버전 조건 (옵셔널)
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        페이월 캠페인을 모르는 옛 앱은 어차피 무시하므로 보통 비워둡니다. 특정
        버전에서만 보여야 할 때 씁니다.
      </Typography.Paragraph>
      <Space size="large" align="start">
        <Form.Item
          name="min_app_version"
          label="최소 앱 버전 (이상)"
          rules={[{ pattern: /^\d+(\.\d+)*$/, message: "1.2.3 형태로 입력하세요" }]}
        >
          <Input placeholder="3.0.0" style={{ width: 160 }} />
        </Form.Item>
        <Form.Item
          name="max_app_version"
          label="최대 앱 버전 (이하)"
          rules={[{ pattern: /^\d+(\.\d+)*$/, message: "1.2.3 형태로 입력하세요" }]}
        >
          <Input placeholder="3.9.9" style={{ width: 160 }} />
        </Form.Item>
      </Space>
      <Space>
        <Button
          type="primary"
          htmlType="submit"
          loading={upsertMutation.isPending}
        >
          저장
        </Button>
      </Space>
    </Form>
  );
}

export default function PaywallCampaignEditorPage() {
  // /paywall/new 라우트에는 param 이 없다 — campaignId 없음 = 신규 작성.
  const { campaignId } = useParams<{ campaignId: string }>();
  const isNew = campaignId === undefined;
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ["paywall-campaigns"],
    queryFn: getPaywallCampaigns,
  });
  const campaign = isNew
    ? null
    : (data?.campaigns ?? []).find((c) => c.id === campaignId) ?? null;

  return (
    <div style={{ maxWidth: 640 }}>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/paywall")} />
        <Typography.Title level={4} style={{ margin: 0 }}>
          {isNew ? "새 캠페인" : campaign?.name || campaignId}
        </Typography.Title>
        {campaign &&
          (campaign.enabled ? <Tag color="green">켜짐</Tag> : <Tag>꺼짐</Tag>)}
      </Space>

      {!isNew && isLoading && <Card loading />}

      {!isNew && !isLoading && !campaign && (
        <Alert
          type="warning"
          showIcon
          message="캠페인을 찾을 수 없습니다"
          description="삭제되었거나 잘못된 주소입니다. 목록에서 다시 선택해주세요."
        />
      )}

      {(isNew || campaign) && (
        <Card>
          <CampaignForm
            key={campaign?.id ?? "new"}
            campaign={campaign}
            onCreated={(id) =>
              navigate(`/paywall/${encodeURIComponent(id)}`, { replace: true })
            }
          />
        </Card>
      )}
    </div>
  );
}
