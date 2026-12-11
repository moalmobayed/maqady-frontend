/**
 * Pages under `/admin` that open without a staff session: the staff invite and password-reset
 * emails link to `/admin/set-password`, which the member opens signed out. Shared by `proxy.ts`
 * and the root layout, so it must stay free of server-only imports.
 */
export const STAFF_SET_PASSWORD_PATH = "/admin/set-password";

export function isPublicAdminPage(pathname: string): boolean {
  return pathname === STAFF_SET_PASSWORD_PATH || pathname === `${STAFF_SET_PASSWORD_PATH}/`;
}
