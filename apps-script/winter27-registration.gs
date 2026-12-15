// Winter/Spring '27 Rec League registration
// Bound to the Google Sheet "BW Bocce Winter '27 Rec League"
var SHEET_NAME = 'Registrations';
var SUBJECT = "Your Winter/Spring '27 Rec League registration";

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var p = e.parameter;
    if (p['bot-field']) return reply('success');

    var first = clean(p['First Name']);
    var last = clean(p['Last Name']);
    var email = clean(p['Email Address']);
    var phone = clean(p['Text Number']);
    if (!first || !last || !phone || !/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(email)) {
      return reply('error');
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (isDuplicate(sheet, first, last, email)) return reply('success');

    var played = (e.parameters['Played Previously'] || []).join(', ');
    sheet.appendRow([
      '',                                              // Player Rating A - D
      safe(first),
      safe(last),
      safe(email),
      safe(clean(p['Confirm Email Address'])),
      "'" + phone,
      "'" + clean(p['Confirm Text Number']),
      safe(played),
      '',                                              // Netlify ID (not used)
      'Pending',                                       // Confirmation Email
      new Date()                                       // Time Stamp
    ]);
    var row = sheet.getLastRow();

    var status = 'Sent';
    try {
      sendConfirmation(email, first);
    } catch (mailError) {
      status = 'Failed';
    }
    sheet.getRange(row, 10).setValue(status);
    return reply('success');
  } catch (err) {
    console.error(err);
    return reply('error');
  } finally {
    lock.releaseLock();
  }
}

function sendConfirmation(email, first) {
  MailApp.sendEmail({
    to: email,
    subject: SUBJECT,
    name: 'Bridgewater Bocce',
    body: 'Hello ' + first.slice(0, 40) + ',\n\n' +
      "Thank you for registering for the Bridgewater Bocce Winter/Spring '27 Rec League. " +
      'We will contact you with more information as the start of the schedule approaches.\n\n' +
      'Bridgewater Bocce'
  });
}

function isDuplicate(sheet, first, last, email) {
  var key = [first, last, email].join('|').toLowerCase();
  return sheet.getDataRange().getValues().slice(1).some(function (r) {
    return [clean(r[1]), clean(r[2]), clean(r[3])].join('|').toLowerCase() === key;
  });
}

function clean(value) {
  return String(value || '').trim();
}

// Stops typed text from being treated as a spreadsheet formula
function safe(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function reply(result) {
  return ContentService.createTextOutput(JSON.stringify({ result: result }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService.createTextOutput("Winter/Spring '27 registration is live.");
}

// Run this once by hand to grant permission and send yourself a sample email
function testSetup() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Tab "' + SHEET_NAME + '" not found.');
  sendConfirmation(Session.getEffectiveUser().getEmail(), 'Rick');
}
