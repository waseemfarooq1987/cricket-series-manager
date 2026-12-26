"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const rules=require("../scoring-rules.js");
test("No-ball activates free hit",()=>assert.equal(rules.freeHitActive([{type:"No Ball",legal:false}]),true));
test("Wide on free hit does not consume it",()=>assert.equal(rules.freeHitActive([{type:"No Ball",legal:false},{type:"Wide",legal:false}]),true));
test("another no-ball renews free hit",()=>assert.equal(rules.freeHitActive([{type:"No Ball",legal:false},{type:"No Ball",legal:false}]),true));
test("next legal delivery consumes free hit",()=>assert.equal(rules.freeHitActive([{type:"No Ball",legal:false},{type:"Legal",legal:true}]),false));
test("a later no-ball reactivates free hit",()=>assert.equal(rules.freeHitActive([{type:"No Ball",legal:false},{type:"Legal",legal:true},{type:"No Ball",legal:false}]),true));
test("Free Hit permits only specified dismissals",()=>{
 for(const k of ["Run Out","Obstructing the Field","Hit the Ball Twice"]) assert.equal(rules.freeHitDismissalAllowed(k),true);
 for(const k of ["Bowled","Caught","LBW","Stumped","Hit Wicket"]) assert.equal(rules.freeHitDismissalAllowed(k),false);
});
test("Wide and No-ball are not legal deliveries",()=>{assert.equal(rules.deliveryIsLegal("Wide"),false);assert.equal(rules.deliveryIsLegal("No Ball"),false);assert.equal(rules.deliveryIsLegal("Bye"),true);});
test("wide completed runs exclude the one-run penalty",()=>assert.equal(rules.completedRuns("Wide",0,3),3));
test("no-ball completed runs include bat and other extras, not penalty",()=>assert.equal(rules.completedRuns("No Ball",2,1),3));

test("bowler is not credited for run out, obstructing the field or hit the ball twice",()=>{
 for(const k of ["Run Out","Retired Hurt","Retired Out","Obstructing the Field","Hit the Ball Twice"]) assert.equal(rules.bowlerWicketCredited(k),false);
 for(const k of ["Bowled","Caught","LBW","Stumped","Hit Wicket"]) assert.equal(rules.bowlerWicketCredited(k),true);
});

// Keep this workflow run aligned with the latest app-side scorecard and Undo fixes.

test("batter balls faced excludes both wides and no-balls",()=>{
 assert.equal(rules.batterFacedBall("Wide"),false);
 assert.equal(rules.batterFacedBall("No Ball"),false);
 for(const k of ["Legal","Bye","Leg Bye"]) assert.equal(rules.batterFacedBall(k),true);
});
test("bowler runs conceded exclude byes and leg-byes only",()=>{
 assert.equal(rules.bowlerRunsConceded({type:"Bye",total:3}),0);
 assert.equal(rules.bowlerRunsConceded({type:"Leg Bye",total:2}),0);
 assert.equal(rules.bowlerRunsConceded({type:"Wide",total:3}),3);
 assert.equal(rules.bowlerRunsConceded({type:"No Ball",total:4}),4);
 assert.equal(rules.bowlerRunsConceded({type:"Legal",total:6}),6);
});
test("bowler wicket total excludes non-bowler dismissals",()=>{
 const balls=[
  {wicket:true,dismissal:"Bowled"},{wicket:true,dismissal:"Caught"},
  {wicket:true,dismissal:"Run Out"},{wicket:true,dismissal:"Obstructing the Field"}
 ];
 assert.equal(rules.bowlerWickets(balls),2);
});

test("sample innings reconciles team, batting, extras and bowling figures",()=>{
 const sample=[
  {type:"Legal",legal:true,batter:4,extra:0,total:4},
  {type:"Wide",legal:false,batter:0,extra:2,total:2},
  {type:"No Ball",legal:false,batter:2,extra:1,total:3},
  {type:"Bye",legal:true,batter:0,extra:2,total:2},
  {type:"Legal",legal:true,batter:0,extra:0,total:0,wicket:true,dismissal:"Bowled"},
  {type:"Leg Bye",legal:true,batter:0,extra:1,total:1}
 ];
 assert.deepEqual(rules.inningsSummary(sample),{
  total:12,wickets:1,legalBalls:4,batterRuns:6,extras:6,
  bowlerRuns:9,bowlerWickets:1,batterBallsFaced:4
 });
});
test("run out adds team wicket but not bowler wicket",()=>{
 const sample=[{type:"Legal",legal:true,total:1,batter:1,extra:0,wicket:true,dismissal:"Run Out"}];
 const summary=rules.inningsSummary(sample);
 assert.equal(summary.wickets,1);
 assert.equal(summary.bowlerWickets,0);
});
