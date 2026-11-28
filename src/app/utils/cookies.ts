/**
 * Pure client-side cookie helper utilities.
 */

/**
 * Sets a cookie in the user's browser.
 * @param name The name of the cookie key.
 * @param value The content value to write (will be serialized if object).
 * @param days The number of days before this cookie expires.
 */
export function setCookie(name: string, value: any, days: number = 30): void {
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  
  const serializedValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
  document.cookie = `${name}=${encodeURIComponent(serializedValue)};expires=${expires.toUTCString()};path=/;SameSite=Lax;Secure`;
}

/**
 * Retrieves a cookie value by key.
 * @param name The name of the cookie key.
 * @returns The parsed cookie content, or null if missing.
 */
export function getCookie(name: string): string | null {
  const nameEQ = `${name}=`;
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) {
      return decodeURIComponent(c.substring(nameEQ.length, c.length));
    }
  }
  return null;
}

/**
 * Safely deletes a cookie value by key.
 * @param name The name of the cookie key to purge.
 */
export function deleteCookie(name: string): void {
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;SameSite=Lax;Secure`;
}
