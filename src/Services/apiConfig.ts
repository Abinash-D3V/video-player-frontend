declare const process: {
  env?: {
    EXPO_PUBLIC_API_URL?: string;
  };
};

export const API_URL =
  process.env?.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ??
  'http://localhost:5000';

export function getBackendBaseUrl() {
  return API_URL;
}
