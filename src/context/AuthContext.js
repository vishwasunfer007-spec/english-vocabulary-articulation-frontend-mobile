import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  setAuthExpiredHandler,
  updateCurrentUser,
} from '../services/api';
import { getAccessToken, clearTokens } from '../services/storage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  const handleExpired = useCallback(() => {
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthExpiredHandler(handleExpired);

    const bootstrap = async () => {
      try {
        const token = await getAccessToken();
        if (token) {
          const profile = await fetchCurrentUser();
          setUser(profile);
        }
      } catch {
        await clearTokens();
        setUser(null);
      } finally {
        setBootstrapping(false);
      }
    };

    bootstrap();
  }, [handleExpired]);

  const signIn = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const signUp = useCallback(async (payload) => {
    const data = await registerUser(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await fetchCurrentUser();
    setUser(profile);
    return profile;
  }, []);

  const saveProfile = useCallback(async (updates) => {
    const updated = await updateCurrentUser(updates);
    setUser(updated);
    return updated;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        bootstrapping,
        isAuthenticated: Boolean(user),
        signIn,
        signUp,
        signOut,
        refreshProfile,
        saveProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
};
