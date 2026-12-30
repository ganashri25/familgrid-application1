export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  expiresAt: string;
  user: UserSummary;
}

export interface MessageResponse {
  message: string;
  devResetToken?: string | null;
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errMsg =
      (data && typeof data.error === 'string' && data.error) ||
      text ||
      `Request failed (HTTP ${response.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function signup(
  baseUrl: string,
  payload: { fullName: string; email: string; password: string }
): Promise<AuthResponse> {
  const res = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AuthResponse>(res);
}

export async function login(
  baseUrl: string,
  payload: { email: string; password: string }
): Promise<AuthResponse> {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AuthResponse>(res);
}

export async function logout(baseUrl: string, token: string): Promise<MessageResponse> {
  const res = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  return parseJsonOrThrow<MessageResponse>(res);
}

export async function getMe(baseUrl: string, token: string): Promise<UserSummary> {
  const res = await fetch(`${baseUrl}/api/auth/me`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<UserSummary>(res);
}

export async function forgotPassword(
  baseUrl: string,
  email: string
): Promise<MessageResponse> {
  const res = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return parseJsonOrThrow<MessageResponse>(res);
}

export async function resetPassword(
  baseUrl: string,
  payload: { token: string; newPassword: string }
): Promise<MessageResponse> {
  const res = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<MessageResponse>(res);
}
