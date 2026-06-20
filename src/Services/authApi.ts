import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

import { API_URL, getBackendBaseUrl } from './apiConfig';

const AUTH_TOKEN_KEY = 'authToken';

type LoginResponse = {
  accessToken?: string;
  token?: string;
  user?: unknown;
};

const authClient = axios.create({
  baseURL: API_URL,
  headers: {
    'ngrok-skip-browser-warning': 'true',
  },
  timeout: 10000,
});

export async function loginUser(email: string, password: string) {
  const response = await postAuthRequest('/api/auth/login', {
    email,
    password,
  });
  const token =
    response.data.token ?? response.data.accessToken;

  if (!token) {
    throw new Error('Login response did not include a token.');
  }

  await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);

  return {
    token,
    user: response.data.user,
  };
}

export async function registerUser(
  name: string,
  email: string,
  password: string
) {
  const response = await postAuthRequest('/api/auth/signup', {
    name,
    email,
    password,
  });
  const token =
    response.data.token ?? response.data.accessToken;

  if (!token) {
    throw new Error('Register response did not include a token.');
  }

  await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);

  return {
    token,
    user: response.data.user,
  };
}

export async function getAuthToken() {
  return AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export async function logoutUser() {
  await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
}

async function postAuthRequest(
  url: string,
  body: Record<string, string>
) {
  try {
    return await authClient.post<LoginResponse>(url, body);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.message;

      if (typeof message === 'string') {
        throw new Error(message);
      }

      throw new Error(
        `${error.message}. Could not reach ${getBackendBaseUrl()}${url}.`
      );
    }

    throw error;
  }
}
