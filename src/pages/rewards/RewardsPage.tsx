import { Tabs, Typography } from "antd";
import { useSearchParams } from "react-router-dom";
import RewardStatsTab from "./RewardStatsTab";
import RewardSettingsTab from "./RewardSettingsTab";
import RewardUserTab from "./RewardUserTab";
import RewardReviewsTab from "./RewardReviewsTab";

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
          { key: "stats", label: "발행 현황", children: <RewardStatsTab /> },
          { key: "settings", label: "정책 설정", children: <RewardSettingsTab /> },
          { key: "user", label: "유저 조회", children: <RewardUserTab /> },
          { key: "reviews", label: "회고 평가", children: <RewardReviewsTab /> },
        ]}
      />
    </>
  );
}
