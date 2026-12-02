/* Phone buttons look muted outside opening hours (Sydney time) to encourage calls while the workshop is open.
   They still work. Hours: Mon to Fri 9am to 5pm, Sat 9am to 2pm, Sun closed (same as the hours card, FAQ and JSON-LD). */
(function(){var H={0:null,1:[540,1020],2:[540,1020],3:[540,1020],4:[540,1020],5:[540,1020],6:[540,840]};
var D=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
function now(){try{var p=new Intl.DateTimeFormat("en-AU",{timeZone:"Australia/Sydney",weekday:"short",hour:"numeric",minute:"numeric",hourCycle:"h23"}).formatToParts(new Date()),o={};p.forEach(function(x){o[x.type]=x.value});
 return {d:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(o.weekday),m:(+o.hour%24)*60+(+o.minute)}}catch(e){return null}}
function next(n){for(var i=0;i<8;i++){var d=(n.d+i)%7,h=H[d];if(!h)continue;if(i===0&&n.m>=h[0])continue;return (i===0?"today":i===1?"tomorrow":D[d])+" at "+(h[0]/60)+"am"}return ""}
function set(){var n=now();if(!n||n.d<0)return;var h=H[n.d],open=!!(h&&n.m>=h[0]&&n.m<h[1]);var r=document.documentElement;
 r.classList.toggle("is-closed",!open);
 [].forEach.call(document.querySelectorAll('a[href^="tel:"]'),function(a){if(open){if(a.dataset.ct!=null){a.title=a.dataset.ct;delete a.dataset.ct}}else{if(a.dataset.ct==null)a.dataset.ct=a.title||"";a.title="Closed now. We open "+next(n)+"."}})}
set();setInterval(set,60000);document.addEventListener("visibilitychange",function(){if(!document.hidden)set()});
var mt=0;new MutationObserver(function(){if(!document.documentElement.classList.contains("is-closed"))return;clearTimeout(mt);mt=setTimeout(set,300)}).observe(document.body||document.documentElement,{childList:true,subtree:true});
})();
