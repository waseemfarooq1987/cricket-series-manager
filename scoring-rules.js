(function(root){
 "use strict";
 function freeHitActive(deliveries){
  let active=false;
  for(const ball of deliveries||[]){
   if(active&&ball.legal) active=false;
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
 function batterFacedBall(type){return !["Wide","No Ball"].includes(type)}
 function bowlerRunsConceded(ball){return ball.type==="Bye"||ball.type==="Leg Bye"?0:(ball.total||0)}
 function bowlerWickets(deliveries){return (deliveries||[]).filter(ball=>ball.wicket&&bowlerWicketCredited(ball.dismissal)).length}
 const api={freeHitActive,freeHitDismissalAllowed,deliveryIsLegal,completedRuns,bowlerWicketCredited,batterFacedBall,bowlerRunsConceded,bowlerWickets};
 if(typeof module!=="undefined"&&module.exports) module.exports=api;
 root.CricketScoringRules=api;
})(typeof globalThis!=="undefined"?globalThis:this);
