import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'eva_access_token';
const REFRESH_TOKEN_KEY = 'eva_refresh_token';
const USER_PROFILE_KEY = 'eva_user_profile';

const memoryStore = new Map();

const setItem = async (key, value) => {
  if (Platform.OS === 'web') {
    try {
      window.localStorage.setItem(key, value);
      return;
    } catch {
      memoryStore.set(key, value);
      return;
    }
  }
  await SecureStore.setItemAsync(key, value);
};

const getItem = async (key) => {
  if (Platform.OS === 'web') {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStore.get(key) || null;
    }
  }
  return SecureStore.getItemAsync(key);
};

const deleteItem = async (key) => {
  if (Platform.OS === 'web') {
    try {
      window.localStorage.removeItem(key);
      return;
    } catch {
      memoryStore.delete(key);
      return;
    }
  }
  await SecureStore.deleteItemAsync(key);
};

export const saveTokens = async ({ accessToken, refreshToken }) => {
  if (accessToken) await setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) await setItem(REFRESH_TOKEN_KEY, refreshToken);
};

export const getAccessToken = () => getItem(ACCESS_TOKEN_KEY);
export const getRefreshToken = () => getItem(REFRESH_TOKEN_KEY);

export const saveStoredUser = async (user) => {
  if (!user) return;
  try {
    await setItem(USER_PROFILE_KEY, JSON.stringify(user));
  } catch {
    // Ignore serialization errors.
  }
};

export const getStoredUser = async () => {
  try {
    const raw = await getItem(USER_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearStoredUser = () => deleteItem(USER_PROFILE_KEY);

export const clearTokens = async () => {
  await Promise.all([
    deleteItem(ACCESS_TOKEN_KEY),
    deleteItem(REFRESH_TOKEN_KEY),
    deleteItem(USER_PROFILE_KEY),
  ]);
};
