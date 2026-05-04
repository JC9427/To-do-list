const SPREADSHEET_ID = '1N-ltfazDyV8f9LI0oVt0WcWf7cIGMKLLekbR_UBzaiw';
const SHEET_NAME = 'Tasks';
const HEADERS = ['ID', '標題', '截止時間', '狀態', '備註', '建立時間', '最後同步時間'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    const tasks = Array.isArray(payload.tasks) ? payload.tasks : [];
    const sheet = getTasksSheet_();

    sheet.clearContents();
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);

    if (tasks.length > 0) {
      const syncedAt = new Date();
      const rows = tasks.map((task) => [
        task.id || '',
        task.title || '',
        task.deadline || '',
        task.status || '',
        task.notes || '',
        task.createdAt ? new Date(task.createdAt) : '',
        syncedAt,
      ]);
      sheet.getRange(2, 1, rows.length, HEADERS.length).setValues(rows);
    }

    return json_({ ok: true, count: tasks.length });
  } catch (error) {
    return json_({ ok: false, error: String(error) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, service: 'JessTask Google Sheets sync' });
}

function getTasksSheet_() {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  return spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
}

function json_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
