(function(){
var q=new URLSearchParams(location.search);if(!q.has("cap"))return;
var W=window,RD=Date,rST=setTimeout,rPN=performance.now.bind(performance),pn0=rPN();
var sty=document.createElement("style");sty.textContent="html{scrollbar-width:none}::-webkit-scrollbar{display:none;width:0;height:0}:focus,:focus-visible{outline:none!important}";document.documentElement.appendChild(sty);
var th=q.get("theme");
if(th){try{localStorage.setItem("delta-theme",th);sessionStorage.setItem("delta-theme",th);sessionStorage.setItem("shine-pick",JSON.stringify({v:th,t:RD.now()}))}catch(e){}document.documentElement.setAttribute("data-theme",th);
var omm=W.matchMedia.bind(W);W.matchMedia=function(m){if(/prefers-color-scheme/.test(m)){var want=/dark/.test(m)?th==="dark":th==="light";var f=function(){};return{matches:want,media:m,addEventListener:f,removeEventListener:f,addListener:f,removeListener:f,onchange:null,dispatchEvent:function(){return false}}}return omm(m)}}
try{Object.defineProperty(ServiceWorkerContainer.prototype,"register",{value:function(){return new Promise(function(){})}})}catch(e){}
var VT=q.has("vt"),vt=0,T0=q.get("at")?RD.parse(q.get("at")):RD.now();
function nowMs(){return VT?T0+vt:T0+(rPN()-pn0)}
function FD(){if(!(this instanceof FD))return new RD(nowMs()).toString();var a=[].slice.call(arguments);return a.length?new(Function.prototype.bind.apply(RD,[null].concat(a))):new RD(nowMs())}
FD.prototype=RD.prototype;FD.now=nowMs;FD.parse=RD.parse;FD.UTC=RD.UTC;W.Date=FD;
var rf=W.fetch.bind(W),HR=3600000;
W.fetch=function(u,o){var s=String(u&&u.url||u);
if(/open-meteo/.test(s)){var now=nowMs(),day=q.get("day")!=="0";var sr=new RD(day?now-6*HR:now-16*HR).toISOString(),ss=new RD(day?now+6*HR:now-2*HR).toISOString();return Promise.resolve(new Response(JSON.stringify({current:{temperature_2m:+(q.get("temp")||20)},daily:{sunrise:[sr],sunset:[ss]}}),{headers:{"content-type":"application/json"}}))}
if(/\/api\/geo/.test(s))return Promise.resolve(new Response(JSON.stringify({lat:-37.787,lon:175.2793,place:"Hamilton"}),{headers:{"content-type":"application/json"}}));
if(/google|gtag|analytics|clarity|facebook/.test(s))return new Promise(function(){});
return rf(u,o)};
var ios=[];
function pm(v,len){v=String(v||"0px");return /%$/.test(v)?parseFloat(v)/100*len:parseFloat(v)||0}
function FIO(cb,opt){opt=opt||{};this.cb=cb;var t=opt.threshold==null?[0]:[].concat(opt.threshold);this.th=t.slice().sort(function(a,b){return a-b});this.root=opt.root&&opt.root.nodeType===1?opt.root:null;var m=String(opt.rootMargin||"0px").trim().split(/\s+/);m=m.length===1?[m[0],m[0],m[0],m[0]]:m.length===2?[m[0],m[1],m[0],m[1]]:m.length===3?[m[0],m[1],m[2],m[1]]:m;this.rm=m;this.t=new Map();ios.push(this)}
FIO.prototype.observe=function(el){if(el&&!this.t.has(el)){this.t.set(el,{idx:null,on:null});rST(checkIO,0)}};
FIO.prototype.unobserve=function(el){this.t.delete(el)};
FIO.prototype.disconnect=function(){this.t.clear()};
FIO.prototype.takeRecords=function(){return[]};
function checkIO(){ios.slice().forEach(function(o){var out=[];o.t.forEach(function(st,el){if(!el.isConnected)return;var r=el.getBoundingClientRect();var R=o.root?o.root.getBoundingClientRect():{top:0,left:0,right:innerWidth,bottom:innerHeight,width:innerWidth,height:innerHeight};var H=R.bottom-R.top,Wd=R.right-R.left;var top=R.top-pm(o.rm[0],H),right=R.right+pm(o.rm[1],Wd),bottom=R.bottom+pm(o.rm[2],H),left=R.left-pm(o.rm[3],Wd);var ix=Math.min(r.right,right)-Math.max(r.left,left),iy=Math.min(r.bottom,bottom)-Math.max(r.top,top);var on=ix>=0&&iy>=0&&!(r.width===0&&r.height===0&&false);var area=r.width*r.height;var ratio=on?(area>0?Math.max(0,ix)*Math.max(0,iy)/area:1):0;var idx=on?o.th.filter(function(t){return ratio>=t}).length:-1;if(st.idx===null||idx!==st.idx||on!==st.on){st.idx=idx;st.on=on;out.push({target:el,isIntersecting:on&&(ratio>0||o.th[0]===0),intersectionRatio:ratio,boundingClientRect:r,intersectionRect:r,rootBounds:{top:top,bottom:bottom,left:left,right:right},time:rPN()})}});if(out.length)try{o.cb(out,o)}catch(e){console.error(e)}})}
W.IntersectionObserver=FIO;
addEventListener("scroll",function(){rST(checkIO,0)},{passive:true,capture:true});
var seen=new WeakMap();
function syncAnims(){document.getAnimations().forEach(function(a){if(!seen.has(a))seen.set(a,vt-(a.currentTime||0));var local=vt-seen.get(a);try{var ct=a.effect&&a.effect.getComputedTiming();var end=ct?ct.endTime:Infinity;if(isFinite(end)&&local>=end){a.finish()}else{if(a.playState!=="paused")a.pause();a.currentTime=local}}catch(e){}})}
var cap={vt:function(){return vt},check:checkIO};
if(VT){
var timers=new Map(),tid=1,rafq=[],rid=1;
W.setTimeout=function(fn,ms){var a=[].slice.call(arguments,2),id=tid++;timers.set(id,{at:vt+Math.max(0,+ms||0),fn:fn,a:a,s:id});return id};
W.setInterval=function(fn,ms){var a=[].slice.call(arguments,2),id=tid++;ms=Math.max(4,+ms||0);timers.set(id,{at:vt+ms,fn:fn,a:a,iv:ms,s:id});return id};
W.clearTimeout=W.clearInterval=function(id){timers.delete(id)};
W.requestAnimationFrame=function(cb){var id=rid++;rafq.push({id:id,cb:cb});return id};
W.cancelAnimationFrame=function(id){rafq=rafq.filter(function(r){return r.id!==id})};
performance.now=function(){return pn0+vt};
function flush(){return new Promise(function(r){rST(r,0)})}
async function runTo(t){for(var guard=0;guard<5000;guard++){var best=null,bid=null;timers.forEach(function(v,k){if(v.at<=t&&(!best||v.at<best.at||v.at===best.at&&v.s<best.s)){best=v;bid=k}});if(!best)break;vt=Math.max(vt,best.at);if(best.iv){best.at+=best.iv;best.s=tid++}else timers.delete(bid);try{typeof best.fn==="function"?best.fn.apply(W,best.a):0}catch(e){console.error(e)}await flush()}vt=t}
cap.step=async function(dt){await runTo(vt+dt);var list=rafq;rafq=[];list.forEach(function(r){try{r.cb(pn0+vt)}catch(e){console.error(e)}});await flush();syncAnims();checkIO();await flush()};
cap.advance=async function(ms,dt){dt=dt||1000/30;var end=vt+ms;while(vt<end-0.01){await cap.step(Math.min(dt,end-vt))}syncAnims()};
}else{setInterval(checkIO,100)}
W.__cap=cap;
})();
