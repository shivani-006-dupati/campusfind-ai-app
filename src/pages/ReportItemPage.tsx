import { useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Sparkles, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { analyzeItemPhoto, compressImageFile, uploadItemImage } from '../lib/api';
import { checkDuplicateReport, createItemReportWithContact } from '../lib/firestoreService';
import {
  BLUEPRINT_LIMITS,
  ITEM_CATEGORIES,
  type AppRoute,
  type ItemCategory,
  type ReportType,
} from '../types/campusfind';

interface ReportItemPageProps {
  reportType: ReportType;
  onNavigate: (route: AppRoute, itemId?: string) => void;
}

export function ReportItemPage({ reportType, onNavigate }: ReportItemPageProps) {
  const { user, profile } = useAuth();

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [colour, setColour] = useState('');
  const [brand, setBrand] = useState('');
  const [dateOccurred, setDateOccurred] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [contactEmail, setContactEmail] = useState(profile?.collegeEmail || user?.email || '');
  const [contactPhone, setContactPhone] = useState(profile?.phone || '');
  const [preferredContact, setPreferredContact] = useState<'email' | 'phone' | 'campus_desk'>('email');

  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | undefined>(undefined);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [createdItemId, setCreatedItemId] = useState<string | null>(null);

  const isLost = reportType === 'lost';

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!file.type.startsWith('image/')) {
      setError('Please select a JPEG, PNG, or WebP image file.');
      return;
    }

    try {
      const compressed = await compressImageFile(file);
      setPreviewDataUrl(compressed);
      setSelectedFile(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process selected image.');
    }
  };

  const handleAnalyzePhoto = async () => {
    if (!previewDataUrl) return;
    setError(null);
    setAnalyzingPhoto(true);
    try {
      const suggestion = await analyzeItemPhoto(previewDataUrl, itemName);
      if (suggestion.itemName) setItemName(suggestion.itemName);
      if (ITEM_CATEGORIES.includes(suggestion.category as ItemCategory)) {
        setCategory(suggestion.category as ItemCategory);
      }
      if (suggestion.colour) setColour(suggestion.colour);
      if (suggestion.brand) setBrand(suggestion.brand);
      if (suggestion.description) setDescription(suggestion.description);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gemini photo analysis failed.');
    } finally {
      setAnalyzingPhoto(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (itemName.trim().length < BLUEPRINT_LIMITS.itemName.min) {
      setError('Please provide an item name (at least 2 characters).');
      return;
    }
    if (colour.trim().length < BLUEPRINT_LIMITS.colour.min) {
      setError('Please specify the primary colour.');
      return;
    }
    if (!BLUEPRINT_LIMITS.datePattern.test(dateOccurred)) {
      setError('Please select a valid date.');
      return;
    }
    if (location.trim().length < BLUEPRINT_LIMITS.location.min) {
      setError('Please enter the campus location.');
      return;
    }
    if (description.trim().length < BLUEPRINT_LIMITS.description.min) {
      setError('Please provide a clear description (at least 5 characters).');
      return;
    }
    if (!contactEmail.includes('@')) {
      setError('Please enter a valid contact email.');
      return;
    }

    setSubmitting(true);
    try {
      if (!allowDuplicate) {
        const dup = await checkDuplicateReport(user.uid, reportType, itemName, dateOccurred);
        if (dup) {
          setDuplicateWarning(
            `You already have an active ${reportType} report for "${dup.itemName}" on ${dup.dateOccurred}. Confirm below if you still want to submit a separate report.`,
          );
          setSubmitting(false);
          return;
        }
      }

      let photoUrl = '';
      if (previewDataUrl) {
        photoUrl = await uploadItemImage(previewDataUrl, selectedFile);
      }

      const itemId = await createItemReportWithContact({
        reportType,
        itemName: itemName.trim(),
        category,
        description: description.trim(),
        colour: colour.trim(),
        brand: brand.trim(),
        dateOccurred,
        location: location.trim(),
        photoUrl,
        reporterId: user.uid,
        reporterDisplayName: profile?.displayName || user.displayName || 'Student',
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        preferredContact,
      });

      setCreatedItemId(itemId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdItemId) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center">
        <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto mb-3" aria-hidden="true" />
        <h1 className="text-xl font-bold text-slate-900">
          {isLost ? 'Lost Item Report Published' : 'Found Item Report Published'}
        </h1>
        <p className="text-sm text-slate-600 mt-2 mb-6">
          Your report has been recorded in CampusFind AI and your contact details are safely isolated from public view. Run an AI scan now to check opposite campus reports.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('matches', createdItemId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-slate-900 rounded-lg transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            Scan for AI Matches Now
          </button>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
          >
            Browse All Reports
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {isLost
            ? 'Provide accurate details so CampusFind AI can compare your report against found belongings on campus.'
            : 'Log details of the item you found. Your private contact information is visible only to campus administrators.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {duplicateWarning && (
          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2" role="alert">
            <p className="font-semibold">Possible Duplicate Report Detected</p>
            <p>{duplicateWarning}</p>
            <label className="inline-flex items-center gap-2 font-medium cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={allowDuplicate}
                onChange={(e) => setAllowDuplicate(e.target.checked)}
                className="rounded border-amber-400"
              />
              Submit anyway as a separate report
            </label>
          </div>
        )}

        {/* Photo Upload & Optional Gemini Photo Auto-Fill */}
        <div className="space-y-3">
          <label htmlFor="item-photo-input" className="block text-xs font-semibold text-slate-700">
            Item Photograph (Optional)
          </label>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <label
              htmlFor="item-photo-input"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer transition-colors"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              {previewDataUrl ? 'Replace Photograph' : 'Upload Photograph'}
            </label>
            <input
              id="item-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
            {previewDataUrl && (
              <button
                type="button"
                disabled={analyzingPhoto}
                onClick={() => void handleAnalyzePhoto()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {analyzingPhoto ? 'Analyzing Photo...' : 'Auto-Fill Details from Photo'}
              </button>
            )}
          </div>
          {previewDataUrl && (
            <img
              src={previewDataUrl}
              alt="Uploaded item preview"
              className="w-48 h-36 object-cover rounded-lg border border-slate-200"
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="report-item-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Item Name *
            </label>
            <input
              id="report-item-name"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.itemName.max}
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Black wireless earbuds"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div>
            <label htmlFor="report-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Item Category *
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ItemCategory)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-colour" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Primary Colour *
            </label>
            <input
              id="report-colour"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.colour.max}
              value={colour}
              onChange={(e) => setColour(e.target.value)}
              placeholder="e.g., Matte Black, Navy Blue"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div>
            <label htmlFor="report-brand" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Brand / Model
            </label>
            <input
              id="report-brand"
              type="text"
              maxLength={BLUEPRINT_LIMITS.brand.max}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="e.g., Sony, Apple, Hydro Flask"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div>
            <label htmlFor="report-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {isLost ? 'Date Lost *' : 'Date Found *'}
            </label>
            <input
              id="report-date"
              type="date"
              required
              value={dateOccurred}
              onChange={(e) => setDateOccurred(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900 font-mono"
            />
          </div>

          <div>
            <label htmlFor="report-location" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {isLost ? 'Last Known Location *' : 'Location Found *'}
            </label>
            <input
              id="report-location"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.location.max}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Central Library 2nd Floor"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>
        </div>

        <div>
          <label htmlFor="report-description" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Item Description *
          </label>
          <textarea
            id="report-description"
            required
            rows={4}
            maxLength={BLUEPRINT_LIMITS.description.max}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              isLost
                ? 'Describe notable features, accessories, scratches, or stickers (avoid posting sensitive serial numbers publicly).'
                : 'Describe condition, location details, and where the item was turned in.'
            }
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
          />
        </div>

        {/* Private Contact Information */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Private Student Contact Information</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Protected in an isolated record—visible only to you and verified campus administrators.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Contact Email *
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={BLUEPRINT_LIMITS.collegeEmail.max}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
            <div>
              <label htmlFor="contact-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                Phone Number (Optional)
              </label>
              <input
                id="contact-phone"
                type="tel"
                maxLength={BLUEPRINT_LIMITS.phone.max}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
            <div>
              <label htmlFor="preferred-contact" className="block text-xs font-medium text-slate-700 mb-1.5">
                Preferred Handoff
              </label>
              <select
                id="preferred-contact"
                value={preferredContact}
                onChange={(e) =>
                  setPreferredContact(e.target.value as 'email' | 'phone' | 'campus_desk')
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                <option value="campus_desk">Campus Lost &amp; Found Desk</option>
                <option value="email">College Email</option>
                <option value="phone">Phone Call / SMS</option>
              </select>
            </div>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-slate-900 disabled:opacity-60 rounded-lg transition-colors"
          >
            {submitting
              ? 'Submitting Report...'
              : isLost
                ? 'Submit Lost Item Report'
                : 'Submit Found Item Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
