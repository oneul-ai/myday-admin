import { useState } from "react";
import {
  Button,
  Card,
  InputNumber,
  List,
  Space,
  Switch,
  Typography,
  message,
} from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type FlowMessageSettings,
  getFlowMessageSettings,
  updateFlowMessageSettings,
} from "../api/appSettings";

type Key = keyof FlowMessageSettings;

const SWITCHES: { key: Key; label: string; description: string }[] = [
  {
    key: "enabled",
    label: "기능 사용",
    description:
      "끄면 메시지를 새로 만들지 않고, 앱 인사말은 이전 방식으로 돌아갑니다. 이미 만든 그날의 카드 문구는 그대로 나갑니다.",
  },
  {
    key: "check_out_enabled",
    label: "체크아웃 카드",
    description:
      "켜면 체크아웃 카드도 유저마다 만듭니다. 오늘 한 일이 있는 유저만 AI 문구를 받고, 나머지는 지금의 기본 문구가 그대로 나갑니다. 기능 사용이 꺼져 있으면 만들지 않습니다.",
  },
  {
    key: "llm_enabled",
    label: "AI 문구",
    description: "끄면 모든 유저가 기본 메시지를 받습니다.",
  },
  {
    key: "llm_reason_required",
    label: "말할 거리가 있는 유저만 AI로",
    description:
      "켜면 접속 유저 가운데 최근 체크인을 끝냈거나 말할 거리(새 할 일, 회고, 컨디션, 연속 기록, 생일)가 있는 유저만 AI로 만듭니다. 끄면 접속 유저 모두를 AI로 만듭니다.",
  },
  {
    key: "card_details",
    label: "카드에 이름과 할 일",
    description:
      "켜면 카드에 이름(사흘에 한 번)과 할 일 하나를 넓힌 한 단어로 씁니다. 끄면 카드는 요일, 기념일 같은 사실만 씁니다.",
  },
  {
    key: "prompt_cache",
    label: "프롬프트 캐시",
    description:
      "켜면 AI 에 매번 보내는 지침을 캐시에 올려 두고 써서 입력 비용을 줄입니다. 캐시를 쓸 수 없을 때는 자동으로 원래 방식으로 부릅니다. 문구가 이상해지면 끕니다.",
  },
];

// 범위는 API 의 _FLOW_MESSAGE_RANGES 와 같아야 한다 — 벗어나면 서버가 400 으로 거절한다.
const NUMBERS: {
  key: Key;
  label: string;
  description: string;
  min: number;
  max: number;
  unit: string;
}[] = [
  {
    key: "prepare_ahead_minutes",
    label: "생성 시작 시점",
    description:
      "카드 시작 몇 분 전부터 만들지 정합니다. 줄이면 만든 때와 보이는 때의 상태가 가까워지지만, 실패했을 때 다시 만들 기회도 그만큼 줄어듭니다.",
    min: 5,
    max: 60,
    unit: "분 전",
  },
  {
    key: "llm_concurrency",
    label: "AI 동시 호출 수",
    description: "한 번에 AI를 몇 개까지 동시에 부를지 정합니다. 올리면 더 빨리 만듭니다.",
    min: 1,
    max: 48,
    unit: "개",
  },
  {
    key: "active_days",
    label: "접속 유저 기준",
    description: "최근 며칠 안에 접속한 유저를 AI 문구 대상으로 볼지 정합니다.",
    min: 1,
    max: 60,
    unit: "일",
  },
  {
    key: "done_min",
    label: "완료 개수 기본 메시지",
    description:
      "어제 이 개수 이상 완료한 유저에게 완료 개수를 말하는 기본 메시지를 씁니다.",
    min: 2,
    max: 50,
    unit: "개 이상",
  },
  {
    key: "app_wait_seconds",
    label: "날씨 인사말 대기",
    description:
      "앱 첫 화면이 날씨를 넣은 인사말을 기다리는 최대 시간입니다. 0이면 기다리지 않습니다.",
    min: 0,
    max: 15,
    unit: "초",
  },
];

export default function FlowMessageSettingsPage() {
  const queryClient = useQueryClient();
  // 저장하기 전의 입력값. 저장하면 지운다.
  const [drafts, setDrafts] = useState<Partial<Record<Key, number | null>>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["flow-message-settings"],
    queryFn: getFlowMessageSettings,
  });

  const updateMutation = useMutation({
    mutationFn: updateFlowMessageSettings,
    onSuccess: (settings, sent) => {
      queryClient.setQueryData(["flow-message-settings"], settings);
      setDrafts((prev) => {
        const next = { ...prev };
        for (const key of Object.keys(sent) as Key[]) delete next[key];
        return next;
      });
      message.success("저장되었습니다");
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: unknown } } })
        ?.response?.data?.detail;
      message.error(typeof detail === "string" ? detail : "저장 실패");
    },
  });

  const saving = (key: Key) =>
    updateMutation.isPending && key in (updateMutation.variables ?? {});

  return (
    <>
      <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 16 }}>
        체크인 메시지 설정
      </Typography.Title>
      <Card style={{ maxWidth: 720, marginBottom: 16 }}>
        <List
          loading={isLoading}
          dataSource={SWITCHES}
          renderItem={(item) => (
            <List.Item
              actions={[
                <Switch
                  key="toggle"
                  checked={Boolean(data?.[item.key])}
                  loading={saving(item.key)}
                  onChange={(checked) =>
                    updateMutation.mutate({ [item.key]: checked })
                  }
                />,
              ]}
            >
              <List.Item.Meta title={item.label} description={item.description} />
            </List.Item>
          )}
        />
      </Card>
      <Card style={{ maxWidth: 720 }}>
        <List
          loading={isLoading}
          dataSource={NUMBERS}
          renderItem={(item) => {
            const saved = data?.[item.key] as number | undefined;
            const value = item.key in drafts ? drafts[item.key] : saved;
            const changed = value != null && value !== saved;
            return (
              <List.Item
                actions={[
                  <Space key="edit">
                    <InputNumber
                      min={item.min}
                      max={item.max}
                      precision={0}
                      value={value}
                      addonAfter={item.unit}
                      style={{ width: 150 }}
                      onChange={(next) =>
                        setDrafts((prev) => ({ ...prev, [item.key]: next }))
                      }
                    />
                    <Button
                      type="primary"
                      disabled={!changed}
                      loading={saving(item.key)}
                      onClick={() =>
                        updateMutation.mutate({ [item.key]: value as number })
                      }
                    >
                      저장
                    </Button>
                  </Space>,
                ]}
              >
                <List.Item.Meta
                  title={`${item.label} (${item.min}~${item.max})`}
                  description={item.description}
                />
              </List.Item>
            );
          }}
        />
      </Card>
      <Typography.Paragraph type="secondary" style={{ marginTop: 16 }}>
        체크인 카드(Live Activity, Live Update)와 앱 첫 화면 인사말을 유저마다
        미리 만드는 기능의 설정입니다. 스위치는 누르는 즉시, 숫자는 저장을 눌러야
        적용되고, 다음 분 실행부터 반영됩니다.
      </Typography.Paragraph>
    </>
  );
}
