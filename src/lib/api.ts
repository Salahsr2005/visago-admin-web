export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const apiFetch = async <T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = localStorage.getItem('visago_token');
  const isFormData = options.body instanceof FormData;
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const contentType = res.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');

  if (!res.ok) {
    let errorMessage = `Request failed: ${res.status}`;
    try {
      if (isJson) {
        const body = await res.json().catch(() => null);
        errorMessage = body?.message || body?.error || errorMessage;
      } else {
        errorMessage = await res.text();
      }
    } catch (e) {
      // Fallback
    }
    throw new ApiError(errorMessage, res.status);
  }

  if (res.status === 204) return null as T;
  
  if (isJson) {
    try {
      return await res.clone().json();
    } catch (e) {
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch (e2) {
        return text as unknown as T;
      }
    }
  } else {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch (e) {
      return text as unknown as T;
    }
  }
};

export const api = {
  get: <T = any>(path: string) => apiFetch<T>(path),
  post: <T = any>(path: string, data: any) =>
    apiFetch<T>(path, { method: 'POST', body: JSON.stringify(data) }),
  put: <T = any>(path: string, data: any) =>
    apiFetch<T>(path, { method: 'PUT', body: JSON.stringify(data) }),
  patch: <T = any>(path: string, data?: any) =>
    apiFetch<T>(path, { method: 'PATCH', body: data ? JSON.stringify(data) : undefined }),
  delete: <T = any>(path: string) =>
    apiFetch<T>(path, { method: 'DELETE' }),
  upload: <T = any>(path: string, formData: FormData, method: 'POST' | 'PUT' | 'PATCH' = 'POST') =>
    apiFetch<T>(path, { method, body: formData }),
  
  auditLogs: {
    getAll: (params: any) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/audit-logs?${query}`);
    },
    getStats: () => apiFetch('/audit-logs/stats'),
    getByEntity: (entityId: string, entity?: string) => 
      apiFetch(`/audit-logs/entity/${entityId}${entity ? `?entity=${entity}` : ''}`),
    getById: (id: string) => apiFetch(`/audit-logs/${id}`),
    purge: (daysOld: number) => 
      apiFetch('/audit-logs/purge', { method: 'DELETE', body: JSON.stringify({ daysOld }) }),
  },

  companies: {
    getAll: (params: any = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/companies?${query}`);
    },
    getById: (id: string) => apiFetch(`/companies/${id}`),
    create: (data: any) => api.post('/companies', data),
    update: (id: string, data: any) => api.put(`/companies/${id}`, data),
    delete: (id: string) => api.delete(`/companies/${id}`),
  },

  departments: {
    getAll: (params: any = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/departments?${query}`);
    },
    getById: (id: string) => apiFetch(`/departments/${id}`),
    create: (data: any) => api.post('/departments', data),
    update: (id: string, data: any) => api.put(`/departments/${id}`, data),
    delete: (id: string) => api.delete(`/departments/${id}`),
  },

  blogs: {
    posts: {
      getAll: () => api.get('/blogs/posts'),
      getById: (id: string) => api.get(`/blogs/posts/${id}`),
      create: (data: any) => api.post('/blogs/posts', data),
      update: (id: string, data: any) => api.patch(`/blogs/posts/${id}`, data),
      delete: (id: string) => api.delete(`/blogs/posts/${id}`),
    },
    categories: {
      getAll: () => api.get('/blogs/category'),
      create: (data: any) => api.post('/blogs/category', data),
      update: (id: string, data: any) => api.patch(`/blogs/category/${id}`, data),
      toggle: (id: string) => api.patch(`/blogs/category/${id}/toggle`),
      delete: (id: string) => api.delete(`/blogs/category/${id}`),
    },
    tags: {
      getAll: () => api.get('/blogs/tags'),
      create: (data: any) => api.post('/blogs/tags', data),
      update: (id: string, data: any) => api.patch(`/blogs/tags/${id}`, data),
      delete: (id: string) => api.delete(`/blogs/tags/${id}`),
    },
  },

  statistics: {
    overview: (params: any = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/statistics/overview${query ? `?${query}` : ''}`);
    },
    applications: (params: any = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/statistics/applications${query ? `?${query}` : ''}`);
    },
    revenue: (params: any = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/statistics/revenue${query ? `?${query}` : ''}`);
    },
    destinations: () => apiFetch('/statistics/destinations'),
    services: () => apiFetch('/statistics/services'),
    users: () => apiFetch('/statistics/users'),
  },

  transactions: {
    getAll: (params: any = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/transactions${query ? `?${query}` : ''}`);
    },
    getById: (id: string) => apiFetch(`/transactions/${id}`),
    getSummary: (params: any = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/transactions/summary${query ? `?${query}` : ''}`);
    },
    create: (data: any) => api.post('/transactions', data),
    update: (id: string, data: any) => api.put(`/transactions/${id}`, data),
    delete: (id: string) => api.delete(`/transactions/${id}`),
  },

  receipts: {
    getById: (id: string) => api.get(`/receipt/${id}`),
    getByApplicationId: (applicationId: string) => api.get(`/receipt/application/${applicationId}`),
    verify: (id: string) => api.patch(`/receipt/${id}`, { status: 'verified' }),
    reject: (id: string, reason: string) => api.patch(`/receipt/${id}`, { status: 'rejected', rejectionReason: reason }),
  },

  payments: {
    getAll: (params: any = {}) => {
      const query = new URLSearchParams(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])
      ).toString();
      return apiFetch(`/payments${query ? `?${query}` : ''}`);
    },
    getById: (id: string) => apiFetch(`/payments/${id}`),
    create: (data: any) => api.post('/payments', data),
    update: (id: string, data: any) => api.put(`/payments/${id}`, data),
    delete: (id: string) => api.delete(`/payments/${id}`),
  },
};
