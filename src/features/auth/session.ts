import { createContext } from "react";
import { isAxiosError } from "axios";
import API from "../../services/http";
import type { Role } from "../../shared/layout/roleMenus";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  area: Role;
  zoneId: number | null;
  phone?: string;
  emailNotifications: boolean;
  smsNotifications: boolean;
}
export const AuthContext = createContext<SessionUser | null>(null);
let current: SessionUser | null = null;
let pending: Promise<SessionUser | null> | undefined;
const listeners = new Set<() => void>();
export function sessionUser() {
  return current;
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function setUser(user: SessionUser | null) {
  current = user;
  listeners.forEach((listener) => listener());
}
export function clearSession() {
  sessionStorage.removeItem("mdms.token");
  localStorage.removeItem("mdms.token");
  setUser(null);
}
window.addEventListener("storage", (event) => {
  if (event.key === "mdms.token" && !sessionStorage.getItem("mdms.token"))
    window.location.reload();
});
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const token =
      sessionStorage.getItem("mdms.token") ||
      localStorage.getItem("mdms.token");
    if (
      token &&
      error.response?.status === 401 &&
      error.config?.url !== "/auth/login" &&
      error.config?.headers?.Authorization === "Bearer " + token
    )
      clearSession();
    return Promise.reject(error);
  },
);
export function restoreSession() {
  if (
    !sessionStorage.getItem("mdms.token") &&
    !localStorage.getItem("mdms.token")
  )
    return Promise.resolve(null);
  pending ??= API.get<SessionUser>("/auth/session")
    .then(({ data }) => {
      setUser(data);
      return data;
    })
    .catch((error) => {
      if (!isAxiosError(error) || error.response?.status !== 401) throw error;
      clearSession();
      return null;
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
}
export function message(error: unknown) {
  return isAxiosError(error)
    ? error.response?.data?.message || "Could not reach the MDMS server."
    : "Could not complete the request.";
}
