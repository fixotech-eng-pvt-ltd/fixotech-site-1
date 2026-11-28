import { isAuthed } from '../lib/auth.mjs';
import { mode, SETUP_MSG_FN } from '../lib/store.mjs';
import { send } from '../lib/http.mjs';
export default function handler(req, res) { send(res, 200, { authed: isAuthed(req), mode: mode(), ...(mode() === 'setup' ? { message: SETUP_MSG_FN() } : {}) }); }
