import { Alert, Button, Card, Descriptions, Empty, Input, Space, Table, Typography } from "antd";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  getRewardDays,
  getRewardEntries,
  getRewardUser,
  type RewardDay,
  type RewardEntry,
} from "../../api/rewards";
import { DIMENSIONS, errorText, formatTime, reasonLabel } from "./shared";

export default function RewardUserTab() {
  const [params, setParams] = useSearchParams();
  const uid = params.get("uid") ?? "";
  return (
    <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
      <Input.Search
        key={`search:${uid}`}
        defaultValue={uid}
        placeholder="유저 UID"
        enterButton="조회"
        allowClear
        style={{ maxWidth: 480 }}
        onSearch={(v) => setParams(v.trim() ? { tab: "user", uid: v.trim() } : { tab: "user" })}
      />
      {uid ? (
        <UserReward key={uid} uid={uid} />
      ) : (
        <Empty description="Users 메뉴에서 유저를 찾아 UID 를 넣으세요" />
      )}
    </Space>
  );
}

function UserReward({ uid }: { uid: string }) {
  const user = useQuery({ queryKey: ["reward-user", uid], queryFn: () => getRewardUser(uid) });
  const days = useQuery({
    queryKey: ["reward-days", uid],
    queryFn: () => getRewardDays(uid),
    enabled: !!user.data,
  });
  const entries = useInfiniteQuery({
    queryKey: ["reward-entries", uid],
    queryFn: ({ pageParam }) => getRewardEntries(uid, { cursor: pageParam, limit: 50 }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled: !!user.data,
  });

  if (user.error) {
    return <Alert type="error" title={errorText(user.error, "유저를 불러오지 못했습니다")} />;
  }

  const wallet = user.data?.wallet;
  return (
    <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
      {user.data && !user.data.ledger_matches && (
        <Alert
          type="error"
          showIcon
          title="지갑 잔액이 원장 합계와 다릅니다"
          description={`원장 합계: 별 ${user.data.ledger_star}`}
        />
      )}
      <Card title="지갑" loading={user.isLoading} extra={<Link to={`/users/${encodeURIComponent(uid)}`}>유저 상세</Link>}>
        {wallet ? (
          <Descriptions column={{ xs: 1, md: 3 }}>
            <Descriptions.Item label="별">{wallet.star_balance}</Descriptions.Item>
            <Descriptions.Item label="플랜">{user.data?.plan.toUpperCase()}</Descriptions.Item>
            <Descriptions.Item label="시작 시각">{formatTime(wallet.activated_at)}</Descriptions.Item>
          </Descriptions>
        ) : (
          <Typography.Text type="secondary">
            지갑이 없습니다. 지원 버전의 앱으로 접속한 적이 없거나 리워드가 꺼져 있습니다.
          </Typography.Text>
        )}
      </Card>
      <Card title="하루 기록 (최근 30일)">
        {days.error && (
          <Alert type="error" title={errorText(days.error, "하루 기록을 불러오지 못했습니다")} />
        )}
        <Table<RewardDay>
          rowKey="date"
          size="small"
          scroll={{ x: "max-content" }}
          loading={days.isLoading}
          dataSource={days.data ?? []}
          pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
          columns={[
            { title: "날짜", dataIndex: "date" },
            { title: "게이지", dataIndex: "score", align: "right" },
            ...DIMENSIONS.map(({ key, label }) => ({
              title: label,
              dataIndex: key,
              align: "right" as const,
            })),
            {
              title: "완료 / 계획",
              align: "right",
              render: (_, r) => `${r.done_count} / ${r.planned_count}`,
            },
            { title: "미룸", dataIndex: "postponed_count", align: "right" },
            {
              title: "정산",
              dataIndex: "settled_by",
              render: (v: RewardDay["settled_by"]) =>
                v === null ? "-" : v === "check_out" ? "체크아웃" : "다음 진입",
            },
            { title: "정산 때 게이지", dataIndex: "settled_score", align: "right", render: (v: number | null) => v ?? "-" },
            { title: "게이지 별", dataIndex: "star", align: "right", render: (v: number | null) => v ?? "-" },
            { title: "회고 점수", dataIndex: "review_score", align: "right", render: (v: number | null) => v ?? "-" },
            { title: "회고 별", dataIndex: "review_star", align: "right", render: (v: number | null) => v ?? "-" },
            { title: "정산 시각", dataIndex: "settled_at", render: formatTime },
          ]}
        />
      </Card>
      <Card title="별 내역">
        {entries.error && (
          <Alert type="error" title={errorText(entries.error, "내역을 불러오지 못했습니다")} />
        )}
        <Table<RewardEntry>
          rowKey="id"
          size="small"
          scroll={{ x: "max-content" }}
          loading={entries.isLoading}
          dataSource={entries.data?.pages.flatMap((p) => p.items) ?? []}
          pagination={false}
          columns={[
            { title: "시각", dataIndex: "created_at", render: formatTime },
            { title: "사유", dataIndex: "reason", render: reasonLabel },
            { title: "별", dataIndex: "amount", align: "right" },
            { title: "잔액", dataIndex: "balance_after", align: "right" },
            { title: "플랜", dataIndex: "plan", render: (v: string) => v.toUpperCase() },
            { title: "귀속일", dataIndex: "ref_date" },
            { title: "앱에서 확인", dataIndex: "acknowledged_at", render: formatTime },
            { title: "만료", dataIndex: "expires_at", render: formatTime },
            {
              title: "지급 키",
              dataIndex: "idempotency_key",
              render: (v: string) => <Typography.Text code>{v}</Typography.Text>,
            },
          ]}
        />
        {entries.hasNextPage && (
          <Button
            block
            style={{ marginTop: 12 }}
            loading={entries.isFetchingNextPage}
            onClick={() => entries.fetchNextPage()}
          >
            더 보기
          </Button>
        )}
      </Card>
    </Space>
  );
}
