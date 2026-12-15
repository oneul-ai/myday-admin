import { useState } from "react";
import { Alert, Card, Col, Radio, Row, Space, Statistic, Table } from "antd";
import { useQuery } from "@tanstack/react-query";
import { getRewardStats } from "../../api/rewards";
import { currencyLabel, errorText, reasonLabel } from "./shared";

export default function RewardStatsTab() {
  const [days, setDays] = useState(30);
  const { data, isLoading, error } = useQuery({
    queryKey: ["reward-stats", days],
    queryFn: () => getRewardStats(days),
  });

  if (error) return <Alert type="error" title={errorText(error, "현황을 불러오지 못했습니다")} />;

  const totals: [string, number | undefined][] = [
    ["리워드 지갑 수", data?.wallets],
    ["보유 이슬 합계", data?.dew_balance_total],
    ["보유 별 합계", data?.star_balance_total],
    ["회고 평가 대기", data?.reviews.pending],
    ["회고 평가 실패", data?.reviews.failed],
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
      <Card title="일별 발행" extra="날짜는 유저 현지 기준">
        <Table
          rowKey="date"
          size="small"
          loading={isLoading}
          dataSource={[...(data?.daily ?? [])].sort((a, b) => b.date.localeCompare(a.date))}
          pagination={{ pageSize: 15, showSizeChanger: false }}
          columns={[
            { title: "날짜", dataIndex: "date" },
            { title: "적립 유저", dataIndex: "active_users", align: "right", render: count },
            { title: "이슬 적립", dataIndex: "dew_earned", align: "right", render: count },
            { title: "별 지급", dataIndex: "star_earned", align: "right", render: count },
            { title: "별 전환", dataIndex: "star_converted", align: "right", render: count },
            {
              title: "별 발행 합계",
              align: "right",
              render: (_, r) => count(r.star_earned + r.star_converted),
            },
          ]}
        />
      </Card>
      <Card title="사유별">
        <Table
          rowKey={(r) => `${r.currency}:${r.reason}`}
          size="small"
          loading={isLoading}
          dataSource={data?.by_reason ?? []}
          pagination={false}
          columns={[
            { title: "재화", dataIndex: "currency", render: currencyLabel },
            { title: "사유", dataIndex: "reason", render: reasonLabel },
            { title: "건수", dataIndex: "count", align: "right", render: count },
            { title: "증감 합계", dataIndex: "amount", align: "right", render: count },
          ]}
        />
      </Card>
    </Space>
  );
}

function count(value: number) {
  return value.toLocaleString();
}
