import { useState } from "react";
import { Alert, Button, Card, Input, InputNumber, Modal, Space, Spin, Tag, Typography, message } from "antd";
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
      { key: "min_app_version", label: "최소 앱 버전", help: "이 버전 이상의 앱이 접속해야 지갑이 생기고 기록이 시작됩니다." },
    ],
  },
  {
    title: "하루 게이지로 받는 별",
    fields: [
      { key: "day_star_max_free", label: "하루 최대 — FREE · LITE", unit: "별" },
      { key: "day_star_max_plus", label: "하루 최대 — PLUS", unit: "별" },
      { key: "day_missed_lookback_days", label: "지난 날 정산 기한", unit: "일", help: "체크아웃하지 않은 날의 게이지 별은 다음에 앱에 들어올 때 그대로 줍니다. 이보다 오래된 날은 주지 않습니다." },
    ],
  },
  {
    title: "체크아웃으로 더 받는 별",
    fields: [
      { key: "check_out_multiplier", label: "체크아웃 배수", unit: "배", help: "체크아웃을 마치면 게이지 별과 회고 별의 합을 이 배수로 줍니다. 1이면 늘리지 않습니다." },
      { key: "check_out_min_star", label: "체크아웃 최소 별", unit: "별", help: "게이지 별과 회고 별이 모두 0일 때 체크아웃하면 줍니다. 배수를 곱하지 않고 PLUS는 별 PLUS 배율을 곱합니다. 0이면 주지 않습니다." },
      { key: "check_out_review_brief_star", label: "짧거나 막연한 회고", unit: "별", help: "배수를 곱하기 전의 수량입니다. 쓰지 않았거나 내용이 없으면 0입니다." },
      { key: "check_out_review_detailed_star", label: "구체적인 회고", unit: "별", help: "구체적인 일과 그에 대한 생각이 함께 있을 때." },
      { key: "check_out_review_plus_multiplier", label: "회고 PLUS 배율", unit: "배" },
      { key: "check_out_review_max_attempts", label: "하루 평가 횟수", unit: "회", help: "회고를 고칠 때마다 AI가 다시 평가하는 상한입니다. 0이면 평가하지 않습니다." },
    ],
  },
  {
    title: "게이지 단계 (0~100)",
    fields: [
      { key: "gauge_start", label: "아침 시작점", unit: "점", help: "하루를 여기서 시작합니다. 별은 이 위로 올라간 만큼 줍니다." },
      { key: "gauge_drop", label: "최대 내림폭", unit: "점", help: "시간대를 아무리 많이 놓쳐도 이만큼만 내려갑니다." },
      { key: "gauge_good_from", label: "좋음", unit: "점부터", help: "이 아래는 괜찮음입니다. 시작점보다 높을 수 없습니다." },
      { key: "gauge_great_from", label: "아주 좋음", unit: "점부터" },
      { key: "day_full_score", label: "최고", unit: "점부터", help: "여기서부터 하루 최대 별을 줍니다." },
      { key: "progress_on_time_grace_minutes", label: "시간대 유예", unit: "분", help: "정해 둔 시간대가 끝나고 이 시간까지는 놓친 것으로 치지 않습니다." },
    ],
  },
  {
    title: "게이지를 올리는 네 차원",
    fields: [
      { key: "progress_weight_intent", label: "의도 비중", help: "체크인, 실행 전 계획, 중요한 일 지정. 의도 · 실행 · 조율은 서로의 비율만 의미가 있습니다." },
      { key: "progress_weight_execution", label: "실행 비중", help: "끝낸 일의 중요도 · 길이로 가중한 양." },
      { key: "progress_weight_harmony", label: "조율 비중", help: "계획을 끝냈거나 미뤄서 정리한 비율." },
      { key: "progress_focus_bonus", label: "몰입 최대 가점", unit: "점", help: "제시간 · 집중 시간 · 습관. 쓰지 않아도 최고에 닿을 수 있습니다." },
      { key: "progress_target_tasks", label: "하루 목표량", unit: "개", help: "보통 크기의 할 일 몇 개를 충분히 해낸 하루로 볼지. 올리면 게이지가 천천히 찹니다." },
    ],
  },
  {
    title: "그 밖의 별",
    fields: [
      { key: "check_in_star", label: "체크인", unit: "별" },
      { key: "calendar_connect_star", label: "캘린더 최초 연동", unit: "별", help: "0이면 주지 않습니다. 추가 보상 미션으로 옮길 예정이라 지금은 주지 않으며, 앱에도 안내하지 않습니다." },
      { key: "star_plus_multiplier", label: "별 PLUS 배율", unit: "배" },
      { key: "onboarding_star", label: "온보딩", unit: "별" },
      { key: "onboarding_plus_multiplier", label: "온보딩 PLUS 배율", unit: "배", help: "처음부터 PLUS면 이만큼 곱해 주고, FREE · LITE로 받은 뒤 기한 안에 PLUS를 시작하면 곱한 양 전체를 더 줍니다." },
      { key: "onboarding_plus_window_hours", label: "온보딩 PLUS 추가 별 기한", unit: "시간", help: "앱의 별 안내와 페이월 카운트다운도 이 시간을 따릅니다." },
      { key: "star_expires_months", label: "별 유효기간", unit: "개월", help: "받은 달부터 이 개월 수가 되는 달의 말일(한국 시간)에 사라집니다. 이미 지급한 별의 만료일은 바뀌지 않습니다." },
    ],
  },
  {
    title: "Streak",
    fields: [
      { key: "streak_milestones", label: "마일스톤 보상", unit: "별", help: "그날 첫 할 일을 완료할 때 줍니다. 그때 주지 못한 날은 정산할 때 채웁니다." },
      { key: "streak_plus_multiplier", label: "Streak PLUS 배율", unit: "배" },
      { key: "streak_cycle_days", label: "반복 주기", unit: "일" },
    ],
  },
];

const LABELS = Object.fromEntries(GROUPS.flatMap((g) => g.fields.map((f) => [f.key, f.label])));

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function display(value: RewardSettingValue): string {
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

  return (
    <Space orientation="vertical" size="middle" style={{ width: "100%", maxWidth: 820 }}>
      <Alert
        type={data.enabled ? "success" : "warning"}
        showIcon
        title={data.enabled ? "리워드가 켜져 있습니다" : "리워드가 꺼져 있습니다"}
        description="전체 스위치는 서버 환경변수 REWARD_ENABLED 로 정합니다. 여기서는 바꿀 수 없습니다."
      />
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
        <p>저장하면 다음 활동부터 바로 적용됩니다. 이미 정산한 날의 게이지와 지급한 별은 바뀌지 않습니다.</p>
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
  // Streak 마일스톤(일차 → 별). 항목 수는 바꾸지 않고 값만 고친다.
  return (
    <Space wrap>
      {Object.entries(value).map(([day, star]) => (
        <InputNumber
          key={day}
          min={0}
          precision={0}
          value={star}
          prefix={`${day}일`}
          aria-label={`${field.label} ${day}일`}
          style={{ width: 120 }}
          onChange={(v) => v !== null && onChange({ ...value, [day]: v })}
        />
      ))}
    </Space>
  );
}
