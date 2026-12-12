/* Android "Install app" bar. Chrome sends "beforeinstallprompt" when a page can be installed;
   we keep it and offer a button. If it never arrives we show the steps by hand instead. */
(function(){
  if(!/Android/i.test(navigator.userAgent)||matchMedia('(display-mode: standalone)').matches)return;
  var ask=null,bar=null,closed=false;
  function remove(){if(bar){bar.remove();bar=null;document.body.style.paddingBottom='';}}
  function show(){
    if(closed||!document.body)return;
    remove();
    bar=document.createElement('div');bar.id='installbar';
    bar.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#10233f;color:#fff;padding:12px 14px calc(12px + env(safe-area-inset-bottom,0px));font:15px/1.4 system-ui,sans-serif;text-align:center';
    var text=document.createElement('p');text.style.margin='0 0 8px';
    text.textContent=ask?'Put Match Day on your home screen.':'To install: open this page in Chrome, tap the ⋮ menu, then "Install app" or "Add to Home screen".';
    bar.append(text);
    function button(label,colour,fn){
      var b=document.createElement('button');b.textContent=label;
      b.style.cssText='font:700 16px system-ui,sans-serif;border:0;border-radius:10px;padding:12px 18px;margin:0 6px;background:'+colour+';color:'+(colour==='#ffd34d'?'#10233f':'#fff');
      b.onclick=fn;bar.append(b);
    }
    if(ask)button('⬇ Install app','#ffd34d',function(){var a=ask;ask=null;remove();a.prompt();});
    button('Not now','#2b4470',function(){closed=true;remove();});
    document.body.append(bar);
    document.body.style.paddingBottom=bar.offsetHeight+'px';
  }
  addEventListener('beforeinstallprompt',function(e){e.preventDefault();ask=e;if(document.readyState==='complete')show();});
  addEventListener('appinstalled',function(){closed=true;remove();});
  addEventListener('load',function(){if(ask)show();else setTimeout(function(){show();},3000);});
})();
