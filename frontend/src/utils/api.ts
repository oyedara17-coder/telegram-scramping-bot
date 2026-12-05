const DEFAULT_API_URL = 'https://oyedara17-stepyzoid-backend.hf.space';

export const getApiUrl = () => {
  return process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;
};

export type ApiBody = Record<string, unknown>;

export const readApiBody = async (response: Response): Promise<ApiBody> => {
  const text = await response.text();
  let parsed: unknown = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    if (response.status >= 500) {
      throw new Error(
        `The backend is unavailable (HTTP ${response.status}). It may be starting, sleeping, or in error. Check the backend deployment and try again.`,
      );
    }
    throw new Error('The backend returned an unexpected response. Try again.');
  }
  return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as ApiBody) : {};
};

export const getErrorDetail = (body: ApiBody, fallback: string) =>
  typeof body.detail === 'string' ? body.detail : fallback;

export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const baseUrl = getApiUrl();
  const url = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = new Headers(options.headers);

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
      console.warn('Unauthorized access detected. Redirecting to login...');
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
      throw new Error('Unauthorized');
    }

    return response;
  } catch (err) {
    console.error(`API Fetch Error [${url}]:`, err);
    throw err;
  }
};
