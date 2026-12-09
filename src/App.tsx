import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  subscribeToItems,
  subscribeToMatches,
  subscribeToNotifications,
  subscribeToUserClaims,
} from './lib/firestoreService';
import { AdminClaimsPage } from './pages/AdminClaimsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AiMatchesPage } from './pages/AiMatchesPage';
import { AuthPage } from './pages/AuthPage';
import { BrowseItemsPage } from './pages/BrowseItemsPage';
import { ClaimsPage } from './pages/ClaimsPage';
import { LandingPage } from './pages/LandingPage';
import { ReportItemPage } from './pages/ReportItemPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import type {
  AppNotification,
  AppRoute,
  ItemReport,
  MatchResult,
  OwnershipClaim,
} from './types/campusfind';

const VALID_ROUTES: Set<AppRoute> = new Set([
  'landing',
  'auth',
  'dashboard',
  'report-lost',
  'report-found',
  'browse',
  'matches',
  'claims',
  'admin-dashboard',
  'admin-claims',
]);

function readInitialRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '') as AppRoute;
  return VALID_ROUTES.has(hash) ? hash : 'landing';
}

const ROUTE_BREADCRUMBS: Record<AppRoute, string> = {
  landing: 'Home',
  auth: 'Sign In & Registration',
  dashboard: 'Student Dashboard',
  'report-lost': 'Report Lost Item',
  'report-found': 'Report Found Item',
  browse: 'Browse Reports',
  matches: 'AI Match Results',
  claims: 'Ownership Claims',
  'admin-dashboard': 'Administrator Dashboard',
  'admin-claims': 'Claim Management',
};

function CampusFindShell() {
  const { user, isAdmin, authReady } = useAuth();
  const [route, setRoute] = useState<AppRoute>(readInitialRoute);
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>(undefined);

  const [items, setItems] = useState<ItemReport[]>([]);
  const [claims, setClaims] = useState<OwnershipClaim[]>([]);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (nextRoute: AppRoute, itemId?: string) => {
    setSelectedItemId(itemId);
    setRoute(nextRoute);
    window.location.hash = nextRoute === 'landing' ? '' : nextRoute;
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  useEffect(() => {
    if (!authReady || !user) {
      setItems([]);
      setClaims([]);
      setMatches([]);
      setNotifications([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const unsubItems = subscribeToItems((data) => {
      setItems(data);
      setDataLoading(false);
    });
    const unsubClaims = subscribeToUserClaims(user.uid, isAdmin, setClaims);
    const unsubMatches = subscribeToMatches(user.uid, isAdmin, setMatches);
    const unsubNotifs = subscribeToNotifications(user.uid, setNotifications);

    return () => {
      unsubItems();
      unsubClaims();
      unsubMatches();
      unsubNotifs();
    };
  }, [authReady, user, isAdmin]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-base font-bold text-slate-900">CampusFind AI</p>
          <p className="text-xs text-slate-500">Verifying campus session...</p>
        </div>
      </div>
    );
  }

  if (route === 'landing') {
    return <LandingPage onNavigate={navigate} />;
  }

  if (route === 'auth' || !user) {
    return <AuthPage onNavigate={navigate} />;
  }

  const renderWorkspacePage = () => {
    if ((route === 'admin-dashboard' || route === 'admin-claims') && !isAdmin) {
      return (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto">
          <h1 className="text-lg font-bold text-slate-900">Administrator Access Required</h1>
          <p className="text-xs text-slate-600 mt-2 mb-5">
            Your signed-in account ({user.email}) is registered with Student permissions. Contact your primary campus administrator to authorize staff access.
          </p>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg"
          >
            Return to Student Dashboard
          </button>
        </div>
      );
    }

    switch (route) {
      case 'dashboard':
        return (
          <StudentDashboardPage
            items={items}
            matches={matches}
            claims={claims}
            notifications={notifications}
            loading={dataLoading}
            onNavigate={navigate}
          />
        );
      case 'report-lost':
        return <ReportItemPage reportType="lost" onNavigate={navigate} />;
      case 'report-found':
        return <ReportItemPage reportType="found" onNavigate={navigate} />;
      case 'browse':
        return (
          <BrowseItemsPage
            items={items}
            loading={dataLoading}
            onNavigate={navigate}
          />
        );
      case 'matches':
        return (
          <AiMatchesPage
            items={items}
            matches={matches}
            preselectedItemId={selectedItemId}
            onNavigate={navigate}
          />
        );
      case 'claims':
        return (
          <ClaimsPage
            items={items}
            claims={claims}
            preselectedItemId={selectedItemId}
          />
        );
      case 'admin-dashboard':
        return (
          <AdminDashboardPage
            items={items}
            claims={claims}
            matches={matches}
            onNavigate={navigate}
          />
        );
      case 'admin-claims':
        return <AdminClaimsPage items={items} claims={claims} />;
      default:
        return null;
    }
  };

  return (
    <WorkspaceLayout
      currentRoute={route}
      onNavigate={navigate}
      notifications={notifications}
      breadcrumb={ROUTE_BREADCRUMBS[route]}
    >
      {renderWorkspacePage()}
    </WorkspaceLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CampusFindShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
