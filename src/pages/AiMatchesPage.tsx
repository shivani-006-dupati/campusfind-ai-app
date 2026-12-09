import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import { MatchStatusLabel } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import { runAiMatchEvaluation } from '../lib/api';
import { saveAiMatchResult, updateMatchStatus } from '../lib/firestoreService';
import type { AppRoute, ItemReport, MatchResult } from '../types/campusfind';

interface AiMatchesPageProps {
  items: ItemReport[];
  matches: MatchResult[];
  preselectedItemId?: string;
  onNavigate: (route: AppRoute, itemId?: string) => void;
}

export function AiMatchesPage({
  items,
  matches,
  preselectedItemId,
  onNavigate,
}: AiMatchesPageProps) {
  const { user } = useAuth();
  const activeItems = useMemo(
    () => items.filter((i) => i.status !== 'returned'),
    [items],
  );

  const [selectedItemId, setSelectedItemId] = useState<string>(
    preselectedItemId || activeItems[0]?.id || '',
  );
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedItemId) {
      setSelectedItemId(preselectedItemId);
    } else if (!selectedItemId && activeItems.length > 0) {
      setSelectedItemId(activeItems[0].id);
    }
  }, [preselectedItemId, activeItems, selectedItemId]);

  const itemMap = useMemo(() => {
    const map = new Map<string, ItemReport>();
    items.forEach((i) => map.set(i.id, i));
    return map;
  }, [items]);

  const selectedItem = itemMap.get(selectedItemId);

  const handleRunScan = async () => {
    if (!user || !selectedItem) return;
    setError(null);
    setScanNotice(null);

    const oppositeType = selectedItem.reportType === 'lost' ? 'found' : 'lost';
    const candidates = activeItems
      .filter((i) => i.reportType === oppositeType && i.id !== selectedItem.id)
      .slice(0, 10);

    if (candidates.length === 0) {
      setScanNotice(
        `No open ${oppositeType} reports are currently available to compare against "${selectedItem.itemName}".`,
      );
      return;
    }

    setScanning(true);
    try {
      const evaluations = await runAiMatchEvaluation(selectedItem, candidates);
      let savedCount = 0;

      for (const ev of evaluations) {
        const candidate = itemMap.get(ev.candidateId);
        if (!candidate) continue;

        const lostItem = selectedItem.reportType === 'lost' ? selectedItem : candidate;
        const foundItem = selectedItem.reportType === 'found' ? selectedItem : candidate;

        await saveAiMatchResult({
          lostItem,
          foundItem,
          score: ev.score,
          matchingAttributes: ev.matchingAttributes,
          differences: ev.differences,
          explanation: ev.explanation,
          recommendedAction: ev.recommendedAction,
          attributeBreakdown: ev.attributeBreakdown,
          createdBy: user.uid,
        });
        savedCount++;
      }

      setScanNotice(
        `Gemini AI evaluated ${savedCount} ${oppositeType} report${savedCount === 1 ? '' : 's'} against "${selectedItem.itemName}". Review similarity scores and verify ownership below.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete AI matching.');
    } finally {
      setScanning(false);
    }
  };

  const sortedMatches = useMemo(
    () => [...matches].sort((a, b) => b.score - a.score),
    [matches],
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">AI Match Results</h1>
        <p className="text-sm text-slate-600 mt-1">
          Powered by Google Gemini API. Compares item name, category, colour, brand, description, location, and date proximity.
        </p>
      </div>

      {/* Run AI Comparison Panel */}
      <section aria-label="Run AI match scan" className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1">
            <label htmlFor="match-target-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Lost or Found Report to Analyze
            </label>
            <select
              id="match-target-select"
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              {activeItems.length === 0 ? (
                <option value="">No open reports available</option>
              ) : (
                activeItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    [{item.reportType.toUpperCase()}] {item.itemName} — {item.location} ({item.dateOccurred})
                  </option>
                ))
              )}
            </select>
          </div>

          <button
            type="button"
            disabled={scanning || !selectedItem}
            onClick={() => void handleRunScan()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-slate-900 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {scanning ? 'Analyzing with Gemini AI...' : 'Run AI Match Scan'}
          </button>
        </div>

        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            AI similarity scores are advisory indicators only—matches are never guaranteed. Students must submit identifying details and campus administrators must verify ownership before releasing any item.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800" role="alert">
            {error}
          </div>
        )}

        {scanNotice && (
          <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
            {scanNotice}
          </div>
        )}
      </section>

      {/* Match Results List */}
      <section aria-label="Evaluated matches" className="space-y-6">
        {sortedMatches.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <Sparkles className="w-8 h-8 text-slate-400 mx-auto mb-3" aria-hidden="true" />
            <p className="text-base font-semibold text-slate-900">No AI match evaluations yet</p>
            <p className="text-xs text-slate-600 mt-1">
              Select a lost or found report above and click &ldquo;Run AI Match Scan&rdquo; to compare reports using Google Gemini.
            </p>
          </div>
        ) : (
          sortedMatches.map((match) => {
            const lostItem = itemMap.get(match.lostItemId);
            const foundItem = itemMap.get(match.foundItemId);
            if (!lostItem || !foundItem) return null;

            const scoreColor =
              match.score >= 75
                ? 'text-emerald-700'
                : match.score >= 45
                  ? 'text-amber-700'
                  : 'text-slate-600';

            return (
              <article
                key={match.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                {/* Header Summary */}
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div>
                      <span className="text-xs font-medium text-slate-500">AI Similarity Score</span>
                      <p className={`font-mono text-2xl font-bold tabular-nums ${scoreColor}`}>
                        {match.score}%
                      </p>
                    </div>
                    <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
                    <div>
                      <MatchStatusLabel status={match.status} />
                      <p className="text-xs text-slate-500 mt-0.5">
                        Verification required before release
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {match.status !== 'dismissed' && foundItem.status !== 'returned' && (
                      <button
                        type="button"
                        onClick={() => onNavigate('claims', foundItem.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Claim Ownership
                      </button>
                    )}
                    {match.status === 'possible' && (
                      <button
                        type="button"
                        onClick={() => void updateMatchStatus(match.id, 'dismissed')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 bg-white rounded-lg transition-colors whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>

                {/* Side-by-Side Item Comparison */}
                <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 border-b border-slate-100">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <ItemImage
                      src={lostItem.photoUrl}
                      alt={`Lost item: ${lostItem.itemName}`}
                      label={lostItem.itemName}
                      className="w-full sm:w-40 h-36 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-red-700 uppercase tracking-wide">
                        Lost Item Report
                      </p>
                      <h2 className="text-base font-bold text-slate-900 mt-0.5">{lostItem.itemName}</h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {lostItem.category} · {lostItem.colour}
                        {lostItem.brand ? ` · ${lostItem.brand}` : ''}
                      </p>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">{lostItem.description}</p>
                      <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                        {lostItem.location} · {lostItem.dateOccurred}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4">
                    <ItemImage
                      src={foundItem.photoUrl}
                      alt={`Found item: ${foundItem.itemName}`}
                      label={foundItem.itemName}
                      className="w-full sm:w-40 h-36 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-blue-900 uppercase tracking-wide">
                        Found Item Report
                      </p>
                      <h2 className="text-base font-bold text-slate-900 mt-0.5">{foundItem.itemName}</h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {foundItem.category} · {foundItem.colour}
                        {foundItem.brand ? ` · ${foundItem.brand}` : ''}
                      </p>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">{foundItem.description}</p>
                      <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                        {foundItem.location} · {foundItem.dateOccurred}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 7-Parameter Breakdown + Explanation */}
                <div className="p-6 space-y-5">
                  {match.attributeBreakdown && (
                    <div>
                      <p className="text-xs font-semibold text-slate-700 mb-3">
                        7-Parameter Similarity Breakdown
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                        {(
                          [
                            ['Item Name', match.attributeBreakdown.nameScore],
                            ['Category', match.attributeBreakdown.categoryScore],
                            ['Colour', match.attributeBreakdown.colourScore],
                            ['Brand', match.attributeBreakdown.brandScore],
                            ['Description', match.attributeBreakdown.descriptionScore],
                            ['Location', match.attributeBreakdown.locationScore],
                            ['Date Proximity', match.attributeBreakdown.dateScore],
                          ] as const
                        ).map(([label, val]) => (
                          <div key={label} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-[11px] text-slate-500 truncate">{label}</p>
                            <p className="font-mono text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                              {val}%
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs font-semibold text-slate-800 mb-2">Matching Characteristics</p>
                      {match.matchingAttributes.length === 0 ? (
                        <p className="text-xs text-slate-500">None highlighted.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {match.matchingAttributes.map((attr, idx) => (
                            <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{attr}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-800 mb-2">Notable Differences</p>
                      {match.differences.length === 0 ? (
                        <p className="text-xs text-slate-500">No major conflicts detected.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {match.differences.map((diff, idx) => (
                            <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{diff}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs font-semibold text-slate-800 mb-1">AI Explanation</p>
                      <p className="text-xs text-slate-600 leading-relaxed">{match.explanation}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 mb-1">Recommended Next Action</p>
                      <p className="text-xs text-slate-600 leading-relaxed">{match.recommendedAction}</p>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
