import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  setAuthExpiredHandler,
  updateCurrentUser,
} from '../services/api';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  saveStoredUser,
} from '../services/storage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  const setUser = useCallback((nextUser) => {
    setUserState(nextUser);
    if (nextUser) {
      saveStoredUser(nextUser);
    }
  }, []);

  const handleExpired = useCallback(() => {
    setUserState(null);
  }, []);

  useEffect(() => {
    setAuthExpiredHandler(handleExpired);

    const bootstrap = async () => {
      try {
        const [accessToken, refreshToken, cachedUser] = await Promise.all([
          getAccessToken(),
          getRefreshToken(),
          getStoredUser(),
        ]);

        if (!accessToken && !refreshToken) {
          setUserState(null);
          return;
        }

        // Restore cached session immediately so users stay logged in across restarts/offline launches.
        if (cachedUser) {
          setUserState(cachedUser);
        }

        try {
          const profile = await fetchCurrentUser();
          setUser(profile);
        } catch (error) {
          const status = error?.response?.status;
          // Only force logout when the server explicitly rejects/revokes the session.
          if (status === 401 || status === 403) {
            await clearTokens();
            setUserState(null);
          }
        }
      } finally {
        setBootstrapping(false);
      }
    };

    bootstrap();
  }, [handleExpired, setUser]);

  const signIn = useCallback(
    async (credentials) => {
      const data = await loginUser(credentials);
      setUser(data.user);
      return data.user;
    },
    [setUser]
  );

  const signUp = useCallback(
    async (payload) => {
      const data = await registerUser(payload);
      setUser(data.user);
      return data.user;
    },
    [setUser]
  );

  const signOut = useCallback(async () => {
    await logoutUser();
    setUserState(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await fetchCurrentUser();
    setUser(profile);
    return profile;
  }, [setUser]);

  const saveProfile = useCallback(
    async (updates) => {
      const updated = await updateCurrentUser(updates);
      setUser(updated);
      return updated;
    },
    [setUser]
  );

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
