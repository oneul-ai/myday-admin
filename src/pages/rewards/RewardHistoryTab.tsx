import { Alert, Button, Space, Table } from "antd";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getRewardGrants, type RewardGrant } from "../../api/rewards";
import { errorText, formatTime, reasonLabel } from "./shared";

/** 전체 유저의 별 지급 내역 (최신순). */
export default function RewardHistoryTab() {
  const grants = useInfiniteQuery({
    queryKey: ["reward-grants"],
    queryFn: ({ pageParam }) => getRewardGrants({ cursor: pageParam, limit: 50 }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });

  return (
    <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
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
          { title: "지급사유", dataIndex: "reason", render: reasonLabel },
          {
            title: "별",
            dataIndex: "amount",
            align: "right",
            render: (v: number) => v.toLocaleString(),
          },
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
