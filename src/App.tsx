import {
  Component,
  Suspense,
  lazy,
  useEffect,
  type ErrorInfo,
  type ReactNode,
} from "react";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { Toaster } from "sonner";
import { AlertTriangle, RefreshCw, Scale } from "lucide-react";

import { SiteConfigProvider } from "@/contexts/SiteConfigContext";
import { AdminAuthProvider } from "@/contexts/AdminAuthContext";
import { PwaInstallProvider } from "@/contexts/PwaInstallContext";

import { PublicLayout } from "@/pages/PublicLayout";
import { HomePage } from "@/pages/HomePage";
import { AboutPage } from "@/pages/AboutPage";
import { ServicesPage } from "@/pages/ServicesPage";
import { VideosPage } from "@/pages/VideosPage";
import { CooperativeSocietiesPage } from "@/pages/CooperativeSocietiesPage";
import { TrackCasePage } from "@/pages/TrackCasePage";
import { GalleryPage } from "@/pages/GalleryPage";
import { ContactPage } from "@/pages/ContactPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

// Lazy-loaded Counsel Portal & DevOps Editor routes so public visitors
// never download Admin CMS, Recharts, or jsPDF bundles.
const DownloadsPage = lazy(() =>
  import("@/pages/DownloadsPage").then((m) => ({ default: m.DownloadsPage }))
);
const DigitalChamberPage = lazy(() =>
  import("@/pages/DigitalChamberPage").then((m) => ({
    default: m.DigitalChamberPage,
  }))
);
const MemberLoginPage = lazy(() =>
  import("@/pages/MemberLoginPage").then((m) => ({ default: m.MemberLoginPage }))
);
const ForgotPasswordPage = lazy(() =>
  import("@/pages/ForgotPasswordPage").then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import("@/pages/ResetPasswordPage").then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const AdminLoginPage = lazy(() =>
  import("@/pages/admin/AdminLoginPage").then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminProtectedLayout = lazy(() =>
  import("@/pages/admin/AdminProtectedLayout").then((m) => ({
    default: m.AdminProtectedLayout,
  }))
);
const AdminOverviewPage = lazy(() =>
  import("@/pages/admin/AdminOverviewPage").then((m) => ({
    default: m.AdminOverviewPage,
  }))
);
const AdminRlaCasesPage = lazy(() =>
  import("@/pages/admin/AdminRlaCasesPage").then((m) => ({
    default: m.AdminRlaCasesPage,
  }))
);
const AdminTrackerPage = lazy(() =>
  import("@/pages/admin/AdminTrackerPage").then((m) => ({
    default: m.AdminTrackerPage,
  }))
);
const AdminInquiriesPage = lazy(() =>
  import("@/pages/admin/AdminInquiriesPage").then((m) => ({
    default: m.AdminInquiriesPage,
  }))
);
const AdminVideosPage = lazy(() =>
  import("@/pages/admin/AdminVideosPage").then((m) => ({
    default: m.AdminVideosPage,
  }))
);
const AdminDownloadsPage = lazy(() =>
  import("@/pages/admin/AdminDownloadsPage").then((m) => ({
    default: m.AdminDownloadsPage,
  }))
);
const AdminGalleryPage = lazy(() =>
  import("@/pages/admin/AdminGalleryPage").then((m) => ({
    default: m.AdminGalleryPage,
  }))
);
const AdminSocietiesPage = lazy(() =>
  import("@/pages/admin/AdminSocietiesPage").then((m) => ({
    default: m.AdminSocietiesPage,
  }))
);
const AdminDeletedCasesPage = lazy(() =>
  import("@/pages/admin/AdminDeletedCasesPage").then((m) => ({
    default: m.AdminDeletedCasesPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import("@/pages/admin/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory text-midnight">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-sm border border-champagne/60 bg-midnight text-champagne">
        <Scale className="h-5 w-5 animate-pulse" />
      </div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mutedslate">
        Loading Portal...
      </p>
    </div>
  );
}

class AppErrorBoundary extends Component<
  { children: ReactNode; resetKey?: string },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; resetKey?: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override componentDidUpdate(prevProps: { resetKey?: string }) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Application Error Boundary]", error.message, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 py-24 text-center text-midnight">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-sm border border-red-900/20 bg-red-50 text-red-900">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <p className="editorial-kicker mb-3">Service Interruption</p>
          <h1 className="font-serif text-3xl font-medium text-midnight sm:text-4xl">
            An Unexpected Error Occurred
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-mutedslate">
            We encountered an interruption while rendering this page. Please
            retry or return to the Rehmat Law Associates homepage.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
              className="btn-navy"
            >
              <RefreshCw className="h-4 w-4 text-champagne" />
              Retry Page
            </button>
            <Link
              to="/"
              onClick={() => this.setState({ hasError: false })}
              className="btn-outline-navy"
            >
              Return Home
            </Link>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const scrollToTarget = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return true;
        }
        return false;
      };

      if (!scrollToTarget()) {
        const timer = window.setTimeout(scrollToTarget, 120);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);

  return null;
}

function RouteAwareErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <AppErrorBoundary resetKey={pathname}>{children}</AppErrorBoundary>;
}

export function App() {
  return (
    <BrowserRouter>
      <RouteAwareErrorBoundary>
        <PwaInstallProvider>
          <SiteConfigProvider>
            <AdminAuthProvider>
            <ScrollManager />
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                {/* Public Website Routes */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/ai-chamber" element={<DigitalChamberPage />} />
                  <Route path="/videos" element={<VideosPage />} />
                  <Route
                    path="/cooperative-societies"
                    element={<CooperativeSocietiesPage />}
                  />
                  <Route path="/track-case" element={<TrackCasePage />} />
                  <Route path="/downloads" element={<DownloadsPage />} />
                  <Route path="/gallery" element={<GalleryPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                </Route>

                {/* DevOps Live Website Editor Sign-In */}
                <Route path="/member/login" element={<MemberLoginPage />} />

                {/* Password Recovery Routes (Counsel Portal & DevOps Editor) */}
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                {/* Counsel Portal / Admin CMS Sign-In */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Protected Counsel Portal / Admin CMS Dashboard */}
                <Route path="/admin" element={<AdminProtectedLayout />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="rla-cases" element={<AdminRlaCasesPage />} />
                  <Route path="tracker" element={<AdminTrackerPage />} />
                  <Route path="inquiries" element={<AdminInquiriesPage />} />
                  <Route path="downloads" element={<AdminDownloadsPage />} />
                  <Route path="videos" element={<AdminVideosPage />} />
                  <Route path="gallery" element={<AdminGalleryPage />} />
                  <Route
                    path="cooperative-societies"
                    element={<AdminSocietiesPage />}
                  />
                  <Route
                    path="deleted-cases"
                    element={<AdminDeletedCasesPage />}
                  />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

                {/* Fallback 404 */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>

            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                className: "font-sans text-sm",
              }}
            />
            </AdminAuthProvider>
          </SiteConfigProvider>
        </PwaInstallProvider>
      </RouteAwareErrorBoundary>
    </BrowserRouter>
  );
}
export default App;
