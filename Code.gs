function doPost(e) {
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    writeTable_(ss, "AppData", [["Last synced at","Payload JSON","Delivery count"], [new Date(), JSON.stringify(payload), (payload.balls || []).length]]);
    var t = payload.tournament || {};
    writeTable_(ss, "Tournament", [["Tournament name","Format","Default overs","Last synced"], [t.name || "Cricket Tournament", t.format || "custom", t.defaultOvers || 10, new Date()]]);
    var teams = [["Team name"]];
    (payload.teams || []).forEach(function(x){ teams.push([x]); });
    writeTable_(ss, "Teams", teams);
    var players = [["Player name","Team","Role","Jersey number"]];
    (payload.players || []).forEach(function(p){
      var d = (payload.playerDetails || {})[p[1] + "|" + p[0]] || {};
      players.push([p[0], p[1], d.role || "", d.jersey || ""]);
    });
    writeTable_(ss, "Players", players);
    var fixtures = [["Match ID","Round","Team A","Team B","Overs","Completed","Result","Summary"]];
    (payload.matches || []).forEach(function(m){ fixtures.push([m.id || "",m.round || "",m.a || "",m.b || "",m.overs || 10,!!m.completed,m.result || "",m.summary || ""]); });
    writeTable_(ss, "Fixtures", fixtures);
    var deliveries = [["Match ID","Innings","Ball type","Batting team","Bowling team","Striker","Non-striker","Bowler","Batter runs","Extras","Total","Legal ball","Wicket","Dismissed batter","Dismissal"]];
    (payload.balls || []).forEach(function(b){ deliveries.push([b.match || "",b.innings || "",b.type || "",b.battingTeam || "",b.bowlingTeam || "",b.striker || "",b.non || "",b.bowler || "",b.batter || 0,b.extra || 0,b.total || 0,!!b.legal,!!b.wicket,b.dismissed || "",b.dismissal || ""]); });
    writeTable_(ss, "Deliveries", deliveries);
    return json_({ok:true, deliveries:(payload.balls || []).length, teams:teams.length-1, players:players.length-1, fixtures:fixtures.length-1});
  } catch (err) {
    return json_({ok:false,error:String(err)});
  }
}
function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName("AppData");
  if (!sh || sh.getLastRow() < 2) return json_({ok:true,data:null});
  return json_({ok:true,data:sh.getRange(2,2).getValue()});
}
function writeTable_(ss, name, rows) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clearContents();
  if (rows.length && rows[0].length) sh.getRange(1,1,rows.length,rows[0].length).setValues(rows);
  sh.setFrozenRows(1);
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
