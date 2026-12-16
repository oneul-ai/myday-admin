import { useState } from "react";
import { Alert, Button, Card, Input, InputNumber, Modal, Select, Space, Spin, Switch, Tag, Typography, message } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiEnv } from "../../api/apiEnv";
import {
  getRewardSettings,
  updateRewardSettings,
  type RewardSettingValue,
  type RewardSettingValues,
} from "../../api/rewards";
import { errorText } from "./shared";

interface Field {
  key: string;
  label: string;
  unit?: string;
  help?: string;
}

const GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: "적용 대상",
    fields: [
      { key: "min_app_version", label: "최소 앱 버전", help: "이 버전 이상의 앱이 접속해야 지갑이 생기고 적립이 시작됩니다." },
    ],
  },
  {
    title: "이슬 (Dew)",
    fields: [
      { key: "capa_free", label: "보유 한도(Capa) — FREE · LITE", unit: "이슬", help: "가득 차면 별로 바꾸기 전까지 적립이 멈춥니다." },
      { key: "capa_plus", label: "보유 한도(Capa) — PLUS", unit: "이슬", help: "가득 차면 광고 없이 별로 자동 전환됩니다." },
      { key: "dew_recover_minutes", label: "못 받은 이슬 되찾기", unit: "분", help: "가득 차서 못 받은 이슬은 이 시간 안에 전환하면 이어서 적립됩니다." },
      { key: "task_create_dew", label: "할 일 생성", unit: "이슬", help: "직접 만든 할 일에 줍니다. PLUS 는 연동으로 자동 생성된 오늘 할 일에도 줍니다." },
      { key: "task_complete_dew", label: "할 일 완료", unit: "이슬" },
      { key: "bonus_on_time_dew", label: "제시간 보너스", unit: "이슬" },
      { key: "bonus_on_time_grace_minutes", label: "제시간 유예", unit: "분", help: "종료 시각 뒤 이 시간까지 완료하면 인정합니다." },
      { key: "bonus_focus_dew", label: "집중 보너스", unit: "이슬" },
      { key: "bonus_habit_dew", label: "습관 보너스", unit: "이슬" },
      { key: "dew_plus_multiplier", label: "이슬 PLUS 배율", unit: "배" },
    ],
  },
  {
    title: "이슬 → 별 전환",
    fields: [
      { key: "convert_dew_per_star", label: "별 1개로 전환하는 이슬", unit: "이슬" },
      { key: "convert_daily_stars_free", label: "하루 전환 한도 — FREE · LITE", unit: "별" },
      {
        key: "convert_daily_stars_plus",
        label: "하루 전환 한도 — PLUS",
        unit: "별",
      },
      {
        key: "convert_ad_required",
        label: "전환할 때 광고 시청",
        help: "FREE · LITE 에만 적용됩니다. 광고 장애 때 끄면 광고 없이 전환할 수 있습니다.",
      },
      {
        key: "convert_ad_units",
        label: "전환 광고 단위",
        help: "iOS · Android 의 전용 보상형 광고 단위를 둘 다 넣으세요. 운세용 단위를 넣으면 운세 열람권 지급이 멈춥니다.",
      },
    ],
  },
  {
    title: "별 (Star)",
    fields: [
      { key: "check_in_star", label: "체크인", unit: "별" },
      { key: "check_out_star", label: "체크아웃 기본", unit: "별" },
      { key: "check_out_quality_stars", label: "회고 평가 추가 (낮음 · 보통 · 높음)", unit: "별" },
      { key: "check_out_review_max_attempts", label: "체크아웃당 회고 평가 횟수", unit: "회", help: "회고를 고쳐 다시 평가하는 것도 셉니다." },
      { key: "calendar_connect_star", label: "캘린더 최초 연동", unit: "별" },
      { key: "star_plus_multiplier", label: "별 PLUS 배율", unit: "배" },
      { key: "onboarding_star", label: "온보딩", unit: "별" },
      { key: "onboarding_plus_multiplier", label: "온보딩 PLUS 배율", unit: "배" },
      { key: "onboarding_plus_window_hours", label: "온보딩 차액 지급 기한", unit: "시간" },
      { key: "star_expires_days", label: "별 유효기간", unit: "일", help: "이미 지급한 별의 만료일은 바뀌지 않습니다." },
    ],
  },
  {
    title: "Streak",
    fields: [
      { key: "streak_milestones", label: "마일스톤 보상", unit: "별" },
      { key: "streak_plus_multiplier", label: "Streak PLUS 배율", unit: "배" },
      { key: "streak_cycle_days", label: "반복 주기", unit: "일" },
      { key: "streak_window_days", label: "지급 한도 기간", unit: "일" },
      { key: "streak_window_cap_free", label: "기간 한도 — FREE · LITE", unit: "별" },
      { key: "streak_window_cap_plus", label: "기간 한도 — PLUS", unit: "별" },
    ],
  },
];

const LABELS = Object.fromEntries(GROUPS.flatMap((g) => g.fields.map((f) => [f.key, f.label])));

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function display(value: RewardSettingValue): string {
  if (typeof value === "boolean") return value ? "켜짐" : "꺼짐";
  if (Array.isArray(value)) return value.length ? value.join(", ") : "없음";
  if (typeof value === "object") {
    return Object.entries(value).map(([day, star]) => `${day}일 ${star}`).join(", ");
  }
  return String(value);
}

export default function RewardSettingsTab() {
  const queryClient = useQueryClient();
  // 서버 값에서 바꾼 키만 담는다.
  const [draft, setDraft] = useState<RewardSettingValues>({});
  const [confirming, setConfirming] = useState(false);
  const env = getApiEnv();

  const { data, isLoading, error } = useQuery({
    queryKey: ["reward-settings"],
    queryFn: getRewardSettings,
  });

  const save = useMutation({
    mutationFn: updateRewardSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(["reward-settings"], settings);
      setDraft({});
      setConfirming(false);
      message.success("저장되었습니다");
    },
    onError: (err) => {
      setConfirming(false);
      message.error(errorText(err, "저장 실패"));
    },
  });

  if (isLoading) return <Spin />;
  if (error || !data) {
    return <Alert type="error" title={errorText(error, "설정을 불러오지 못했습니다")} />;
  }

  const change = (key: string, value: RewardSettingValue) =>
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      if (same(value, data.values[key])) delete next[key];
      return next;
    });

  const changedKeys = Object.keys(draft);
  const adUnits = data.values.convert_ad_units;
  const missingAdUnits =
    data.values.convert_ad_required === true && Array.isArray(adUnits) && adUnits.length === 0;

  return (
    <Space orientation="vertical" size="middle" style={{ width: "100%", maxWidth: 820 }}>
      <Alert
        type={data.enabled ? "success" : "warning"}
        showIcon
        title={data.enabled ? "리워드가 켜져 있습니다" : "리워드가 꺼져 있습니다"}
        description="전체 스위치는 서버 환경변수 REWARD_ENABLED 로 정합니다. 여기서는 바꿀 수 없습니다."
      />
      {missingAdUnits && (
        <Alert
          type="warning"
          showIcon
          title="전환 광고 단위가 없습니다"
          description="등록하기 전에는 FREE · LITE 유저가 이슬을 별로 전환할 수 없습니다."
        />
      )}
      {GROUPS.map((group) => (
        <Card key={group.title} title={group.title} size="small">
          {group.fields
            .filter((f) => f.key in data.values)
            .map((f) => {
              const value = draft[f.key] ?? data.values[f.key];
              const fallback = data.defaults[f.key];
              return (
                <div
                  key={f.key}
                  style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: "10px 0" }}
                >
                  <div style={{ flex: "1 1 300px" }}>
                    <Space>
                      <label htmlFor={f.key}>{f.label}</label>
                      {f.key in draft && <Tag color="orange">변경됨</Tag>}
                    </Space>
                    <Typography.Text type="secondary" style={{ display: "block", fontSize: 12 }}>
                      {f.help} 기본값 {display(fallback)}
                    </Typography.Text>
                  </div>
                  <div style={{ flex: "1 1 300px" }}>
                    <ValueInput field={f} value={value} onChange={(v) => change(f.key, v)} />
                    {!same(value, fallback) && (
                      <Button type="link" size="small" onClick={() => change(f.key, fallback)}>
                        기본값으로
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
        </Card>
      ))}
      <Space>
        <Button type="primary" disabled={!changedKeys.length} onClick={() => setConfirming(true)}>
          변경 {changedKeys.length}건 저장
        </Button>
        <Button disabled={!changedKeys.length} onClick={() => setDraft({})}>
          되돌리기
        </Button>
      </Space>
      <Modal
        open={confirming}
        title={`${env.toUpperCase()} 리워드 정책을 바꿉니다`}
        okText="저장"
        cancelText="취소"
        okButtonProps={{ danger: env === "prod" }}
        confirmLoading={save.isPending}
        onOk={() => save.mutate(draft)}
        onCancel={() => setConfirming(false)}
      >
        <p>저장하면 다음 적립부터 바로 적용됩니다. 이미 지급한 재화는 바뀌지 않습니다.</p>
        <ul>
          {changedKeys.map((key) => (
            <li key={key}>
              {LABELS[key]}: {display(data.values[key])} → <strong>{display(draft[key])}</strong>
            </li>
          ))}
        </ul>
      </Modal>
    </Space>
  );
}

function ValueInput({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: RewardSettingValue;
  onChange: (value: RewardSettingValue) => void;
}) {
  if (typeof value === "boolean") {
    return <Switch id={field.key} checked={value} onChange={onChange} />;
  }
  if (typeof value === "number") {
    return (
      <InputNumber
        id={field.key}
        min={0}
        precision={0}
        value={value}
        suffix={field.unit}
        style={{ width: 160 }}
        onChange={(v) => v !== null && onChange(v)}
      />
    );
  }
  if (typeof value === "string") {
    return (
      <Input
        id={field.key}
        value={value}
        style={{ width: 160 }}
        onChange={(e) => onChange(e.target.value.trim())}
      />
    );
  }
  if (field.key === "convert_ad_units") {
    return (
      <Select
        id={field.key}
        mode="tags"
        open={false}
        suffixIcon={null}
        value={value as string[]}
        tokenSeparators={[",", " "]}
        placeholder="ca-app-pub-…/1234567890"
        style={{ width: "100%" }}
        onChange={(units: string[]) => onChange(units.map((u) => u.trim()).filter(Boolean))}
      />
    );
  }
  // 회고 추가 별(점수 순 배열)과 Streak 마일스톤(일차 → 별). 항목 수는 바꾸지 않고 값만 고친다.
  const entries = Object.entries(value as Record<string, number>);
  return (
    <Space wrap>
      {entries.map(([k, star]) => (
        <InputNumber
          key={k}
          min={0}
          precision={0}
          value={star}
          prefix={Array.isArray(value) ? undefined : `${k}일`}
          aria-label={`${field.label} ${Array.isArray(value) ? `${Number(k) + 1}번째` : `${k}일`}`}
          style={{ width: Array.isArray(value) ? 80 : 120 }}
          onChange={(v) => {
            if (v === null) return;
            onChange(
              Array.isArray(value)
                ? (value as number[]).map((old, i) => (String(i) === k ? v : old))
                : { ...(value as Record<string, number>), [k]: v },
            );
          }}
        />
      ))}
    </Space>
  );
}
