import { useState, type ReactNode } from 'react';
import {
  Bell,
  Check,
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageSearch,
  Search,
  Shield,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { markNotificationRead } from '../lib/firestoreService';
import type { AppNotification, AppRoute } from '../types/campusfind';

interface WorkspaceLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  notifications: AppNotification[];
  breadcrumb: string;
  children: ReactNode;
}

export function WorkspaceLayout({
  currentRoute,
  onNavigate,
  notifications,
  breadcrumb,
  children,
}: WorkspaceLayoutProps) {
  const { user, profile, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const studentNav: Array<{ route: AppRoute; label: string; icon: typeof LayoutDashboard }> = [
    { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { route: 'report-lost', label: 'Report Lost Item', icon: FilePlus2 },
    { route: 'report-found', label: 'Report Found Item', icon: PackageSearch },
    { route: 'browse', label: 'Browse Items', icon: Search },
    { route: 'matches', label: 'AI Match Results', icon: Sparkles },
    { route: 'claims', label: 'Ownership Claims', icon: ClipboardCheck },
  ];

  const adminNav: Array<{ route: AppRoute; label: string; icon: typeof Shield }> = [
    { route: 'admin-dashboard', label: 'Admin Dashboard', icon: Shield },
    { route: 'admin-claims', label: 'Claim Management', icon: UserCheck },
  ];

  const handleNavClick = (route: AppRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const handleNotificationClick = async (notif: AppNotification) => {
    if (!notif.read) {
      await markNotificationRead(notif.id).catch(() => undefined);
    }
    setNotifOpen(false);
    if (notif.type === 'match_found') {
      onNavigate('matches');
    } else if (notif.type === 'claim_submitted' && isAdmin) {
      onNavigate('admin-claims');
    } else {
      onNavigate('claims');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-slate-900 text-slate-100 shrink-0 border-r border-slate-800">
        <div className="px-6 py-5 border-b border-slate-800">
          <button
            type="button"
            onClick={() => handleNavClick('landing')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
          >
            CampusFind AI
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          <div>
            <p className="px-3 text-xs font-medium text-slate-400 mb-2">Student Workspace</p>
            <ul className="space-y-1">
              {studentNav.map((item) => {
                const Icon = item.icon;
                const active = currentRoute === item.route;
                return (
                  <li key={item.route}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.route)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-900 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {isAdmin && (
            <div>
              <p className="px-3 text-xs font-medium text-slate-400 mb-2">Administration</p>
              <ul className="space-y-1">
                {adminNav.map((item) => {
                  const Icon = item.icon;
                  const active = currentRoute === item.route;
                  return (
                    <li key={item.route}>
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.route)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-blue-900 text-white'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            type="button"
            onClick={() => handleNavClick('auth')}
            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800 transition-colors mb-2"
          >
            <p className="text-sm font-medium text-white truncate">
              {profile?.displayName || user?.displayName || 'Student'}
            </p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-slate-900 text-slate-100 flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <span className="text-base font-bold text-white">CampusFind AI</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
              <ul className="space-y-1">
                {studentNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.route}>
                      <button
                        type="button"
                        onClick={() => handleNavClick(item.route)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                          currentRoute === item.route
                            ? 'bg-blue-900 text-white'
                            : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
                {isAdmin &&
                  adminNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.route}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.route)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                            currentRoute === item.route
                              ? 'bg-blue-900 text-white'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-medium text-slate-600 truncate">
              <span className="text-slate-400">CampusFind AI / </span>
              <span className="text-slate-900 font-semibold">{breadcrumb}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-blue-900"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-900 text-white text-[11px] font-mono font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('report-lost')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Report Lost
            </button>

            {notifOpen && (
              <div
                role="region"
                aria-label="Notifications"
                className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">Notifications</span>
                  <span className="text-xs text-slate-500 tabular-nums">{unreadCount} unread</span>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-500">
                      No notifications yet. Match alerts and claim updates will appear here.
                    </p>
                  ) : (
                    notifications.slice(0, 12).map((n) => (
                      <div
                        key={n.id}
                        className={`p-3.5 transition-colors ${n.read ? 'bg-white' : 'bg-blue-50/40'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => void handleNotificationClick(n)}
                            className="text-left flex-1 min-w-0"
                          >
                            <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                          </button>
                          {!n.read && (
                            <button
                              type="button"
                              aria-label="Mark notification read"
                              onClick={() => void markNotificationRead(n.id)}
                              className="p-1 text-blue-900 hover:bg-blue-100 rounded"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
