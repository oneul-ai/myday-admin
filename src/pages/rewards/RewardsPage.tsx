import { Tabs, Typography } from "antd";
import { useSearchParams } from "react-router-dom";
import RewardHistoryTab from "./RewardHistoryTab";
import RewardStatsTab from "./RewardStatsTab";
import RewardSettingsTab from "./RewardSettingsTab";
import RewardUserTab from "./RewardUserTab";

export default function RewardsPage() {
  // 탭과 조회 중인 유저를 URL 에 두어 새로고침 · 링크 공유가 된다 (?tab=user&uid=…).
  const [params, setParams] = useSearchParams();
  return (
    <>
      <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 16 }}>
        리워드
      </Typography.Title>
      <Tabs
        activeKey={params.get("tab") ?? "stats"}
        onChange={(tab) => setParams({ tab })}
        destroyOnHidden
        items={[
          { key: "stats", label: "현황", children: <RewardStatsTab /> },
          { key: "history", label: "지급 내역", children: <RewardHistoryTab /> },
          { key: "settings", label: "정책 설정", children: <RewardSettingsTab /> },
          { key: "user", label: "유저 조회", children: <RewardUserTab /> },
        ]}
      />
    </>
  );
}
