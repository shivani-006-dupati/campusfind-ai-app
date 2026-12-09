import { useMemo, useState } from 'react';
import { RotateCcw, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { ItemImage } from '../components/ItemImage';
import { ItemStatusLabel } from '../components/StatusIndicator';
import { ITEM_CATEGORIES, type AppRoute, type ItemReport } from '../types/campusfind';

interface BrowseItemsPageProps {
  items: ItemReport[];
  loading: boolean;
  onNavigate: (route: AppRoute, itemId?: string) => void;
}

export function BrowseItemsPage({ items, loading, onNavigate }: BrowseItemsPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found' | 'matched'>('all');
  const [keyword, setKeyword] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [colourFilter, setColourFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const col = colourFilter.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();

    return items.filter((item) => {
      if (typeFilter === 'lost' && item.reportType !== 'lost') return false;
      if (typeFilter === 'found' && item.reportType !== 'found') return false;
      if (typeFilter === 'matched' && item.status !== 'matched') return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (col && !item.colour.toLowerCase().includes(col)) return false;
      if (loc && !item.location.toLowerCase().includes(loc)) return false;
      if (dateFilter && item.dateOccurred !== dateFilter) return false;

      if (kw) {
        const haystack = `${item.itemName} ${item.description} ${item.brand || ''} ${item.category} ${item.location} ${item.colour}`.toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      return true;
    });
  }, [items, typeFilter, keyword, categoryFilter, colourFilter, locationFilter, dateFilter]);

  const resetFilters = () => {
    setTypeFilter('all');
    setKeyword('');
    setCategoryFilter('all');
    setColourFilter('');
    setLocationFilter('');
    setDateFilter('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Browse Campus Reports</h1>
          <p className="text-sm text-slate-600 mt-1">
            Search across reported lost and found items by keywords, category, colour, location, or date.
          </p>
        </div>

        {/* Interactive Segmented Filter */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'All Reports' },
              { id: 'lost', label: 'Lost Items' },
              { id: 'found', label: 'Found Items' },
              { id: 'matched', label: 'AI Matched' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Multi-Attribute Smart Search Bar */}
      <section aria-label="Search and filters" className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label htmlFor="search-keyword" className="block text-xs font-medium text-slate-700 mb-1">
              Item Name or Keywords
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="search-keyword"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g., earbuds, backpack, Sony..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="search-category" className="block text-xs font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              id="search-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="search-colour" className="block text-xs font-medium text-slate-700 mb-1">
              Colour
            </label>
            <input
              id="search-colour"
              type="text"
              value={colourFilter}
              onChange={(e) => setColourFilter(e.target.value)}
              placeholder="e.g., Black, Navy"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="search-location" className="block text-xs font-medium text-slate-700 mb-1">
              Location
            </label>
            <input
              id="search-location"
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="e.g., Library"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="search-date" className="block text-xs font-medium text-slate-700 mb-1">
              Date
            </label>
            <input
              id="search-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900 font-mono"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span className="tabular-nums">Showing {filtered.length} of {items.length} campus reports</span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-blue-900"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Filters
          </button>
        </div>
      </section>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-slate-900">No matching campus reports found</p>
          <p className="text-xs text-slate-600 mt-1 mb-5">
            Try clearing one of your filters or submit a new lost or found report.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-slate-900 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <ItemImage
                src={item.photoUrl}
                alt={`${item.reportType} item: ${item.itemName}`}
                label={item.itemName}
                className="w-full h-48"
              />
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <span className="font-semibold text-blue-900 uppercase tracking-wide">
                    {item.reportType === 'lost' ? 'Lost Report' : 'Found Report'}
                    {item.isSample ? ' · Sample' : ''}
                  </span>
                  <ItemStatusLabel status={item.status} />
                </div>

                <h2 className="text-base font-semibold text-slate-900 line-clamp-1">
                  {item.itemName}
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  {item.category} · {item.colour}
                  {item.brand ? ` · ${item.brand}` : ''}
                </p>

                <p className="text-sm text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                  <p className="truncate">Location: {item.location}</p>
                  <p className="font-mono tabular-nums">Date: {item.dateOccurred}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('matches', item.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Run AI Match
                  </button>

                  {item.reportType === 'found' && item.status !== 'returned' && (
                    <button
                      type="button"
                      onClick={() => onNavigate('claims', item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-900 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Claim Item
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
