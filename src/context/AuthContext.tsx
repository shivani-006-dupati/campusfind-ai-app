import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from '../lib/firebase';
import {
  checkIsAdminUser,
  getUserProfile,
  upsertUserProfile,
} from '../lib/firestoreService';
import type { UserProfile } from '../types/campusfind';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (payload: {
    displayName: string;
    collegeEmail: string;
    studentId?: string;
    department?: string;
    phone?: string;
  }) => Promise<void>;
  refreshAdminStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);

      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const [adminFlag, existingProfile] = await Promise.all([
          checkIsAdminUser(firebaseUser.uid, firebaseUser.email),
          getUserProfile(firebaseUser.uid),
        ]);

        setIsAdmin(adminFlag);

        if (existingProfile) {
          setProfile(existingProfile);
        } else {
          const created = await upsertUserProfile(firebaseUser.uid, {
            displayName: firebaseUser.displayName || 'Campus Student',
            collegeEmail: firebaseUser.email || '',
          });
          setProfile(created);
        }
      } catch (err) {
        console.error('Failed loading user profile:', err);
        setIsAdmin(firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      setAuthError(message);
      throw err;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const saveProfile = async (payload: {
    displayName: string;
    collegeEmail: string;
    studentId?: string;
    department?: string;
    phone?: string;
  }) => {
    if (!user) throw new Error('Not authenticated.');
    const updated = await upsertUserProfile(user.uid, payload);
    setProfile(updated);
  };

  const refreshAdminStatus = async () => {
    if (!user) return;
    const adminFlag = await checkIsAdminUser(user.uid, user.email);
    setIsAdmin(adminFlag);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        authReady,
        authError,
        signInWithGoogle,
        logout,
        saveProfile,
        refreshAdminStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
