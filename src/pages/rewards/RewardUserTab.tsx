import { Empty, Input, Space } from "antd";
import { Link, useSearchParams } from "react-router-dom";
import UserReward from "./UserReward";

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
        <UserReward
          key={uid}
          uid={uid}
          walletExtra={<Link to={`/users/${encodeURIComponent(uid)}`}>유저 상세</Link>}
        />
      ) : (
        <Empty description="Users 메뉴에서 유저를 찾아 UID 를 넣으세요" />
      )}
    </Space>
  );
}
