import { useState } from "react";
import { Alert, Button, Card, Radio, Table, Typography, message } from "antd";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  getRewardReviews,
  retryRewardReview,
  type RewardReview,
  type RewardReviewStatus,
} from "../../api/rewards";
import { errorText, formatTime } from "./shared";

export default function RewardReviewsTab() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RewardReviewStatus>("failed");
  const reviews = useInfiniteQuery({
    queryKey: ["reward-reviews", status],
    queryFn: ({ pageParam }) => getRewardReviews({ status, cursor: pageParam, limit: 50 }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });
  const retry = useMutation({
    mutationFn: retryRewardReview,
    onSuccess: () => message.success("대기로 되돌렸습니다. 다음 재시도 때 다시 평가합니다"),
    onError: (err) => message.error(errorText(err, "재시도 실패")),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["reward-reviews"] }),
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
            { value: "pending", label: "대기" },
            { value: "done", label: "완료" },
          ]}
        />
      }
    >
      <Typography.Paragraph type="secondary">
        회고 원문은 개인정보라 보여 주지 않습니다. 기본 별은 평가와 무관하게 이미 지급됐습니다.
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
          ...(status === "failed"
            ? [
                {
                  title: "",
                  key: "retry",
                  render: (_: unknown, r: RewardReview) => (
                    <Button
                      size="small"
                      loading={retry.isPending && retry.variables === r.id}
                      onClick={() => retry.mutate(r.id)}
                    >
                      다시 평가
                    </Button>
                  ),
                },
              ]
            : []),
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
