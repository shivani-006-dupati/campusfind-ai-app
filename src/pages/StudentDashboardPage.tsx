import { useState } from 'react';
import {
  ArrowRight,
  Bell,
  ClipboardCheck,
  Database,
  FilePlus2,
  PackageSearch,
  Sparkles,
} from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import { ItemStatusLabel } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { loadSampleCampusReports } from '../lib/firestoreService';
import type {
  AppNotification,
  AppRoute,
  ItemReport,
  MatchResult,
  OwnershipClaim,
} from '../types/campusfind';

interface StudentDashboardPageProps {
  items: ItemReport[];
  matches: MatchResult[];
  claims: OwnershipClaim[];
  notifications: AppNotification[];
  loading: boolean;
  onNavigate: (route: AppRoute, itemId?: string) => void;
}

export function StudentDashboardPage({
  items,
  matches,
  claims,
  notifications,
  loading,
  onNavigate,
}: StudentDashboardPageProps) {
  const { user, profile } = useAuth();
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const lostCount = items.filter((i) => i.reportType === 'lost').length;
  const foundCount = items.filter((i) => i.reportType === 'found').length;
  const returnedCount = items.filter((i) => i.status === 'returned').length;
  const pendingClaimsCount = claims.filter((c) => c.status === 'pending').length;
  const activeMatchesCount = matches.filter((m) => m.status !== 'dismissed').length;

  const hasSampleData = items.some((i) => i.isSample);
  const recentReports = items.slice(0, 6);

  const handleLoadSamples = async () => {
    if (!user) return;
    setSeeding(true);
    setSeedMessage(null);
    try {
      const count = await loadSampleCampusReports(
        user.uid,
        profile?.displayName || user.displayName || 'Demo Student',
        user.email || '',
      );
      setSeedMessage(
        count > 0
          ? `Loaded ${count} clearly labelled sample demonstration reports. You can now test AI Matching.`
          : 'Sample demonstration reports are already loaded.',
      );
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Unable to load sample reports.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Welcome back, {profile?.displayName || user?.displayName || 'Student'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track campus lost and found activity, review AI match suggestions, and monitor ownership claims.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-900 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            Report Lost Item
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <PackageSearch className="w-4 h-4" aria-hidden="true" />
            Report Found Item
          </button>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            AI Match Center
          </button>
        </div>
      </div>

      {/* Live Firestore KPI Strip */}
      <section aria-label="Campus recovery metrics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Lost Items</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : lostCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Found Items</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : foundCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Successful Recoveries</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {loading ? '—' : returnedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Your Pending Claims</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {loading ? '—' : pendingClaimsCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-slate-500">AI-Generated Matches</p>
          <p className="mt-2 font-mono text-2xl font-bold text-blue-900 tabular-nums">
            {loading ? '—' : activeMatchesCount}
          </p>
        </div>
      </section>

      {/* Optional Sample Demonstration Loader */}
      {!hasSampleData && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Demonstration Data: Try AI Matching with Sample Campus Reports
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Load 5 clearly labelled sample lost and found reports (including semantic earbud descriptions) to evaluate Gemini AI matching right away.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleLoadSamples()}
            className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {seeding ? 'Loading Samples...' : 'Load Sample Reports'}
          </button>
        </div>
      )}

      {seedMessage && (
        <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
          {seedMessage}
        </div>
      )}

      {/* Two-Column Content: Recent Reports & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Reports */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Campus Reports</h2>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline"
            >
              Browse All
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="bg-white border border-slate-200 rounded-xl p-4 h-48 animate-pulse" />
              ))}
            </div>
          ) : recentReports.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">No campus reports yet</p>
              <p className="text-xs text-slate-600 mt-1 mb-5">
                Submit a lost or found item report, or load sample demonstration reports above.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('report-lost')}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-slate-900 transition-colors"
              >
                File First Report
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentReports.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <ItemImage
                    src={item.photoUrl}
                    alt={`${item.reportType} item: ${item.itemName}`}
                    label={item.itemName}
                    className="w-full h-40"
                  />
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-semibold text-slate-700 uppercase tracking-wide">
                        {item.reportType === 'lost' ? 'Lost' : 'Found'}
                        {item.isSample ? ' · Sample' : ''}
                      </span>
                      <ItemStatusLabel status={item.status} />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 line-clamp-1">
                      {item.itemName}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {item.category} · {item.colour} · {item.location}
                    </p>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                    <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-slate-100">
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {item.dateOccurred}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('matches', item.id)}
                        className="text-xs font-semibold text-blue-900 hover:underline"
                      >
                        Check AI Matches
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Recent Activities & Notifications */}
        <section className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Activities</h2>
            <button
              type="button"
              onClick={() => onNavigate('claims')}
              className="text-xs font-semibold text-blue-900 hover:underline"
            >
              My Claims
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {notifications.length === 0 && claims.length === 0 ? (
              <div className="p-6 text-center">
                <Bell className="w-6 h-6 text-slate-400 mx-auto mb-2" aria-hidden="true" />
                <p className="text-xs text-slate-600">
                  Your match alerts, claim status updates, and return confirmations will appear here.
                </p>
              </div>
            ) : (
              <>
                {notifications.slice(0, 5).map((notif) => (
                  <div key={notif.id} className="p-4">
                    <p className="text-xs font-semibold text-slate-900">{notif.title}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.message}</p>
                  </div>
                ))}
                {claims.slice(0, 3).map((claim) => (
                  <div key={claim.id} className="p-4 flex items-start gap-2.5">
                    <ClipboardCheck className="w-4 h-4 text-blue-900 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        Claim Status: {claim.status.toUpperCase()}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                        {claim.proofDescription}
                      </p>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
