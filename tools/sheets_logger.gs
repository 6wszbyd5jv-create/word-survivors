// Word Survivors playtest logger: a Google Apps Script web app that saves every run to a Google Sheet.
//
// SET UP (once, about 5 minutes):
//  1. Make a new Google Sheet (sheets.new). Name it "Word Survivors logs".
//  2. In the sheet: Extensions > Apps Script. Delete what is there, paste ALL of this file, click Save.
//  3. Click Deploy > New deployment. Type: Web app.
//       Execute as: Me.   Who has access: Anyone.
//     Click Deploy, allow access with your Google account, and copy the Web app URL (ends in /exec).
//  4. Give that URL to Kiro. Kiro puts it in index.html (LOG_URL) and pushes.
//
// The game sends each run here when it ends. One row per run: quick numbers in the first columns,
// the full log (JSON) in the last column. Kiro reads the newest runs with:  <URL>?n=20
// Changing this script later needs Deploy > Manage deployments > edit > New version (the URL stays the same).

const SHEET = 'runs';
const HEAD = ['received', 'tester', 'version', 'starter', 'difficulty', 'time (s)', 'level', 'kills', 'bosses', 'ended', 'last words', 'top weapon', 'log json'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}

function doPost(e) {
  try {
    const L = JSON.parse(e.postData.contents);
    const end = L.end || {};
    let top = '', best = 0;
    for (const k in (L.dealtTotal || {})) if (L.dealtTotal[k] > best) { best = L.dealtTotal[k]; top = k + ' (' + best + ')'; }
    const json = JSON.stringify(L);
    sheet_().appendRow([new Date(), L.tester || '', L.build || '', L.starter || '', ['Easy', 'Normal', 'Hard'][L.diff] || L.diff,
      end.t || 0, end.level || 0, end.kills || 0, end.bosses || 0, end.state || '', (end.lastWords || []).join(' '), top,
      json.length > 49000 ? json.slice(0, 49000) : json]);
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('error: ' + err);
  }
}

// GET <URL>?n=20  -> the newest n full logs as a JSON list (newest last)
function doGet(e) {
  const n = Math.min(200, Number((e && e.parameter && e.parameter.n) || 20));
  const sh = sheet_(), last = sh.getLastRow();
  if (last < 2) return ContentService.createTextOutput('[]').setMimeType(ContentService.MimeType.JSON);
  const from = Math.max(2, last - n + 1);
  const rows = sh.getRange(from, HEAD.length, last - from + 1, 1).getValues();
  const out = rows.map(r => { try { return JSON.parse(r[0]); } catch (x) { return null; } }).filter(Boolean);
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
