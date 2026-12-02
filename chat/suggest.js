/* Ask Shine add-on: after every typed question, make sure a few relevant "People also ask" questions follow the answer.
   chat.js stays the shared engine; this only adds suggestion chips when the engine didn't show any. */
(function(){
var Q={pink_what:"What is a pink slip?",how_long:"How long does a pink slip take?",pink_valid:"How long is a pink slip valid?",fail:"What happens if my car fails the pink slip?",fuel:"Do you do pink slips for LPG and diesel cars?",blue_what:"Do I need a blue slip?",blue_valid:"How long is a blue slip valid?",price:"How much does a repair or service cost?",light:"What does the warning light on my dash mean?",check_engine:"My check engine light is on",brake_light:"My brake warning light is on",oil_light:"My oil light came on",temp_light:"My engine temperature light is on",brakes:"Do you fix brakes?",battery:"Can you replace my battery?",battery_light:"My battery light is on",aircon:"Can you fix my air con?",tyres:"Do you sell tyres?",logbook:"Do you do logbook services?",makes:"Do you service my make of car?",defect:"Do you do defect clearances?",hours:"What are your opening hours?",saturday:"Are you open on Saturday?",where:"Where are you?",contact:"How do I book or contact you?",services:"What services do you offer?",guarantee:"Is your work guaranteed?",renew:"Do I need a pink slip to renew my rego?",early:"How early can I renew my rego?",interstate:"Do I need a blue slip for a car from another state?",defect_time:"How long do I have to fix a defect notice?",tread:"What is the legal tyre tread depth in NSW?",batt_life:"How long does a car battery last?",fluid:"How often should brake fluid be changed?",warranty:"Does a logbook service here keep my new car warranty?",cel_drive:"Can I drive with the check engine light on?",cel_fail:"Will a check engine light fail a pink slip?",bring:"What should I bring to a logbook service?",regas:"How do I know if my car air con needs a regas?"};
var G=[
 [/defect/,["defect","defect_time","fail","contact"]],
 [/blue|interstate|another state/,["blue_what","interstate","blue_valid","pink_what"]],
 [/pink|slip|rego|registration|inspect|safety check|e-?safety|roadworthy/,["renew","pink_valid","fail","early","fuel","how_long"]],
 [/brake/,["brakes","brake_light","fluid","light"]],
 [/batter|won'?t start|not starting|flat|jump/,["battery","batt_life","battery_light","contact"]],
 [/air ?con|aircon|a\/c|cold air|not cooling|regas/,["aircon","regas","price","contact"]],
 [/tyre|tire|wheel|tread/,["tyres","tread","pink_what","contact"]],
 [/light|warning|dash|engine|noise|sound|smoke|leak|overheat|temperature|shak|vibrat|smell/,["light","cel_drive","cel_fail","brake_light","oil_light","temp_light"]],
 [/servic|logbook|warrant|oil change|make|model/,["logbook","warranty","bring","makes","price"]],
 [/price|cost|how much|expensive|cheap|quote/,["price","pink_what","contact"]],
 [/hour|open|close|today|tomorrow|saturday|sunday|weekend/,["hours","saturday","where"]],
 [/where|address|locat|direction|park|far/,["where","hours","contact"]],
 [/book|appointment|contact|call|phone|email|message/,["contact","hours","where"]],
 [/guarant|warranty on|trust|review/,["guarantee","services","contact"]]
];
var DEF=["services","renew","hours","light","warranty","contact"];
function norm(s){return (s||"").toLowerCase().replace(/[?.!,]/g,"").replace(/\s+/g," ").trim()}
function pick(q,asked){var keys=[];G.forEach(function(g){if(g[0].test(q))g[1].forEach(function(k){if(keys.indexOf(k)<0)keys.push(k)})});
 DEF.forEach(function(k){if(keys.indexOf(k)<0)keys.push(k)});
 var out=[];keys.forEach(function(k){var t=Q[k];if(out.length<3&&t&&asked.indexOf(norm(t))<0&&norm(t)!==q)out.push(t)});return out}
function ask(t){var f=document.querySelector(".ac-panel form.ac-in"),i=f&&f.querySelector("input,textarea");if(!i)return;i.value=t;i.dispatchEvent(new Event("input",{bubbles:true}));if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}))}
function chip(t){var b=document.createElement("button");b.type="button";b.className="ac-chip";b.dataset.sg="1";b.textContent=t;b.addEventListener("click",function(){ask(t)});return b}
function check(log){var me=log.querySelectorAll(".ac-me");if(!me.length)return;var last=me[me.length-1];
 var after=[],n=last.nextElementSibling;while(n){after.push(n);n=n.nextElementSibling}
 if(!after.some(function(x){return x.classList.contains("ac-bot")}))return;
 var asked=[].map.call(me,function(m){return norm(m.textContent)}),q=norm(last.textContent);
 var mine=after.filter(function(x){return x.classList.contains("ac-rel2")})[0];
 var rel=after.filter(function(x){return x.classList.contains("ac-rel")&&!x.classList.contains("ac-rel2")})[0];
 if(rel){if(mine)mine.remove();var have=[].map.call(rel.querySelectorAll(".ac-chip"),function(c){return norm(c.textContent)});
  if(have.length<3)pick(q,asked.concat(have)).slice(0,3-have.length).forEach(function(t){rel.appendChild(chip(t))});return}
 var other=after.some(function(x){return x.classList.contains("ac-chips")&&!x.classList.contains("ac-rel2")&&[].some.call(x.querySelectorAll(".ac-chip"),function(c){return !/^\s*(\u2709|\uD83D\uDCDE|\uD83D\uDCCD)/.test(c.textContent)})});
 if(other){if(mine)mine.remove();return}
 if(!mine){var list=pick(q,asked);if(!list.length)return;mine=document.createElement("div");mine.className="ac-chips ac-rel ac-rel2";
  var h=document.createElement("p");h.className="ac-relh";h.textContent="People also ask:";mine.appendChild(h);list.forEach(function(t){mine.appendChild(chip(t))})}
 if(log.lastElementChild!==mine){log.appendChild(mine);log.scrollTop=log.scrollHeight}}
var tm=0,obs=null;
function watch(){var log=document.querySelector(".ac-log");if(!log){setTimeout(watch,800);return}
 obs=new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(function(){check(log)},1000)});obs.observe(log,{childList:true,subtree:true,characterData:true})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",watch);else watch();
})();
