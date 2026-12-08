/**
 * P4P Manual Log — Google Apps Script backend
 * Sheet: P4P-Manual-Log (tabs: Log, Items, Surgeons, Summary)
 *
 * Deploy: Extensions ▸ Apps Script ▸ paste this file ▸ Deploy ▸ New deployment
 *         type = Web app, Execute as = Me, Who has access = Anyone
 *         copy the /exec URL into API_URL in index.html
 */

const SPREADSHEET_ID = '15Z0GLHJfP0mqUL4HjVK1YVoiOM4RiC8Zknd2k6_6yn8';
const TZ = 'Asia/Bangkok';

// Log columns (1-based)
const COL = { id:1, ts:2, date:3, month:4, surgeon:5, code:6, item:7, cat:8, qty:9, unit:10, ppu:11, pts:12, hn:13, note:14 };

function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }
function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getItems_() {
  const v = ss_().getSheetByName('Items').getDataRange().getValues();
  v.shift();
  return v.filter(r => r[0] && String(r[7]).toUpperCase() !== 'N').map(r => ({
    code: String(r[0]), name: String(r[1]), cat: String(r[2]), unit: String(r[3]),
    points: Number(r[4]) || 0, hn: String(r[5]).toUpperCase() === 'Y', row: r[6],
    icd: r[8] != null ? String(r[8]) : '', sub: r[9] != null ? String(r[9]) : ''
  }));
}

function getSurgeons_() {
  const v = ss_().getSheetByName('Surgeons').getDataRange().getValues();
  v.shift();
  return v.filter(r => r[0] && String(r[1]).toUpperCase() !== 'N').map(r => String(r[0]));
}

function listEntries_(surgeon, month) {
  const sh = ss_().getSheetByName('Log');
  const last = sh.getLastRow();
  if (last < 2) return [];
  const v = sh.getRange(2, 1, last - 1, 14).getDisplayValues();
  return v.filter(r => r[COL.surgeon-1] === surgeon && (!month || r[COL.month-1] === month))
    .map(r => ({
      id: r[0], ts: r[1], date: r[2], month: r[3], surgeon: r[4], code: r[5], item: r[6], cat: r[7],
      qty: Number(r[8]), unit: r[9], ppu: Number(r[10]), pts: Number(r[11]), hn: r[12], note: r[13]
    }))
    .sort((a, b) => (b.date + b.ts).localeCompare(a.date + a.ts));
}

function doGet(e) {
  try {
    const p = e.parameter || {};
    if (p.action === 'list') return out_({ ok: true, entries: listEntries_(p.surgeon || '', p.month || '') });
    return out_({ ok: true, items: getItems_(), surgeons: getSurgeons_() });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.action === 'add') return out_(addEntries_(body.entries || [body.entry]));
    if (body.action === 'delete') return out_(deleteEntry_(body.id, body.surgeon));
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function addEntries_(entries) {
  const sh = ss_().getSheetByName('Log');
  const items = {};
  getItems_().forEach(i => items[i.code] = i);
  const surgeons = getSurgeons_();
  const rows = [], saved = [];
  entries.forEach(en => {
    if (!en || !en.id) return;
    const it = items[en.code];
    if (!it) throw new Error('ไม่พบรายการ ' + en.code);
    if (surgeons.indexOf(en.surgeon) < 0) throw new Error('ไม่พบชื่อแพทย์ ' + en.surgeon);
    // idempotent: skip ids already saved (offline retries)
    if (sh.getLastRow() > 1 && sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(en.id).matchEntireCell(true).findNext()) {
      saved.push(en.id); return;
    }
    const qty = Math.max(0, Number(en.qty) || 0);
    if (!qty) throw new Error('จำนวนต้องมากกว่า 0');
    const date = String(en.date || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'));
    rows.push([
      en.id, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'), date, date.slice(0, 7),
      en.surgeon, it.code, it.name, it.cat, qty, it.unit, it.points,
      Math.round(qty * it.points * 100) / 100, en.hn ? String(en.hn) : '', en.note ? String(en.note) : ''
    ]);
    saved.push(en.id);
  });
  if (rows.length) {
    const start = sh.getLastRow() + 1;
    sh.getRange(start, 3, rows.length, 2).setNumberFormat('@');
    sh.getRange(start, 13, rows.length, 1).setNumberFormat('@');
    sh.getRange(start, 1, rows.length, 14).setValues(rows);
  }
  return { ok: true, saved: saved };
}

function deleteEntry_(id, surgeon) {
  const sh = ss_().getSheetByName('Log');
  if (sh.getLastRow() < 2) return { ok: false, error: 'not found' };
  const cell = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  if (!cell) return { ok: true, deleted: false };
  const r = cell.getRow();
  if (sh.getRange(r, COL.surgeon).getValue() !== surgeon) return { ok: false, error: 'ลบได้เฉพาะรายการของตนเอง' };
  sh.deleteRow(r);
  return { ok: true, deleted: true };
}

/** Run once from the editor to check access. */
function test_() {
  Logger.log(JSON.stringify({ items: getItems_().length, surgeons: getSurgeons_() }));
}
