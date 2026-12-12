(function(){
var q=new URLSearchParams(location.search),pages=(q.get('p')||'/').split(','),sizes=(q.get('z')||'390x844').split(','),jobs=[],out=document.getElementById('out'),f=document.getElementById('f'),rows=[];
var vs=(q.get('v')||'').split(',');sizes.forEach(function(z){pages.forEach(function(p){vs.forEach(function(v){jobs.push([p,z,v])})})});
function next(){var j=jobs.shift();if(!j){out.textContent+='\nMDONE';document.title='MDONE';return}
 var wh=j[1].split('x'),w=+wh[0],h=+wh[1],sc=Math.min(1,(innerWidth*.55)/w,(innerHeight-4)/h);
 f.style.width=w+'px';f.style.height=h+'px';f.style.transform='scale('+sc+')';
 f.src=j[0]+(j[0].indexOf('?')<0?'?':'&')+'m=1&s='+(q.get('s')||24)+(j[2]?'&off='+j[2]:'')+'&t='+Date.now();
 var to=setTimeout(function(){out.textContent+='\nTIMEOUT '+j.join(' ');next()},90000);
 window.__cur=function(o){clearTimeout(to);var l=o.page+' '+o.w+'x'+o.h+' FCP'+o.fcp+' LCP'+o.lcp+' load'+o.load+' clsL'+o.clsLoad+' kb'+o.kbTotal+(o.bad4?' 4xx'+o.bad4+' '+JSON.stringify(o.b4u):'')+(q.get('lcp')?' LCPel '+o.lcpEl:'')+(o.broken?' BROKEN'+o.broken:'')+(o.errs?' err'+o.errs:'')+' | H'+o.height+' fr'+o.frames+' mean'+o.mean+' p95 '+o.p95+' max'+o.max+' >20:'+o.slow20+' >34:'+o.slow34+' LT'+o.longtasks+'/'+o.ltMs+'ms max'+o.ltMax+' CLS'+o.cls+' KB'+o.kbDuringScroll+'/'+o.reqs+(q.get('brief')?'':'\n  big '+JSON.stringify(o.biggest)+'\n  shifts '+JSON.stringify(o.shifts)+'\n  secs '+JSON.stringify(o.secs)+'\n  loaf '+JSON.stringify(o.loaf));out.textContent+='\n'+l;next()};
}
addEventListener('message',function(e){if(e.origin===location.origin&&e.data&&e.data.mres&&window.__cur)window.__cur(e.data.mres)});
next();
})();
