import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, ClipboardCheck, Pencil, Upload } from 'lucide-react';
import { ClaimStatusLabel } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { compressImageFile, uploadItemImage } from '../lib/api';
import { submitOwnershipClaim, updatePendingClaimDetails } from '../lib/firestoreService';
import { BLUEPRINT_LIMITS, type ItemReport, type OwnershipClaim } from '../types/campusfind';

interface ClaimsPageProps {
  items: ItemReport[];
  claims: OwnershipClaim[];
  preselectedItemId?: string;
}

export function ClaimsPage({ items, claims, preselectedItemId }: ClaimsPageProps) {
  const { user, profile } = useAuth();

  const claimableItems = useMemo(
    () => items.filter((i) => i.reportType === 'found' && i.status !== 'returned'),
    [items],
  );

  const itemMap = useMemo(() => {
    const map = new Map<string, ItemReport>();
    items.forEach((i) => map.set(i.id, i));
    return map;
  }, [items]);

  const [selectedItemId, setSelectedItemId] = useState(
    preselectedItemId || claimableItems[0]?.id || '',
  );
  const [proofDescription, setProofDescription] = useState('');
  const [identifyingMarks, setIdentifyingMarks] = useState('');
  const [proofPreview, setProofPreview] = useState('');
  const [proofFile, setProofFile] = useState<File | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingClaimId, setEditingClaimId] = useState<string | null>(null);
  const [editProof, setEditProof] = useState('');
  const [editMarks, setEditMarks] = useState('');

  useEffect(() => {
    if (preselectedItemId) {
      setSelectedItemId(preselectedItemId);
    } else if (!selectedItemId && claimableItems.length > 0) {
      setSelectedItemId(claimableItems[0].id);
    }
  }, [preselectedItemId, claimableItems, selectedItemId]);

  const handleProofFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setProofPreview(compressed);
      setProofFile(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read proof image.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSuccessMsg(null);

    const targetItem = itemMap.get(selectedItemId);
    if (!targetItem) {
      setError('Please select a found item to claim.');
      return;
    }
    if (proofDescription.trim().length < BLUEPRINT_LIMITS.proofDescription.min) {
      setError('Please describe your proof of ownership in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      let proofPhotoUrl = '';
      if (proofPreview) {
        proofPhotoUrl = await uploadItemImage(proofPreview, proofFile);
      }

      await submitOwnershipClaim({
        item: targetItem,
        claimantId: user.uid,
        claimantName: profile?.displayName || user.displayName || 'Student',
        claimantEmail: profile?.collegeEmail || user.email || '',
        proofDescription: proofDescription.trim(),
        identifyingMarks: identifyingMarks.trim(),
        proofPhotoUrl,
      });

      setProofDescription('');
      setIdentifyingMarks('');
      setProofPreview('');
      setProofFile(undefined);
      setSuccessMsg(
        `Your ownership claim for "${targetItem.itemName}" has been submitted for campus administrator verification.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit ownership claim.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (claimId: string) => {
    if (editProof.trim().length < BLUEPRINT_LIMITS.proofDescription.min) {
      setError('Updated proof description must be at least 10 characters.');
      return;
    }
    try {
      await updatePendingClaimDetails(claimId, {
        proofDescription: editProof.trim(),
        identifyingMarks: editMarks.trim(),
      });
      setEditingClaimId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update claim.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Ownership Claims</h1>
        <p className="text-sm text-slate-600 mt-1">
          Submit private identifying proof to claim a found belonging, and track administrator review status.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Submit Claim Form */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900">Submit Ownership Verification</h2>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800" role="alert">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="claim-item-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Found Item to Claim *
              </label>
              <select
                id="claim-item-select"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                {claimableItems.length === 0 ? (
                  <option value="">No open found items available</option>
                ) : (
                  claimableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.itemName} — {item.location} ({item.dateOccurred})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label htmlFor="claim-proof" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Proof of Ownership Details *
              </label>
              <textarea
                id="claim-proof"
                required
                rows={4}
                maxLength={BLUEPRINT_LIMITS.proofDescription.max}
                value={proofDescription}
                onChange={(e) => setProofDescription(e.target.value)}
                placeholder="Describe non-public details only the owner would know (e.g., wallpaper image, serial number suffix, contents inside bag, engraving)."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="claim-marks" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Unique Identifying Marks / Stickers (Optional)
              </label>
              <input
                id="claim-marks"
                type="text"
                maxLength={BLUEPRINT_LIMITS.identifyingMarks.max}
                value={identifyingMarks}
                onChange={(e) => setIdentifyingMarks(e.target.value)}
                placeholder="e.g., Scratch on left hinge, blue initials inside flap"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="claim-proof-photo" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Supporting Receipt or Prior Photo (Optional)
              </label>
              <label
                htmlFor="claim-proof-photo"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                {proofPreview ? 'Replace Proof Image' : 'Attach Proof Image'}
              </label>
              <input
                id="claim-proof-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleProofFile(e)}
                className="sr-only"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || claimableItems.length === 0}
              className="w-full py-2.5 px-4 bg-blue-900 hover:bg-slate-900 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              {submitting ? 'Submitting Claim...' : 'Submit Claim for Verification'}
            </button>
          </form>
        </section>

        {/* Personal Claim Tracker */}
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Your Submitted Claims</h2>

          {claims.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <ClipboardCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900">No ownership claims submitted yet</p>
              <p className="text-xs text-slate-600 mt-1">
                When you find a match or recognize your item in Browse Items, submit verification proof on the left.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {claims.map((claim) => {
                const item = itemMap.get(claim.itemId);
                const isEditing = editingClaimId === claim.id;

                return (
                  <article key={claim.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          Claim ID: {claim.id.slice(0, 8)}
                        </p>
                        <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                          {item ? item.itemName : 'Campus Item'}
                        </h3>
                        {item && (
                          <p className="text-xs text-slate-500">
                            {item.location} · {item.dateOccurred}
                          </p>
                        )}
                      </div>
                      <ClaimStatusLabel status={claim.status} />
                    </div>

                    {isEditing ? (
                      <div className="space-y-3 pt-2">
                        <textarea
                          rows={3}
                          value={editProof}
                          onChange={(e) => setEditProof(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={editMarks}
                          onChange={(e) => setEditMarks(e.target.value)}
                          placeholder="Identifying marks"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit(claim.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 rounded-lg"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingClaimId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-xs text-slate-600">
                        <p>
                          <span className="font-semibold text-slate-800">Submitted Proof: </span>
                          {claim.proofDescription}
                        </p>
                        {claim.identifyingMarks && (
                          <p>
                            <span className="font-semibold text-slate-800">Identifying Marks: </span>
                            {claim.identifyingMarks}
                          </p>
                        )}
                        {claim.adminNotes && (
                          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 mt-2">
                            <span className="font-semibold">Administrator Note: </span>
                            {claim.adminNotes}
                          </div>
                        )}
                      </div>
                    )}

                    {claim.status === 'pending' && !isEditing && (
                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingClaimId(claim.id);
                            setEditProof(claim.proofDescription);
                            setEditMarks(claim.identifyingMarks || '');
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-900 hover:underline"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          Edit Proof Details
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
