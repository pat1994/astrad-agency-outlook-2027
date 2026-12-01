/**
 * ASTRAD B2B Agency Outlook 2027: response collector.
 *
 * Bound to the Google Sheet "ASTRAD Agency Outlook 2027 – Responses".
 * Deploy as a Web app (Execute as: Me, Who has access: Anyone).
 * The questionnaire POSTs one JSON object per submission (Content-Type text/plain,
 * so the browser skips the CORS preflight). Each submission becomes one row.
 */

var SHEET_NAME = 'Responses';
var HONEYPOT_FIELD = 'company_fax';

// Default column order, used only to create the header row in an empty sheet.
// After that, each answer goes into the column whose header matches its key,
// so you can add, remove or reorder columns in the Sheet without redeploying.
var HEADERS = [
  'timestamp', 'ref', 'name', 'title', 'agency', 'website', 'country', 'email',
  'quote_permission', 'consent',
  'q1_ctv', 'q1_display', 'q1_dooh', 'q1_audio', 'q1_video', 'q1_linkedin', 'q1_other_social',
  'q1_search', 'q1_ai_ads',
  'q2_biggest_shift', 'q3_overrated', 'q4_testing', 'q5_ai', 'q6_client_asks',
  'q7a_ctv_performance', 'q7b_walled_gardens', 'q7c_ai_headcount', 'q7d_platform_fees',
  'q8_attribution', 'q9_advice', 'user_agent'
];

var MAX_CELL_LENGTH = 10000;

function doPost(e) {
  var data;
  try {
    data = JSON.parse(e && e.postData && e.postData.contents ? e.postData.contents : '{}');
  } catch (err) {
    return json_({ status: 'error', message: 'invalid json' });
  }

  // Spam: honeypot filled -> drop silently, but answer "ok" so bots learn nothing.
  if (data[HONEYPOT_FIELD]) {
    return json_({ status: 'ok' });
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
  } catch (err) {
    return json_({ status: 'error', message: 'busy, please retry' });
  }

  try {
    var sheet = getSheet_();
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    }
    var lastCol = sheet.getLastColumn();
    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
    var row = headers.map(function (key) {
      var value = key === 'timestamp' && !data.timestamp ? new Date().toISOString() : data[key];
      return clean_(value);
    });
    sheet.appendRow(row);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  return json_({ status: 'ok' });
}

function doGet() {
  return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

// Stringify, trim, cap length, and stop text that starts with = + - @ from
// being run as a spreadsheet formula (a leading apostrophe is hidden by Sheets).
function clean_(value) {
  if (value === undefined || value === null) return '';
  var s = String(value).trim().slice(0, MAX_CELL_LENGTH);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
