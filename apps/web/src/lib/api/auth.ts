import { api, ApiError, refreshAccessToken, setAccessToken } from './client';

export interface User {
  id: string;
  email: string;
  name: string;
}

interface LoginResponse {
  accessToken: string;
  user: User;
}

interface RegisterResponse {
  id: string;
  email: string;
  name: string;
}

export async function loginApi(email: string, password: string) {
  const data = await api<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  setAccessToken(data.accessToken);
  return data;
}

export async function registerApi(
  email: string,
  password: string,
  name: string,
) {
  return api<RegisterResponse>('/auth/register', {
    method: 'POST',
    body: { email, password, name },
  });
}

export async function logoutApi() {
  await api('/auth/logout', { method: 'POST' });
  setAccessToken(null);
}

export async function refreshApi() {
  if (!(await refreshAccessToken())) {
    throw new ApiError(
      401,
      'AUTH_REFRESH_INVALID',
      'Phiên đăng nhập đã hết hạn',
    );
  }
}

export async function meApi() {
  return api<User>('/auth/me');
}
