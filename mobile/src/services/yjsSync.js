import * as Y from 'yjs';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export const uint8ToBase64 = (bytes) => {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += CHARS[(triple >> 18) & 63];
    out += CHARS[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? CHARS[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? CHARS[triple & 63] : '=';
  }
  return out;
};

export const base64ToUint8 = (b64) => {
  const clean = String(b64 || '').replace(/[^A-Za-z0-9+/=]/g, '');
  const padLen = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const out = new Uint8Array((clean.length * 3) / 4 - padLen);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c1 = CHARS.indexOf(clean[i]);
    const c2 = CHARS.indexOf(clean[i + 1]);
    const c3 = clean[i + 2] === '=' ? 0 : CHARS.indexOf(clean[i + 2]);
    const c4 = clean[i + 3] === '=' ? 0 : CHARS.indexOf(clean[i + 3]);
    const triple = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;
    if (p < out.length) out[p++] = (triple >> 16) & 255;
    if (p < out.length) out[p++] = (triple >> 8) & 255;
    if (p < out.length) out[p++] = triple & 255;
  }
  return out;
};

/**
 * Applies a minimal prefix/suffix text diff onto a Yjs Y.Text('code') CRDT
 * so simultaneous edits from Web and Android merge instead of overwriting each other.
 */
export const applyLocalTextToYDoc = (ydoc, nextText, origin = 'local-editor') => {
  const ytext = ydoc.getText('code');
  const prev = ytext.toString();
  if (prev === nextText) return null;

  let start = 0;
  const minLen = Math.min(prev.length, nextText.length);
  while (start < minLen && prev[start] === nextText[start]) start += 1;

  let prevEnd = prev.length;
  let nextEnd = nextText.length;
  while (prevEnd > start && nextEnd > start && prev[prevEnd - 1] === nextText[nextEnd - 1]) {
    prevEnd -= 1;
    nextEnd -= 1;
  }

  let captured = null;
  const listener = (upd, updOrigin) => {
    if (updOrigin === origin) captured = upd;
  };
  ydoc.on('update', listener);
  ydoc.transact(() => {
    if (prevEnd > start) ytext.delete(start, prevEnd - start);
    if (nextEnd > start) ytext.insert(start, nextText.slice(start, nextEnd));
  }, origin);
  ydoc.off('update', listener);
  return captured ? uint8ToBase64(captured) : null;
};

export const applyRemoteYUpdate = (ydoc, b64Update, origin = 'remote-sync') => {
  if (!b64Update) return ydoc.getText('code').toString();
  const bin = base64ToUint8(b64Update);
  Y.applyUpdate(ydoc, bin, origin);
  return ydoc.getText('code').toString();
};
