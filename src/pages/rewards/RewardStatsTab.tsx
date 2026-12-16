import { useState } from "react";
import { Alert, Card, Col, Radio, Row, Space, Statistic, Table } from "antd";
import { useQuery } from "@tanstack/react-query";
import { getRewardStats } from "../../api/rewards";
import { DIMENSIONS, errorText, reasonLabel } from "./shared";

export default function RewardStatsTab() {
  const [days, setDays] = useState(30);
  const { data, isLoading, error } = useQuery({
    queryKey: ["reward-stats", days],
    queryFn: () => getRewardStats(days),
  });

  if (error) return <Alert type="error" title={errorText(error, "현황을 불러오지 못했습니다")} />;

  const totalDays = (data?.scores ?? []).reduce((sum, r) => sum + r.days, 0);
  const totals: [string, number | undefined][] = [
    ["리워드 지갑 수", data?.wallets],
    ["보유 별 합계", data?.star_balance_total],
  ];

  return (
    <Space orientation="vertical" size="large" style={{ width: "100%" }}>
      <Row gutter={[16, 16]}>
        {totals.map(([title, value]) => (
          <Col key={title} xs={12} md={8} xl={4}>
            <Card>
              <Statistic title={title} value={value ?? 0} loading={isLoading} />
            </Card>
          </Col>
        ))}
      </Row>
      <Radio.Group
        value={days}
        onChange={(e) => setDays(e.target.value)}
        optionType="button"
        options={[7, 30, 90].map((d) => ({ value: d, label: `최근 ${d}일` }))}
      />
      <Card title="게이지 분포" extra="유저의 하루 하나를 한 건으로 셉니다">
        <Table
          rowKey="score_from"
          size="small"
          loading={isLoading}
          dataSource={data?.scores ?? []}
          pagination={false}
          columns={[
            {
              title: "게이지",
              dataIndex: "score_from",
              render: (v: number) => (v === 90 ? "90~100" : `${v}~${v + 9}`),
            },
            { title: "날짜 수", dataIndex: "days", align: "right", render: count },
            {
              title: "비율",
              dataIndex: "days",
              key: "ratio",
              align: "right",
              render: (v: number) => percent(v, totalDays),
            },
            ...DIMENSIONS.map(({ key, label }) => ({
              title: `${label} 평균`,
              dataIndex: key,
              align: "right" as const,
            })),
          ]}
        />
      </Card>
      <Card title="일별" extra="날짜는 유저 현지 기준">
        <Table
          rowKey="date"
          size="small"
          scroll={{ x: "max-content" }}
          loading={isLoading}
          dataSource={[...(data?.daily ?? [])].sort((a, b) => b.date.localeCompare(a.date))}
          pagination={{ pageSize: 15, showSizeChanger: false }}
          columns={[
            { title: "날짜", dataIndex: "date" },
            { title: "활동 유저", dataIndex: "active_users", align: "right", render: count },
            { title: "평균 게이지", dataIndex: "avg_score", align: "right" },
            {
              title: "최고 도달",
              align: "right",
              render: (_, r) => `${count(r.full_users)} (${percent(r.full_users, r.active_users)})`,
            },
            { title: "체크아웃 정산", dataIndex: "check_out_users", align: "right", render: count },
            { title: "미체크아웃 정산", dataIndex: "missed_users", align: "right", render: count },
            { title: "지급한 별", dataIndex: "star", align: "right", render: count },
          ]}
        />
      </Card>
      <Card title="사유별 별">
        <Table
          rowKey="reason"
          size="small"
          loading={isLoading}
          dataSource={data?.by_reason ?? []}
          pagination={false}
          columns={[
            { title: "사유", dataIndex: "reason", render: reasonLabel },
            { title: "건수", dataIndex: "count", align: "right", render: count },
            { title: "별", dataIndex: "amount", align: "right", render: count },
          ]}
        />
      </Card>
    </Space>
  );
}

function count(value: number) {
  return value.toLocaleString();
}

function percent(part: number, whole: number) {
  return whole ? `${((100 * part) / whole).toFixed(1)}%` : "-";
}
