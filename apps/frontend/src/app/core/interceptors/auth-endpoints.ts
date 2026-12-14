/** Login, register and refresh: requests that must not carry (or try to refresh) an access token. */
export function isAuthEndpoint(url: string): boolean {
  return url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh');
}
