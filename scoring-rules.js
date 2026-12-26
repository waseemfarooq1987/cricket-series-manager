(function(root){
 "use strict";
 function isLegalBall(ball){return typeof ball.legal==="boolean"?ball.legal:deliveryIsLegal(ball.type)}
 function freeHitActive(deliveries){
  let active=false;
  for(const ball of deliveries||[]){
   if(active&&isLegalBall(ball)) active=false;
   if(ball.type==="No Ball") active=true;
  }
  return active;
 }
 function freeHitDismissalAllowed(kind){
  return ["Run Out","Obstructing the Field","Hit the Ball Twice"].includes(kind);
 }
 function deliveryIsLegal(type){return !["Wide","No Ball"].includes(type)}
 function bowlerWicketCredited(kind){return !["Run Out","Retired Hurt","Retired Out","Obstructing the Field","Hit the Ball Twice"].includes(kind)}
 function completedRuns(type,batter,extras){
  return type==="Wide" ? extras : batter+extras;
 }
 function batterFacedBall(type){return type!=="Wide"}
 function deliveryTotal(ball){return typeof ball.total==="number"?ball.total:(ball.batter||0)+(ball.extra||0)}
 function bowlerRunsConceded(ball){return ball.type==="Bye"||ball.type==="Leg Bye"?0:deliveryTotal(ball)}
 function bowlerWickets(deliveries){return (deliveries||[]).filter(ball=>ball.wicket&&bowlerWicketCredited(ball.dismissal)).length}
 function shouldSwapEnds(completed,legal,legalBallsBefore){const oddRuns=Math.abs(completed||0)%2===1;const overEnd=!!legal&&(legalBallsBefore+1)%6===0;return oddRuns!==overEnd}
 function advanceBatters(striker,non,completed,legal,legalBallsBefore,dismissed){
  let nextStriker=striker,nextNon=non;
  if(shouldSwapEnds(completed,legal,legalBallsBefore))[nextStriker,nextNon]=[nextNon,nextStriker];
  if(dismissed===nextStriker)nextStriker="";
  else if(dismissed===nextNon)nextNon="";
  return {striker:nextStriker,non:nextNon};
 }

 function overGroups(deliveries){
  const groups=[];let current=[],legal=0;
  for(const ball of deliveries||[]){current.push(ball);if(isLegalBall(ball)){legal++;if(legal%6===0){groups.push(current);current=[]}}}
  if(current.length)groups.push(current);
  return groups;
 }
 function bowlerCanStartOver(deliveries,bowler,maxOvers){
  const groups=overGroups(deliveries),current=groups.length?groups[groups.length-1]:[];
  const currentLegal=current.filter(isLegalBall).length;
  if(current.length&&currentLegal<6){
   const active=current[0].bowler;
   return active===bowler?{allowed:true,reason:""}:{allowed:false,reason:"Over ke beech bowler change nahi kar sakte."};
  }
  const previous=groups.length?groups[groups.length-1][0].bowler:"";
  if(previous&&previous===bowler)return {allowed:false,reason:"Same bowler lagatar do overs nahi kar sakta."};
  const quota=Math.ceil((maxOvers||10)/5);
  const bowled=groups.filter(g=>g[0].bowler===bowler).length;
  if(bowled>=quota)return {allowed:false,reason:"Bowler ka maximum quota ("+quota+" overs) complete hai."};
  return {allowed:true,reason:""};
 }
 function chaseStatus(firstRuns,secondRuns,secondWickets,secondLegalBalls,maxOvers){
  if(secondRuns>firstRuns)return {complete:true,result:"Chasing team won by "+(10-(secondWickets||0))+" wickets"};
  if((secondWickets||0)>=10||(secondLegalBalls||0)>=(maxOvers||10)*6){
   if(secondRuns===firstRuns)return {complete:true,result:"Match tied"};
   return {complete:true,result:"Defending team won by "+(firstRuns-secondRuns)+" runs"};
  }
  return {complete:false,result:""};
 }
 function currentOverDeliveries(deliveries){const a=deliveries||[];let legal=0,start=0;for(let i=0;i<a.length;i++){if(isLegalBall(a[i])&&++legal%6===0)start=i+1}return a.slice(start)}
 function inningsCanContinue(wickets,legalBalls,maxOvers){return (wickets||0)<10&&(legalBalls||0)<(maxOvers||10)*6}
 function inningsSummary(deliveries){const a=deliveries||[];return {total:a.reduce((s,b)=>s+deliveryTotal(b),0),wickets:a.filter(b=>b.wicket).length,legalBalls:a.filter(isLegalBall).length,batterRuns:a.reduce((s,b)=>s+(b.batter||0),0),extras:a.reduce((s,b)=>s+(b.extra||0),0),bowlerRuns:a.reduce((s,b)=>s+bowlerRunsConceded(b),0),bowlerWickets:bowlerWickets(a),batterBallsFaced:a.filter(b=>batterFacedBall(b.type)).length}}
 const api={freeHitActive,freeHitDismissalAllowed,deliveryIsLegal,completedRuns,bowlerWicketCredited,batterFacedBall,bowlerRunsConceded,deliveryTotal,isLegalBall,bowlerWickets,inningsSummary,shouldSwapEnds,currentOverDeliveries,inningsCanContinue,advanceBatters,overGroups,bowlerCanStartOver,chaseStatus};
 if(typeof module!=="undefined"&&module.exports) module.exports=api;
 root.CricketScoringRules=api;
})(typeof globalThis!=="undefined"?globalThis:this);
