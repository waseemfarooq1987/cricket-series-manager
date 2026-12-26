function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || "{}");
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName("AppData") || ss.insertSheet("AppData");
    sh.clearContents();
    sh.getRange(1,1,1,3).setValues([["Last synced at","Payload JSON","Delivery count"]]);
    sh.getRange(2,1,1,3).setValues([[new Date(), JSON.stringify(payload), (payload.balls || []).length]]);
    return ContentService.createTextOutput(JSON.stringify({ok:true, deliveries:(payload.balls || []).length}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(err)}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName("AppData");
  if (!sh || sh.getLastRow() < 2) {
    return ContentService.createTextOutput(JSON.stringify({ok:true, data:null})).setMimeType(ContentService.MimeType.JSON);
  }
  var raw = sh.getRange(2,2).getValue();
  return ContentService.createTextOutput(JSON.stringify({ok:true,data:raw})).setMimeType(ContentService.MimeType.JSON);
}