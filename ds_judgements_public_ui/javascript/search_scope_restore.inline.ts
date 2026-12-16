// Inlined into home.jinja straight after the scope radios; see inline_script() in
// judgments/inline_scripts.py and vite.inline.config.mjs.
import {
  HOMEPAGE_SEARCH_FORM_ID,
  restoreSavedScope,
} from "./search_scope_restore";

restoreSavedScope(document.getElementById(HOMEPAGE_SEARCH_FORM_ID));
