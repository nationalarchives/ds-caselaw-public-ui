/*
 * Applies the visitor's saved homepage search scope.
 *
 * The server always renders "All courts" checked, so the homepage can be cached
 * without depending on the preference cookie. This is inlined into home.jinja straight
 * after the radios (see search_scope_restore.inline.ts), so the saved choice is in
 * place before the page is painted and before the visitor can interact with it.
 *
 * It is compiled to a standalone inline script, so keep it small and free of imports
 * from modules with side effects.
 */

export const HOMEPAGE_SEARCH_FORM_ID = "analytics-search-form";
export const SEARCH_SCOPE_PREFERENCE_COOKIE = "search_scope_preference";

// "All courts" is the server-rendered default, so only this value needs applying.
// It is plain ASCII, so the cookie holds it unencoded.
const HIGHER_COURTS = "higher_courts";

export function savedScopeIsHigherCourts(
  cookieString: string = document.cookie,
): boolean {
  return cookieString
    .split(/;\s*/)
    .includes(`${SEARCH_SCOPE_PREFERENCE_COOKIE}=${HIGHER_COURTS}`);
}

export function restoreSavedScope(
  form: ParentNode | null,
  cookieString?: string,
): void {
  if (!form || !savedScopeIsHigherCourts(cookieString)) return;

  const radio = form.querySelector<HTMLInputElement>(
    `input[name="scope"][value="${HIGHER_COURTS}"]`,
  );
  if (radio) radio.checked = true;
}
