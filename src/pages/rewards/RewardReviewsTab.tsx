import { useState } from "react";
import { Alert, Button, Card, Radio, Table, Typography } from "antd";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  getRewardReviews,
  type RewardReview,
  type RewardReviewStatus,
} from "../../api/rewards";
import { errorText, formatTime } from "./shared";

export default function RewardReviewsTab() {
  const [status, setStatus] = useState<RewardReviewStatus>("failed");
  const reviews = useInfiniteQuery({
    queryKey: ["reward-reviews", status],
    queryFn: ({ pageParam }) => getRewardReviews({ status, cursor: pageParam, limit: 50 }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });

  return (
    <Card
      title="체크아웃 회고 평가"
      extra={
        <Radio.Group
          size="small"
          optionType="button"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { value: "failed", label: "실패" },
            { value: "done", label: "완료" },
          ]}
        />
      }
    >
      <Typography.Paragraph type="secondary">
        실패는 평가 결과 없이 체크아웃을 끝내 기본 별만 지급한 건입니다. 회고 원문은 개인정보라 보여 주지 않습니다.
      </Typography.Paragraph>
      {reviews.error && (
        <Alert type="error" title={errorText(reviews.error, "목록을 불러오지 못했습니다")} />
      )}
      <Table<RewardReview>
        rowKey="id"
        size="small"
        scroll={{ x: "max-content" }}
        loading={reviews.isLoading}
        dataSource={reviews.data?.pages.flatMap((p) => p.items) ?? []}
        pagination={false}
        columns={[
          { title: "생성", dataIndex: "created_at", render: formatTime },
          {
            title: "유저",
            dataIndex: "user_uid",
            render: (uid: string) => (
              <Link to={`/rewards?tab=user&uid=${encodeURIComponent(uid)}`}>{uid}</Link>
            ),
          },
          { title: "시도", dataIndex: "attempts", align: "right" },
          { title: "점수", dataIndex: "score", align: "right", render: (v: number | null) => v ?? "-" },
          {
            title: "추가 별",
            dataIndex: "bonus_star",
            align: "right",
            render: (v: number | null) => v ?? "-",
          },
          { title: "평가", dataIndex: "reviewed_at", render: formatTime },
        ]}
      />
      {reviews.hasNextPage && (
        <Button
          block
          style={{ marginTop: 12 }}
          loading={reviews.isFetchingNextPage}
          onClick={() => reviews.fetchNextPage()}
        >
          더 보기
        </Button>
      )}
    </Card>
  );
}
