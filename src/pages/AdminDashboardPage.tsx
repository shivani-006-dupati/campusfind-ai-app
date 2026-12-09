import { useMemo, useState, type FormEvent } from 'react';
import { Eye, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { ItemStatusLabel, MatchStatusLabel } from '../components/StatusIndicator';
import {
  deleteItemReport,
  getItemContactForAdminOrOwner,
  grantAdminAccess,
  updateItemStatus,
} from '../lib/firestoreService';
import {
  ITEM_CATEGORIES,
  type AppRoute,
  type ItemContact,
  type ItemReport,
  type ItemStatus,
  type MatchResult,
  type OwnershipClaim,
} from '../types/campusfind';

interface AdminDashboardPageProps {
  items: ItemReport[];
  claims: OwnershipClaim[];
  matches: MatchResult[];
  onNavigate: (route: AppRoute, itemId?: string) => void;
}

export function AdminDashboardPage({
  items,
  claims,
  matches,
  onNavigate,
}: AdminDashboardPageProps) {
  const [reportFilter, setReportFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [contactInspect, setContactInspect] = useState<{ itemId: string; contact: ItemContact | null } | null>(null);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);

  const stats = useMemo(() => {
    const lost = items.filter((i) => i.reportType === 'lost').length;
    const found = items.filter((i) => i.reportType === 'found').length;
    const returned = items.filter((i) => i.status === 'returned').length;
    const pendingClaims = claims.filter((c) => c.status === 'pending').length;
    const recoveryRate = items.length > 0 ? Math.round((returned / items.length) * 100) : 0;

    const byCategory = ITEM_CATEGORIES.map((cat) => ({
      category: cat,
      count: items.filter((i) => i.category === cat).length,
    }));

    return { lost, found, returned, pendingClaims, recoveryRate, byCategory };
  }, [items, claims]);

  const filteredReports = useMemo(
    () =>
      items.filter((item) =>
        reportFilter === 'all' ? true : item.reportType === reportFilter,
      ),
    [items, reportFilter],
  );

  const itemMap = useMemo(() => {
    const map = new Map<string, ItemReport>();
    items.forEach((i) => map.set(i.id, i));
    return map;
  }, [items]);

  const handleInspectContact = async (itemId: string) => {
    const contact = await getItemContactForAdminOrOwner(itemId);
    setContactInspect({ itemId, contact });
  };

  const handleGrantAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    if (!newAdminUid.trim() || !newAdminEmail.includes('@')) {
      setAdminMsg('Enter a valid Firebase UID and staff email address.');
      return;
    }
    try {
      await grantAdminAccess(newAdminUid.trim(), newAdminEmail.trim());
      setAdminMsg(`Granted administrator role to ${newAdminEmail.trim()}.`);
      setNewAdminUid('');
      setNewAdminEmail('');
    } catch (err) {
      setAdminMsg(err instanceof Error ? err.message : 'Unable to grant admin access.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Administrator Console</h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor campus lost and found analytics, manage student reports, and review AI match activity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('admin-claims')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-900 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap self-start"
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          Review Claims ({stats.pendingClaims} Pending)
        </button>
      </div>

      {/* Analytics KPI Strip */}
      <section aria-label="Administrator analytics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Lost Reports</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">{stats.lost}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Found Reports</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">{stats.found}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Items Returned</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">{stats.returned}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Recovery Rate</p>
          <p className="mt-2 font-mono text-2xl font-bold text-blue-900 tabular-nums">{stats.recoveryRate}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-slate-500">Pending Claims</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">{stats.pendingClaims}</p>
        </div>
      </section>

      {/* Category Breakdown & Admin Access */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Reports by Category</h2>
          <div className="space-y-3">
            {stats.byCategory.map((row) => {
              const pct = items.length > 0 ? Math.round((row.count / items.length) * 100) : 0;
              return (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.category}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-900 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-blue-900" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">Authorize Staff Administrator</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Grant administrator privileges to another verified campus staff member by entering their Firebase User UID and email.
          </p>
          <form onSubmit={handleGrantAdmin} className="space-y-3">
            <div>
              <label htmlFor="admin-grant-uid" className="block text-xs font-medium text-slate-700 mb-1">
                Staff Firebase UID
              </label>
              <input
                id="admin-grant-uid"
                type="text"
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase Auth UID"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label htmlFor="admin-grant-email" className="block text-xs font-medium text-slate-700 mb-1">
                Staff College Email
              </label>
              <input
                id="admin-grant-email"
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="staff@university.edu"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            {adminMsg && <p className="text-xs text-blue-900 font-medium">{adminMsg}</p>}
            <button
              type="submit"
              className="w-full py-2 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-900 rounded-lg transition-colors"
            >
              Grant Administrator Role
            </button>
          </form>
        </section>
      </div>

      {/* Private Contact Inspection Drawer */}
      {contactInspect && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-800 space-y-1">
            <p className="font-semibold text-blue-900">
              Private Reporter Contact (Admin View Only)
            </p>
            {contactInspect.contact ? (
              <p>
                Email: <span className="font-mono">{contactInspect.contact.contactEmail}</span> · Phone:{' '}
                <span className="font-mono">{contactInspect.contact.contactPhone || 'Not provided'}</span> · Preferred:{' '}
                {contactInspect.contact.preferredContact}
              </p>
            ) : (
              <p>No private contact record found for this item.</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setContactInspect(null)}
            className="px-3 py-1.5 text-xs font-medium text-blue-900 bg-white border border-blue-200 rounded-lg self-start"
          >
            Close
          </button>
        </div>
      )}

      {/* Manage All Reports Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">Manage Campus Reports</h2>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['all', 'lost', 'found'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setReportFilter(f)}
                className={`px-3 py-1 text-xs font-semibold rounded-md capitalize ${
                  reportFilter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Category &amp; Location</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No reports in this view.
                  </td>
                </tr>
              ) : (
                filteredReports.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold uppercase text-slate-700 whitespace-nowrap">
                      {item.reportType}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{item.itemName}</p>
                      <p className="text-slate-500">{item.colour}{item.brand ? ` · ${item.brand}` : ''}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <p>{item.category}</p>
                      <p className="text-slate-500">{item.location}</p>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {item.dateOccurred}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        aria-label={`Change status for ${item.itemName}`}
                        value={item.status}
                        onChange={(e) => void updateItemStatus(item.id, e.target.value as ItemStatus)}
                        className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="open">Open</option>
                        <option value="matched">AI Matched</option>
                        <option value="claimed">Claimed</option>
                        <option value="returned">Returned</option>
                      </select>
                      <div className="mt-1">
                        <ItemStatusLabel status={item.status} />
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => void handleInspectContact(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50 rounded-md"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Contact
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete report ${item.itemName}`}
                        onClick={() => void deleteItemReport(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* AI Match Monitoring Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">AI Match Monitoring</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Lost Item</th>
                <th className="py-3 px-4">Found Item</th>
                <th className="py-3 px-4">Similarity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">AI Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {matches.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No AI match evaluations recorded yet.
                  </td>
                </tr>
              ) : (
                matches.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {itemMap.get(m.lostItemId)?.itemName || m.lostItemId}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {itemMap.get(m.foundItemId)?.itemName || m.foundItemId}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-900 tabular-nums">
                      {m.score}%
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <MatchStatusLabel status={m.status} />
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-md truncate">{m.explanation}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
