import { useMemo, useState } from 'react';
import { CheckCircle2, Eye, PackageCheck, XCircle } from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import { ClaimStatusLabel } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { getItemContactForAdminOrOwner, reviewClaimAsAdmin } from '../lib/firestoreService';
import type {
  ClaimStatus,
  ItemContact,
  ItemReport,
  OwnershipClaim,
} from '../types/campusfind';

interface AdminClaimsPageProps {
  items: ItemReport[];
  claims: OwnershipClaim[];
}

export function AdminClaimsPage({ items, claims }: AdminClaimsPageProps) {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'all' | ClaimStatus>('all');
  const [notesByClaim, setNotesByClaim] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [contactByItem, setContactByItem] = useState<Record<string, ItemContact | null>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const itemMap = useMemo(() => {
    const map = new Map<string, ItemReport>();
    items.forEach((i) => map.set(i.id, i));
    return map;
  }, [items]);

  const filteredClaims = useMemo(
    () =>
      claims.filter((c) =>
        statusFilter === 'all' ? true : c.status === statusFilter,
      ),
    [claims, statusFilter],
  );

  const handleAction = async (claim: OwnershipClaim, newStatus: ClaimStatus) => {
    if (!user) return;
    setProcessingId(claim.id);
    setFeedback(null);
    const item = itemMap.get(claim.itemId);
    const itemName = item?.itemName || 'Campus Item';

    try {
      await reviewClaimAsAdmin({
        claim,
        itemName,
        newStatus,
        adminNotes: notesByClaim[claim.id] ?? claim.adminNotes ?? '',
        adminUid: user.uid,
      });
      setFeedback(`Updated claim for "${itemName}" to ${newStatus.toUpperCase()} and notified ${claim.claimantName}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update claim.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRevealContact = async (itemId: string) => {
    const contact = await getItemContactForAdminOrOwner(itemId);
    setContactByItem((prev) => ({ ...prev, [itemId]: contact }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Claim Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Verify submitted proof of ownership, approve or reject student claims, and mark items returned.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(['all', 'pending', 'approved', 'rejected', 'returned'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 font-medium">
          {feedback}
        </div>
      )}

      {filteredClaims.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-slate-900">No claims match this filter</p>
          <p className="text-xs text-slate-600 mt-1">
            Student ownership verification requests will appear here for review.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredClaims.map((claim) => {
            const item = itemMap.get(claim.itemId);
            const contact = contactByItem[claim.itemId];
            const busy = processingId === claim.id;

            return (
              <article key={claim.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">Claim {claim.id.slice(0, 8)}</p>
                    <h2 className="text-base font-bold text-slate-900">
                      {item ? item.itemName : 'Unknown Item'}
                    </h2>
                  </div>
                  <ClaimStatusLabel status={claim.status} />
                </div>

                <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Item Snapshot */}
                  <div className="lg:col-span-5 space-y-3">
                    {item && (
                      <>
                        <ItemImage
                          src={item.photoUrl}
                          alt={item.itemName}
                          label={item.itemName}
                          className="w-full h-44 rounded-lg"
                        />
                        <div className="text-xs text-slate-600 space-y-1">
                          <p>
                            <span className="font-semibold text-slate-800">Category:</span> {item.category} · {item.colour}
                          </p>
                          <p>
                            <span className="font-semibold text-slate-800">Found Location:</span> {item.location} ({item.dateOccurred})
                          </p>
                          <p className="leading-relaxed">{item.description}</p>
                        </div>
                        {contact === undefined ? (
                          <button
                            type="button"
                            onClick={() => void handleRevealContact(item.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            View Finder Private Contact
                          </button>
                        ) : (
                          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                            {contact
                              ? `Finder Contact: ${contact.contactEmail}${contact.contactPhone ? ` · ${contact.contactPhone}` : ''} (${contact.preferredContact})`
                              : 'No private contact found.'}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Claimant Proof & Admin Decision */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <p className="font-semibold text-slate-900">
                        Claimant: {claim.claimantName} ({claim.claimantEmail})
                      </p>
                      <p className="text-slate-700 leading-relaxed">
                        <span className="font-semibold">Ownership Proof: </span>
                        {claim.proofDescription}
                      </p>
                      {claim.identifyingMarks && (
                        <p className="text-slate-700">
                          <span className="font-semibold">Identifying Marks: </span>
                          {claim.identifyingMarks}
                        </p>
                      )}
                    </div>

                    {claim.proofPhotoUrl && (
                      <div>
                        <p className="text-xs font-semibold text-slate-700 mb-1.5">Claimant Proof Photo</p>
                        <ItemImage
                          src={claim.proofPhotoUrl}
                          alt="Claimant submitted proof"
                          label="Proof photo"
                          className="w-48 h-36 rounded-lg"
                        />
                      </div>
                    )}

                    <div>
                      <label htmlFor={`notes-${claim.id}`} className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Administrator Review Notes
                      </label>
                      <textarea
                        id={`notes-${claim.id}`}
                        rows={2}
                        value={notesByClaim[claim.id] ?? claim.adminNotes ?? ''}
                        onChange={(e) =>
                          setNotesByClaim((prev) => ({ ...prev, [claim.id]: e.target.value }))
                        }
                        placeholder="Add verification notes, pickup desk instructions, or reason for rejection..."
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        disabled={busy || claim.status === 'returned'}
                        onClick={() => void handleAction(claim, 'approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-slate-900 disabled:opacity-50 rounded-lg transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Approve Claim
                      </button>

                      <button
                        type="button"
                        disabled={busy || claim.status === 'returned'}
                        onClick={() => void handleAction(claim, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 disabled:opacity-50 rounded-lg transition-colors"
                      >
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        Reject Claim
                      </button>

                      <button
                        type="button"
                        disabled={busy || claim.status === 'returned'}
                        onClick={() => void handleAction(claim, 'returned')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 rounded-lg transition-colors"
                      >
                        <PackageCheck className="w-4 h-4" aria-hidden="true" />
                        Mark Item as Returned
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
