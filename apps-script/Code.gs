/**
 * ASTRAD B2B Agency Outlook 2027: response collector.
 *
 * Bound to the Google Sheet "ASTRAD Agency Outlook 2027 – Responses".
 * Deploy as a Web app (Execute as: Me, Who has access: Anyone).
 * The questionnaire POSTs one JSON object per submission (Content-Type text/plain,
 * so the browser skips the CORS preflight). Each submission becomes one row.
 *
 * Photos: if the respondent uploads a photo, the page sends it as a base64 JPEG
 * in `photo_data`. The script saves it to the Drive folder PHOTO_FOLDER_NAME
 * (created next to this Sheet on first use) and writes the file's link into the
 * `photo_url` column. The photo itself is never written into the Sheet.
 * Run `setup` once from the editor to grant Drive access and create the folder.
 */

var SHEET_NAME = 'Responses';
var HONEYPOT_FIELD = 'company_fax';
var PHOTO_FOLDER_NAME = 'ASTRAD Agency Outlook 2027 – Photos';
var PHOTO_MAX_BYTES = 8 * 1024 * 1024;

// Default column order, used only to create the header row in an empty sheet.
// After that, each answer goes into the column whose header matches its key,
// so you can add, remove or reorder columns in the Sheet without redeploying.
var HEADERS = [
  'timestamp', 'ref', 'name', 'title', 'agency', 'country', 'email',
  'quote_permission', 'photo_url', 'consent',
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

  // Save the photo first (outside the lock, it can take a second or two).
  data.photo_url = '';
  if (data.photo_data) {
    try {
      data.photo_url = savePhoto_(data);
    } catch (err) {
      data.photo_url = 'upload failed: ' + err.message;
    }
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

// Run once from the Apps Script editor (select "setup", click Run) to grant
// Drive access and create the photo folder.
function setup() {
  var folder = getPhotoFolder_();
  Logger.log('Photo folder: ' + folder.getUrl());
}

function savePhoto_(data) {
  var bytes = Utilities.base64Decode(String(data.photo_data));
  if (bytes.length > PHOTO_MAX_BYTES) throw new Error('photo too large');
  // Only accept JPEG (the page always converts to JPEG): starts with FF D8 FF.
  if (bytes.length < 3 || bytes[0] !== -1 || bytes[1] !== -40 || bytes[2] !== -1) {
    throw new Error('not a JPEG');
  }
  var stamp = String(data.timestamp || new Date().toISOString()).replace(/[:.]/g, '-');
  var who = String(data.photo_name || data.name || 'photo').replace(/[^\w\- ]+/g, '').trim().slice(0, 60) || 'photo';
  var blob = Utilities.newBlob(bytes, 'image/jpeg', stamp + ' ' + who + '.jpg');
  var file = getPhotoFolder_().createFile(blob);
  return file.getUrl();
}

function getPhotoFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (err) { /* deleted or moved: create a new one */ }
  }
  var parents = DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId()).getParents();
  var parent = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  var folder = parent.createFolder(PHOTO_FOLDER_NAME);
  props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  return folder;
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
