import { getIdToken } from './firebase';
import { API_URL, SERVER_URL } from './config';

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

function readableError(error: unknown, fallback: string): string {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object') {
    const e = error as { formErrors?: string[]; fieldErrors?: Record<string, string[]> };
    const parts = [...(e.formErrors ?? []), ...Object.entries(e.fieldErrors ?? {}).map(([k, v]) => `${k}: ${v.join(', ')}`)];
    if (parts.length) return parts.join('\n');
  }
  return fallback;
}

const REQUEST_TIMEOUT_MS = 15000;

async function request<T = any>(path: string, options: RequestInit = {}, requiresAuth = true): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (requiresAuth) {
    const token = await getIdToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  // Give up after 15 seconds instead of waiting forever on a bad connection.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  let text: string;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers, signal: controller.signal });
    text = await res.text();
  } catch {
    throw new ApiError(`Can't reach the server at ${SERVER_URL}. Check that the computer running the app is on and on the same network, then try again.`, 0);
  } finally {
    clearTimeout(timer);
  }

  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) {
    throw new ApiError(readableError(data?.error, `Request failed (${res.status})`), res.status, data?.code);
  }
  return data as T;
}

export const api = {
  register: (idToken: string, fullName: string) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ idToken, fullName }) }, false),
  discardUnverified: (idToken: string) =>
    request('/auth/discard-unverified', { method: 'POST', body: JSON.stringify({ idToken }) }, false),
  sendVerification: (idToken: string) =>
    request('/auth/send-verification', { method: 'POST', body: JSON.stringify({ idToken }) }, false),
  getMe: () => request('/users/me'),
  updateMe: (data: any) => request('/users/me', { method: 'PUT', body: JSON.stringify(data) }),
  deleteMe: () => request('/users/me', { method: 'DELETE' }),
  searchProviders: (params: { skill?: string; category?: string; location?: string }) => {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v)) as Record<string, string>;
    return request(`/users/search?${new URLSearchParams(clean).toString()}`);
  },
  getPublicProfile: (userId: string) => request(`/users/${userId}`),
  listSkills: (q?: string) => request(`/skills${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  addMySkill: (data: any) => request('/users/me/skills', { method: 'POST', body: JSON.stringify(data) }),
  getMySkills: () => request('/users/me/skills'),
  createConnection: (providerId: string) =>
    request('/connections', { method: 'POST', body: JSON.stringify({ providerId }) }),
  listConnections: () => request('/connections'),
  respondToConnection: (connectionId: string, status: 'Accepted' | 'Declined') =>
    request(`/connections/${connectionId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  listConversations: () => request('/conversations'),
  getConversation: (conversationId: string) => request(`/conversations/${conversationId}`),
  getMessages: (conversationId: string) => request(`/conversations/${conversationId}/messages`),
  sendMessage: (conversationId: string, messageText: string) =>
    request(`/conversations/${conversationId}/messages`, { method: 'POST', body: JSON.stringify({ messageText }) }),
  markRead: (conversationId: string) => request(`/conversations/${conversationId}/read`, { method: 'POST' }),
  createAgreement: (data: any) =>
    request('/agreements', { method: 'POST', body: JSON.stringify(data) }),
  getAgreement: (id: string) => request(`/agreements/${id}`),
  updateAgreementStatus: (id: string, status: string) =>
    request(`/agreements/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  submitReview: (agreementId: string, rating: number, comment?: string) =>
    request(`/agreements/${agreementId}/reviews`, { method: 'POST', body: JSON.stringify({ rating, comment }) }),
};
