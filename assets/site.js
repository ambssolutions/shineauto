window.kbFocus=function(e){try{return e.target.matches(":focus-visible")}catch(x){return false}};
(function(){
  var root=document.documentElement;
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
  var hasIO="IntersectionObserver" in window;

  function seen(el,fn,thr){
    if(!el)return;
    if(!hasIO){fn(el);return}
    new IntersectionObserver(function(es,o){es.forEach(function(e){if(e.isIntersecting){o.unobserve(e.target);fn(e.target)}})},{threshold:thr||0,rootMargin:"0px 0px -10% 0px"}).observe(el);
  }
  function addIn(el){el.classList.add("in")}

  var hasSDA=window.CSS&&CSS.supports&&CSS.supports("animation-timeline: view()");
  if(!reduce&&!hasSDA&&hasIO){root.classList.add("io");$$(".rv").forEach(function(el){seen(el,addIn,0)})}
  seen($("#ps"),addIn,.3);

  if(!reduce&&hasIO){$$(".sec__head h2,.callcard h2").forEach(function(h){
    var ws=h.textContent.trim().split(/\s+/);
    h.innerHTML=ws.map(function(w,i){return '<span class="w" style="--i:'+i+'"><span>'+w.replace(/[&<>]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c]})+'</span></span>'}).join(" ");
    h.classList.add("split");seen(h,addIn,0)})}
  var hero=$(".hero"),tick=false;
  function hdr(){tick=false;root.classList.add("lit")}
  addEventListener("scroll",function(){if(!tick){tick=true;requestAnimationFrame(hdr)}},{passive:true});hdr();

  var nav=$("#nav"),mb=$(".menu-btn",nav);
  function setMenu(o){nav.classList.toggle("open",o);mb.setAttribute("aria-expanded",String(o));mb.setAttribute("aria-label",o?"Close menu":"Open menu")}
  mb.addEventListener("click",function(){setMenu(mb.getAttribute("aria-expanded")!=="true")});
  var my=0;addEventListener("scroll",function(){if(!nav.classList.contains("open")){my=scrollY;return}if(Math.abs(scrollY-my)>24)setMenu(false)},{passive:true});
  mb.addEventListener("click",function(){my=scrollY});
  $$(".nav__links a",nav).forEach(function(a){a.addEventListener("click",function(){setMenu(false)})});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&nav.classList.contains("open")){setMenu(false);mb.focus()}});

  $$(".faq button").forEach(function(b){
    b.addEventListener("click",function(){var it=b.closest(".faq__item"),o=!it.classList.contains("open-q");it.classList.toggle("open-q",o);b.setAttribute("aria-expanded",String(o))});
  });

  var panel=$("#lpanel"),lb=$$(".lbtn");
  function light(b,user){
    lb.forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});
    $$(".lp").forEach(function(p){p.classList.toggle("on",p.id==="lp-"+b.getAttribute("data-l"))});
    panel.classList.add("has");var zs=panel.closest(".zz");if(zs)zs.classList.remove("zz");
    if(user&&innerWidth<=980){var r=panel.getBoundingClientRect();if(r.top>innerHeight*.7||r.top<0)panel.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"})}
  }
  lb.forEach(function(b){b.addEventListener("click",function(){light(b,!b.dataset.auto)})});
  if(lb.length)light(lb[0]);

  function indicator(list,sel){
    var ind=document.createElement("span");ind.className="ind";ind.setAttribute("aria-hidden","true");list.prepend(ind);list.classList.add("has-ind");
    function place(){var it=$(sel,list);if(!it)return;ind.style.width=it.offsetWidth+"px";ind.style.height=it.offsetHeight+"px";ind.style.transform="translate("+it.offsetLeft+"px,"+it.offsetTop+"px)"}
    (window.requestIdleCallback||function(f){setTimeout(f,200)})(place);addEventListener("resize",place);return place;
  }
  var placeL=indicator($(".lights .list"),'[aria-pressed="true"]');
  lb.forEach(function(b,i){
    b.addEventListener("click",placeL);
    b.addEventListener("keydown",function(e){var k=e.key,cols=innerWidth<=760?3:1,j=null;
      if(k==="ArrowDown")j=i+cols;if(k==="ArrowUp")j=i-cols;if(k==="ArrowRight")j=i+1;if(k==="ArrowLeft")j=i-1;if(k==="Home")j=0;if(k==="End")j=lb.length-1;
      if(j!==null){e.preventDefault();j=(j+lb.length)%lb.length;light(lb[j]);placeL();lb[j].focus()}});
  });

  (function(){
    var car=$(".scar");if(!car)return;
    var tr=$(".sc-track",car),cards=$$(".sc",car),cnt=$(".sc-count b",car),play=$(".sc-play",car),bars=[],cur=0,prog=0,user=reduce,why={};
    var bw=document.createElement("div");bw.className="sc-bars";
    cards.forEach(function(c,i){var b=document.createElement("button");b.type="button";b.className="sc-bar";b.setAttribute("aria-label","Show "+c.querySelector("h3").textContent);b.innerHTML="<i></i>";
      b.addEventListener("click",function(){show(i,true)});bw.appendChild(b);bars.push(b);
      b.querySelector("i").addEventListener("animationend",function(){if(i===cur)show(cur+1)});});
    car.insertBefore(bw,tr);
    var n=cards.length,head=cards[n-1].cloneNode(true),tail=cards[0].cloneNode(true);
    [head,tail].forEach(function(c){c.removeAttribute("id");c.classList.add("sc-clone");c.classList.remove("on");c.setAttribute("aria-hidden","true");c.setAttribute("inert","");c.querySelectorAll("[id]").forEach(function(x){x.removeAttribute("id")})});
    tr.insertBefore(head,cards[0]);tr.appendChild(tail);
    cards.forEach(function(c,i){var r=document.createElementNS("http://www.w3.org/2000/svg","svg");r.setAttribute("class","sc-ring");r.setAttribute("aria-hidden","true");
      r.innerHTML='<rect width="100%" height="100%" rx="26" ry="26" pathLength="100"/>';c.appendChild(r);
      r.firstChild.addEventListener("animationend",function(){if(i===cur&&!car.classList.contains("still"))show(cur+1)})});
    function centreOf(el){var z=parseFloat(getComputedStyle(document.documentElement).zoom)||1,c=el.getBoundingClientRect(),t=tr.getBoundingClientRect();return Math.round(tr.scrollLeft+(c.left-t.left)/z-(tr.clientWidth-c.width/z)/2)}
    function centre(i){return centreOf(cards[i])}
    function paint(){var c0=cards[cur],b0=bars[cur];cards.forEach(function(c){c.classList.remove("on")});
      bars.forEach(function(b,k){b.classList.toggle("done",k<cur);b.classList.remove("on");b.setAttribute("aria-current",String(k===cur))});
      requestAnimationFrame(function(){requestAnimationFrame(function(){if(c0!==cards[cur])return;c0.classList.add("on");b0.classList.add("on")})});
      cnt.textContent=cur+1}
    function glide(x,done){if(reduce){tr.scrollLeft=x;if(done)done();return}cancelAnimationFrame(glide.r);var s0=tr.scrollLeft,d=x-s0,t0=0;tr.style.scrollSnapType="none";
      function st(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/950),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;tr.scrollLeft=s0+d*e;if(k<1)glide.r=requestAnimationFrame(st);else{if(done)done();tr.style.scrollSnapType=""}}
      glide.r=requestAnimationFrame(st)}
    function show(i,byUser){var prev=cur,wrapF=prev===n-1&&i===n,wrapB=prev===0&&i===-1;cur=(i+n)%n;clearTimeout(prog);prog=setTimeout(function(){prog=0},1300);
      if(wrapF||wrapB){var c=wrapF?tail:head;c.classList.add("on");tr.classList.add("wrapping");glide(centreOf(c),function(){tr.style.scrollSnapType="none";tr.scrollLeft=centre(cur);c.classList.remove("on");tr.classList.remove("wrapping")});}
      else glide(centre(cur));paint()}
    function hold(){car.classList.toggle("hold",!!(user||why.h||why.f||why.o||why.t||document.hidden))}
    function setUser(p){user=p;car.classList.toggle("is-paused",p);play.setAttribute("aria-label",p?"Play the services slideshow":"Pause the services slideshow");hold()}
    $$(".sc-btn[data-dir]",car).forEach(function(b){b.addEventListener("click",function(){show(cur+(+b.dataset.dir),true)})});
    play.addEventListener("click",function(){setUser(!user)});
    cards.forEach(function(c,i){c.addEventListener("click",function(e){if(i!==cur&&!e.target.closest("a")){e.preventDefault();show(i,true)}})});
    var raf=0;tr.addEventListener("scroll",function(){if(raf||prog)return;raf=requestAnimationFrame(function(){raf=0;if(prog)return;
      var mid=tr.scrollLeft+tr.clientWidth/2,best=0,d=1e9;cards.forEach(function(c,k){var x=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(x<d){d=x;best=k}});
      if(best!==cur){cur=best;paint()}})},{passive:true});
    document.addEventListener("visibilitychange",hold);
    var settleT=0,touching=false;tr.addEventListener("touchstart",function(){touching=true;cancelAnimationFrame(glide.r)},{passive:true});
    tr.addEventListener("touchend",function(){touching=false},{passive:true});
    tr.addEventListener("scroll",function(){if(prog||touching)return;clearTimeout(settleT);settleT=setTimeout(function(){if(prog||touching)return;var mid=tr.scrollLeft+tr.clientWidth/2;if(Math.abs(tail.offsetLeft+tail.offsetWidth/2-mid)<tail.offsetWidth/2){tr.style.scrollSnapType="none";tr.scrollLeft+=centre(0)-centreOf(tail);cur=0;paint();tr.style.scrollSnapType="";return}if(Math.abs(head.offsetLeft+head.offsetWidth/2-mid)<head.offsetWidth/2){tr.style.scrollSnapType="none";tr.scrollLeft+=centre(n-1)-centreOf(head);cur=n-1;paint();tr.style.scrollSnapType="";return}var x=centre(cur);if(Math.abs(tr.scrollLeft-x)>2){prog=setTimeout(function(){prog=0},1200);glide(x)}},140)},{passive:true});
    if(hasIO)new IntersectionObserver(function(es){why.o=!es[0].isIntersecting;hold()},{threshold:.35}).observe(car);else why.o=0;
    if(reduce)car.classList.add("still");
    addEventListener("resize",function(){tr.scrollTo({left:centre(cur)})});
    setUser(user);paint();(window.requestIdleCallback||function(f){setTimeout(f,200)})(function(){tr.scrollTo({left:centre(cur)})});
  })();


  var stage=$(".bay-stage");stage.addEventListener("pointerdown",function(){stage.classList.add("dragged")});stage.addEventListener("keydown",function(e){if(/Arrow/.test(e.key))stage.classList.add("dragged")});

  seen($(".steps"),addIn,.35);seen($(".b-rate"),addIn,.5);

  if(matchMedia("(hover:hover) and (pointer:fine)").matches)$$(".lift").forEach(function(c){var raf=0,ev;c.addEventListener("pointermove",function(e){ev=e;if(!raf)raf=requestAnimationFrame(function(){raf=0;var r=c.getBoundingClientRect();c.style.setProperty("--mx",(ev.clientX-r.left)+"px");c.style.setProperty("--my",(ev.clientY-r.top)+"px")})})});

  if(hasIO){var links={};$$(".nav__links a").forEach(function(a){links[a.getAttribute("href").slice(1)]=a});
    var navIO=new IntersectionObserver(function(es){es.forEach(function(e){var a=links[e.target.id];if(a)a.classList.toggle("on",e.isIntersecting)})},{rootMargin:"-45% 0px -50% 0px"});
    Object.keys(links).forEach(function(id){var el=document.getElementById(id);if(el)navIO.observe(el)})}

  if(hasIO){new IntersectionObserver(function(es){root.classList.toggle("past-hero",es[0].intersectionRatio<0.2)},{threshold:[0,0.2,0.4]}).observe(hero)}
  else root.classList.add("past-hero");

  if($("#rego"))(function(){
  var form=$("#rego"),inp=$("#rego-plate"),st=$("#rego-state"),badge=$("#rego-badge"),go=$("#rego-go"),out=$("#rego-out");
  var MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
  var TEL='<a href="tel:+61287985715">(02) 8798 5715</a>';
  var MSG={
    off:'Car lookup is coming soon. For now, call us on '+TEL+' and we\'ll check it for you.',
    notfound:'We couldn\'t find that plate. Check it and try again, or just <a href="tel:+61287985715">call us</a>.',
    busy:'That\'s a lot of lookups. Try again in a few minutes, or <a href="tel:+61287985715">call us</a>.',
    fail:'The lookup isn\'t working right now. Call us on '+TEL+' and we\'ll help.'
  };
  var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var tc=function(s){return String(s||"").split(/\s+/).map(function(w){return /\d/.test(w)?w.toUpperCase():w.toLowerCase().replace(/(^|[\-\/])([a-z])/g,function(m,a,b){return a+b.toUpperCase()})}).join(" ")};
  function say(html){out.innerHTML='<div class="rres rres--msg">'+html+'</div>'}
  function clearSlips(){["slip-pink","slip-blue"].forEach(function(id){$("#"+id).classList.remove("is-car")});$("#slip-verdict").hidden=true}
  st.addEventListener("change",function(){if(reduce){badge.textContent=st.value;return}badge.classList.remove("flip");void badge.offsetWidth;badge.classList.add("flip");setTimeout(function(){badge.textContent=st.value},180)});
  if(!reduce){var EX=["ABC12D","SHINE1","YOUR REGO"],wi=0,ci=0,del=false,tw=null;
    var step=function(){if(document.activeElement===inp||inp.value||root.classList.contains("past-hero")){tw=setTimeout(step,800);return}
      var w=EX[wi];ci+=del?-1:1;inp.placeholder=w.slice(0,ci)||" ";
      var d=del?55:120;if(!del&&ci===w.length){del=true;d=1600}else if(del&&ci===0){del=false;wi=(wi+1)%EX.length;d=350}
      tw=setTimeout(step,d)};
    tw=setTimeout(step,2600);inp.addEventListener("focus",function(){clearTimeout(tw);inp.placeholder="YOUR REGO";tw=setTimeout(step,800)});}
  inp.addEventListener("input",function(){var v=inp.value.toUpperCase();if(v!==inp.value)inp.value=v});
  function today(){var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Australia/Sydney",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()).split("-");return {y:+p[0],ms:Date.UTC(+p[0],+p[1]-1,+p[2])}}
  function name(v){
    var make=v.make||"",model=v.model||"",drop={};
    (make+" "+model).split(/\s+/).forEach(function(w){if(w)drop[w.toLowerCase()]=1});
    var variant=(v.description||"").split(/\s+/).filter(function(w){return w&&!drop[w.toLowerCase()]}).join(" ");
    var parts=make||model?[make,model,variant]:[v.description||""];
    return [v.year||""].concat(parts).filter(Boolean).map(function(x,i){return i===0&&v.year?x:tc(x)}).join(" ");
  }
  function show(v,state){
    var t=today(),html='<strong>'+esc(name(v)||"Your car")+'</strong>',meta=[v.colour,v.body].filter(Boolean).map(tc).join(" · ");
    if(meta)html+='<span class="m">'+esc(meta)+'</span>';
    var days=null;
    if(v.regoExpiry&&/^\d{4}-\d{2}-\d{2}/.test(v.regoExpiry)){
      var e=v.regoExpiry.split("-"),ems=Date.UTC(+e[0],+e[1]-1,+e[2]);days=Math.round((ems-t.ms)/864e5);
      var ds=(+e[2])+" "+MONTHS[+e[1]-1]+" "+e[0];
      html+='<span>'+(days>=0?"Rego due "+ds+(days<=42?(days===0?", today":", in "+days+" day"+(days===1?"":"s")):""):"Rego ran out "+(-days)+" day"+(days===-1?"":"s")+" ago")+'</span>';
    }else if(state==="NSW"){
      html+='<span><a href="https://service.nsw.gov.au/transaction/check-vehicle-registration" target="_blank" rel="noopener">Check your rego due date with Service NSW</a></span>';
    }
    var reg=state==="NSW"&&(days===null||days>-90),kind=null;
    if(!reg)kind="blue";else if(v.year)kind=(t.y-v.year>5)?"pink":"none";
    var V={pink:["Needs a pink slip to renew","Your car needs a pink slip to renew its rego."],none:["No inspection needed to renew","No inspection needed to renew. A logbook service is still worth booking."],blue:["Needs a blue slip to register in NSW","You'll need a blue slip to register it in NSW."]};
    clearSlips();
    if(kind){
      html+='<span class="verd" style="--vc:'+(kind==="blue"?"#3b6fd8":kind==="pink"?"#d24a6c":"#2f9e5b")+'">'+V[kind][0]+'</span>';
      if(kind!=="none")$("#slip-"+kind).classList.add("is-car");
      $("#slip-verdict-t").textContent=V[kind][1];$("#slip-verdict").hidden=false;
    }
    html+='<a class="btn btn--ink" href="#slips">See what\'s checked and the fees</a>';
    out.innerHTML='<div class="rres">'+html+'</div>';
  }
  var FREE=true,CHK={
    NSW:["Service NSW","https://service.nsw.gov.au/transaction/check-vehicle-registration"],
    VIC:["VicRoads","https://www.vicroads.vic.gov.au/registration/buy-sell-or-transfer-a-vehicle/check-vehicle-registration/vehicle-registration-enquiry/"],
    QLD:["Queensland Transport","https://www.qld.gov.au/transport/registration/check-rego"],
    SA:["Service SA","https://www.sa.gov.au/topics/driving-and-transport/registration/vehicle-registration/check-registration-expiry"],
    WA:["WA Transport","https://www.wa.gov.au/service/transport/road-transport/check-your-vehicle-licence-rego-expiry-date"],
    TAS:["Transport Tasmania","https://www.transport.tas.gov.au/rego-status/search"],
    ACT:["Access Canberra","https://rego.act.gov.au/regosoawicket/public/reg/FindRegistrationPage"],
    NT:["NT Motor Vehicle Registry","https://nt.gov.au/driving/rego/existing-nt-registration/rego-check"]};
  form.addEventListener("submit",function(e){
    e.preventDefault();
    var plate=inp.value.toUpperCase().replace(/[^A-Z0-9]/g,""),state=st.value;
    if(plate.length<2){say("Type the letters and numbers on your plate.");inp.focus();return}
    if(FREE){
      var c=CHK[state]||CHK.NSW,w=window.open(c[1],"_blank");if(w)try{w.opener=null}catch(x){}
      var done=function(copied){say((w?"The free "+esc(c[0])+" rego check is open in a new tab. ":'<a href="'+c[1]+'" target="_blank" rel="noopener">Open the free '+esc(c[0])+" rego check</a>. ")+(copied?"Your plate <b>"+esc(plate)+"</b> is copied: paste it there to see when the rego runs out.":"Type in your plate <b>"+esc(plate)+"</b> to see when the rego runs out."))};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(plate).then(function(){done(true)},function(){done(false)});else done(false);
      return}
    go.disabled=true;var lbl=go.textContent;go.textContent="Looking up your car…";say("Looking up your car…");
    fetch("/api/rego?plate="+encodeURIComponent(plate)+"&state="+encodeURIComponent(state),{headers:{Accept:"application/json"}})
      .then(function(r){return r.json().catch(function(){return {}}).then(function(b){return {s:r.status,b:b||{}}})})
      .then(function(x){
        if(x.s===200&&x.b.ok&&x.b.vehicle)return show(x.b.vehicle,state);
        clearSlips();
        var k=x.b.reason;say(MSG[k==="off"&&x.s===503?"off":k==="notfound"?"notfound":k==="busy"?"busy":"fail"]);
      })
      .catch(function(){clearSlips();say(MSG.fail)})
      .then(function(){go.disabled=false;go.textContent=lbl});
  });

  })();
  var H={0:null,1:[540,1020],2:[540,1020],3:[540,1020],4:[540,1020],5:[540,1020],6:[540,840]};
  var NAMES=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  window.SHINE_HOURS=function(){return {H:H,now:sydney(),fmt:fmt}};
  function fmt(m){var h=Math.floor(m/60),mm=m%60,s=h>=12?"pm":"am",h12=h%12||12;return h12+(mm?":"+String(mm).padStart(2,"0"):"")+s}
  function sydney(){
    var now=Date.now(),y=new Date(now).getUTCFullYear();
    function firstSun(m){var d=new Date(Date.UTC(y,m,1));return 1+(7-d.getUTCDay())%7}
    var dstEnd=Date.UTC(y,3,firstSun(3)-1,16),dstStart=Date.UTC(y,9,firstSun(9)-1,16);
    var off=(now<dstEnd||now>=dstStart)?11:10,t=new Date(now+off*3600000);
    return {d:t.getUTCDay(),m:window.__ambsShut?1230:t.getUTCHours()*60+t.getUTCMinutes()};
  }
  function update(){
    var n;try{n=sydney()}catch(e){return}
    var t=H[n.d],open=!!(t&&n.m>=t[0]&&n.m<t[1]),msg;
    if(open)msg="Open now, until "+fmt(t[1])+" today";
    else if(t&&n.m<t[0])msg="Closed, opens today at "+fmt(t[0]);
    else{for(var k=1;k<8;k++){var dd=(n.d+k)%7;if(H[dd]){msg="Closed, opens "+(k===1?"tomorrow":NAMES[dd])+" at "+fmt(H[dd][0]);break}}}
    $$("[data-status]").forEach(function(el){el.classList.toggle("is-open",open);$("[data-status-text]",el).textContent=msg});
    var tb=$(".tbar");if(tb){var S=420,E=1140,pc=function(m){return Math.max(0,Math.min(1,(m-S)/(E-S)))};
      $(".tbar__t",tb).innerHTML=t?"Today, <b>"+fmt(t[0])+" to "+fmt(t[1])+"</b>":"<b>Closed today</b>";
      $(".tbar__open",tb).style.transform=t?"translateX("+pc(t[0])*100+"%) scaleX("+(pc(t[1])-pc(t[0]))+")":"scaleX(0)";
      var nw=$(".tbar__now",tb);nw.style.transform="translateX("+pc(n.m)*100+"%)";nw.style.opacity=(n.m<S||n.m>E)?0:1;}
    $$(".hours li").forEach(function(li){li.classList.toggle("today",li.getAttribute("data-days").split(",").indexOf(String(n.d))>-1)});
  }
  update();setInterval(function(){if(!document.hidden)update()},60000);addEventListener("ambs-shut",update);
})();

(function(){var f=document.getElementById("askbox");if(!f)return;
f.addEventListener("submit",function(e){e.preventDefault();var q=f.q.value.trim();
 if(!window.SITE_CHAT_OPEN){location.href="tel:+61287985715";return;}
 window.SITE_CHAT_OPEN();
 var tries=0;(function put(){var inp=document.querySelector(".ac-in input");
  if(!inp){if(++tries<40)return setTimeout(put,50);return;}
  if(!q){inp.focus();return;}
  inp.value=q;inp.dispatchEvent(new Event("input",{bubbles:true}));
  var form=inp.closest("form");if(form&&form.requestSubmit)form.requestSubmit();else{var b=document.querySelector(".ac-in button[type=submit],.ac-in .ac-send");if(b)b.click();}
  f.q.value="";})();
});})();

(function(){var box=document.getElementById("heroShow");if(!box)return;var imgs=[].slice.call(box.querySelectorAll("img")),dots=[].slice.call(document.querySelectorAll(".hero__dots i"));
 var hero=box.parentNode,body=hero.querySelector(".hero__body"),blur=document.getElementById("heroBlur"),bl=blur?[].slice.call(blur.querySelectorAll("img")):[];
 function fitBlur(){if(!blur||!body)return;var hr=hero.getBoundingClientRect(),w=0,top=1e9,bot=0;
  [].forEach.call(body.children,function(c){var r=c.getBoundingClientRect();if(!r.height)return;w=Math.max(w,r.width);top=Math.min(top,r.top);bot=Math.max(bot,r.bottom)});
  if(!w)return;var z=parseFloat(getComputedStyle(document.documentElement).zoom)||1;w/=z;top/=z;bot/=z;hr={width:hr.width/z,top:hr.top/z};var h=bot-top;blur.style.setProperty("--bw",Math.round(Math.min(hr.width*.75,w*.62+120))+"px");blur.style.setProperty("--bh",Math.round(h*.62+70)+"px");blur.style.setProperty("--by",Math.round(top-hr.top+h/2)+"px");}
 requestAnimationFrame(function(){setTimeout(fitBlur,0)});addEventListener("resize",fitBlur);addEventListener("load",fitBlur);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitBlur);
 var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;if(reduce||imgs.length<2)return;
 function load(im){if(im&&im.dataset.src){if(im.dataset.srcset)im.srcset=im.dataset.srcset;im.src=im.dataset.src;im.removeAttribute("data-src");}}
 function ready(im){return !im||(im.complete&&im.naturalWidth)}
 var cur=0,timer=null,vis=true,held=false;
 function go(to){var nx=to==null?(cur+1)%imgs.length:to;if(nx===cur)return;var im=imgs[nx],bi=bl[nx];load(im);load(bi);load(imgs[(nx+1)%imgs.length]);load(bl[(nx+1)%imgs.length]);
  var done=false,show=function(){if(done||!ready(im)||!ready(bi))return;done=true;imgs[cur].classList.remove("on");im.classList.add("on");if(bl[cur])bl[cur].classList.remove("on");if(bi)bi.classList.add("on");dots.forEach(function(d,k){d.classList.toggle("on",k===nx);if(k===nx){d.style.animation="none";void d.offsetWidth;d.style.animation="";}});cur=nx;};
  show();if(!done){im.addEventListener("load",show,{once:true});if(bi)bi.addEventListener("load",show,{once:true});}}
 function start(){if(!timer)timer=setInterval(function(){if(vis&&!document.hidden&&!held)go();},6000);}
 window.heroScene=function(i){held=i!=null;if(i!=null)go(i);};
 addEventListener("load",function(){setTimeout(function(){load(imgs[1]);load(bl[1]);start();},2600);});
 if("IntersectionObserver" in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;},{threshold:.15}).observe(box);
})();

window.niInline=function(root){[].forEach.call((root||document).querySelectorAll("svg.ni"),function(sv){var u=sv.querySelector("use");if(!u)return;var id=(u.getAttribute("href")||"").slice(1),sy=document.getElementById(id);if(!sy)return;sv.setAttribute("viewBox",sy.getAttribute("viewBox"));sv.innerHTML=sy.innerHTML;sv.classList.add(id.replace("ni-","ni--"))})};
(function(){var box=document.getElementById("need");if(!box)return;
 window.niInline(box);
 var out=document.getElementById("need-out"),tiles=[].slice.call(box.querySelectorAll(".need__b")),last=null;
 var CALL='<a class="btn btn--ink" href="tel:+61287985715"><svg class="ic" aria-hidden="true"><use href="#i-phone"/></svg><span class="lg">Call (02) 8798 5715</span><span class="sm">Call us</span></a>';
 var A={
  repair:[3,"Mechanical repairs","Engine, brakes, steering and suspension work on all makes. Tell us what the car is doing when you call.","#lights","Warning light on?"],
  defect:[1,"Defect clearances","Got a defect notice? Bring it in. We fix the items on the notice and clear it, so you can get back on the road.","#services","See all services"],
  pink:[2,"Pink slips","The safety check most light vehicles over five years old need to renew rego. We inspect petrol, diesel and LPG vehicles, and the result goes to Transport for NSW electronically.","#inspect","See what's checked"],
  blue:[2,"Blue slips","A safety and identity check to register a vehicle in NSW. You need one when rego expired more than three months ago, for a car from interstate or overseas, or a written-off vehicle approved for re-registration.","#slips","Pink or blue slip?"],
  service:[1,"Logbook servicing","Servicing to the schedule set by your car's maker. Bring your logbook so the service can be recorded in it.","#services","See all services"],
  aircon:[3,"Air con regas and repairs","Regas and repairs for air con that blows warm or doesn't cool like it used to. A slow gas leak or a faulty part such as the compressor are common causes.","#services","See all services"],
  tyres:[1,"Tyres","Worn or damaged? Have your tyre size handy when you call. It's printed on the side of the tyre.","#services","See all services"],
  battery:[3,"Batteries","Slow to start, or the battery light is on? We look at the battery and the charging system, and replace the battery if it needs it.","#services","See all services"]};
 var LOOKS={a:"",b:"need--dock",c:"need--pills"},cur=(location.search.match(/[?&]hero=([abc])/)||[])[1]||"c";
 function setLook(k){box.classList.remove("need--dock","need--pills");if(LOOKS[k])box.classList.add(LOOKS[k]);cur=k;
  [].forEach.call(box.querySelectorAll(".need__look button"),function(x){x.setAttribute("aria-pressed",x.dataset.l===k?"true":"false")});
  if(box.querySelector(".need__look"))try{var u=new URL(location.href);u.searchParams.set("hero",k);history.replaceState(null,"",u)}catch(e){}}
 var ICONS=["navy","red","black","glass","clear"],ic=(location.search.match(/[?&]icon=([a-z]+)/)||[])[1];if(ICONS.indexOf(ic)<0)ic="clear";
 function setIcon(k){ICONS.forEach(function(c){box.classList.remove("ic-"+c)});if(k!=="navy")box.classList.add("ic-"+k);ic=k;
  [].forEach.call(box.querySelectorAll(".need__look [data-c]"),function(x){x.setAttribute("aria-pressed",x.dataset.c===k?"true":"false")});
  if(box.querySelector(".need__look"))try{var u=new URL(location.href);u.searchParams.set("icon",k);history.replaceState(null,"",u)}catch(e){}}
 var PILLS=["navy","red","blue","black","white","clear"],pc=(location.search.match(/[?&]pill=([a-z]+)/)||[])[1];if(PILLS.indexOf(pc)<0)pc="clear";
 function setPill(k){PILLS.forEach(function(c){box.classList.remove("pc-"+c)});if(k!=="navy")box.classList.add("pc-"+k);pc=k;
  [].forEach.call(box.querySelectorAll(".need__look [data-p]"),function(x){x.setAttribute("aria-pressed",x.dataset.p===k?"true":"false")});
  if(box.querySelector(".need__look"))try{var u=new URL(location.href);u.searchParams.set("pill",k);history.replaceState(null,"",u)}catch(e){}}
 if(/[?&]options/.test(location.search)){var bar=document.createElement("div");bar.className="need__look need__look--i";bar.setAttribute("role","group");bar.setAttribute("aria-label","Choose a look");
  bar.innerHTML='<span>Choose a look:</span><button type="button" data-l="a">A Cards</button><button type="button" data-l="b">B Dock</button><button type="button" data-l="c">C Pills</button>';
  var bar2=document.createElement("div");bar2.className="need__look need__look--i";bar2.setAttribute("role","group");bar2.setAttribute("aria-label","Icon colour");
  bar2.innerHTML='<span>Icon colour:</span><button type="button" data-c="navy">Navy</button><button type="button" data-c="red">Red</button><button type="button" data-c="black">Black</button><button type="button" data-c="glass">Glass</button><button type="button" data-c="clear">Clear</button>';
  var bar4=document.createElement("div");bar4.className="need__look need__look--i need__look--p";bar4.setAttribute("role","group");bar4.setAttribute("aria-label","Pill colour");
  bar4.innerHTML='<span>Pill colour:</span><button type="button" data-p="navy">Navy</button><button type="button" data-p="red">Red</button><button type="button" data-p="blue">Blue</button><button type="button" data-p="black">Black</button><button type="button" data-p="white">White</button><button type="button" data-p="clear">Clear</button>';
  bar4.addEventListener("click",function(e){var t=e.target.closest("button");if(t)setPill(t.dataset.p)});
  box.appendChild(bar);box.appendChild(bar4);box.appendChild(bar2);bar.addEventListener("click",function(e){var t=e.target.closest("button");if(t)setLook(t.dataset.l)});bar2.addEventListener("click",function(e){var t=e.target.closest("button");if(t)setIcon(t.dataset.c)})}
 setLook(cur);setIcon(ic);setPill(pc);
 var CALLB=CALL,MAPS="https://www.google.com/maps/search/?api=1&query=Shine+Auto+Repairs+Warwick+Farm&query_place_id=ChIJ-YbkfgOVEmsRFlQ4039uDYI";
 var FEATS=["icons","services","slip","board","reviews"],ft=(location.search.match(/[?&]feature=([a-z]+)/)||[])[1],panels={};if(FEATS.indexOf(ft)<0)ft="icons";
 function el(c,html){var d=document.createElement("div");d.className="hf "+c;d.innerHTML=html;return d}
 function chips(list,g){return list.map(function(c){return '<button type="button" data-'+g+'="'+c[0]+'">'+c[1]+'</button>'}).join("")}
 var build={
  services:function(){
   var NI={"s-repairs":"repair","s-defect":"defect","s-pink":"pink","s-blue":"blue","s-logbook":"service","s-aircon":"aircon","s-tyres":"tyres","s-battery":"battery"},SC={"s-repairs":3,"s-defect":1,"s-pink":2,"s-blue":2,"s-logbook":1,"s-aircon":3,"s-tyres":1,"s-battery":3};
   var L=[].map.call(document.querySelectorAll(".scar .sc[id]"),function(c){var im=c.querySelector(".sc__img img");return {id:c.id,h:c.querySelector("h3").textContent,p:c.querySelector(".sc__body p:not(.sc__top)").textContent,src:im.getAttribute("src"),set:im.getAttribute("srcset")||"",alt:im.getAttribute("alt")}});
   var d=el("hf--svc",'<div class="hs__slide" aria-live="polite"></div>');
   var sl=d.querySelector(".hs__slide"),i=0,paused=still,hold=false;
   function show(k){i=(k+L.length)%L.length;var x=L[i];
    sl.innerHTML='<figure class="hs__fig"><img src="'+x.src+'" srcset="'+x.set+'" sizes="(max-width:760px) 92vw, 340px" alt="'+x.alt.replace(/"/g,"&quot;")+'" width="1200" height="800" decoding="async"><figcaption class="ai">AI illustration</figcaption></figure>'+
     '<div class="hs__b"><p class="hs__top"><svg class="ni" aria-hidden="true" focusable="false"><use href="#ni-'+(NI[x.id]||"repair")+'"/></svg><span>'+String(i+1).padStart(2,"0")+' / '+String(L.length).padStart(2,"0")+'</span></p><h2 class="hf__h">'+x.h+'</h2><p>'+x.p+'</p></div>'+
     '<div class="hs__nav"><button type="button" data-v="-1" aria-label="Previous service">&#8249;</button><button type="button" data-v="p" aria-label="'+(paused?"Play services":"Pause services")+'">'+(paused?"&#9654;":"&#10074;&#10074;")+'</button><button type="button" data-v="1" aria-label="Next service">&#8250;</button><a class="btn btn--ghost" href="#services">See all services</a></div>';
    if(window.niInline)window.niInline(sl);
    sl.classList.remove("in");void sl.offsetWidth;sl.classList.add("in");
    if(window.heroScene&&!d.hidden)window.heroScene(SC[x.id]||null)}
   function setP(v){paused=v;var pb=d.querySelector('[data-v="p"]');if(pb){pb.innerHTML=v?"&#9654;":"&#10074;&#10074;";pb.setAttribute("aria-label",v?"Play services":"Pause services")}}
   d.addEventListener("click",function(e){var t=e.target.closest("[data-v]");if(!t)return;if(t.dataset.v==="p")setP(!paused);else{show(i+(+t.dataset.v));var f=d.querySelector('[data-v="'+t.dataset.v+'"]');if(f)f.focus({preventScroll:true})}});
   d.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")hold=true});d.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")hold=false});d.addEventListener("focusin",function(e){if(kbFocus(e))hold=true});d.addEventListener("focusout",function(){hold=false});
   setInterval(function(){if(!paused&&!hold&&!d.hidden&&!document.hidden)show(i+1)},7000);if(L.length)show(0);return d},
  slip:function(){
   var d=el("hf--slip",'<h2 class="hf__h">Which slip does my car need?</h2>'+
    '<div class="hf__step" data-s="1"><p class="hf__q">Where is the rego at?</p><div class="hf__chips" role="group" aria-label="Rego">'+chips([["cur","Current NSW rego"],["u3","Ran out under 3 months ago"],["o3","Ran out over 3 months ago"],["int","From interstate or overseas"],["wo","No plates or written-off"]],"r")+'</div></div>'+
    '<div class="hf__step" data-s="2" hidden><p class="hf__q">How old is the car?</p><div class="hf__chips" role="group" aria-label="Age of the car">'+chips([["n","Five years old or less"],["o","Over five years old"]],"a")+'</div><button type="button" class="need__back" data-back>Back</button></div>'+
    '<div class="hf__step hf__res" data-s="3" hidden></div><p class="hf__note">A guide only. Your rego renewal notice says whether you need one.</p>');
   var R={pink:["#b8325a","Pink slip","Your car needs a pink slip to renew its rego. A pink slip report is valid for 6 months."],none:["#23804a","No inspection needed","No inspection needed to renew. A logbook service is still worth booking."],blue:["#2f5fc9","Blue slip","You'll need a blue slip to register it in NSW. A blue slip report is valid for 42 days."]};
   function step(n){[].forEach.call(d.querySelectorAll(".hf__step"),function(x){x.hidden=x.dataset.s!==String(n)});var f=d.querySelector('.hf__step[data-s="'+n+'"] button');if(f&&n>1)f.focus({preventScroll:true})}
   function result(k){var r=R[k];d.querySelector(".hf__res").innerHTML='<span class="hf__verd" style="--vc:'+r[0]+'">'+r[1]+'</span><p>'+r[2]+'</p><div class="need__acts">'+CALLB+'<a class="btn btn--ghost" href="#slips">Pink or blue slip?</a></div><button type="button" class="need__back" data-again>Start again</button>';step(3);
    d.querySelector("[data-again]").addEventListener("click",function(){step(1);d.querySelector("[data-r]").focus({preventScroll:true})})}
   d.addEventListener("click",function(e){var t=e.target.closest("button");if(!t)return;
    if(t.dataset.r){if(/o3|int|wo/.test(t.dataset.r))result("blue");else step(2)}
    else if(t.dataset.a)result(t.dataset.a==="o"?"pink":"none");
    else if(t.hasAttribute("data-back"))step(1)});
   return d},
  board:function(){
   var hs=document.querySelector(".hero__status"),txt=hs?hs.querySelector("[data-status-text]").textContent:"";
   var d=el("hf--board",'<p class="hb__st'+(hs&&hs.classList.contains("is-open")?" is-open":"")+'" data-status><span class="dot" aria-hidden="true"></span><span data-status-text>'+txt+'</span></p>'+
    '<div class="hb__bar" aria-hidden="true"><i class="hb__open"></i><i class="hb__now"></i></div><div class="hb__scale" aria-hidden="true"><span>7am</span><span>1pm</span><span>7pm</span></div>'+
    '<ul class="hb__week" aria-label="Opening hours"></ul><p class="hb__addr">Unit 4B, 4 Homepride Avenue, Warwick Farm NSW 2170</p>'+
    '<div class="need__acts">'+CALLB+'<a class="btn btn--ghost" href="'+MAPS+'" target="_blank" rel="noopener">Directions</a></div>');
   function paint(){var o;try{o=window.SHINE_HOURS()}catch(e){return}var H=o.H,n=o.now,S=420,E=1140,pc=function(m){return Math.max(0,Math.min(1,(m-S)/(E-S)))*100},t=H[n.d];
    var op=d.querySelector(".hb__open");if(t){op.style.left=pc(t[0])+"%";op.style.width=(pc(t[1])-pc(t[0]))+"%"}else op.style.width="0";
    var nw=d.querySelector(".hb__now");nw.style.left=pc(n.m)+"%";nw.style.opacity=(n.m<S||n.m>E)?0:1;
    var D=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],order=[1,2,3,4,5,6,0];
    d.querySelector(".hb__week").innerHTML=order.map(function(i){var h=H[i];return '<li'+(i===n.d?' class="today" aria-current="date"':'')+'><b>'+D[i]+'</b>'+(h?o.fmt(h[0])+'<br>'+o.fmt(h[1]):'Closed')+'</li>'}).join("")}
   paint();setInterval(function(){if(!document.hidden&&!d.hidden)paint()},60000);return d},
  reviews:function(){
   var rs=[].map.call(document.querySelectorAll(".rv-c:not(.rv-clone)"),function(c){var q=c.querySelector("blockquote p"),n=c.querySelector(".rv-n");return q&&n?[q.textContent,n.firstChild.textContent.trim()]:null}).filter(Boolean);
   var seen={};rs=rs.filter(function(r){if(seen[r[0]])return false;return seen[r[0]]=1});
   var rate=document.querySelector(".hero__rate"),g=rate?rate.querySelector(".hr-gw").outerHTML:"",st=rate?rate.querySelector(".hr-st").cloneNode(true):null;if(st)[].forEach.call(st.querySelectorAll("defs"),function(x){x.remove()});
   var d=el("hf--rev",'<div class="hr2__top">'+g+'<b>4.7</b>'+(st?st.outerHTML:"")+'<span>64 Google reviews, over 90% 5-star</span></div>'+
    '<figure class="hr2__q" aria-live="polite"><blockquote><p></p></blockquote><figcaption></figcaption></figure>'+
    '<div class="hr2__nav"><button type="button" data-v="-1" aria-label="Previous review">&#8249;</button><button type="button" data-v="p" aria-label="Pause reviews">&#10074;&#10074;</button><button type="button" data-v="1" aria-label="Next review">&#8250;</button>'+
    '<a class="btn btn--ghost" href="'+(rate?rate.href:"#reviews")+'" target="_blank" rel="noopener">Read our Google reviews</a></div>');
   var i=0,paused=still,hold=false,q=d.querySelector(".hr2__q");
   function show(k){i=(k+rs.length)%rs.length;q.classList.remove("in");void q.offsetWidth;q.querySelector("p").textContent=rs[i][0];q.querySelector("figcaption").textContent=rs[i][1]+", Google review";q.classList.add("in")}
   var pb=d.querySelector('[data-v="p"]');function setP(v){paused=v;pb.innerHTML=v?"&#9654;":"&#10074;&#10074;";pb.setAttribute("aria-label",v?"Play reviews":"Pause reviews")}setP(paused);
   d.addEventListener("click",function(e){var t=e.target.closest("[data-v]");if(!t)return;if(t.dataset.v==="p")setP(!paused);else show(i+(+t.dataset.v))});
   d.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")hold=true});d.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")hold=false});d.addEventListener("focusin",function(e){if(kbFocus(e))hold=true});d.addEventListener("focusout",function(){hold=false});
   setInterval(function(){if(!paused&&!hold&&!d.hidden&&!document.hidden)show(i+1)},6500);if(rs.length)show(0);return d}
 };
 function setFeat(k){ft=k;if(box.classList.contains("is-out")){box.classList.remove("is-out");out.hidden=true;out.innerHTML="";tiles.forEach(function(t){t.setAttribute("aria-expanded","false")})}
  if(window.heroScene)window.heroScene(null);
  if(k!=="icons"&&!panels[k]){panels[k]=build[k]();box.insertBefore(panels[k],box.querySelector(".need__look"))}
  Object.keys(panels).forEach(function(f){panels[f].hidden=f!==k});box.classList.toggle("f-other",k!=="icons");
  [].forEach.call(box.querySelectorAll(".need__look [data-f]"),function(x){x.setAttribute("aria-pressed",x.dataset.f===k?"true":"false")});
  if(box.querySelector(".need__look"))try{var u=new URL(location.href);u.searchParams.set("feature",k);history.replaceState(null,"",u)}catch(e){}}
 if(/[?&]options/.test(location.search)){var bar3=document.createElement("div");bar3.className="need__look need__look--f";bar3.setAttribute("role","group");bar3.setAttribute("aria-label","Hero feature");
  bar3.innerHTML='<span>Hero feature:</span><button type="button" data-f="icons">Service icons</button><button type="button" data-f="services">Services showcase</button><button type="button" data-f="slip">Slip checker</button><button type="button" data-f="board">Workshop board</button><button type="button" data-f="reviews">Reviews</button>';
  box.insertBefore(bar3,box.querySelector(".need__look"));bar3.addEventListener("click",function(e){var t=e.target.closest("button");if(t)setFeat(t.dataset.f)})}
 if(ft!=="icons"||box.querySelector(".need__look--f"))setFeat(ft);
 var still=matchMedia("(prefers-reduced-motion: reduce)").matches;
 tiles.forEach(function(b,i){["pointerenter","focus"].forEach(function(ev){b.addEventListener(ev,function(){b.classList.add("na-on")})});["pointerleave","blur"].forEach(function(ev){b.addEventListener(ev,function(){b.classList.remove("na-on")})});
 b.style.setProperty("--i",i);var l=document.createElement("span");l.className="liq";l.setAttribute("aria-hidden","true");l.innerHTML="<i></i>";b.insertBefore(l,b.firstChild);
  b.addEventListener("pointermove",function(e){if(e.pointerType==="mouse"){var r=b.getBoundingClientRect();b.style.setProperty("--mx",((e.clientX-r.left)/r.width*100).toFixed(1)+"%")}});
  b.addEventListener("click",function(){if(box.classList.contains("need--pills")&&!still){if(b.classList.contains("pour"))return;b.classList.add("pour");setTimeout(function(){pick(b);b.classList.remove("pour")},520)}else pick(b)})});
 function pick(b){var k=b.dataset.k,a=A[k];if(!a)return;last=b;
  var ic=b.querySelector(".ni").outerHTML;
  out.innerHTML='<div class="need__top">'+ic+'<h2 tabindex="-1">'+a[1]+'</h2></div><p>'+a[2]+'</p><div class="need__acts">'+CALL+'<a class="btn btn--ghost" href="'+a[3]+'">'+a[4]+'</a></div><button type="button" class="need__back">Something else</button>';
  if(window.txWords)window.txWords(out.querySelector("h2"));out.hidden=false;box.classList.add("is-out");tiles.forEach(function(t){t.setAttribute("aria-expanded",t===b?"true":"false")});
  out.querySelector("h2").focus({preventScroll:true});
  out.querySelector(".need__back").addEventListener("click",back);
  if(window.heroScene)window.heroScene(a[0]);
 }
 function back(){box.classList.remove("is-out");out.hidden=true;out.innerHTML="";tiles.forEach(function(t){t.setAttribute("aria-expanded","false")});if(window.heroScene)window.heroScene(null);if(last)last.focus({preventScroll:true})}
 box.addEventListener("keydown",function(e){if(e.key==="Escape"&&box.classList.contains("is-out"))back()});
})();

(function(){var sec=document.querySelector(".lights");if(!sec)return;var btns=[].slice.call(sec.querySelectorAll(".lbtn")),list=sec.querySelector(".list");
 if(!btns.length||!list||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 var mq=matchMedia("all"),bar=document.createElement("div");bar.className="lprog";bar.setAttribute("aria-hidden","true");bar.innerHTML="<i></i>";list.parentNode.insertBefore(bar,list.nextSibling);
 var vis=false,holdUntil=0,auto=false;
 function restart(){var i=bar.firstChild;i.style.animation="none";void i.offsetWidth;i.style.animation=""}
 function cur(){return btns.findIndex(function(b){return b.getAttribute("aria-pressed")==="true"})}
 function next(){var i=(cur()+1)%btns.length;btns[i].dataset.auto="1";btns[i].click();delete btns[i].dataset.auto;restart()}
 bar.firstChild.addEventListener("animationend",function(){if(auto&&vis&&Date.now()>holdUntil&&!document.hidden&&!sec.dataset.paused)next();else restart()});
 btns.forEach(function(b){b.addEventListener("click",function(){if(!b.dataset.auto){holdUntil=Date.now()+15000;sec.classList.add("hold");setTimeout(function(){sec.classList.remove("hold");restart()},15000)}})});
 function set(){auto=mq.matches;sec.classList.toggle("auto",auto&&vis);if(auto&&vis)restart()}
 if("IntersectionObserver" in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;set()},{threshold:.5}).observe(sec.querySelector(".duo")||sec);
 mq.addEventListener("change",set);
})();



(function(){var b=document.querySelector(".theme-btn");if(!b)return;var root=document.documentElement;
 function paint(){var d=root.getAttribute("data-theme")==="dark";b.setAttribute("aria-pressed",String(d));b.setAttribute("aria-label",d?"Switch to light mode":"Switch to dark mode");
  var m=document.querySelector('meta[name="theme-color"]');}
 b.addEventListener("click",function(){var t=root.getAttribute("data-theme")==="dark"?"light":"dark";root.setAttribute("data-theme",t);try{sessionStorage.setItem("shine-pick",JSON.stringify({v:t,t:Date.now()}))}catch(e){}paint()});
 matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(e){try{sessionStorage.removeItem("shine-pick")}catch(x){}root.setAttribute("data-theme",e.matches?"dark":"light");paint()});
 paint();
})();

document.addEventListener("animationend",function(e){if(e.animationName==="suv-in"||e.animationName==="suv-in-m"||e.animationName==="suv-lane"||e.animationName==="suv-lane-m"){var r=document.documentElement;r.classList.remove("drive");r.classList.add("parked");setTimeout(function(){r.classList.remove("parked")},900)}});

(window.requestIdleCallback||function(f){return setTimeout(f,1200)})(function(){var run=document.querySelector(".rv-run"),track=run&&run.querySelector(".rv-track");if(!track)return;
 var orig=[].slice.call(track.children),reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,hold=false,vis=false,drag=null,glide=null,pos=0,lastT=0,pauseUntil=0;
 orig.forEach(function(c){var k=c.cloneNode(true);k.classList.add("rv-clone");k.setAttribute("aria-hidden","true");k.setAttribute("inert","");track.appendChild(k)});
 run.classList.add("rv-loop");
 function z(){var r=parseFloat(getComputedStyle(document.documentElement).zoom)||1;return r}
 function setW(){var c=track.children;return c[orig.length].offsetLeft-c[0].offsetLeft}
 function stepW(){var c=track.children;return c[1].offsetLeft-c[0].offsetLeft}
 function wrap(){var w=setW();if(w<=0)return;while(pos>=w)pos-=w;while(pos<0)pos+=w}
 function paint(){wrap();track.style.transform="translate3d("+(-pos).toFixed(2)+"px,0,0)"}
 function speed(){return innerWidth<761?26:34}
 var raf=0;function kick(){if(!raf){lastT=0;raf=requestAnimationFrame(frame)}}
 function ease(k){return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2}
 function frame(t){raf=0;lastT=t;
  if(glide){var k=Math.min(1,(t-glide.t0)/glide.d);pos=glide.from+(glide.to-glide.from)*(glide.e?glide.e(k):ease(k));if(k>=1)glide=null}
  paint();if(glide||drag)raf=requestAnimationFrame(frame)}
 function go(d,auto){var s=stepW(),base=glide?glide.to:pos,to=(Math.round(base/s)+d)*s;
  if(reduce){pos=to;paint();return}glide={from:pos,to:to,t0:performance.now(),d:auto?1100:800};if(!auto)pauseUntil=Date.now()+7000;kick()}
 setInterval(function(){if(vis&&!hold&&!drag&&!glide&&!reduce&&!document.hidden&&Date.now()>pauseUntil)go(1,true)},4500);
 [].forEach.call(document.querySelectorAll(".rv-b"),function(b){b.addEventListener("click",function(){go(+b.dataset.d)})});
 run.addEventListener("keydown",function(e){if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();go(e.key==="ArrowRight"?1:-1)}});
 run.addEventListener("focusin",function(e){if(kbFocus(e))hold=true});run.addEventListener("focusout",function(e){if(!run.contains(e.relatedTarget))hold=false});
 run.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")hold=true});run.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")hold=false});
 run.addEventListener("pointerdown",function(e){if(e.pointerType==="mouse"&&e.button!==0)return;glide=null;drag={x:e.clientX,y:e.clientY,p:pos,id:e.pointerId,on:false}});
 run.addEventListener("pointermove",function(e){if(!drag||e.pointerId!==drag.id)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.on){if(Math.abs(dx)<6)return;if(Math.abs(dy)>Math.abs(dx)){drag=null;return}drag.on=true;try{run.setPointerCapture(e.pointerId)}catch(x){}}
  pos=drag.p-dx/z();kick()});
 function end(){if(!drag)return;var was=drag.on,dx=pos-drag.p;drag=null;if(was){pauseUntil=Date.now()+7000;var s=stepW(),n=Math.abs(dx)>s*.18?(dx>0?Math.ceil(pos/s):Math.floor(pos/s)):Math.round(pos/s);glide={from:pos,to:n*s,t0:performance.now(),d:500,e:function(k){return 1-Math.pow(1-k,3)}};kick()}}
 run.addEventListener("pointerup",end);run.addEventListener("pointercancel",end);
 run.addEventListener("click",function(e){if(Date.now()<pauseUntil-2000)e.preventDefault()},true);
 if("IntersectionObserver" in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis)kick()},{threshold:0}).observe(run);else vis=true;
 paint();kick();
},{timeout:2500});
(function(){var r=document.documentElement;function stop(){if(scrollY>40&&r.classList.contains("drive"))r.classList.remove("drive")}addEventListener("scroll",stop,{passive:true})})();

(function(){var CLIPS=[];var bay=document.getElementById("bay3d");if(!bay||!CLIPS.length)return;
 var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,stage=bay.querySelector(".ps-scene");
 CLIPS.forEach(function(n){var im=stage.querySelector('img[data-pt="'+n+'"]');if(!im)return;var v=document.createElement("video");
  v.dataset.pt=n;v.muted=true;v.loop=true;v.playsInline=true;v.preload="none";v.setAttribute("aria-label",im.alt);v.poster=(im.dataset.src||im.src);
  v.innerHTML='<source src="assets/video/ps-'+n+'.webm" type="video/webm"><source src="assets/video/ps-'+n+'.mp4" type="video/mp4">';
  v.className=im.className;im.after(v);im.classList.add("has-clip")});
 function sync(){stage.querySelectorAll("video").forEach(function(v){var on=!!stage.querySelector('img.on[data-pt="'+v.dataset.pt+'"]');v.classList.toggle("on",on);if(on&&!reduce){v.preload="auto";v.play().catch(function(){})}else v.pause()})}
 new MutationObserver(sync).observe(stage,{subtree:true,attributes:true,attributeFilter:["class"]});sync();
})();

(function(){var bay=document.getElementById("bay3d"),lw=document.getElementById("lw");if(!bay||!lw)return;
 var stage=bay.querySelector(".lw-stage"),keys=[].slice.call(bay.querySelectorAll(".pt-num [data-pt]")),again=bay.querySelector(".pt-again"),man=lw.querySelector(".lw-man"),hl=lw.querySelector(".lw-hl");
 var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,cur=0,step=0,vis=false,paused=false,hold=0,timer=0,walkT=0,lastX=860,STEP_MS=2800;
 var S={"tyres": [{"x": 658, "f": -1, "p": "c", "t": "gauge", "a": "low", "h": [566, 286, 64, 44, 10]}, {"x": 658, "f": -1, "p": "c", "t": "torch", "a": "low", "h": [552, 254, 92, 92, 46]}, {"x": 218, "f": 1, "p": "c", "t": "torch", "a": "low", "h": [236, 254, 92, 92, 46]}], "brakes": [{"x": 218, "f": 1, "p": "c", "t": "torch", "a": "low", "h": [252, 272, 60, 56, 28]}, {"x": 604, "f": -1, "p": "s", "t": "", "a": "reach", "h": [422, 240, 120, 48, 10], "o": "o-door", "bk": 1}], "steering": [{"x": 650, "f": -1, "p": "s", "t": "", "a": "clip", "h": [524, 230, 120, 10, 4], "lift": 1}, {"x": 520, "f": 1, "p": "s", "t": "", "a": "up", "h": [478, 210, 44, 44, 22], "lift": 1}, {"x": 520, "f": 1, "p": "s", "t": "torch", "a": "up", "h": [446, 186, 36, 46, 10], "lift": 1}], "lights": [{"x": 712, "f": -1, "p": "s", "t": "clip", "a": "clip", "h": [656, 238, 34, 24, 8]}, {"x": 124, "f": 1, "p": "s", "t": "clip", "a": "clip", "h": [170, 239, 36, 38, 8], "o": "s-lights"}, {"x": 124, "f": 1, "p": "s", "t": "clip", "a": "clip", "h": [175, 275, 40, 22, 6], "o": "s-lights"}], "windscreen": [{"x": 572, "f": -1, "p": "s", "t": "", "a": "reach", "h": [474, 186, 62, 52, 12], "bk": 1}, {"x": 572, "f": -1, "p": "s", "t": "", "a": "reach", "h": [484, 230, 66, 12, 6], "bk": 1}], "seatbelts": [{"x": 604, "f": -1, "p": "s", "t": "", "a": "reach", "h": [420, 196, 122, 104, 12], "o": "o-door", "bk": 1}, {"x": 604, "f": -1, "p": "s", "t": "", "a": "low", "h": [424, 266, 62, 34, 10], "o": "o-door", "bk": 1}, {"x": 604, "f": -1, "p": "s", "t": "", "a": "reach", "h": [428, 196, 36, 62, 10], "o": "o-door", "bk": 1}], "body": [{"x": 398, "f": 1, "p": "c", "t": "torch", "a": "low", "h": [300, 290, 256, 22, 8]}, {"x": 500, "f": -1, "p": "c", "t": "torch", "a": "low", "h": [548, 244, 90, 40, 20]}], "exhaust": [{"x": 132, "f": 1, "p": "s", "t": "", "a": "clip", "h": [232, 240, 96, 10, 4], "lift": 1}, {"x": 292, "f": 1, "p": "s", "t": "torch", "a": "up", "h": [188, 216, 100, 26, 10], "lift": 1}, {"x": 330, "f": 1, "p": "s", "t": "", "a": "up", "h": [262, 212, 40, 30, 10], "lift": 1}], "lpg": [{"x": 132, "f": 1, "p": "s", "t": "", "a": "reach", "h": [206, 206, 88, 48, 14], "o": "o-boot", "bk": 1}, {"x": 132, "f": 1, "p": "s", "t": "spray", "a": "spray", "h": [226, 206, 40, 24, 10], "o": "o-boot", "bk": 1}, {"x": 132, "f": 1, "p": "s", "t": "clip", "a": "clip", "h": [206, 218, 88, 34, 14], "o": "o-boot"}]};
 var CU={"tyres": ["gauge", "side", "match"], "brakes": ["disc", "lever"], "steering": ["hoist", "rock", "shock"], "lights": ["head", "tail", "ind"], "windscreen": ["glass", "wiper"], "seatbelts": ["belt", "buckle", "retract"], "body": ["sill", "arch"], "exhaust": ["hoist", "pipe", "mount"], "lpg": ["tank", "spray", "tag"]},CUN=["gauge", "side", "match", "disc", "lever", "hoist", "rock", "shock", "head", "tail", "ind", "glass", "wiper", "belt", "buckle", "retract", "sill", "arch", "pipe", "mount", "tank", "spray", "tag"];
 var CL=["f-l","p-c","t-gauge","t-torch","t-clip","t-spray","a-low","a-up","a-clip","a-reach","a-spray","lift","s-lights","o-door","o-boot","bk"];
 function pose(c){CL.forEach(function(x){lw.classList.remove(x)});
  if(c.f<0)lw.classList.add("f-l");if(c.p==="c")lw.classList.add("p-c");if(c.t)lw.classList.add("t-"+c.t);lw.classList.add("a-"+c.a);if(c.lift)lw.classList.add("lift");if(c.o)lw.classList.add(c.o);if(c.bk)lw.classList.add("bk");
  hl.setAttribute("x",c.h[0]);hl.setAttribute("y",c.h[1]+(c.lift?-70:0));hl.setAttribute("width",c.h[2]);hl.setAttribute("height",c.h[3]);hl.setAttribute("rx",c.h[4]);
  var ms=c.ms||1300;man.style.transitionDuration=ms+"ms";if(lastX!==c.x&&!reduce){lw.classList.add("walk");clearTimeout(walkT);walkT=setTimeout(function(){lw.classList.remove("walk")},ms)}
  man.style.transform="translate("+c.x+"px,332px) scale(1.25)";lastX=c.x}
 function showStep(){var id=keys[cur].dataset.pt,list=bay.querySelectorAll('.pt-info[data-pt="'+id+'"] .pt-steps li');
  [].forEach.call(list,function(li,n){li.classList.toggle("on",n===step);li.classList.toggle("done",n<step)});var c=S[id][step],wk=(lastX!==c.x&&!reduce)?1300:0;extra=wk;pose(c);CUN.forEach(function(n){lw.classList.remove("cu-"+n)});lw.classList.remove("cu-go");clearTimeout(cuT);var cn="cu-"+CU[id][step];cuT=setTimeout(function(){void lw.getBoundingClientRect();lw.classList.add(cn,"cu-go")},wk);
  var li=list[step];lw.setAttribute("aria-label","Animated drawing: the mechanic doing step "+(step+1)+" of the "+keys[cur].getAttribute("aria-label").replace(/^Check \d+: /,"").toLowerCase()+" check: "+(li?li.textContent:""))}
 var TT=[],tapped=0,extra=0,cuT=0;function untour(){TT.forEach(clearTimeout);TT=[];lw.classList.remove("tour")}
 function tour(done){untour();lw.classList.add("tour");lw.setAttribute("aria-label","Animated drawing: the mechanic walks around the car before starting the checks");
  [[0,{x:700,f:-1,t:"clip",a:"clip",ms:1600}],[3000,{x:132,f:-1,a:"low",ms:3800}],[7600,{x:132,f:1,t:"torch",a:"low",ms:400}],[8900,{x:640,f:1,t:"clip",a:"clip",ms:3400}],[13300,0]].forEach(function(s){TT.push(setTimeout(function(){if(!s[1]){untour();done();return}var c=s[1];c.h=[0,0,0,0,0];pose(c)},s[0]))})}
 function pick(i){untour();cur=(i+keys.length)%keys.length;step=0;var id=keys[cur].dataset.pt;
  keys.forEach(function(k,n){k.setAttribute("aria-pressed",String(n===cur))});
  [].forEach.call(bay.querySelectorAll(".pt-info"),function(d){d.hidden=d.dataset.pt!==id});
  var lx=lastX,wt=0;S[id].forEach(function(s){if(s.x!==lx)wt+=1300;lx=s.x});bay.style.setProperty("--chk",((S[id].length*STEP_MS+(reduce?0:wt))/1000)+"s");showStep();restart()}
 function restart(){clearTimeout(timer);bay.classList.remove("auto");if(reduce||paused||!vis)return;void bay.offsetWidth;bay.classList.add("auto");tick()}
 function tick(){clearTimeout(timer);timer=setTimeout(function(){if(paused||!vis||document.hidden)return tick();var n=S[keys[cur].dataset.pt].length;
  if(step<n-1){step++;showStep();tick()}else if(Date.now()>hold)pick(cur+1);else tick()},STEP_MS+extra)}
 keys.forEach(function(k,n){k.addEventListener("click",function(){tapped=1;hold=Date.now()+S[k.dataset.pt].length*STEP_MS+1200;pick(n)})});
 if(again)again.addEventListener("click",function(){tapped=0;lw.classList.remove("in");lastX=860;man.style.transform="translate(860px,332px)";paused=false;stage.classList.remove("is-paused");lw.classList.remove("paused");bay.classList.remove("hold");
  setTimeout(function(){go();setTimeout(function(){if(!tapped)tour(function(){pick(0)})},2300)},60)});
 var resumeT=0;function togglePause(){paused=!paused;clearTimeout(resumeT);stage.classList.toggle("is-paused",paused);lw.classList.toggle("paused",paused);bay.classList.toggle("hold",paused);if(!paused)tick();else resumeT=setTimeout(function(){if(paused)togglePause()},10000)}
 stage.addEventListener("click",function(e){if(e.target.closest(".pt-again"))return;togglePause()});stage.addEventListener("keydown",function(e){if(e.target.closest(".pt-again"))return;if(e.key===" "||e.key==="Enter"){e.preventDefault();togglePause()}});
 function go(){lw.classList.add("in");if(!reduce)lw.classList.add("tour");if(!reduce){lw.classList.add("driving");setTimeout(function(){lw.classList.remove("driving")},2300)}}
 var started=false;
 if(reduce||!("IntersectionObserver" in window)){lw.classList.add("in");vis=true;pick(0)}
 else{new IntersectionObserver(function(es){if(es[0].isIntersecting&&!started){started=true;vis=true;go();setTimeout(function(){if(!tapped)tour(function(){pick(0)})},2300)}},{threshold:.35}).observe(stage);new IntersectionObserver(function(es){var v=es[0].isIntersecting;if(v===vis)return;vis=v;if(vis&&started)restart()},{threshold:0,rootMargin:"-12% 0px -12% 0px"}).observe(bay)}
})();

(function(){var M="https://www.google.com/maps/search/?api=1&query=Shine+Auto+Repairs+Warwick+Farm&query_place_id=ChIJ-YbkfgOVEmsRFlQ4039uDYI";
 function fix(n){if(!n.querySelectorAll)return;[].forEach.call(n.querySelectorAll(".ac-note"),function(d){if(d.dataset.map||d.textContent.indexOf("\uD83D\uDCCD")!==0)return;d.dataset.map=1;var t=d.textContent.replace(/^\uD83D\uDCCD\s*/,"");d.textContent="\uD83D\uDCCD ";var a=document.createElement("a");a.href=M;a.target="_blank";a.rel="noopener";a.textContent=t;a.style.color="inherit";a.style.textDecoration="underline";d.appendChild(a)})}
 new MutationObserver(function(ms){ms.forEach(function(m){[].forEach.call(m.addedNodes,fix)})}).observe(document.body,{childList:true,subtree:true})})();
(function(){var root=document.documentElement,reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 var tb=document.querySelector(".theme-btn");if(tb)tb.addEventListener("click",function(){root.classList.add("theme-anim");setTimeout(function(){root.classList.remove("theme-anim")},800)},true);
})();
(function(){var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,io="IntersectionObserver" in window;
 function words(el){if(!el||el.dataset.tx)return;el.dataset.tx="1";var n=0;
  [].slice.call(el.childNodes).forEach(function(c){
   if(c.nodeType===3){var parts=c.textContent.split(/(\s+)/),f=document.createDocumentFragment();
    parts.forEach(function(t){if(!t)return;if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(t));return}var s=document.createElement("span");s.className="tw";s.style.setProperty("--i",n++);var q=document.createElement("span");q.textContent=t;s.appendChild(q);f.appendChild(s)});
    el.replaceChild(f,c)}
   else if(c.nodeType===1){c.classList.add("tw");c.style.setProperty("--i",n++)}});
  el.classList.add("tx")}
 if(!reduce&&io){
  var once=[].slice.call(document.querySelectorAll(".sec__head > p,.hero__lede,.slip h3,#visit h3,.callcard p,.need__q,.foot h2,.rv-sum"));
  once.forEach(words);
  var ob=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");ob.unobserve(e.target)}})},{rootMargin:"0px 0px -8% 0px"});
  once.forEach(function(el){ob.observe(el)});
  [].slice.call(document.querySelectorAll(".sc__body h3,.lp-dash h3,.pt-info h3")).forEach(function(h){words(h);h.classList.add("tx-re")});
  window.txWords=function(h){if(h){words(h);h.classList.add("tx-re")}};
 }
 if(!io)return;
 var off=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle("zz",!e.isIntersecting)})},{rootMargin:"350px 0px"});
 [].slice.call(document.querySelectorAll("#need,#lights,#services,#inspect,#slips,#reviews,#visit,#lw")).forEach(function(s){off.observe(s)});
 ["pointerdown","focusin","click"].forEach(function(ev){document.addEventListener(ev,function(e){var z=e.target.closest&&e.target.closest(".zz");if(z)z.classList.remove("zz")},true)});
})();
(function(){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var g=[].slice.call(document.querySelectorAll(".head .lm-gear"));if(!g.length)return;
 var cur=-scrollY*.3,raf=0;function set(){var a="rotate("+cur.toFixed(1)+"deg)";g.forEach(function(x){x.style.transform=a})}
 function step(){var t=-scrollY*.3,d=t-cur;if(Math.abs(d)<.2){cur=t;set();raf=0;return}cur+=Math.max(-6,Math.min(6,d*.2));set();raf=requestAnimationFrame(step)}
 addEventListener("scroll",function(){if(!raf)raf=requestAnimationFrame(step)},{passive:true});set()})();
(function(){var sec=document.querySelector(".lights");if(!sec)return;var on=false;
 function set(v){on=v;sec.classList.toggle("hold",v);sec.dataset.paused=v?"1":""}
 sec.addEventListener("focusin",function(e){if(kbFocus(e))set(true)});sec.addEventListener("focusout",function(e){if(!sec.contains(e.relatedTarget))set(false)});
 sec.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")set(true)});sec.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")set(false)})})();
(function(){var t=document.querySelector(".ticker");if(!t)return;var b=document.createElement("button");b.type="button";b.className="tk-pause";b.setAttribute("aria-pressed","false");b.textContent="Pause the moving brand logos";
 function flip(){var p=!t.classList.contains("paused");t.classList.toggle("paused",p);b.setAttribute("aria-pressed",String(p));b.textContent=p?"Play the moving brand logos":"Pause the moving brand logos"}
 b.addEventListener("click",function(e){e.stopPropagation();flip()});t.addEventListener("click",flip);t.insertBefore(b,t.firstChild)})();

(function(){var sec=document.getElementById("services");if(!sec)return;var car=sec.querySelector(".scar");if(!car)return;
 var STY=["carousel","grid","tabs","stack"],cur=(location.search.match(/[?&]svc=([a-z]+)/)||[])[1],opt=/[?&]options/.test(location.search);if(STY.indexOf(cur)<0)cur="carousel";
 if(cur==="carousel"&&!opt)return;
 var NI={"s-repairs":"repair","s-defect":"defect","s-pink":"pink","s-blue":"blue","s-logbook":"service","s-aircon":"aircon","s-tyres":"tyres","s-battery":"battery"};
 var data=[].map.call(car.querySelectorAll(".sc[id]"),function(c){var im=c.querySelector(".sc__img img");return {id:c.id,ni:NI[c.id]||"repair",h:c.querySelector("h3").textContent,p:c.querySelector(".sc__body p:not(.sc__top)").textContent,src:im.getAttribute("src"),set:im.getAttribute("srcset")||"",alt:im.getAttribute("alt"),fig:c.querySelector(".sc__img")}});
 function img(d,sizes){return '<img src="'+d.src+'" srcset="'+d.set+'" sizes="'+sizes+'" alt="'+d.alt.replace(/"/g,"&quot;")+'" width="1200" height="800" loading="lazy" decoding="async">'}
 function ni(k){return '<svg class="ni" aria-hidden="true" focusable="false"><use href="#ni-'+k+'"/></svg>'}
 var CALL='<a class="btn btn--ink" href="tel:+61287985715"><svg class="ic" aria-hidden="true"><use href="#i-phone"/></svg>Call (02) 8798 5715</a>';
 var built={};
 var make={
  grid:function(){var d=document.createElement("ul");d.className="svx svx-grid";d.setAttribute("aria-label","Services");
   d.innerHTML=data.map(function(x){return '<li class="svx-card"><figure>'+img(x,"(max-width:760px) 40vw, (max-width:1060px) 45vw, 300px")+'<figcaption class="ai">AI illustration</figcaption></figure><div class="b">'+ni(x.ni)+'<h3>'+x.h+'</h3><p>'+x.p+'</p></div></li>'}).join("");return d},
  tabs:function(){var d=document.createElement("div");d.className="svx svx-tabs";
   d.innerHTML='<div class="svx-list" role="tablist" aria-label="Services">'+data.map(function(x,i){return '<button type="button" role="tab" id="svt-'+i+'" aria-controls="svp" aria-selected="'+(i?"false":"true")+'" tabindex="'+(i?"-1":"0")+'">'+ni(x.ni)+'<span>'+x.h+'</span></button>'}).join("")+'</div><div class="svx-panel" id="svp" role="tabpanel" aria-labelledby="svt-0" tabindex="0"></div>';
   var tabs=[].slice.call(d.querySelectorAll('[role="tab"]')),pn=d.querySelector(".svx-panel");
   function sel(i,focus){tabs.forEach(function(t,k){t.setAttribute("aria-selected",k===i?"true":"false");t.tabIndex=k===i?0:-1});var x=data[i];pn.setAttribute("aria-labelledby","svt-"+i);
    var fig=x.fig.cloneNode(true);[].forEach.call(fig.querySelectorAll("[id]"),function(z){z.removeAttribute("id")});fig.className="svx-fig";fig.querySelector("img").setAttribute("sizes","(max-width:760px) 92vw, 720px");fig.querySelector("img").loading="eager";
    pn.innerHTML='';pn.appendChild(fig);var b=document.createElement("div");b.className="svx-pb";b.innerHTML='<h3>'+x.h+'</h3><p>'+x.p+'</p><div class="need__acts">'+CALL+'</div>';pn.appendChild(b);pn.classList.remove("in");void pn.offsetWidth;pn.classList.add("in");
    if(focus){tabs[i].focus();tabs[i].scrollIntoView({block:"nearest",inline:"nearest"})}}
   tabs.forEach(function(t,i){t.addEventListener("click",function(){sel(i)});t.addEventListener("keydown",function(e){var k=e.key,j=null;if(k==="ArrowDown"||k==="ArrowRight")j=i+1;if(k==="ArrowUp"||k==="ArrowLeft")j=i-1;if(k==="Home")j=0;if(k==="End")j=tabs.length-1;if(j!==null){e.preventDefault();sel((j+tabs.length)%tabs.length,true)}})});
   sel(0);return d},
  stack:function(){var d=document.createElement("ol");d.className="svx svx-stack";d.setAttribute("aria-label","Services");
   d.innerHTML=data.map(function(x,i){return '<li class="svx-st" style="--i:'+i+'"><p class="svx-sth" aria-hidden="true"><b>'+String(i+1).padStart(2,"0")+'</b>'+x.h+'</p><figure class="svx-sti">'+img(x,"(max-width:760px) 92vw, 980px")+'<figcaption class="ai">AI illustration</figcaption></figure><div class="svx-stb"><p class="svx-top">'+ni(x.ni)+'<span class="svx-no">'+String(i+1).padStart(2,"0")+' / 08</span></p><h3>'+x.h+'</h3><p>'+x.p+'</p></div></li>'}).join("");return d}
 };
 function set(k){cur=k;car.hidden=k!=="carousel";
  if(k!=="carousel"&&!built[k]){built[k]=make[k]();car.parentNode.insertBefore(built[k],car);if(window.niInline)window.niInline(built[k])}
  Object.keys(built).forEach(function(b){built[b].hidden=b!==k});
  [].forEach.call(sec.querySelectorAll(".svx-look [data-s]"),function(x){x.setAttribute("aria-pressed",x.dataset.s===k?"true":"false")});
  if(opt)try{var u=new URL(location.href);u.searchParams.set("svc",k);history.replaceState(null,"",u)}catch(e){}}
 if(opt){var bar=document.createElement("div");bar.className="svx-look";bar.setAttribute("role","group");bar.setAttribute("aria-label","Services style");
  bar.innerHTML='<span>Services style:</span><button type="button" data-s="carousel">Carousel</button><button type="button" data-s="grid">Grid</button><button type="button" data-s="tabs">Tabs</button><button type="button" data-s="stack">Stacked</button>';
  car.parentNode.insertBefore(bar,car);bar.addEventListener("click",function(e){var t=e.target.closest("button");if(t)set(t.dataset.s)})}
 set(cur);
})();

(function(){var h=document.querySelector(".hero"),need=document.getElementById("need");if(!h||!need)return;
 function top(e){var y=0;while(e){y+=e.offsetTop;e=e.offsetParent}return y}
 function bottom(){var b=0;[].forEach.call(h.querySelectorAll(".hero__body > *"),function(e){if(e.offsetParent===null)return;b=Math.max(b,top(e)+e.offsetHeight)});return b}
 function fit(){h.classList.remove("h-t1","h-t2","h-t3");if(innerWidth>760)return;var lim=innerHeight-108;
  for(var k=1;k<=3&&bottom()>lim;k++)h.classList.add("h-t"+k)}
 var t=0;function soon(){clearTimeout(t);t=setTimeout(fit,120)}
 fit();addEventListener("load",fit);addEventListener("resize",soon);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);setTimeout(fit,2600);
})();
(function(){var hi=document.querySelector(".head__in");if(!hi)return;var root=document.documentElement,busy=false,last=null,dks=document.querySelectorAll(".hero,.foot,[data-hd-dk]");function check(){busy=false;var r=hi.getBoundingClientRect(),y=r.top+r.height/2,dk=false;[].forEach.call(dks,function(e){var b=e.getBoundingClientRect();if(b.top<=y&&b.bottom>=y)dk=true});if(dk!==last){last=dk;root.classList.toggle("hd-dk",dk)}}function q(){if(!busy){busy=true;requestAnimationFrame(check)}}check();addEventListener("scroll",q,{passive:true});addEventListener("resize",q);addEventListener("load",q);addEventListener("pageshow",q);setInterval(q,1500)})();

(function(){if(window.parent===window)return;var run=0,left=[];function unspot(){[].forEach.call(document.querySelectorAll(".ambs-spot"),function(e){e.classList.remove("ambs-spot");});}function spot(sel){if(!document.getElementById("ambs-spot")){var st=document.createElement("style");st.id="ambs-spot";st.textContent=".ambs-spot{outline:3px solid #f59e0b!important;outline-offset:4px!important;animation:ambsSpot 1.3s ease-in-out infinite!important}@keyframes ambsSpot{50%{outline-offset:9px;outline-color:rgba(245,158,11,.4)}}@media (prefers-reduced-motion:reduce){.ambs-spot{animation:none!important}}";document.head.appendChild(st);}var n;try{n=document.querySelectorAll(sel);}catch(x){return;}[].forEach.call(n,function(e){var r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.classList.add("ambs-spot");});}function hit(s){var el=null;try{el=document.querySelector(s);}catch(x){return null;}if(!el||(el.tagName==="A"&&!/^#/.test(el.getAttribute("href")||"")))return null;return el;}addEventListener("message",function(e){if(!/^https:\/\/(www\.)?ambs\.co\.nz$/.test(e.origin))return;var d=e.data;if(!d||d.ambs!=="press"||typeof d.sel!=="string"||d.sel.length>300)return;run++;unspot();if(window.__ambsShut){window.__ambsShut=0;dispatchEvent(new Event("ambs-shut"));}left.splice(0).forEach(function(s){if(!/^\d{1,5}$/.test(s)){var el=hit(s);if(el)el.click();}});if(!d.sel)return;var list=d.sel.split("|").slice(0,10).map(function(s){return s.trim();}),me=run;left=list;(function next(){if(me!==run||!left.length)return;var s=left.shift();if(s==="@closed"){window.__ambsShut=1;dispatchEvent(new Event("ambs-shut"));next();return;}if(/^@spot:/.test(s)){spot(s.slice(6));setTimeout(next,300);return;}if(/^\d{1,5}$/.test(s)){setTimeout(next,+s);return;}var el=hit(s);if(!el){next();return;}var r=el.getBoundingClientRect(),off=r.height&&(r.top<0||r.bottom>innerHeight);if(off)el.scrollIntoView({block:"center",behavior:"smooth"});setTimeout(function(){if(me!==run)return;el.click();setTimeout(next,500);},off?650:150);})();});})();
(function(){if(window.parent===window)return;var A=null,F=0,Y=0,R=0,T=0;function fx(e){for(;e&&e!==document.body;e=e.parentElement){var p=getComputedStyle(e).position;if(p==="fixed"||p==="sticky")return true;}return false;}function mark(){if(Date.now()-R<2600)return;if(scrollY<8){A=null;return;}var y=Math.round(innerHeight*.4),e=document.elementFromPoint(innerWidth/2,y);if(!e||fx(e)){A=null;return;}var sc=e.closest("section[id]");if(sc)e=sc;else while(e.parentElement&&e.parentElement!==document.body&&e.getBoundingClientRect().height<innerHeight*.5)e=e.parentElement;var r=e.getBoundingClientRect();A=e;F=(y-r.top)/Math.max(1,r.height);Y=y/innerHeight;}addEventListener("scroll",function(){clearTimeout(T);T=setTimeout(mark,150);},{passive:true});var W=innerWidth;addEventListener("hashchange",function(){clearTimeout(T);T=setTimeout(mark,1200);});addEventListener("resize",function(){if(innerWidth===W)return;W=innerWidth;R=Date.now();var a=A,f=F,y=Y;if(!a||!a.isConnected)return;function go(){var r=a.getBoundingClientRect();window.scrollTo({top:Math.max(0,scrollY+r.top+f*r.height-y*innerHeight),behavior:"instant"});}requestAnimationFrame(go);setTimeout(go,300);setTimeout(go,800);setTimeout(go,1500);setTimeout(go,2400);});})();
(function(){if(window.parent===window)return;var ok=/^https:\/\/(www\.)?ambs\.co\.nz$/,ao=location.ancestorOrigins,a=ao&&ao.length?ao[0]:"",r="";try{r=new URL(document.referrer).origin;}catch(x){}var on=ok.test(a)||ok.test(r);try{if(on)sessionStorage.setItem("ambs-frame","1");else on=sessionStorage.getItem("ambs-frame")==="1"&&!a;}catch(x){}if(!on)return;function stop(e){if(!e.isTrusted)return;e.preventDefault();e.stopImmediatePropagation();}["click","dblclick","auxclick","submit","contextmenu"].forEach(function(t){addEventListener(t,stop,true);});function field(e){var t=e.target;if(e.isTrusted&&t&&t.closest&&t.closest("input,textarea,select,[contenteditable]"))e.preventDefault();}["mousedown","touchend"].forEach(function(t){addEventListener(t,field,{capture:true,passive:false});});addEventListener("keydown",function(e){var t=e.target;if((e.key==="Enter"||e.key===" ")&&t&&t!==document.body&&t.closest&&t.closest("a,button,input,select,textarea,summary,[role=button],[tabindex]"))stop(e);},true);var s=document.createElement("style");s.textContent="a,button,summary,label,input,select,textarea,[role=button]{cursor:default!important}";(document.head||document.documentElement).appendChild(s);})();
;(function(){try{if(window.parent===window)return;}catch(x){}var O=/^https:\/\/(www\.)?ambs\.co\.nz$/,raf=0,H=document.documentElement,sb="";function ez(k){return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;}function end(){if(raf){cancelAnimationFrame(raf);raf=0;H.style.scrollBehavior=sb;}}addEventListener("message",function(e){if(!O.test(e.origin))return;var d=e.data;if(!d)return;if(d.ambs==="press"){end();return;}if(d.ambs!=="glide"||typeof d.to!=="string"||!/^#[\w-]{0,60}$/.test(d.to))return;try{e.source.postMessage({ambs:"glided"},e.origin);}catch(x){}var el=d.to.length>1?document.getElementById(d.to.slice(1)):null;if(d.to.length>1&&!el)return;end();sb=H.style.scrollBehavior;H.style.scrollBehavior="auto";var s=scrollY,t=0,T=Math.min(3500,Math.max(800,+d.ms||2600));var off=0;if(el){off=(parseFloat(getComputedStyle(H).scrollPaddingTop)||0)+(parseFloat(getComputedStyle(el).scrollMarginTop)||0);}function aim(){var m=document.scrollingElement.scrollHeight-innerHeight;return Math.max(0,Math.min(m,el?el.getBoundingClientRect().top+scrollY-off:0));}t=aim();if(Math.abs(t-s)<2){H.style.scrollBehavior=sb;return;}if(window.lenis&&window.lenis.scrollTo){H.style.scrollBehavior=sb;window.lenis.scrollTo(t,{duration:T/1000,easing:ez});return;}var t0=performance.now();raf=requestAnimationFrame(function f(n){var k=Math.min(1,(n-t0)/T);t=aim();scrollTo(0,Math.round(s+(t-s)*ez(k)));if(k<1)raf=requestAnimationFrame(f);else{raf=0;H.style.scrollBehavior=sb;}});});["wheel","touchstart","keydown","mousedown"].forEach(function(n){addEventListener(n,function(e){if(e.isTrusted){end();if(window.lenis&&window.lenis.isScrolling==="smooth"&&n!=="wheel")window.lenis.stop&&(window.lenis.stop(),window.lenis.start());}},{passive:true,capture:true});});addEventListener("hashchange",end);})();
