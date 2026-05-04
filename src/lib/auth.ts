export interface JwtPayload {
  sub: string;
  email: string;
  name?: string;
  role?: string;
  exp: number;
  iat: number;
}

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  return localStorage.getItem('visago_token');
}

export function getUser(): JwtPayload | null {
  const token = getToken();
  if (!token) return null;
  const payload = decodeJwt(token);
  if (!payload) return null;
  if (payload.exp * 1000 < Date.now()) {
    localStorage.removeItem('visago_token');
    return null;
  }
  return payload;
}

export function logout() {
  localStorage.removeItem('visago_token');
  window.location.href = '/login';
}

export function isSuperAdmin(): boolean {
  const user = getUser();
  return user?.role === 'super_admin';
}
