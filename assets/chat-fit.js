/* Phones: keep the open chat above the on-screen keyboard (some browsers draw the keyboard over fixed panels) */
(function(){var vv=window.visualViewport;if(!vv)return;var root=document.documentElement,raf=0;
function fit(){raf=0;var kb=Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop));if(kb<60)kb=0;
 root.style.setProperty("--kb",kb+"px");root.style.setProperty("--vvh",Math.round(vv.height)+"px");root.classList.toggle("kb-open",kb>0)}
function soon(){if(!raf)raf=requestAnimationFrame(fit)}
vv.addEventListener("resize",soon);vv.addEventListener("scroll",soon);fit()})();
