import { useState } from "react";
import { Alert, Button, Select, Space, Table } from "antd";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getRewardGrants, type RewardGrant } from "../../api/rewards";
import { errorText, formatTime, REASON_LABELS, reasonLabel } from "./shared";

const REASON_OPTIONS = Object.entries(REASON_LABELS).map(([value, label]) => ({ value, label }));

/** 전체 유저의 별 지급 내역 (최신순). */
export default function RewardHistoryTab() {
  const [reason, setReason] = useState<string>();
  const grants = useInfiniteQuery({
    queryKey: ["reward-grants", reason],
    queryFn: ({ pageParam }) => getRewardGrants({ cursor: pageParam, limit: 50, reason }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });

  return (
    <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
      <Select
        value={reason}
        onChange={setReason}
        options={REASON_OPTIONS}
        placeholder="지급사유 전체"
        allowClear
        style={{ width: 260 }}
      />
      {grants.error && (
        <Alert type="error" title={errorText(grants.error, "지급 내역을 불러오지 못했습니다")} />
      )}
      <Table<RewardGrant>
        rowKey="id"
        size="small"
        scroll={{ x: "max-content" }}
        loading={grants.isLoading}
        dataSource={grants.data?.pages.flatMap((p) => p.items) ?? []}
        pagination={false}
        columns={[
          {
            title: "UID",
            dataIndex: "user_uid",
            render: (uid: string) => <Link to={`/users/${encodeURIComponent(uid)}`}>{uid}</Link>,
          },
          { title: "지급일자", dataIndex: "created_at", render: formatTime },
          { title: "귀속일", dataIndex: "ref_date" },
          { title: "지급사유", dataIndex: "reason", render: reasonLabel },
          {
            title: "별",
            dataIndex: "amount",
            align: "right",
            render: (v: number) => v.toLocaleString(),
          },
          {
            title: "지급 후 잔액",
            dataIndex: "balance_after",
            align: "right",
            render: (v: number) => v.toLocaleString(),
          },
          { title: "플랜", dataIndex: "plan", render: (v: string) => v.toUpperCase() },
        ]}
      />
      {grants.hasNextPage && (
        <Button
          block
          loading={grants.isFetchingNextPage}
          onClick={() => grants.fetchNextPage()}
        >
          더 보기
        </Button>
      )}
    </Space>
  );
}
