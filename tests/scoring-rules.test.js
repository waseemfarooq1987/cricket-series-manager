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
