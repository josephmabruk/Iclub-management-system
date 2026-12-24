const KEY = "iclub.token";

export const getToken = () =>
  typeof window === "undefined" ? null : window.sessionStorage.getItem(KEY);

export const setToken = (token: string) =>
  window.sessionStorage.setItem(KEY, token);

export const clearToken = () => window.sessionStorage.removeItem(KEY);
