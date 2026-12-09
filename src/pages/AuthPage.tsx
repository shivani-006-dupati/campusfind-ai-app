import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, LogIn, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BLUEPRINT_LIMITS, type AppRoute } from '../types/campusfind';

interface AuthPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AuthPage({ onNavigate }: AuthPageProps) {
  const { user, profile, isAdmin, signInWithGoogle, saveProfile, authError } = useAuth();
  const [roleTab, setRoleTab] = useState<'student' | 'admin'>('student');
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [collegeEmail, setCollegeEmail] = useState(profile?.collegeEmail || user?.email || '');
  const [studentId, setStudentId] = useState(profile?.studentId || '');
  const [department, setDepartment] = useState(profile?.department || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Sign-in could not be completed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setProfileSaved(false);

    if (displayName.trim().length < BLUEPRINT_LIMITS.displayName.min) {
      setLocalError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!collegeEmail.includes('@') || collegeEmail.trim().length < BLUEPRINT_LIMITS.collegeEmail.min) {
      setLocalError('Please enter a valid college registration email.');
      return;
    }

    setSavingProfile(true);
    try {
      await saveProfile({
        displayName: displayName.trim(),
        collegeEmail: collegeEmail.trim(),
        studentId: studentId.trim(),
        department: department.trim(),
        phone: phone.trim(),
      });
      setProfileSaved(true);
      onNavigate(roleTab === 'admin' && isAdmin ? 'admin-dashboard' : 'dashboard');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to save registration details.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to CampusFind AI
          </button>
          <span className="text-base font-bold text-slate-900">CampusFind AI</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {user ? 'Complete Campus Registration' : 'Sign In to CampusFind AI'}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Authenticate with your registration email to report belongings, run AI matching, and manage claims.
            </p>
          </div>

          {/* Segmented Role Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6" role="tablist" aria-label="Account role">
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'student'}
              onClick={() => setRoleTab('student')}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-2 ${
                roleTab === 'student'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              Student Portal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'admin'}
              onClick={() => setRoleTab('admin')}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-2 ${
                roleTab === 'admin'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              Administrator Login
            </button>
          </div>

          {(localError || authError) && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800" role="alert">
              {localError || authError}
            </div>
          )}

          {!user ? (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                {roleTab === 'student' ? (
                  <p>
                    Sign in using your verified Google college email account. Once signed in, you can verify your student ID and department to submit reports and claims.
                  </p>
                ) : (
                  <p>
                    Administrator access is verified server-side against your campus administrator email and the authorized administrator registry. Sign in with your verified staff Google account to continue.
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 bg-blue-900 hover:bg-slate-900 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                {signingIn ? 'Opening Sign-In...' : `Continue with Google (${roleTab === 'admin' ? 'Admin' : 'Student'})`}
              </button>
            </div>
          ) : (
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Authenticated Email</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">{user.email}</p>
                </div>
                <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Verified
                </span>
              </div>

              {roleTab === 'admin' && !isAdmin && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  This account ({user.email}) has Student permissions. Administrator privileges must be granted by the primary campus administrator.
                </div>
              )}

              <div>
                <label htmlFor="auth-display-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.displayName.max}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Priya Nair"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div>
                <label htmlFor="auth-college-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                  College Registration Email *
                </label>
                <input
                  id="auth-college-email"
                  type="email"
                  required
                  maxLength={BLUEPRINT_LIMITS.collegeEmail.max}
                  value={collegeEmail}
                  onChange={(e) => setCollegeEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="auth-student-id" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Student / Staff ID
                  </label>
                  <input
                    id="auth-student-id"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.studentId.max}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g., CS2026-041"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
                <div>
                  <label htmlFor="auth-department" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Department
                  </label>
                  <input
                    id="auth-department"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.department.max}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g., Computer Science"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Private Contact Phone (Hidden from public)
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  maxLength={BLUEPRINT_LIMITS.phone.max}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optional campus contact number"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              {profileSaved && (
                <p className="text-xs font-medium text-emerald-700">Profile saved successfully.</p>
              )}

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="flex-1 py-2.5 px-4 bg-blue-900 hover:bg-slate-900 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  {savingProfile
                    ? 'Saving...'
                    : roleTab === 'admin' && isAdmin
                      ? 'Save & Open Admin Console'
                      : 'Save & Open Student Dashboard'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(roleTab === 'admin' && isAdmin ? 'admin-dashboard' : 'dashboard')}
                  className="py-2.5 px-4 border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium rounded-lg transition-colors"
                >
                  Skip to Dashboard
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
