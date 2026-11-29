import { isAuthed, configState } from '../lib/auth.mjs';
import { mode, SETUP_MSG_FN } from '../lib/store.mjs';
import { send } from '../lib/http.mjs';
export default function handler(req, res) {
  const m = mode();
  send(res, 200, { authed: isAuthed(req), mode: m, ...(m === 'setup' ? { message: SETUP_MSG_FN() } : {}), settings: configState() });
}
