import { ArrowRight, CheckCircle2, Lock, Search, ShieldCheck, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types/campusfind';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user, isAdmin } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Three-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-900"
          >
            CampusFind AI
          </button>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#workflow" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#ai-matching" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              AI Matching
            </a>
            <a href="#privacy" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Verification
            </a>
            <button
              type="button"
              onClick={() => onNavigate(user ? 'browse' : 'auth')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Browse Items
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(user ? (isAdmin ? 'admin-dashboard' : 'dashboard') : 'auth')}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
            >
              {user ? 'Open Portal' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-900 mb-3">
                University Lost &amp; Found Management
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                Lost Something? Let AI Help You Find It.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
                Report misplaced belongings or found items across campus in seconds. CampusFind AI analyses item names, colours, brands, descriptions, locations, and timestamps to surface likely matches while keeping student contact details private.
              </p>
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'report-lost' : 'auth')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
                >
                  {user ? 'Report a Lost Item' : 'Sign In with College Email'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'report-found' : 'auth')}
                  className="text-sm font-medium text-slate-700 hover:text-blue-900 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Report a Found Item
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[320px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_campus_commons_1796799487107.jpg"
                  alt="University student commons and library courtyard"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/15 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-sm font-semibold">Central Campus Recovery Network</p>
                  <p className="text-xs text-slate-200 mt-1">
                    Connecting library desks, lecture halls, student unions, and campus security under one verified system.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Workflow Strip */}
          <div id="workflow" className="mt-16 pt-12 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-mono text-xs font-medium text-blue-900 mb-2 tabular-nums">01.</p>
              <h2 className="text-base font-semibold text-slate-900 mb-1.5">File a Structured Report</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Log item category, colour, brand, campus location, date, and an uploaded photo with optional AI photo auto-fill.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-blue-900 mb-2 tabular-nums">02.</p>
              <h2 className="text-base font-semibold text-slate-900 mb-1.5">7-Point AI Comparison</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Google Gemini compares lost and found reports across synonyms, visual details, proximity, and timing.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-blue-900 mb-2 tabular-nums">03.</p>
              <h2 className="text-base font-semibold text-slate-900 mb-1.5">Submit Ownership Proof</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Claimants provide private identifying marks or serial details; sensitive student contact data stays hidden.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-blue-900 mb-2 tabular-nums">04.</p>
              <h2 className="text-base font-semibold text-slate-900 mb-1.5">Admin Review &amp; Return</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Campus administrators verify claims, notify students immediately, and mark recovered belongings returned.
              </p>
            </div>
          </div>
        </section>

        {/* Semantic AI Matching Showcase */}
        <section id="ai-matching" className="bg-slate-50 border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-blue-900 mb-2">Semantic Match Intelligence</p>
              <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight mb-3">
                Understands real student descriptions, not just exact keywords
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Students rarely describe the same item with identical words. Below is an illustrative example of how CampusFind AI evaluates semantic similarity and advises manual verification.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
                <p className="text-xs font-medium text-slate-500 mb-2">Illustrative Lost Report</p>
                <h3 className="text-base font-semibold text-slate-900 mb-2">Black wireless earbuds</h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  &ldquo;Black wireless earbuds lost near the library.&rdquo;
                </p>
                <div className="mt-auto pt-4 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap gap-2">
                  <span>Electronics</span>
                  <span aria-hidden="true">·</span>
                  <span>Black</span>
                  <span aria-hidden="true">·</span>
                  <span>Central Library</span>
                </div>
              </div>

              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
                <p className="text-xs font-medium text-slate-500 mb-2">Illustrative Found Report</p>
                <h3 className="text-base font-semibold text-slate-900 mb-2">Small black Bluetooth earphones</h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  &ldquo;Small black Bluetooth earphones found outside the central library.&rdquo;
                </p>
                <div className="mt-auto pt-4 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap gap-2">
                  <span>Electronics</span>
                  <span aria-hidden="true">·</span>
                  <span>Matte Black</span>
                  <span aria-hidden="true">·</span>
                  <span>Outside Central Library</span>
                </div>
              </div>

              <div className="lg:col-span-4 bg-slate-900 text-white rounded-xl p-6 flex flex-col">
                <div className="flex items-baseline justify-between gap-4 mb-3">
                  <span className="text-xs font-medium text-slate-300">Illustrative AI Analysis</span>
                  <span className="font-mono text-2xl font-bold text-white tabular-nums">Possible Match</span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed mb-4">
                  Recognizes &ldquo;wireless earbuds&rdquo; and &ldquo;Bluetooth earphones&rdquo; as equivalent, aligns black finish and library perimeter, and prompts the claimant to confirm unique case markings before approval.
                </p>
                <div className="mt-auto pt-4 border-t border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-300 shrink-0" aria-hidden="true" />
                  <span>Ownership verification is always required before release.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Verification */}
        <section id="privacy" className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <Lock className="w-5 h-5 text-blue-900 mb-4" aria-hidden="true" />
              <h3 className="text-base font-semibold text-slate-900 mb-2">Isolated Contact Privacy</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Reporter email addresses and phone numbers are stored in a protected collection accessible only to the reporter and verified campus administrators.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <Search className="w-5 h-5 text-blue-900 mb-4" aria-hidden="true" />
              <h3 className="text-base font-semibold text-slate-900 mb-2">Multi-Filter Smart Search</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Filter campus reports by item name, category, colour, building location, date, or active AI match status without exposing private student records.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <Upload className="w-5 h-5 text-blue-900 mb-4" aria-hidden="true" />
              <h3 className="text-base font-semibold text-slate-900 mb-2">Verified Claim Workflow</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Students submit confidential ownership proof. Administrators review evidence, approve or reject claims, and log confirmed handoffs.
              </p>
            </div>
          </div>

          <div className="mt-12 bg-slate-900 text-white rounded-xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl font-bold mb-1">Ready to search or report a campus item?</h2>
              <p className="text-sm text-slate-300">
                Sign in with your verified registration email to access the student dashboard or administrator console.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(user ? 'dashboard' : 'auth')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4 text-blue-900" aria-hidden="true" />
              {user ? 'Go to Dashboard' : 'Get Started'}
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>CampusFind AI — Smart Campus Lost and Found Management System</p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => onNavigate('auth')} className="hover:text-slate-900 transition-colors">
              Student &amp; Admin Sign In
            </button>
            <button type="button" onClick={() => onNavigate(user ? 'browse' : 'auth')} className="hover:text-slate-900 transition-colors">
              Browse Reports
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
