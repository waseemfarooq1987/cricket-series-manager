/**
 * Cricket Series Manager — archive backend candidate v2
 * Candidate only. Do not deploy until copied-sheet Apps Script tests pass.
 * Design: validate first, serialize writes with ScriptLock, write payload tabs,
 * commit metadata last, and update/merge the archive index last.
 */
function doPost(e) {
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (payload.action === "syncTournaments") return syncTournamentArchives_(payload);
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
  } catch (err) { return json_({ok:false,error:String(err)}); }
}

function doGet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = e && e.parameter ? e.parameter.action : "";
    if (action === "capabilities") return json_({ok:true,tournamentArchiveVersion:2});
    if (action === "listTournaments") {
      var index = ss.getSheetByName("Tournament Archive");
      if (!index || index.getLastRow() < 2) return json_({ok:true,tournaments:[]});
      var rows = index.getRange(2,1,index.getLastRow()-1,Math.max(7,index.getLastColumn())).getValues();
      return json_({ok:true,tournaments:rows.map(function(r){return {id:String(r[0]),name:String(r[1]),archived:!!r[2],updatedAt:String(r[3]),deliveries:Number(r[4])||0,revision:parseArchiveRevision_(r[6])};})});
    }
    if (action === "getTournament") return getTournamentArchive_(ss, String((e.parameter && e.parameter.id) || ""));
    var sh = ss.getSheetByName("AppData");
    if (!sh || sh.getLastRow() < 2) return json_({ok:true,data:null});
    return json_({ok:true,data:sh.getRange(2,2).getValue()});
  } catch (err) { return json_({ok:false,error:String(err)}); }
}

function syncTournamentArchives_(payload) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return json_({ok:false,error:"Archive sync is busy. No changes were made; retry shortly."});
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var incoming = Array.isArray(payload.tournaments) ? payload.tournaments : null;
    if (!incoming) throw new Error("tournaments must be an array");
    var seen = Object.create(null), prepared = [], total = 0;
    // Validate the complete request before touching any sheet.
    incoming.forEach(function(item, i) {
      if (!item || typeof item.id !== "string" || !item.id.trim()) throw new Error("Invalid tournament id at position " + i);
      var id = item.id.trim();
      if (seen[id]) throw new Error("Duplicate tournament id in request: " + id);
      seen[id] = true;
      var d = item.data;
      if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("Missing tournament data for " + id);
      ["teams","players","matches","balls"].forEach(function(k){ if (!Array.isArray(d[k])) throw new Error("Invalid " + k + " array for " + id); });
      d.teams.forEach(function(team){if(typeof team!=="string"||!team.trim())throw new Error("Invalid team record for " + id);});
      d.players.forEach(function(player){if(!Array.isArray(player)||player.length<2||typeof player[0]!=="string"||typeof player[1]!=="string")throw new Error("Invalid player record for " + id);});
      d.matches.forEach(function(match){if(!match||typeof match!=="object"||Array.isArray(match))throw new Error("Invalid fixture record for " + id);});
      d.balls.forEach(function(ball){if(!ball||typeof ball!=="object"||Array.isArray(ball))throw new Error("Invalid delivery record for " + id);});
      var snapshot = JSON.stringify(d);
      if (snapshot.length > 1200000) throw new Error("Tournament " + id + " is too large for the current archive limit");
      if (!Number.isInteger(item.baseRevision) || item.baseRevision < 0) throw new Error("Missing or invalid baseRevision for " + id + ". Refresh archive list before syncing.");
      var key = archiveKey_(id), checksum = sha256Hex_(snapshot);
      // Versioned storage tabs keep the previous committed archive intact until index switch.
      var prefix = "Archive_" + key + "_" + checksum.slice(0,12) + "_";
      prepared.push({id:id,item:item,data:d,snapshot:snapshot,checksum:checksum,key:key,prefix:prefix,baseRevision:item.baseRevision});
      total += d.balls.length;
    });

    // Preserve records already present in the remote index; update only IDs in this payload.
    var merged = readArchiveIndex_(ss), now = new Date();
    Object.keys(merged).forEach(function(id){if(merged[id].revision===null)throw new Error("INVALID_REMOTE_REVISION for " + id + ". Repair the archive index before syncing.");});
    // Check the whole batch before the first write; stale clients must refresh.
    prepared.forEach(function(p) {
      var current = merged[p.id] ? merged[p.id].revision : 0;
      if (current === null) throw new Error("INVALID_REMOTE_REVISION for " + p.id + ". Repair the archive index before syncing.");
      if (p.baseRevision !== current) throw new Error("REVISION_CONFLICT for " + p.id + ": client base " + p.baseRevision + ", server current " + current + ". Refresh and reconcile before syncing.");
      p.nextRevision = current + 1;
      // Every committed revision gets fresh tabs, even when the JSON snapshot is identical.
      // This prevents a failed retry from clearing the currently indexed archive in place.
      p.prefix = archiveStoragePrefix_(p.key, p.nextRevision, p.checksum);
    });
    prepared.forEach(function(p) {
      var d=p.data, details=d.playerDetails||{}, chunks=[["Chunk number","JSON data"]];
      for(var i=0;i<p.snapshot.length;i+=45000) chunks.push([chunks.length,p.snapshot.slice(i,i+45000)]);
      var roster=[["Record type","Name","Team","Role","Jersey"]];
      d.teams.forEach(function(t){roster.push(["TEAM",String(t),"","",""]);});
      d.players.forEach(function(player){
        if(!Array.isArray(player)||player.length<2) throw new Error("Invalid player record in tournament " + p.id);
        var pd=details[player[1]+"|"+player[0]]||{};
        roster.push(["PLAYER",String(player[0]),String(player[1]),pd.role||"",pd.jersey||""]);
      });
      var fixtures=[["Match ID","Round","Team A","Team B","Overs","Completed","Result","Summary"]];
      d.matches.forEach(function(m){fixtures.push([m.id||"",m.round||"",m.a||"",m.b||"",m.overs||10,!!m.completed,m.result||"",m.summary||""]);});
      var deliveries=[["Match ID","Innings","Ball type","Batting team","Bowling team","Striker","Non-striker","Bowler","Batter runs","Extras","Total","Legal ball","Wicket","Dismissed batter","Dismissal","Delivery ID"]];
      d.balls.forEach(function(b){deliveries.push([b.match||"",b.innings||"",b.type||"",b.battingTeam||"",b.bowlingTeam||"",b.striker||"",b.non||"",b.bowler||"",Number(b.batter)||0,Number(b.extra)||0,(b.total!==undefined?Number(b.total):(Number(b.batter)||0)+(Number(b.extra)||0)),b.legal===true,b.wicket===true,b.dismissed||"",b.dismissal||"",b.id||""]);});
      // Write data tabs first. Meta is the commit marker and is written only after all data tabs.
      writeManaged_(ss,p.prefix+"State",chunks);
      writeManaged_(ss,p.prefix+"Roster",roster);
      writeManaged_(ss,p.prefix+"Fixtures",fixtures);
      writeManaged_(ss,p.prefix+"Deliveries",deliveries);
      writeManaged_(ss,p.prefix+"Meta",[["Tournament ID","Tournament name","Archived","Last synced","Format","Default overs","Checksum SHA256","Chunk count","Snapshot length"],[p.id,d.tournamentName||p.item.name||"Tournament",!!p.item.archived,now,d.tournamentFormat||"custom",Number(d.defaultOvers)||10,p.checksum,chunks.length-1,p.snapshot.length]]);
      merged[p.id]={id:p.id,name:d.tournamentName||p.item.name||"Tournament",archived:!!p.item.archived,updatedAt:now,deliveries:d.balls.length,storageKey:p.prefix,revision:p.nextRevision};
    });
    var ids=Object.keys(merged).sort(), indexRows=[["Tournament ID","Tournament name","Archived","Last synced","Delivery count","Storage key","Revision"]];
    ids.forEach(function(id){var x=merged[id];indexRows.push([x.id,x.name,!!x.archived,x.updatedAt||now,Number(x.deliveries)||0,x.storageKey||"",Number(x.revision)||0]);});
    // Index is updated last. A failure before this point leaves the previous index intact.
    writeManaged_(ss,"Tournament Archive",indexRows);
    return json_({ok:true,tournaments:prepared.length,deliveries:total,indexTournaments:ids.length,revisions:prepared.map(function(p){return {id:p.id,revision:p.nextRevision};}),message:"Archive sync completed with revision checks. Existing remote index entries were preserved."});
  } catch (err) { return json_({ok:false,error:String(err)}); }
  finally { lock.releaseLock(); }
}

function getTournamentArchive_(ss,id) {
  if(!id) return json_({ok:false,error:"Missing tournament id"});
  var index=ss.getSheetByName("Tournament Archive"), storageKey="";
  if(index&&index.getLastRow()>1){var rows=index.getRange(2,1,index.getLastRow()-1,Math.max(6,index.getLastColumn())).getValues();for(var i=0;i<rows.length;i++){if(String(rows[i][0])===id){storageKey=String(rows[i][5]||"");break;}}}
  if(!storageKey) return json_({ok:false,error:"Archive storage pointer missing. This may be a legacy archive; sync it again from a device before restoring."});
  var prefix=storageKey, meta=readRows_(ss,prefix+"Meta");
  if(!meta.length) return json_({ok:false,error:"Tournament archive not found"});
  // Exact ID check prevents sanitized/hash-key collisions returning another tournament.
  if(String(meta[0][0])!==id) return json_({ok:false,error:"Archive key mismatch. Refusing to return another tournament's data."});
  var chunks=readRows_(ss,prefix+"State"), expectedCount=Number(meta[0][7])||0, expectedLength=Number(meta[0][8])||0;
  if(chunks.length!==expectedCount) return json_({ok:false,error:"Archive is incomplete: chunk count mismatch."});
  chunks.sort(function(a,b){return Number(a[0])-Number(b[0]);});
  var snapshot=chunks.map(function(r){return String(r[1]||"");}).join("");
  if(snapshot.length!==expectedLength || sha256Hex_(snapshot)!==String(meta[0][6]||"")) return json_({ok:false,error:"Archive integrity check failed. Restore cancelled."});
  var data;
  try { data=JSON.parse(snapshot); } catch(e) { return json_({ok:false,error:"Archive JSON is invalid. Restore cancelled."}); }
  var revision=0;
  if(index&&index.getLastRow()>1){var ix=index.getRange(2,1,index.getLastRow()-1,Math.max(7,index.getLastColumn())).getValues();for(var ri=0;ri<ix.length;ri++){if(String(ix[ri][0])===id){revision=parseArchiveRevision_(ix[ri][6]);break;}}}
  return json_({ok:true,tournament:{id:id,name:String(meta[0][1]),archived:meta[0][2]===true,revision:revision,data:data}});
}

function archiveKey_(id) {
  var clean=String(id).replace(/[^A-Za-z0-9_-]/g,"").slice(0,24)||"id";
  return clean+"_"+sha256Hex_(String(id)).slice(0,16);
}
function archiveStoragePrefix_(key, revision, checksum) {
  return "Archive_" + key + "_r" + revision + "_" + String(checksum).slice(0,12) + "_";
}
function sha256Hex_(value) {
  var bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(value),Utilities.Charset.UTF_8);
  return bytes.map(function(b){var v=(b+256)%256;return (v<16?"0":"")+v.toString(16);}).join("");
}
function parseArchiveRevision_(value) {
  if (value === null || value === undefined || (typeof value === "string" && !value.trim())) return 0;
  var n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : null;
}
function readArchiveIndex_(ss) {
  var sh=ss.getSheetByName("Tournament Archive"), out=Object.create(null);
  if(!sh||sh.getLastRow()<2)return out;
  sh.getRange(2,1,sh.getLastRow()-1,Math.max(7,sh.getLastColumn())).getValues().forEach(function(r){
    var id=String(r[0]||""); if(!id)return;
    if(Object.prototype.hasOwnProperty.call(out,id)) throw new Error("Duplicate tournament ID in archive index: " + id);
    out[id]={id:id,name:String(r[1]||"Tournament"),archived:!!r[2],updatedAt:r[3]||new Date(),deliveries:Number(r[4])||0,storageKey:String(r[5]||""),revision:parseArchiveRevision_(r[6])};
  });
  return out;
}
function writeManaged_(ss,name,rows) {
  var sh=ss.getSheetByName(name)||ss.insertSheet(name);
  sh.clearContents();
  if(rows.length) sh.getRange(1,1,rows.length,rows[0].length).setValues(rows);
  sh.setFrozenRows(1);
}
function readRows_(ss,name) {
  var sh=ss.getSheetByName(name);
  if(!sh||sh.getLastRow()<2)return [];
  return sh.getRange(2,1,sh.getLastRow()-1,sh.getLastColumn()).getValues();
}
function writeTable_(ss,name,rows) {
  var sh=ss.getSheetByName(name)||ss.insertSheet(name);
  sh.clearContents();
  if(rows.length&&rows[0].length)sh.getRange(1,1,rows.length,rows[0].length).setValues(rows);
  sh.setFrozenRows(1);
}
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }