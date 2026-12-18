import { Layout as AntLayout, Menu, Avatar, Dropdown, Tag, Select, theme } from "antd";
import {
  DashboardOutlined,
  UserOutlined,
  AppstoreOutlined,
  CoffeeOutlined,
  GlobalOutlined,
  SafetyOutlined,
  LogoutOutlined,
  ExperimentOutlined,
  MessageOutlined,
  NotificationOutlined,
  CommentOutlined,
  LineChartOutlined,
  ControlOutlined,
  ReadOutlined,
  GiftOutlined,
  LinkOutlined,
  MobileOutlined,
  MailOutlined,
  BellOutlined,
  SwapOutlined,
  CreditCardOutlined,
  PercentageOutlined,
  StarOutlined,
} from "@ant-design/icons";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { useMe } from "../auth/useMe";
import { getApiEnv, setApiEnv, type ApiEnv } from "../api/apiEnv";

const { Header, Sider, Content } = AntLayout;

const baseMenuItems = [
  { key: "/", icon: <DashboardOutlined />, label: "Dashboard" },
  { key: "/habit-presets", icon: <AppstoreOutlined />, label: "Habit Presets" },
  {
    key: "/rest-preference-options",
    icon: <CoffeeOutlined />,
    label: "Rest Preferences",
  },
  { key: "/feedbacks", icon: <MessageOutlined />, label: "Feedbacks" },
  { key: "/ad-settings", icon: <NotificationOutlined />, label: "광고 배너" },
  {
    key: "/flow-message-settings",
    icon: <CommentOutlined />,
    label: "체크인 메시지",
  },
  { key: "/marketing-in-app", icon: <GiftOutlined />, label: "인앱 메시지" },
  { key: "/paywall", icon: <PercentageOutlined />, label: "페이월 캠페인" },
  { key: "/app-links", icon: <LinkOutlined />, label: "앱 링크" },
  { key: "/app-version", icon: <MobileOutlined />, label: "앱 버전 정책" },
  { key: "/remote-config", icon: <ControlOutlined />, label: "Remote Config" },
  { key: "/blog-posts", icon: <ReadOutlined />, label: "블로그" },
  { key: "/metrics/hourly", icon: <LineChartOutlined />, label: "활동 다이제스트" },
  {
    key: "i18n",
    icon: <GlobalOutlined />,
    label: "i18n",
    children: [
      { key: "/i18n/keys", label: "Keys" },
      { key: "/i18n/publish", label: "Publish" },
      { key: "/i18n/sync", label: "Sync" },
    ],
  },
  {
    key: "dali",
    icon: <ExperimentOutlined />,
    label: "달이 테스트",
    children: [
      { key: "/dali/task-recommend", label: "체크인 Task 추천" },
      { key: "/dali/greeting-recommend", label: "체크인 인사말 추천" },
      { key: "/dali/quote-recommend", label: "오늘의 명언 추천" },
      { key: "/dali/task-recommendations", label: "온보딩 Task 추천" },
      { key: "/dali/fortune-test", label: "오늘의 운세" },
    ],
  },
];

const superAdminMenuItems = [
  { key: "/users", icon: <UserOutlined />, label: "Users" },
  { key: "/user-auth-migration", icon: <SwapOutlined />, label: "인증 이관" },
  { key: "/app-store", icon: <CreditCardOutlined />, label: "App Store 결제" },
  { key: "/google-play", icon: <CreditCardOutlined />, label: "Google Play 구독" },
  { key: "/email-campaigns", icon: <MailOutlined />, label: "이메일 캠페인" },
  { key: "/push-campaigns", icon: <BellOutlined />, label: "푸시 캠페인" },
  { key: "/rewards", icon: <StarOutlined />, label: "리워드" },
  { key: "/admins", icon: <SafetyOutlined />, label: "Admins" },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { data: me } = useMe();
  const { token: themeToken } = theme.useToken();

  const selectedKey =
    location.pathname.startsWith("/dali/") ||
    location.pathname.startsWith("/i18n/") ||
    location.pathname.startsWith("/metrics/")
      ? location.pathname
      : location.pathname === "/"
        ? "/"
        : `/${location.pathname.split("/")[1]}`;

  const openKeys: string[] = [];
  if (location.pathname.startsWith("/dali/")) openKeys.push("dali");
  if (location.pathname.startsWith("/i18n/")) openKeys.push("i18n");

  const menuItems =
    me?.role === "super_admin" ? [...baseMenuItems, ...superAdminMenuItems] : baseMenuItems;

  const handleApiEnvChange = (env: ApiEnv) => {
    setApiEnv(env);
    // Reload so all cached queries re-fetch against the selected API.
    window.location.reload();
  };

  return (
    <AntLayout style={{ minHeight: "100vh" }}>
      <Sider theme="light" breakpoint="lg" collapsedWidth={60}>
        <div
          style={{
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: 18,
            color: themeToken.colorPrimary,
          }}
        >
          MyDay Admin
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          defaultOpenKeys={openKeys}
          items={menuItems}
          onClick={({ key }) => {
            if (key.startsWith("/")) navigate(key);
          }}
        />
      </Sider>
      <AntLayout>
        <Header
          style={{
            background: themeToken.colorBgContainer,
            padding: "0 24px",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 16,
          }}
        >
          <Select
            value={getApiEnv()}
            onChange={handleApiEnvChange}
            style={{ width: 110 }}
            options={[
              { value: "dev", label: "DEV" },
              { value: "prod", label: "PROD" },
            ]}
          />
          <Dropdown
            menu={{
              items: [
                {
                  key: "logout",
                  icon: <LogoutOutlined />,
                  label: "Logout",
                  onClick: () => {
                    logout();
                    navigate("/login");
                  },
                },
              ],
            }}
            placement="bottomRight"
          >
            <div style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
              <Avatar src={user?.picture} icon={<UserOutlined />} />
              <span>{user?.name}</span>
              {me?.role === "super_admin" && <Tag color="red">super_admin</Tag>}
              {me?.role === "admin" && <Tag color="blue">admin</Tag>}
            </div>
          </Dropdown>
        </Header>
        <Content style={{ margin: 24 }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  );
}
