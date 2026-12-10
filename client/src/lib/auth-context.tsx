"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  authApi,
  refreshSession,
  setAccessToken,
  type RegisterResult,
  type User,
} from "./api";

interface AuthContextValue {
  user: User | null;
  /** True while the initial session restore is running. */
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  loginWithGoogle: (idToken: string) => Promise<User>;
  register: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<RegisterResult>;
  verifyEmail: (email: string, otp: string) => Promise<User>;
  resendVerification: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    // The access token lives in memory, so a reload restores the session from
    // the httpOnly refresh cookie.
    refreshSession().then((restored) => {
      if (!active) {
        return;
      }

      setUser(restored);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authApi.login({ email, password });

    setAccessToken(result.accessToken);
    setUser(result.user);

    return result.user;
  }, []);

  const loginWithGoogle = useCallback(async (idToken: string) => {
    const result = await authApi.loginWithGoogle(idToken);

    setAccessToken(result.accessToken);
    setUser(result.user);

    return result.user;
  }, []);

  const register = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const result = await authApi.register(input);
      return result;
    },
    [],
  );

  const verifyEmail = useCallback(async (email: string, otp: string) => {
    const result = await authApi.verifyEmail({ email, otp });
    return result.user;
  }, []);

  const resendVerification = useCallback(async (email: string) => {
    await authApi.resendVerification(email);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const result = await authApi.me();
      setUser(result.user);
      return result.user;
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        setUser(null);
        setAccessToken(null);
        return null;
      }

      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Signing out locally is what matters; an expired session is fine.
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin: user?.role === "admin",
      login,
      loginWithGoogle,
      register,
      verifyEmail,
      resendVerification,
      logout,
      refreshUser,
    }),
    [
      user,
      loading,
      login,
      loginWithGoogle,
      register,
      verifyEmail,
      resendVerification,
      logout,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }

  return context;
};
