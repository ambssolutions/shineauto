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

/* Outside hours: a tap on Call or Directions first says we're closed, then lets the visitor carry on */
(function(){var css=".cn-wrap{position:fixed;inset:0;z-index:600;display:grid;place-items:end center;padding:16px;background:rgba(8,12,28,.45)}"+
".cn{width:min(380px,100%);margin-bottom:calc(16px + env(safe-area-inset-bottom));padding:20px 18px 16px;border-radius:22px;background:#fff;color:#15171c;box-shadow:0 24px 60px -20px rgba(0,0,0,.6);text-align:center;font:400 1rem/1.5 Inter,system-ui,sans-serif}"+
".cn h2{margin:0 0 4px;font:800 1.15rem/1.25 'Inter Tight',Inter,system-ui,sans-serif;color:#0f2167}.cn p{margin:0 0 14px;color:#4f5560}"+
".cn-acts{display:grid;gap:8px}.cn-acts a,.cn-acts button{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:999px;font:600 .98rem/1 Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer;border:0}"+
".cn-go{background:#1d3a9e;color:#fff}.cn-x{background:transparent;color:#4f5560;box-shadow:inset 0 0 0 1px #d9d8d3}"+
"html[data-theme=dark] .cn{background:#16191e;color:#eef0f3}html[data-theme=dark] .cn h2{color:#fff}html[data-theme=dark] .cn p,html[data-theme=dark] .cn-x{color:#a6adb8}html[data-theme=dark] .cn-x{box-shadow:inset 0 0 0 1px #363b45}"+
"@media (min-width:700px){.cn-wrap{place-items:center}.cn{margin-bottom:0}}";
var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
function msg(){var n=now();return n?"We open "+next(n)+".":""}
function show(a){var tel=/^tel:/.test(a.getAttribute("href")),back=document.activeElement;
 var w=document.createElement("div");w.className="cn-wrap";
 w.innerHTML='<div class="cn" role="dialog" aria-modal="true" aria-labelledby="cn-h"><h2 id="cn-h">We\'re closed now</h2><p>'+msg()+(tel?" You can still call.":" You can still get directions.")+'</p><div class="cn-acts"><a class="cn-go"></a><button type="button" class="cn-x">Not now</button></div></div>';
 var go=w.querySelector(".cn-go");go.href=a.href;go.textContent=tel?"Call anyway":"Open map";if(!tel){go.target="_blank";go.rel="noopener"}
 function close(){w.remove();document.removeEventListener("keydown",esc);if(back&&back.focus)back.focus()}
 function esc(e){if(e.key==="Escape")close()}
 go.addEventListener("click",function(){setTimeout(close,50)});w.querySelector(".cn-x").addEventListener("click",close);
 w.addEventListener("click",function(e){if(e.target===w)close()});document.addEventListener("keydown",esc);
 document.body.appendChild(w);go.focus()}
document.addEventListener("click",function(e){if(!document.documentElement.classList.contains("is-closed"))return;
 var a=e.target.closest&&e.target.closest('a[href^="tel:"],a[href*="google.com/maps"]');if(!a||a.closest(".cn"))return;
 e.preventDefault();e.stopPropagation();show(a)},true);
})();
})();
