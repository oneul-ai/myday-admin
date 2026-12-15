import { useState } from "react";
import { Alert, Button, Card, Descriptions, Empty, Input, Radio, Space, Table, Tag, Typography } from "antd";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  getRewardEntries,
  getRewardUser,
  type RewardCurrency,
  type RewardEntry,
} from "../../api/rewards";
import { currencyLabel, errorText, formatTime, reasonLabel } from "./shared";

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
  const [currency, setCurrency] = useState<RewardCurrency | "all">("all");
  const user = useQuery({ queryKey: ["reward-user", uid], queryFn: () => getRewardUser(uid) });
  const entries = useInfiniteQuery({
    queryKey: ["reward-entries", uid, currency],
    queryFn: ({ pageParam }) =>
      getRewardEntries(uid, {
        cursor: pageParam,
        limit: 50,
        currency: currency === "all" ? undefined : currency,
      }),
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
      {user.data && !user.data.ledger.matches && (
        <Alert
          type="error"
          showIcon
          title="지갑 잔액이 원장 합계와 다릅니다"
          description={`원장 합계: 이슬 ${user.data.ledger.dew_sum}, 별 ${user.data.ledger.star_sum}`}
        />
      )}
      <Card title="지갑" loading={user.isLoading} extra={<Link to={`/users/${encodeURIComponent(uid)}`}>유저 상세</Link>}>
        {wallet ? (
          <Descriptions column={{ xs: 1, md: 3 }}>
            <Descriptions.Item label="이슬">
              {wallet.dew_balance} / {wallet.dew_capa}
            </Descriptions.Item>
            <Descriptions.Item label="별">{wallet.star_balance}</Descriptions.Item>
            <Descriptions.Item label="플랜">{user.data?.plan.toUpperCase()}</Descriptions.Item>
            <Descriptions.Item label="마지막 전환일">{wallet.last_converted_on ?? "-"}</Descriptions.Item>
            <Descriptions.Item label="시작 시각">{formatTime(wallet.activated_at)}</Descriptions.Item>
          </Descriptions>
        ) : (
          <Typography.Text type="secondary">
            지갑이 없습니다. 지원 버전의 앱으로 접속한 적이 없거나 리워드가 꺼져 있습니다.
          </Typography.Text>
        )}
      </Card>
      {!!user.data?.boosts.length && (
        <Card title="광고 Capa 확장">
          <Table
            rowKey="id"
            size="small"
            dataSource={user.data.boosts}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            columns={[
              { title: "지급", dataIndex: "granted_at", render: formatTime },
              { title: "만료", dataIndex: "expires_at", render: formatTime },
              { title: "확장량", dataIndex: "amount", render: (v: number) => `+${v}` },
              { title: "광고 단위", dataIndex: "ad_unit", render: (v: string | null) => v ?? "-" },
              {
                title: "상태",
                dataIndex: "active",
                render: (v: boolean) => (v ? <Tag color="green">유효</Tag> : <Tag>만료</Tag>),
              },
            ]}
          />
        </Card>
      )}
      <Card
        title="적립 · 전환 내역"
        extra={
          <Radio.Group
            size="small"
            optionType="button"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            options={[
              { value: "all", label: "전체" },
              { value: "dew", label: "이슬" },
              { value: "star", label: "별" },
            ]}
          />
        }
      >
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
            { title: "재화", dataIndex: "currency", render: currencyLabel },
            { title: "사유", dataIndex: "reason", render: reasonLabel },
            {
              title: "증감",
              align: "right",
              render: (_, r) => (
                <>
                  {r.amount > 0 ? `+${r.amount}` : r.amount}
                  {r.amount !== r.requested_amount && (
                    <Typography.Text type="secondary"> / {r.requested_amount} (한도)</Typography.Text>
                  )}
                </>
              ),
            },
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
