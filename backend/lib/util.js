'use strict';
class HttpError extends Error { constructor(status, msg, code) { super(msg); this.status = status; this.code = code; } }
const SUBJECTS = ['ac', 'bs', 'ec', 'st'];
const STD = ['11', '12'];
const MEDIUM = ['en', 'gu'];
// Plain text from a student: trimmed, single line, no markup characters, limited length.
function cleanText(v, max) {
  if (v == null) return '';
  return String(v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
const num = (v, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
const today = (now) => new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10);   // India date (IST)
module.exports = { HttpError, SUBJECTS, STD, MEDIUM, cleanText, num, today };
