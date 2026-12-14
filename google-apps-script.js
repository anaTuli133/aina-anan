// Google Apps Script web app that stores RSVPs in a Google Sheet.
// Paste it into Extensions > Apps Script, then deploy it as a web app (see README).
const HEADERS = ['Date & Time', 'Full Name', 'Phone / Email', 'Side', 'Attending', 'Guests', 'Wishes', 'Kobul guess', 'Excited for'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName('RSVP');
    if (!sh) {
      sh = ss.getSheets()[0].setName('RSVP');
      sh.appendRow(HEADERS);
      sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#8a4a60').setFontColor('#ffffff');
      sh.setFrozenRows(1);
      sh.setColumnWidths(1, 1, 150); sh.setColumnWidths(2, 1, 200); sh.setColumnWidths(3, 1, 180); sh.setColumnWidths(4, 1, 170); sh.setColumnWidth(7, 400); sh.setColumnWidth(8, 120); sh.setColumnWidth(9, 260);
      const sum = ss.insertSheet('Summary');
      sum.getRange('A1:B3').setValues([['Total replies', '=COUNTA(RSVP!B2:B)'], ['Attending (replies)', '=COUNTIF(RSVP!E2:E,"Yes")'], ['Total guests', '=SUM(RSVP!F2:F)']]);
      sum.setColumnWidth(1, 200);
    }
    const guests = d.guests === '5+' ? 5 : Number(d.guests) || 0;
    // A leading apostrophe stops Sheets from dropping the zero in numbers like 017...
    const contact = d.contact ? "'" + d.contact : '';
    sh.appendRow([d.time, d.name, contact, d.side, d.attending, guests, d.note, d.guess || '', d.looking || '']);
    return ContentService.createTextOutput(JSON.stringify({ok: true})).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ok: false, error: String(err)})).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
