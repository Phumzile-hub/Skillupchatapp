import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Where the backend lives.
 * 1. EXPO_PUBLIC_API_URL in .env wins (use this for a deployed server).
 * 2. In development, go through the Expo dev server on the computer that
 *    runs `expo start` (127.0.0.1 would point at the phone itself).
 */
function resolveServerUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, '').replace(/\/api\/v1$/, '');

  // The Expo dev server (Metro) forwards /api and /socket.io to the backend on
  // port 4000 (see metro.config.js), so the app only needs to reach Metro.
  // That works on the same Wi-Fi and over an Expo tunnel.
  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.20:8081" or "abc-8081.exp.direct"
  if (hostUri) return `http://${hostUri}`;

  if (Platform.OS === 'android') return 'http://10.0.2.2:4000'; // Android emulator -> your PC
  return 'http://localhost:4000';
}

export const SERVER_URL = resolveServerUrl();
export const API_URL = `${SERVER_URL}/api/v1`;
