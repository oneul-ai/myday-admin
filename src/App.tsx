import { BrowserRouter, Route, Routes } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfigProvider } from "antd";
import { AuthProvider } from "./auth/AuthContext";
import { AuthGuard } from "./auth/AuthGuard";
import { SuperAdminRoute } from "./auth/SuperAdminRoute";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import UsersPage from "./pages/UsersPage";
import UserDetailPage from "./pages/UserDetailPage";
import UserAuthMigrationPage from "./pages/UserAuthMigrationPage";
import AppStoreTransactionsPage from "./pages/AppStoreTransactionsPage";
import GooglePlayPurchasesPage from "./pages/GooglePlayPurchasesPage";
import RestPreferenceOptionsPage from "./pages/RestPreferenceOptionsPage";
import HabitPresetsPage from "./pages/HabitPresetsPage";
import FeedbacksPage from "./pages/FeedbacksPage";
import HourlyMetricsPage from "./pages/HourlyMetricsPage";
import AdminsPage from "./pages/AdminsPage";
import AdSettingsPage from "./pages/AdSettingsPage";
import FlowMessageSettingsPage from "./pages/FlowMessageSettingsPage";
import AppLinksPage from "./pages/AppLinksPage";
import AppVersionPolicyPage from "./pages/AppVersionPolicyPage";
import RemoteConfigPage from "./pages/RemoteConfigPage";
import MarketingInAppListPage from "./pages/marketingInApp/MarketingInAppListPage";
import MarketingInAppEditorPage from "./pages/marketingInApp/MarketingInAppEditorPage";
import PaywallCampaignListPage from "./pages/paywall/PaywallCampaignListPage";
import PaywallCampaignEditorPage from "./pages/paywall/PaywallCampaignEditorPage";
import DaliTaskRecommendPage from "./pages/DaliTaskRecommendPage";
import DaliGreetingRecommendPage from "./pages/DaliGreetingRecommendPage";
import DaliQuoteRecommendPage from "./pages/DaliQuoteRecommendPage";
import DaliFortuneTestPage from "./pages/DaliFortuneTestPage";
import TaskRecommendationsPage from "./pages/TaskRecommendationsPage";
import I18nSyncPage from "./pages/i18n/SyncPage";
import BlogPostsPage from "./pages/blog/BlogPostsPage";
import BlogPostEditorPage from "./pages/blog/BlogPostEditorPage";
import EmailCampaignsPage from "./pages/emailCampaigns/EmailCampaignsPage";
import EmailCampaignEditorPage from "./pages/emailCampaigns/EmailCampaignEditorPage";
import PushCampaignsPage from "./pages/pushCampaigns/PushCampaignsPage";
import PushCampaignEditorPage from "./pages/pushCampaigns/PushCampaignEditorPage";
import RewardsPage from "./pages/rewards/RewardsPage";
import I18nKeysPage from "./pages/i18n/KeysPage";
import I18nPublishPage from "./pages/i18n/PublishPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
console.log("[App] googleClientId:", googleClientId);

export default function App() {
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <QueryClientProvider client={queryClient}>
        <ConfigProvider theme={{ token: { colorPrimary: "#1677ff" } }}>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  element={
                    <AuthGuard>
                      <Layout />
                    </AuthGuard>
                  }
                >
                  <Route path="/" element={<DashboardPage />} />
                  <Route
                    path="/users"
                    element={
                      <SuperAdminRoute>
                        <UsersPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/users/:uid"
                    element={
                      <SuperAdminRoute>
                        <UserDetailPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/user-auth-migration"
                    element={
                      <SuperAdminRoute>
                        <UserAuthMigrationPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/app-store"
                    element={
                      <SuperAdminRoute>
                        <AppStoreTransactionsPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/google-play"
                    element={
                      <SuperAdminRoute>
                        <GooglePlayPurchasesPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route path="/habit-presets" element={<HabitPresetsPage />} />
                  <Route
                    path="/rest-preference-options"
                    element={<RestPreferenceOptionsPage />}
                  />
                  <Route path="/feedbacks" element={<FeedbacksPage />} />
                  <Route path="/ad-settings" element={<AdSettingsPage />} />
                  <Route
                    path="/flow-message-settings"
                    element={<FlowMessageSettingsPage />}
                  />
                  <Route
                    path="/marketing-in-app"
                    element={<MarketingInAppListPage />}
                  />
                  <Route
                    path="/marketing-in-app/new"
                    element={<MarketingInAppEditorPage />}
                  />
                  <Route
                    path="/marketing-in-app/:campaignId"
                    element={<MarketingInAppEditorPage />}
                  />
                  <Route path="/paywall" element={<PaywallCampaignListPage />} />
                  <Route path="/paywall/new" element={<PaywallCampaignEditorPage />} />
                  <Route
                    path="/paywall/:campaignId"
                    element={<PaywallCampaignEditorPage />}
                  />
                  <Route path="/app-links" element={<AppLinksPage />} />
                  <Route path="/app-version" element={<AppVersionPolicyPage />} />
                  <Route path="/remote-config" element={<RemoteConfigPage />} />
                  <Route
                    path="/email-campaigns"
                    element={
                      <SuperAdminRoute>
                        <EmailCampaignsPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/email-campaigns/new"
                    element={
                      <SuperAdminRoute>
                        <EmailCampaignEditorPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/email-campaigns/:id"
                    element={
                      <SuperAdminRoute>
                        <EmailCampaignEditorPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/push-campaigns"
                    element={
                      <SuperAdminRoute>
                        <PushCampaignsPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/push-campaigns/new"
                    element={
                      <SuperAdminRoute>
                        <PushCampaignEditorPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/push-campaigns/:id"
                    element={
                      <SuperAdminRoute>
                        <PushCampaignEditorPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route
                    path="/rewards"
                    element={
                      <SuperAdminRoute>
                        <RewardsPage />
                      </SuperAdminRoute>
                    }
                  />
                  <Route path="/blog-posts" element={<BlogPostsPage />} />
                  <Route path="/blog-posts/new" element={<BlogPostEditorPage />} />
                  <Route path="/blog-posts/:id" element={<BlogPostEditorPage />} />
                  <Route path="/metrics/hourly" element={<HourlyMetricsPage />} />
                  <Route path="/admins" element={<AdminsPage />} />
                  <Route path="/i18n/keys" element={<I18nKeysPage />} />
                  <Route path="/i18n/publish" element={<I18nPublishPage />} />
                  <Route path="/i18n/sync" element={<I18nSyncPage />} />
                  <Route path="/dali/task-recommend" element={<DaliTaskRecommendPage />} />
                  <Route
                    path="/dali/greeting-recommend"
                    element={<DaliGreetingRecommendPage />}
                  />
                  <Route
                    path="/dali/quote-recommend"
                    element={<DaliQuoteRecommendPage />}
                  />
                  <Route
                    path="/dali/task-recommendations"
                    element={<TaskRecommendationsPage />}
                  />
                  <Route
                    path="/dali/fortune-test"
                    element={<DaliFortuneTestPage />}
                  />
                </Route>
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ConfigProvider>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}
