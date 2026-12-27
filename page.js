(function(){
'use strict';
var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var HAS_IO = 'IntersectionObserver' in window;
function $(s,r){ return (r||document).querySelector(s); }
function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }

function tween(from,to,ms,fn,done){
  if(RM || !ms || ms<=0){ fn(to); if(done) done(); return function(){}; }
  var t0=null, id=0, dead=false;
  function step(t){
    if(dead) return;
    if(t0===null) t0=t;
    var p=Math.min(1,(t-t0)/ms), e=1-Math.pow(1-p,3);
    fn(from+(to-from)*e);
    if(p<1) id=requestAnimationFrame(step); else if(done) done();
  }
  id=requestAnimationFrame(step);
  return function(){ dead=true; cancelAnimationFrame(id); };
}
function fmt(v,dec,sign){
  var s=Math.abs(v).toFixed(dec);
  if(sign) return (v<0?'−':'+')+s;
  return (v<0?'−':'')+s;
}
function num(el,to,dec,ms,sign){
  if(!el) return;
  var from=(typeof el._v==='number')?el._v:to;
  if(el._c) el._c();
  el._c=tween(from,to,ms==null?700:ms,function(v){ el._v=v; el.textContent=fmt(v,dec||0,sign); });
}

/* reveal on scroll: content rests visible, the observer only adds motion */
(function(){
  var els=$$('.rv');
  if(!HAS_IO || RM || !els.length) return;
  var fired=false;
  var io=new IntersectionObserver(function(es){
    fired=true;
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.remove('pre'); io.unobserve(e.target); } });
  },{threshold:0.08});
  els.forEach(function(el){ el.classList.add('pre'); io.observe(el); });
  setTimeout(function(){ if(!fired) els.forEach(function(el){ el.classList.remove('pre'); }); },1500);
})();

/* nav: smooth anchors, reading progress, current section in the header and in the side rail */
(function(){
  $$('a[href^="#"]').forEach(function(a){
    a.addEventListener('click',function(ev){
      var t=document.getElementById(a.getAttribute('href').slice(1));
      if(!t) return;
      ev.preventDefault();
      t.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});
    });
  });
  function tgt(a){ return document.getElementById(a.getAttribute('href').slice(1)); }
  var prog=$('#prog'), navEl=$('.nav nav'), links=$$('.nav nav a'), busy=false;
  var secs=links.map(tgt);
  var rail=$('#rail'), mark=rail?$('.rm',rail):null;
  var items=rail?$$('.ri',rail).map(function(el){
    var a=$('a',el);
    return {el:el,a:a,t:tgt(a),subs:$$('.rs a',el).map(function(x){ return {a:x,t:tgt(x)}; })};
  }):[];
  // Use the same destinations on narrow screens, where the horizontal list would clip.
  var chooser=document.createElement('select');
  chooser.className='section-picker';
  chooser.setAttribute('aria-label','Jump to section');
  chooser.add(new Option('Sections','',true,true));
  chooser.options[0].disabled=true;
  chooser.add(new Option('Top','#top'));
  links.forEach(function(a){
    chooser.add(new Option(a.getAttribute('aria-label')||a.textContent,a.hash));
    var item=items.find(function(it){return it.a.hash===a.hash;});
    if(item) item.subs.forEach(function(sub){
      chooser.add(new Option(sub.a.getAttribute('aria-label')||sub.a.textContent.trim(),sub.a.hash));
    });
  });
  chooser.addEventListener('change',function(){
    document.getElementById(chooser.value.slice(1)).scrollIntoView({behavior:'instant',block:'start'});
    chooser.selectedIndex=0;
  });
  navEl.after(chooser);
  var curN=-2, curR=-2, drag=null;
  var face=mark && $('.msc',mark);
  var track=rail && $('.rail-track',rail);
  var railBox=rail && rail.parentElement;
  var last=items.length-1;

  // Match the actual anchor centers, including wrapped entries and expanded sublinks.
  function center(i){
    var rect=items[i].a.getBoundingClientRect();
    return rect.top+rect.height/2-rail.getBoundingClientRect().top;
  }
  function showMark(i,y){
    mark.style.transform='translateY('+(y-mark.offsetHeight/2)+'px)';
    mark.style.opacity='1';
    if(mark.getAttribute('aria-valuenow')===String(i+1) && mark.hasAttribute('aria-valuetext')) return;
    mark.setAttribute('aria-valuenow',i+1);
    mark.setAttribute('aria-valuetext',links[i].getAttribute('aria-label')||items[i].a.textContent.trim());
    face.setAttribute('data-mood',i<2?'sad':i===2?'wow':'smile');
    face.classList.toggle('crown',i===last);
  }
  function place(i){
    if(!mark || drag || !rail.offsetWidth) return;
    i=Math.max(0,i);
    var y=center(i);
    showMark(i,y);
    // Keep the expanded links, including Takeaways, visible on short displays.
    if(railBox.scrollHeight<=railBox.clientHeight) return;
    var pos=rail.offsetTop+y, pane=railBox.clientHeight;
    var bottom=rail.offsetTop+items[i].el.getBoundingClientRect().bottom-rail.getBoundingClientRect().top;
    if(pos<railBox.scrollTop+18) railBox.scrollTop=pos-26;
    if(bottom>railBox.scrollTop+pane) railBox.scrollTop=Math.min(pos-26,bottom-pane+6);
  }
  function jump(i){
    var target=items[Math.max(0,Math.min(last,i))].t;
    target.scrollIntoView({block:'start',behavior:'instant'});
    upd();
  }
  if(mark && track){
    mark.setAttribute('aria-valuemax',items.length);
    function preview(){
      var y=drag.clientY-drag.offset-rail.getBoundingClientRect().top;
      y=Math.min(center(last),Math.max(center(0),y));
      var i=0;
      while(i<last && y>(center(i)+center(i+1))/2) i++;
      if(drag.index!==i){
        if(drag.index>=0) items[drag.index].el.classList.remove('drag-target');
        drag.index=i;
        items[i].el.classList.add('drag-target');
      }
      showMark(i,y);
    }
    function panRail(){
      if(!drag) return;
      var b=railBox.getBoundingClientRect(), delta=drag.clientY<b.top+20?-5:drag.clientY>b.bottom-20?5:0;
      var before=railBox.scrollTop;
      if(delta) railBox.scrollTop+=delta;
      if(before!==railBox.scrollTop) preview();
      drag.raf=requestAnimationFrame(panRail);
    }
    function start(e){
      if(drag || !e.isPrimary || e.button!==0) return;
      e.preventDefault();
      var r=mark.getBoundingClientRect();
      mark.classList.add('pointer-use');
      mark.focus({preventScroll:true});
      mark.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,index:-1,clientY:e.clientY,offset:e.currentTarget===mark?e.clientY-r.top-r.height/2:0};
      rail.classList.add('dragging');
      preview();
      if(railBox.scrollHeight>railBox.clientHeight) drag.raf=requestAnimationFrame(panRail);
    }
    function finish(commit){
      if(!drag) return;
      var d=drag;
      drag=null;
      cancelAnimationFrame(d.raf);
      if(mark.hasPointerCapture(d.id)) mark.releasePointerCapture(d.id);
      items[d.index].el.classList.remove('drag-target');
      rail.classList.remove('dragging');
      if(commit) jump(d.index);
      place(curR);
    }
    mark.addEventListener('pointerdown',start);
    track.addEventListener('pointerdown',start);
    mark.addEventListener('pointermove',function(e){
      if(!drag || drag.id!==e.pointerId) return;
      drag.clientY=e.clientY;
      preview();
    });
    mark.addEventListener('pointerup',function(e){
      if(!drag || drag.id!==e.pointerId) return;
      drag.clientY=e.clientY;
      preview();
      finish(true);
    });
    ['pointercancel','lostpointercapture'].forEach(function(name){
      mark.addEventListener(name,function(e){ if(drag && drag.id===e.pointerId) finish(false); });
    });
    window.addEventListener('blur',function(){ finish(false); });
    mark.addEventListener('blur',function(){mark.classList.remove('pointer-use');});
    mark.addEventListener('keydown',function(e){
      mark.classList.remove('pointer-use');
      if(e.key==='Escape' && drag){e.preventDefault();finish(false);return;}
      if(drag || e.altKey || e.metaKey || e.ctrlKey) return;
      var i=Math.max(0,curR);
      switch(e.key){
        case 'ArrowUp':case 'ArrowLeft':i--;break;
        case 'ArrowDown':case 'ArrowRight':i++;break;
        case 'Home':i=0;break;
        case 'End':i=last;break;
        default:return;
      }
      e.preventDefault();
      jump(i);
    });
    if(window.ResizeObserver){
      var watchRail=new ResizeObserver(function(){place(curR);});
      watchRail.observe(rail);
      items.forEach(function(it){if(it.subs.length) watchRail.observe(it.el);});
    }
  }
  function upd(){
    busy=false;
    var d=document.documentElement, max=d.scrollHeight-window.innerHeight;
    var y=window.pageYOffset||d.scrollTop||0;
    if(prog) prog.style.transform='scaleX('+(max>0?Math.max(0,Math.min(1,y/max)):0)+')';
    // A short takeaway block should still be active after a direct jump to it.
    var cur=-1, line=Math.min(window.innerHeight*0.4,260);
    secs.forEach(function(s,i){ if(s && s.getBoundingClientRect().top<=line) cur=i; });
    if(cur!==curN){
      curN=cur;
      links.forEach(function(a,i){ if(i===cur) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current'); });
      if(cur>=0 && navEl && navEl.scrollWidth>navEl.clientWidth+1){
        var a=links[cur], ra=a.getBoundingClientRect(), rn=navEl.getBoundingClientRect();
        var left=ra.left-rn.left+navEl.scrollLeft-(navEl.clientWidth-ra.width)/2;
        if(navEl.scrollTo) navEl.scrollTo({left:left,behavior:RM?'auto':'smooth'}); else navEl.scrollLeft=left;
      }
    }
    if(!items.length) return;
    var r=-1;
    items.forEach(function(it,i){ if(it.t && it.t.getBoundingClientRect().top<=line) r=i; });
    if(r!==curR){
      curR=r;
      items.forEach(function(it,i){
        it.el.classList.toggle('cur',i===r);
        if(i===r) it.a.setAttribute('aria-current','location'); else it.a.removeAttribute('aria-current');
      });
      place(r);
    }
    if(r>=0){
      var k=-1, subs=items[r].subs;
      subs.forEach(function(x,i){ if(x.t && x.t.getBoundingClientRect().top<=line) k=i; });
      subs.forEach(function(x,i){ x.a.classList.toggle('cur',i===k); });
    }
  }
  function on(){ if(!busy){ busy=true; requestAnimationFrame(upd); } }
  window.addEventListener('scroll',on,{passive:true});
  window.addEventListener('resize',function(){ if(drag) finish(false); place(curR); on(); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ place(curR); });
  upd();
})();


/* numbers count up once when they scroll into view */
$$('[data-count]').forEach(function(el){
  var to=parseFloat(el.getAttribute('data-count')), dec=+el.getAttribute('data-dec')||0;
  el._v=to;
  if(!HAS_IO || RM) return;
  var o=new IntersectionObserver(function(es){
    if(es[0].isIntersecting){ o.disconnect(); el._v=0; num(el,to,dec,1300); }
  },{threshold:0.6});
  o.observe(el);
});

/* stepper: a figure with discrete states that plays while on screen */
function stepper(root,opt){
  if(!root) return null;
  var n=opt.n, ticks=$$('[data-go]',root), pp=$('.pp',root), range=$('input[type=range]',root);
  var parts=$$('[data-s]',root).map(function(e){ return {el:e,on:e.getAttribute('data-s').split(' ')}; });
  var i=-1, playing=false, userPaused=false, timer=null, vis=false, held=false;
  function dur(k){ return typeof opt.dur==='function'?opt.dur(k):(opt.dur||2400); }
  function show(k,instant){
    i=k;
    root.setAttribute('data-step',k);
    root.style.setProperty('--dur',dur(k)+'ms');
    ticks.forEach(function(b){ b.setAttribute('aria-pressed', String(+b.getAttribute('data-go')===k)); });
    parts.forEach(function(p){ p.el.classList.toggle('act', p.on.indexOf(String(k))>=0); });
    if(range) range.value=k;
    if(opt.onStep) opt.onStep(k,!!instant);
  }
  function sched(){
    clearTimeout(timer);
    if(!playing) return;
    timer=setTimeout(function(){ show((i+1)%n); sched(); },dur(i));
  }
  function setPP(){ if(pp) pp.setAttribute('aria-pressed',String(playing)); }
  function play(){ if(playing) return; playing=true; root.classList.add('run'); setPP(); sched(); }
  function pause(){ playing=false; clearTimeout(timer); root.classList.remove('run'); setPP(); }
  ticks.forEach(function(b){
    b.setAttribute('type','button');
    b.addEventListener('click',function(){ userPaused=true; pause(); show(+b.getAttribute('data-go')); });
    b.addEventListener('keydown',function(ev){
      var d=ev.key==='ArrowRight'?1:ev.key==='ArrowLeft'?-1:0;
      if(!d) return;
      ev.preventDefault();
      userPaused=true; pause();
      var k=(i+d+n)%n; show(k);
      if(ticks[k]) ticks[k].focus();
    });
  });
  if(pp){
    pp.setAttribute('type','button');
    pp.addEventListener('click',function(){ if(playing){ userPaused=true; pause(); } else { userPaused=false; play(); } });
  }
  if(range) range.addEventListener('input',function(){ userPaused=true; pause(); show(+range.value); });
  show(opt.start||0,true);
  setPP();
  if(HAS_IO && !RM){
    new IntersectionObserver(function(es){
      vis=es[0].isIntersecting;
      if(vis){ if(!userPaused && !held) play(); } else pause();
    },{threshold:0.25}).observe(root);
  }
  function hold(b){ held=b; if(b) pause(); else if(vis && !userPaused) play(); }
  return {show:show,play:play,pause:pause,hold:hold};
}

/* failure timeline: training runs from left to right, each sample appears when its step is reached */
(function(){
  var root=$('#tl'); if(!root || RM || !HAS_IO) return;
  var figs=$$('figure',root), cnt=$('#tlc');
  var S=[200,500,1300,3300], SEG=[1150,1150,1150,520], HOLD=3400, TOTAL=0;
  SEG.forEach(function(v){ TOTAL+=v; });
  figs.forEach(function(f){ var h=document.createElement('i'); h.className='hd'; $('figcaption',f).appendChild(h); });
  root.classList.add('anim');
  var raf=0, timer=0, t0=null, vis=false;
  function set(ms){
    var acc=0, val=S[0];
    figs.forEach(function(f,i){
      var p=Math.max(0,Math.min(1,(ms-acc)/SEG[i]));
      f.style.setProperty('--p',p.toFixed(4));
      f.classList.toggle('on',ms>=0 && ms>=acc);
      f.classList.toggle('run',p>0 && p<1);
      f.classList.toggle('end',ms>=TOTAL);
      if(ms>=acc) val=(i<S.length-1) ? S[i]+(S[i+1]-S[i])*p : S[i];
      acc+=SEG[i];
    });
    if(cnt) cnt.textContent=(val/1000).toFixed(1)+'k';
  }
  function frame(t){
    if(t0===null) t0=t;
    var ms=t-t0;
    set(Math.min(ms,TOTAL));
    if(ms<TOTAL) raf=requestAnimationFrame(frame);
    else timer=setTimeout(restart,HOLD);
  }
  function start(){ t0=null; raf=requestAnimationFrame(frame); }
  function restart(){
    root.classList.add('rst');
    figs.forEach(function(f){ f.classList.remove('on','end','run'); });
    timer=setTimeout(function(){ set(-1); root.classList.remove('rst'); timer=setTimeout(start,250); },480);
  }
  function stop(){ cancelAnimationFrame(raf); clearTimeout(timer); }
  set(-1);
  new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(e.isIntersecting && !vis){ vis=true; stop(); set(-1); root.classList.remove('rst'); timer=setTimeout(start,350); }
      else if(!e.isIntersecting && vis){ vis=false; stop(); }
    });
  },{threshold:0.35}).observe(root);
})();

/* why text: the look changes and the meaning stays, or the meaning changes and the look stays */
(function(){
  if(RM) return;
  var looks=$$('.g[data-look]'), num=$('.g[data-num]'), cyc=$$('.g[data-cyc]');
  cyc.forEach(function(el){ el._v=el.getAttribute('data-cyc').split('|'); });
  var L=['g1','g2','g3','g4'], N=['56','78','36'], k=0;
  function swap(el,fn){ el.style.opacity='0'; setTimeout(function(){ fn(); el.style.opacity='1'; },220); }
  setInterval(function(){
    k++;
    looks.forEach(function(el,i){ swap(el,function(){ el.className='g '+L[(k+2*i)%L.length]; }); });
    if(num) swap(num,function(){ num.textContent=N[k%N.length]; });
    cyc.forEach(function(el){ swap(el,function(){ el.textContent=el._v[k%el._v.length]; }); });
  },2200);
})();

/* The paths share the arithmetic, but only the renderer receives the sum. */
(function(){
  var next=$('.change-sum'), sums=[[16,33],[41,12],[88,67],[24,32],[53,36]], index=0;
  if(!next) return;
  next.hidden=false;
  next.addEventListener('click',function(){
    index=(index+1)%sums.length;
    var pair=sums[index];
    $$('[data-sum-q]').forEach(function(el){ el.textContent=pair.join(' + '); });
    $$('[data-sum-a]').forEach(function(el){ el.textContent=pair[0]+pair[1]; });
  });
})();

/* Results and task examples remain visible without WebGL. */
(function(){
  var lab=$('.lab'), data=window.S3_DATA;
  if(!lab || !data) return;
  var tabs=$$('[role=tab]',lab);
  function select(tab){
    tabs.forEach(function(t){
      var selected=t===tab;
      t.tabIndex=selected?0:-1;
      t.setAttribute('aria-selected',String(selected));
      document.getElementById(t.getAttribute('aria-controls')).hidden=!selected;
    });
  }
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){ select(t); });
    t.addEventListener('keydown',function(e){
      var n=tabs.length, target={ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1}[e.key];
      if(target===undefined) return;
      e.preventDefault();
      tabs[target].focus();
      select(tabs[target]);
    });
  });

  // Let a link to an overview tab open the matching demonstration.
  function selectLinkedTab(){
    var tab=tabs.find(function(t){ return '#'+t.id===location.hash; });
    if(tab) select(tab);
  }
  selectLinkedTab();
  window.addEventListener('hashchange',selectLinkedTab);

  // Reuse the original strips. Rows are indexed by (schedule, test question).
  var frames={};
  $$('canvas[data-strip]').forEach(function(canvas){
    var key=canvas.dataset.strip, sheet=data[key];
    if(!frames[key]){
      var image=new Image();
      frames[key]=image;
      image.onload=function(){
        $$('canvas[data-strip="'+key+'"]').forEach(function(tile){
          tile.getContext('2d').drawImage(image,0,+tile.dataset.frame*sheet.h,sheet.w,sheet.h,0,0,tile.width,tile.height);
        });
      };
      image.src=sheet.src;
    }
  });
  $$('.flow-curve').forEach(function(panel){
    $$('.curve-key [data-key]',panel).forEach(function(row){
      row.addEventListener('pointerenter',function(e){
        if(e.pointerType==='touch') return;
        $$('[data-series]',panel).forEach(function(g){g.style.opacity=g.dataset.series===row.dataset.key?'1':'.15';});
      });
      row.addEventListener('pointerleave',function(){
        $$('[data-series]',panel).forEach(function(g){g.style.opacity='';});
      });
    });
  });

  var strip=data.lie, source=new Image();
  source.onload=function(){
    $$('[data-sigma]').forEach(function(canvas){
      var ctx=canvas.getContext('2d'), frame=+canvas.dataset.sigma*(strip.n-1), i=Math.floor(frame);
      function draw(j){ ctx.drawImage(source,0,j*strip.h,strip.w,strip.h,0,0,canvas.width,canvas.height); }
      draw(i);
      ctx.globalAlpha=frame-i;
      draw(Math.min(i+1,strip.n-1));
    });
  };
  source.src=strip.src;

  $$('[data-cloud]').forEach(function(plot){
    var cloud=data.cloud[plot.dataset.cloud], k=0;
    var extent=Math.max(111,Math.ceil(Math.max.apply(null,cloud.xy.map(Math.abs))*100)+8);
    plot.setAttribute('viewBox',[-extent,-extent,extent*2,extent*2].join(' '));
    cloud.n.forEach(function(count,group){
      for(var i=0;i<count;i++,k++){
        var dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
        dot.setAttribute('cx',cloud.xy[k*2]*100);
        dot.setAttribute('cy',-cloud.xy[k*2+1]*100);
        dot.setAttribute('r','5.2');
        dot.setAttribute('class','value-'+group);
        plot.appendChild(dot);
      }
    });
  });

  // Each visible demonstration loops independently. Explicit pauses survive scrolling.
  function comparison(root, duration, draw, initial, stage) {
    var play=$('[data-play]',root), frame=0, phase=initial||0, last=null;
    var visible=!HAS_IO, paused=RM;
    function tick(now) {
      if(last!==null && !(stage && stage.holdUntil>now)) phase=(phase+Math.min(160,now-last)/duration)%1;
      last=now;
      draw(phase);
      frame=requestAnimationFrame(tick);
    }
    function sync() {
      var running=visible&&!paused&&!document.hidden;
      cancelAnimationFrame(frame); last=null;
      play.textContent=paused?'Play':'Pause';
      play.classList.toggle('playing',!paused);
      if(running) frame=requestAnimationFrame(tick);
    }
    function seek(p,keepPlaying){
      if(!keepPlaying) paused=true;
      phase=p;sync();draw(p);
    }
    play.addEventListener('click',function(){paused=!paused;sync();});
    document.addEventListener('visibilitychange',sync);
    if(HAS_IO) {
      new IntersectionObserver(function(entries){
        visible=entries[0].isIntersecting && (!stage || entries[0].intersectionRatio>=0.25);
        sync();
      },{threshold:stage?0.25:0}).observe(stage?stage.element:root);
    }
    draw(phase);sync();
    return seek;
  }

  // The opener runs in place: question, wrong answer, then a wall of mistakes.
  // The shared WebGL renderer still handles the cards and their click targets.
  var opening=window.S3 && window.S3.base;
  var openingStage={element:opening?opening.root:$('#s3-base-fb')};
  var demo=$('#demo');
  if(opening){
    comparison(demo,11600,function(p){
      openingStage.holdUntil=opening.holdUntil;
      var t=p*11.6;
      opening.playhead=t<1.4?0:t<3.2?(t-1.4)/1.8:t<5.6?1:t<7.5?1+(t-5.6)/1.9:2;
      // Fade between completed examples and the next question without rewinding.
      var alpha=Math.min(1,t/0.38,(11.6-t)/0.38);
      opening.stage.style.setProperty('--picture',alpha.toFixed(2));
    },RM?0.35:0.04,openingStage);
  }else{
    // Non-WebGL browsers show the same failure one step at a time.
    var fallbackCards=$$('.qa-sheet',openingStage.element), activeCard=-1;
    comparison(demo,8000,function(p){
      var index=p<0.24?0:p<0.6?1:2;
      if(activeCard===index) return;
      activeCard=index;
      fallbackCards.forEach(function(card,i){
        card.classList.toggle('current',i===index);
        card.classList.toggle('pending',i>index);
      });
    },RM?0.75:0,openingStage);
  }

  // Invert the standard normal CDF for equally spaced training quantiles.
  // Integrate its density on [0, 5] once, using symmetry for the left half.
  var normalQuantiles=[-Infinity], mass=0.5, bin=501;
  normalQuantiles[500]=0;
  for(var j=1;j<=5000&&bin<1000;j++){
    var u=(j-0.5)/1000;
    mass+=Math.exp(-u*u/2)/(1000*Math.sqrt(2*Math.PI));
    if(mass>=bin/1000){
      normalQuantiles[bin]=j/1000;
      normalQuantiles[1000-bin]=-normalQuantiles[bin];
      bin++;
    }
  }
  normalQuantiles[1000]=Infinity;
  // The two single-font views share the same decoded training target.
  // Interpolate neighboring frames so both views share the same continuous sweep.
  function bindSchedule(root, strip){
    var slider=$('input',root), readout=$('[data-percentile]',root);
    var tiles=$$('[data-noise]',root), target=new Image(), current=-1;
    function paint(q){
      current=q;
      if(slider){
        slider.value=q;
        readout.textContent=(q/1000).toFixed(2);
      }
      var values=tiles.map(function(canvas){
        var sigma=1/(1+Math.exp(-normalQuantiles[q])/Number(canvas.dataset.noise));
        var f=sigma*(strip.n-1), i=Math.floor(f), ctx=canvas.getContext('2d');
        ctx.globalAlpha=1;
        ctx.drawImage(target,0,i*strip.h,strip.w,strip.h,0,0,canvas.width,canvas.height);
        if(f>i){
          ctx.globalAlpha=f-i;
          ctx.drawImage(target,0,(i+1)*strip.h,strip.w,strip.h,0,0,canvas.width,canvas.height);
          ctx.globalAlpha=1;
        }
        var col=canvas.closest('.scol'), meter=$('output',col);
        if(meter) meter.value=sigma.toFixed(2);
        col.style.setProperty('--sigma',sigma*100+'%');
        return sigma.toFixed(2);
      });
      if(slider) slider.setAttribute('aria-valuetext','Quantile '+(q/1000).toFixed(2)+'. Shift 1, noise '+values[0]+'. Shift 15, noise '+values[1]);
    }
    function start(){
      var seek=comparison(root,14000,function(phase){
        var q=Math.round(1000*(1-Math.abs(2*phase-1)));
        if(current!==q) paint(q);
      },RM?0.1:0);
      if(slider){
        slider.addEventListener('input',function(){seek(+slider.value/2000);});
        $('[data-sample]',root).addEventListener('click',function(){seek((1+Math.floor(Math.random()*999))/2000);});
      }
    }
    target.onload=start;
    target.src=strip.src;
  }
  $$('[data-schedule]').forEach(function(root){bindSchedule(root,data.ok);});
  var questionIndex=0;
  $('[data-next-sum]').addEventListener('click',function(){
    questionIndex=(questionIndex+1)%data.outq.length;
    var question=data.outq[questionIndex];
    $$('.shift-demo .output-pair canvas').forEach(function(tile,i){
      var schedule=i?5:0, strip=data.out, frame=schedule*data.outq.length+questionIndex;
      tile.dataset.frame=frame;
      var correct=!!question.ok[schedule], answer=question.a[schedule];
      if(frames.out.naturalWidth) tile.getContext('2d').drawImage(frames.out,0,frame*strip.h,strip.w,strip.h,0,0,tile.width,tile.height);
      tile.setAttribute('aria-label',question.q+' generated answer '+answer);
      var label=$('b',tile.parentNode);
      label.textContent=answer+' · '+(correct?'correct':'incorrect');
      label.classList.toggle('is-wrong',!correct);
    });
  });

  var variants=$('[data-variants]'), styleIndex=-1, variantSlider=$('input',variants);
  function showVariant(i){
    styleIndex=(i+8)%8;
    variantSlider.value=styleIndex+1;
    $('output',variants).value='Style '+(styleIndex+1)+' of 8';
    $$('.variant',variants).forEach(function(group){
      $$('img',group).forEach(function(image,j){image.hidden=styleIndex!==j;});
    });
  }
  var stopVariants=comparison(variants,11200,function(p){
    var i=Math.min(7,Math.floor(p*8));
    if(i!==styleIndex) showVariant(i);
  });
  variantSlider.addEventListener('input',function(){stopVariants((+variantSlider.value-1)/8);});
  $('[data-prev]',variants).addEventListener('click',function(){stopVariants(((styleIndex+7)%8)/8);});
  $('[data-next]',variants).addEventListener('click',function(){stopVariants(((styleIndex+1)%8)/8);});

  var mini=$('.groups-test'), lastVariant=-1;
  comparison(mini,12800,function(phase){
    var i=Math.floor(phase*8);
    if(i===lastVariant) return;
    lastVariant=i;
    var sources=$$('.variant:nth-child(2) img',variants);
    $$('.mini-sums img',mini).forEach(function(img,j){
      var original=sources[(i+(j?7:1))%8];
      img.src=original.src;img.alt=original.alt;
    });
  });

  var repr=$('[data-repr]'), modeText={
    f:'When only the font varies, the VAE reaches 99.7% accuracy on unseen questions.',
    p:'Changing position and angle lowers VAE accuracy to 58.6%. SigLIP2 keeps the answers separated and reaches 95.8%.',
    b:'When font and pose both vary, the VAE groups overlap and accuracy falls to 9.3%. SigLIP2 keeps the answers more distinct and reaches 85.8%.'
  };
  function setMode(mode){
    $$('[data-mode]',repr).forEach(function(b){b.setAttribute('aria-pressed',String(mode===b.dataset.mode));});
    $('[data-repr-text]',repr).textContent=modeText[mode];
    $$('.dots',repr).forEach(function(plot){
      var id=plot.dataset.cloud[0]+mode, cloud=data.cloud[id];
      plot.dataset.cloud=id;
      var extent=Math.max(111,Math.ceil(Math.max.apply(null,cloud.xy.map(Math.abs))*100)+8);
      plot.setAttribute('viewBox',[-extent,-extent,2*extent,2*extent].join(' '));
      $$('circle',plot).forEach(function(dot,i){
        dot.setAttribute('cx',100*cloud.xy[2*i]);
        dot.setAttribute('cy',-100*cloud.xy[2*i+1]);
      });
      $('b',plot.parentNode).textContent=data.acc[id].toFixed(1)+'%';
    });
    var frame='fpb'.indexOf(mode), tile=$('canvas',repr), sheet=data.looks;
    tile.dataset.frame=frame;
    if(frames.looks.naturalWidth) tile.getContext('2d').drawImage(frames.looks,0,frame*sheet.h,sheet.w,sheet.h,0,0,tile.width,tile.height);
    $$('.repr-table tr',repr).forEach(function(row){
      Array.from(row.cells).forEach(function(cell,j){cell.classList.toggle('selected-mode',j===frame+1);});
    });
  }
  $$('[data-mode]',repr).forEach(function(b){b.addEventListener('click',function(){setMode(b.dataset.mode);});});
  setMode('b');

  // The two schematics share an actual training target. Each tile is a 16px square
  // on the answer line. Only the update pattern is simulated, never a model score.
  var sample=$('.patch-reference');
  function buildBoards(){
    var noise=document.createElement('canvas');
    noise.width=224; noise.height=64;
    var ctx=noise.getContext('2d'), pixels=ctx.createImageData(224,64), seed=123;
    for(var i=0;i<pixels.data.length;i+=4){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      var gray=seed>>>24;
      pixels.data.set([gray,gray,gray,255],i);
    }
    ctx.putImageData(pixels,0,0);
    $$('[data-factor]').forEach(function(root){
      var slider=$('input',root), status=$('[data-status]',root), boards=$$('[data-board]',root);
      function paint(progress){
        var n=Math.floor(progress), end=n===14;
        slider.value=n;
        slider.setAttribute('aria-valuetext',n+' of 14 illustrated patches written by AR DiT');
        boards.forEach(function(canvas){
          var ctx=canvas.getContext('2d'), ar=canvas.dataset.board==='ar';
          ctx.save(); ctx.scale(6,6);
          ctx.fillStyle='#fff';ctx.fillRect(0,0,112,32);
          for(var i=0;i<14;i++){
            var x=(i%7)*16,y=Math.floor(i/7)*16;
            var written=end||(ar&&i<n), hidden=ar&&i>n;
            ctx.fillStyle=written?'#d9f1e9':hidden?'#e6e7eb':'#ffebd5';
            ctx.fillRect(x,y,16,16);
            if(!hidden){
              ctx.globalCompositeOperation='multiply';
              ctx.globalAlpha=written?1:ar?0.05+0.8*(progress-n):0.10+0.89*progress/14;
              ctx.drawImage(sample,x,128+y,16,16,x,y,16,16);
              if(!written){
                ctx.globalAlpha=ar?0.78*(1-(progress-n)):0.8*(1-progress/14);
                ctx.drawImage(noise,x*2,y*2,32,32,x,y,16,16);
              }
              ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
            }
            ctx.strokeStyle=written?'#68a99b':hidden?'#cbd0d8':'#c96b26';
            ctx.lineWidth=ar&&n===i?1.1:0.27;
            ctx.strokeRect(x+ctx.lineWidth/2,y+ctx.lineWidth/2,16-ctx.lineWidth,16-ctx.lineWidth);
          }
          ctx.restore();
        });
        if(!status) return;
        var message=end?'Both grids now show 53. DiT refined every patch together. AR DiT finished one patch before starting another.':
          n>=12?'AR DiT uses the top of the 3 to finish its lower half. DiT can still revise both halves.':
          n>=7?'AR DiT has finished the top row and is writing the bottom row. DiT still updates both rows together.':
          'Every orange tile is being updated. DiT updates all 14 shown here. AR DiT updates one, then moves to the right.';
        if(status.textContent!==message) status.textContent=message;
      }
      function phaseForPatch(n){
        if(n<=12) return n*0.56/12;
        return 0.72+(n-12)*0.06;
      }
      var seek=comparison(root,9900,function(t){
        // Hold on the lower part of the 3, then on the complete answer.
        var v=t<0.56?12*t/0.56:t<0.72?12:t<0.84?12+(t-0.72)/0.06:14;
        paint(Math.min(14,v+1e-8));
      },RM?phaseForPatch(12):0);
      slider.addEventListener('input',function(){seek(phaseForPatch(+slider.value));});
      $('[data-focus]',root).addEventListener('click',function(){seek(phaseForPatch(12));});
    });
    // The same writer with clean and noisy earlier patches. The final answers are
    // real outputs of the two models. The grain is simulated and marks where noise is added.
    $$('[data-prefix]').forEach(function(root){
      var boards=$$('[data-prefix-board]',root), left=boards.length;
      boards.forEach(function(canvas){
        canvas.answer=new Image();
        canvas.answer.onload=function(){if(--left===0) start();};
        canvas.answer.src=canvas.dataset.src;
      });
      function paint(t){
        var progress=Math.min(14,14*t/0.56), n=Math.floor(progress);
        var settle=Math.max(0,Math.min(1,(t-0.56)/0.07));
        boards.forEach(function(canvas){
          var ctx=canvas.getContext('2d'), noisy=canvas.dataset.prefixBoard==='noise';
          ctx.save(); ctx.scale(6,6);
          ctx.fillStyle='#fff';ctx.fillRect(0,0,112,32);
          for(var i=0;i<14;i++){
            var x=(i%7)*16,y=Math.floor(i/7)*16, written=i<n, now=i===n, part=progress-n;
            ctx.globalAlpha=1-settle;
            ctx.fillStyle=written?'#d9f1e9':now?'#ffebd5':'#e6e7eb';
            ctx.fillRect(x,y,16,16);
            ctx.globalAlpha=1;
            if(written||now){
              ctx.globalCompositeOperation='multiply';
              ctx.globalAlpha=written?1:0.05+0.8*part;
              ctx.drawImage(canvas.answer,x,128+y,16,16,x,y,16,16);
              if(now){
                ctx.globalAlpha=0.78*(1-part);
                ctx.drawImage(noise,x*2,y*2,32,32,x,y,16,16);
              }
              ctx.globalCompositeOperation='source-over';
              if(written&&noisy){
                ctx.globalAlpha=0.42*(1-settle)*Math.min(1,2*(progress-i-1));
                ctx.drawImage(noise,x*2,y*2,32,32,x,y,16,16);
              }
            }
            ctx.globalAlpha=1-settle;
            ctx.strokeStyle=written?'#68a99b':now?'#c96b26':'#cbd0d8';
            ctx.lineWidth=now?1.1:0.27;
            ctx.strokeRect(x+ctx.lineWidth/2,y+ctx.lineWidth/2,16-ctx.lineWidth,16-ctx.lineWidth);
            ctx.globalAlpha=1;
          }
          ctx.restore();
          canvas.classList.toggle(noisy?'right':'wrong',settle>0&&t<0.985);
        });
      }
      function start(){comparison(root,5800,paint,RM?0.8:0);}
    });
  }
  if(sample.complete && sample.naturalWidth) buildBoards();
  else sample.addEventListener('load',buildBoards,{once:true});

  // Compare an iterated denoising network with an inverse stack. Positions in
  // this diagram encode block order, not latency or model throughput.
  var pipeline=$('[data-pipeline]'), route=$('#reuse-path',pipeline);
  var packet=$('[data-moving]',pipeline), routeLength=route.getTotalLength();
  // The grid is a two-row excerpt. Positions keep their identity as the
  // autoregressive ordering or the transformed checkerboard half changes.
  var columns=6, patchCount=2*columns;
  function checkerHalf(i){ return (Math.floor(i/columns)+i%columns)%2; }
  var mask=$('.flow-mask',pipeline), steps=$('.inverse-steps',pipeline);
  var maskCells=Array.from({length:patchCount},function(){
    var tile=document.createElement('i'); mask.appendChild(tile); return tile;
  });
  var flow, count, previousBlock=-1, previousToken=-1, previousStep=-1;
  function blockLabel(b){
    if(flow==='star') return b%2?'Reverse scan':'Forward scan';
    return 'Update '+(b%2?'B':'A');
  }
  function renderPipeline(p){
    var step=Math.min(23,Math.floor(24*p)), block=Math.min(count-1,Math.floor(p*count));
    if(step!==previousStep){
      $('[data-step-count]',pipeline).textContent='Step '+(step+1)+' / 24';
      previousStep=step;
    }
    var point=route.getPointAtLength((p*24%1)*routeLength);
    packet.setAttribute('cx',point.x);packet.setAttribute('cy',point.y);
    var star=flow==='star', flip=block%2, token=Math.min(patchCount-1,Math.floor((p*count-block)*patchCount));
    if(block===previousBlock && (!star || token===previousToken)) return;
    if(block!==previousBlock){
      var deep=block<(star?1:2);
      $('[data-block-count]',pipeline).textContent=(deep?'Deep':'Shallow')+' block · '+(block+1)+' / '+count;
      Array.from(steps.children).forEach(function(cell,i){
        cell.setAttribute('aria-pressed',String(i===block));
        cell.classList.toggle('passed',i<block);
      });
      $('[data-flow-direction]',pipeline).textContent=blockLabel(block);
      $('[data-flow-caption]',pipeline).textContent=star?
        (flip?'Start at the bottom right and scan backwards.':'Start at the top left and scan row by row.'):
        (flip?'Keep A fixed. Update all B patches together.':'Keep B fixed. Update all A patches together.');
      maskCells.forEach(function(cell,i){
        cell.textContent=star?(flip?patchCount-i:i+1):(checkerHalf(i)?'B':'A');
      });
      previousBlock=block;
    }
    previousToken=token;
    maskCells.forEach(function(cell,i){
      var rank=flip?patchCount-1-i:i;
      if(star) cell.className=rank<token?'past':rank===token?'active':'';
      else cell.className=checkerHalf(i)===flip?'active':'past';
    });
  }
  function chooseFlow(type){
    if(type===flow) return;
    flow=type;
    var star=flow==='star';
    count=star?4:5;
    previousBlock=previousToken=-1;
    $$('[data-flow]',pipeline).forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.flow===type));});
    $('[data-flow-context]',pipeline).textContent=star?'Updated':'Fixed';
    $('[data-flow-pending]',pipeline).hidden=!star;
    steps.replaceChildren();
    for(let b=0;b<count;b++){
      var button=document.createElement('button'), number=count-b;
      button.type='button';
      button.setAttribute('aria-label','Inverse of block '+number+', '+blockLabel(b).toLowerCase());
      button.innerHTML='f<sub>'+number+'</sub><sup>−1</sup><small aria-hidden="true">'+
        (star?(b%2?'←':'→'):(b%2?'B':'A'))+'</small>';
      button.addEventListener('click',function(){ seekPipeline((b+0.45)/count); });
      steps.appendChild(button);
    }
    if(seekPipeline) seekPipeline(0.10,true);
  }
  $$('[data-flow]',pipeline).forEach(function(b){b.addEventListener('click',function(){chooseFlow(b.dataset.flow);});});
  chooseFlow('star');
  var seekPipeline=comparison(pipeline,14600,renderPipeline,RM?0.10:0);
  var working=$('[data-working]'), previousPart=-1;
  comparison(working,9000,function(p){
    var part=p<0.2?0:p<0.4?1:p<0.6?2:3;
    if(part!==previousPart){
      $$('.work-grid samp span',working).forEach(function(line,i){
        line.classList.toggle('read-line',i===part);
      });
      previousPart=part;
    }
  },RM?0.7:0);

  // Bonus 3. The forward pass runs left to right. The image loss runs back and
  // reaches the language model only when that model is trained.
  function chooseLanguageModel(root,change){
    var buttons=$$('[data-lm]',root);
    buttons.forEach(function(b){
      b.addEventListener('click',function(){
        root.dataset.mode=b.dataset.lm;
        buttons.forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});
        change(b.dataset.lm);
      });
    });
  }
  var lossPath=$('[data-loss-path]');
  if(lossPath){
    var lossDot=$('[data-moving]',lossPath), backPaths=$$('.back',lossPath).map(function(path){return {el:path,n:path.getTotalLength()};});
    chooseLanguageModel(lossPath,function(mode){
      $$('[data-unseen]',lossPath).forEach(function(img){img.src='img/results/lm2-'+img.dataset.unseen+'-none-'+mode+'.png';});
      $('[data-digit]',lossPath).setAttribute('href','img/results/lm2-digit-'+mode+'.png');
      $('[data-unseen-score]',lossPath).textContent=mode==='trained'?'100% right':'0.8% right';
    });
    comparison(lossPath,5200,function(p){
      var loss=p>=0.45, point;
      if(!loss) point={x:56+p/0.45*304,y:42};
      else{
        var trained=lossPath.dataset.mode==='trained', first=backPaths[0], second=backPaths[1];
        var trunk=first.n-42, q=Math.min(1,(p-0.45)/0.47), all=trained?trunk+second.n:first.n, d=q*all;
        point=trained&&d>trunk?second.el.getPointAtLength(d-trunk):first.el.getPointAtLength(d);
      }
      lossDot.setAttribute('cx',point.x);lossDot.setAttribute('cy',point.y);
      lossDot.classList.toggle('loss',loss);
    },RM?0.7:0);
  }

  // Every cell is one of the 55 sums. The frozen model writes a blank token for all of them.
  var tokenMap=$('[data-token-map]');
  if(tokenMap){
    var tokenText=$('[data-token-text]',tokenMap), trainedText=tokenText.textContent;
    chooseLanguageModel(tokenMap,function(mode){
      tokenText.textContent=mode==='frozen'?'If we freeze the same model, the image loss cannot reach it. It writes a blank token for all 55 sums.':trainedText;
    });
  }

  var movie=$('.order-film');
  if(movie){
    var video=$('video',movie);
    movie.addEventListener('toggle',function(){
      if(!movie.open) video.pause();
      else if(!RM) video.play().catch(function(){});
    });
  }

  // Training view: only the deep blocks condition on the question. STARFlow
  // has one such block. The coupling flow has two complementary masks.
  function trainingMasks(){
    var root=$('#coupling');
    if(!root) return;
    var grid=$('.nf-mask',root), buttons=$$('[data-mask]',root), explanation=$('#nf-explain',root);
    var swap=$('.nf-swap',root), phaseLabel=$('[data-mask-phase]',swap);
    var notes={
      coupling:explanation.textContent,
      blind:'Both deep blocks use only the question. The shallow blocks can exchange patches of the answer, but cannot read the question.',
      ar:'In the forward scan, the deep block can use earlier patches from “A: 7” when it starts the 4. The bottom of the 4 comes later.',
      gaussian:'One block predicts a mean and scale for every patch from the question alone.'
    };
    var cells=Array.from({length:patchCount},function(_,i){
      var tile=document.createElement('span'),glyph=document.createElement('b');
      glyph.textContent='A: 74 '[i%columns];
      tile.appendChild(glyph);
      grid.appendChild(tile);
      return tile;
    });
    var selected, lastHalf=-1;
    function paint(half){
      var coupling=selected==='coupling', focus=coupling && half?10:4;
      cells.forEach(function(cell,k){
        var visible=coupling?checkerHalf(k)!==half:selected==='ar' && k<focus;
        cell.className=k===focus?'nf-focus':visible?'nf-visible':'';
      });
      phaseLabel.textContent=half?'Predicting the bottom of 4':'Predicting the top of 4';
    }
    var reset=comparison(swap,8400,function(p){
      var half=p<0.5?0:1;
      if(selected!=='coupling' || half===lastHalf) return;
      paint(half); lastHalf=half;
    },0);
    function choose(btn){
      selected=btn.dataset.mask;
      buttons.forEach(function(other){other.setAttribute('aria-pressed',String(btn===other));});
      swap.hidden=selected!=='coupling';
      explanation.textContent=notes[selected];
      lastHalf=-1;
      if(selected==='coupling') reset(0,true);
      else paint(0);
    }
    buttons.forEach(function(button){button.addEventListener('click',function(){choose(button);});});
    choose(buttons[0]);
  }
  trainingMasks();
})();

/* definition: the same three conditions, a different task on every pass */
(function(){
  var root=$('#defn'); if(!root) return;
  var EX=[['Q: 16 + 33 = ?','A: ','49'],['Q: ? + ? = 49','A: ','16 + 33'],['Once upon a time,','','there was a boy.']];
  var d1=$$('.d1',root), d2=$$('.d2',root), da=$$('.da',root), e=0;
  function put(k){
    d1.forEach(function(el){ el.textContent=EX[k][0]; });
    d2.forEach(function(el){ el.textContent=EX[k][1]; });
    da.forEach(function(el){ el.textContent=EX[k][2]; });
  }
  stepper(root,{n:3,dur:function(k){ return k===0?2400:k===1?3100:3800; },onStep:function(k,instant){
    if(k===0 && !instant){ e=(e+1)%EX.length; put(e); }
  }});
})();

/* small svg helpers for the native charts */
var NS='http://www.w3.org/2000/svg';
function sv(tag,at,parent,text){
  var e=document.createElementNS(NS,tag);
  for(var k in at) e.setAttribute(k,at[k]);
  if(text!=null) e.textContent=text;
  if(parent) parent.appendChild(e);
  return e;
}
function clamp(v,a,b){ return v<a?a:v>b?b:v; }
function lerpAt(xs,ys,x){
  if(x<=xs[0]) return ys[0];
  for(var i=1;i<xs.length;i++) if(x<=xs[i]){ var f=(x-xs[i-1])/(xs[i]-xs[i-1]); return ys[i-1]+(ys[i]-ys[i-1])*f; }
  return ys[ys.length-1];
}
function drawIn(path,ms,delay){
  if(RM || !path.getTotalLength) return;
  var L=0; try{ L=path.getTotalLength(); }catch(e){ return; }
  if(!L) return;
  path.style.transition='none';
  path.style.strokeDasharray=L+' '+L; path.style.strokeDashoffset=String(L);
  path.getBoundingClientRect();
  path.style.transition='stroke-dashoffset '+ms+'ms cubic-bezier(.28,.11,.32,1) '+(delay||0)+'ms';
  path.style.strokeDashoffset='0';
}
/* build a chart at the pixel width of its box, rebuild when the width changes */
function fit(box,fallback,build){
  var w0=-1;
  function go(){ var w=Math.round(box.clientWidth||fallback); if(Math.abs(w-w0)<2) return; w0=w; build(w); }
  go();
  if('ResizeObserver' in window) new ResizeObserver(go).observe(box); else window.addEventListener('resize',go);
}
function once(el,fn,th){
  if(!HAS_IO || RM) return;
  var o=new IntersectionObserver(function(es){ if(es[0].isIntersecting){ o.disconnect(); fn(); } },{threshold:th||0.3});
  o.observe(el);
}

/* gradient similarity: one continuous noise level drives canvases, dial and chart */
(function(){
  var root=$('#gs'); if(!root || !window.MTR) return;
  var G=window.MTR.gs, SIG=G.sig, FIN=G.cos['9800'];
  var LV=[0.3,0.5,0.6,0.7,0.8,0.9,1], TAG=['s03','s05','s06','s07','s08','s09','s10'];
  var STEPS=['1400','2800','5600','9800'], NAME=['1.4k','2.8k','5.6k','9.8k'];
  var RAMP=['#a9c2f2','#7ea4ea','#4c82e0','#1648b0'];
  var g=$('#gsw'), arc=$('#gsarc'), val=$('#gsv'), verd=$('#gsverd'), out=$('#gso'), range=$('#gsr'), pp=$('.pp',root), box=$('#gsc');
  var stacks=$$('.lv',root).map(function(st){
    var k=st.getAttribute('data-k'), imgs=[$('img',st)];
    for(var j=1;j<LV.length;j++){
      var im=document.createElement('img');
      im.alt=''; im.width=756; im.height=240; im.decoding='async'; im.style.opacity='0';
      im.src='img/'+k+'_'+TAG[j]+'.webp';
      st.appendChild(im); imgs.push(im);
    }
    return {imgs:imgs,sharp:k==='pred'};
  });
  function setTh(v){
    g.setAttribute('transform','rotate('+(-v).toFixed(2)+' 70 150)');
    var a0=15*Math.PI/180, a1=(15+v)*Math.PI/180, r=46;
    arc.setAttribute('d','M'+(70+r*Math.cos(a0)).toFixed(1)+' '+(150-r*Math.sin(a0)).toFixed(1)+
      ' A'+r+' '+r+' 0 0 0 '+(70+r*Math.cos(a1)).toFixed(1)+' '+(150-r*Math.sin(a1)).toFixed(1));
  }
  var cur=0.3, vcur='', ch=null;
  function cursor(){
    if(!ch) return;
    var x=ch.x(cur).toFixed(1);
    ch.line.setAttribute('x1',x); ch.line.setAttribute('x2',x);
    ch.dots.forEach(function(d,i){ d.setAttribute('cx',x); d.setAttribute('cy',ch.y(lerpAt(SIG,G.cos[STEPS[i]],cur)).toFixed(1)); });
  }
  function set(s){
    cur=s=clamp(s,0.3,1);
    var j=0; while(j<LV.length-2 && s>LV[j+1]) j++;
    var f=clamp((s-LV[j])/(LV[j+1]-LV[j]),0,1);
    stacks.forEach(function(st){
      var a=f;
      if(st.sharp){ a=clamp((f-0.3)/0.4,0,1); a=a*a*(3-2*a); }
      st.imgs.forEach(function(im,q){ im.style.opacity=q===j?'1':q===j+1?a.toFixed(3):'0'; });
    });
    var c=lerpAt(SIG,FIN,s);
    setTh(Math.acos(clamp(c,-1,1))*180/Math.PI);
    val.textContent=Math.abs(c)<0.005?'0.00':fmt(c,2,true);
    var v=s<0.75?'copy':s<0.85?'mid':'calc';
    if(v!==vcur){
      vcur=v; root.setAttribute('data-v',v);
      verd.className='verd '+(v==='copy'?'bad':v==='mid'?'mute':'good');
      verd.textContent=v==='copy'?'Copies 56':v==='mid'?'Writes 59':'Computes 49';
    }
    out.textContent='σ = '+s.toFixed(2);
    range.value=String(s);
    cursor();
  }

  function build(W){
    box.textContent='';
    var small=W<520, L=38, R=small?82:104, T=12, B=28, H=Math.round(clamp(W*0.4,190,300));
    var PW=W-L-R, PH=H-T-B;
    function x(s){ return L+(s-0.1)/0.9*PW; }
    function y(c){ return T+(1-(c+0.1)/1.1)*PH; }
    var svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'img','aria-label':'Line chart of gradient similarity against the noise level, one line per training step. At 1.4k steps it stays above 0.78 at every noise level. At 9.8k steps it stays near 0.97 up to a noise level of 0.5 and falls to about 0 from 0.8.'},box);
    [0,0.5,1].forEach(function(v){
      sv('line',{'class':'gr',x1:L,x2:L+PW,y1:y(v),y2:y(v)},svg);
      sv('text',{'class':'ax',x:L-8,y:y(v)+4,'text-anchor':'end'},svg,v===0.5?'0.5':String(v));
    });
    [0.1,0.3,0.5,0.7,0.9].forEach(function(v){
      sv('text',{'class':'ax',x:x(v),y:H-6,'text-anchor':'middle'},svg,v.toFixed(1));
    });
    var paths=STEPS.map(function(st,i){
      var d=G.cos[st].map(function(c,k){ return (k?'L':'M')+x(SIG[k]).toFixed(1)+' '+y(c).toFixed(1); }).join('');
      var p=sv('path',{'class':'ln',d:d,stroke:RAMP[i],'stroke-width':i===3?2:1.25},svg);
      var t=sv('text',{'class':'dl'+(i===3?' on':''),x:x(1)+10,y:y(G.cos[st][SIG.length-1])+4,'font-size':small?12:13},svg,NAME[i]);
      sv('tspan',{'font-weight':600,dx:5},t,G.acc[st]+'%');
      return p;
    });
    var hov=sv('g',{'class':'hov'},svg);
    var line=sv('line',{'class':'cur',y1:T,y2:T+PH},hov);
    var dots=STEPS.map(function(st,i){ return sv('circle',{r:i===3?4:3,fill:RAMP[i],stroke:'#fff','stroke-width':1.5},hov); });
    var hit=sv('rect',{x:0,y:0,width:W,height:H,fill:'transparent'},svg);
    function at(ev){
      var r=svg.getBoundingClientRect(); if(!r.width) return;
      hover=true; sync();
      set(0.1+((ev.clientX-r.left)*W/r.width-L)/PW*0.9);
    }
    hit.addEventListener('pointermove',at);
    hit.addEventListener('pointerdown',at);
    function leave(){ if(hover){ hover=false; sync(); } }
    hit.addEventListener('pointerleave',leave);
    hit.addEventListener('pointercancel',leave);
    ch={x:x,y:y,line:line,dots:dots,paths:paths};
    cursor();
  }

  /* autoplay: sweep the noise level up, hold, return */
  var UP=6, H1=1.6, DN=1.5, H0=0.7, CYC=UP+H1+DN+H0;
  var ph=0, last=null, playing=false, userPaused=RM, hover=false, vis=false;
  function sAt(p){
    if(p<UP) return 0.3+0.7*p/UP;
    if(p<UP+H1) return 1;
    if(p<UP+H1+DN){ var u=(p-UP-H1)/DN; return 1-0.7*(u*u*(3-2*u)); }
    return 0.3;
  }
  function tick(now){
    if(!playing) return;
    if(last!==null) ph=(ph+Math.min(0.1,(now-last)/1000))%CYC;
    last=now;
    set(sAt(ph));
    requestAnimationFrame(tick);
  }
  function sync(){
    var want=vis && !userPaused && !hover;
    if(want && !playing){ playing=true; last=null; ph=UP*(cur-0.3)/0.7; if(cur>=0.999) ph=UP; requestAnimationFrame(tick); }
    else if(!want && playing) playing=false;
    if(pp) pp.setAttribute('aria-pressed',String(!userPaused));
  }
  if(pp){ pp.setAttribute('type','button'); pp.addEventListener('click',function(){ userPaused=!userPaused; if(!HAS_IO) vis=true; sync(); }); }
  range.addEventListener('input',function(){ userPaused=true; sync(); set(+range.value); });
  fit(box,720,build);
  set(0.3);
  sync();
  once(box,function(){ if(ch) ch.paths.forEach(function(p,i){ drawIn(p,1300,i*140); }); },0.35);
  if(HAS_IO){
    new IntersectionObserver(function(es){ vis=es[0].isIntersecting; sync(); },{threshold:0.2}).observe(root);
  }
})();

/* shift: where training samples sit, and how fast addition is learned */
(function(){
  var root=$('#sh'); if(!root || !window.MTR) return;
  var D=window.MTR.shift, SH=[1,2,3,4,8,15], SHARE=[20,44,60,71,89,97];
  var denBox=$('#den'), accBox=$('#shc'), vS=$('#shv'), vA=$('#sha');
  var lnS=0, k=0, dn=null, ac=null, stopS=null, st=null;
  var NU=220, U0=-7, U1=9.5;
  function hOf(W){ return Math.round(clamp(W*0.5,170,250)); }

  function density(){
    if(!dn) return;
    var xs=[], ys=[], mx=0, i;
    for(i=0;i<=NU;i++){
      var u=U0+(U1-U0)*i/NU, s=1/(1+Math.exp(-u)), z=u-lnS;
      var p=Math.exp(-z*z/2)/(s*(1-s));
      xs.push(s); ys.push(p); if(p>mx) mx=p;
    }
    var d='M'+dn.x(0).toFixed(1)+' '+dn.y(0).toFixed(1);
    for(i=0;i<=NU;i++) d+='L'+dn.x(xs[i]).toFixed(1)+' '+dn.y(ys[i]/mx).toFixed(1);
    d+='L'+dn.x(1).toFixed(1)+' '+dn.y(0).toFixed(1);
    dn.all.setAttribute('d',d+'Z'); dn.hi.setAttribute('d',d+'Z'); dn.ol.setAttribute('d',d);
  }
  function buildDen(W){
    denBox.textContent='';
    var H=hOf(W), L=2, R=2, T=26, B=26, PW=W-L-R, PH=H-T-B;
    function x(s){ return L+s*PW; }
    function y(v){ return T+(1-v)*PH; }
    var svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'img','aria-label':'Density of the training noise level from clean to pure noise. A larger shift moves the samples toward pure noise. The part above a noise level of 0.7 is filled.'},denBox);
    var cp=sv('clipPath',{id:'denclip'},sv('defs',{},svg));
    sv('rect',{x:x(0.7),y:0,width:PW,height:H},cp);
    var all=sv('path',{'class':'all'},svg);
    var hi=sv('path',{'class':'hi','clip-path':'url(#denclip)'},svg);
    var ol=sv('path',{'class':'ol'},svg);
    sv('line',{'class':'mk',x1:x(0.7),x2:x(0.7),y1:T-6,y2:y(0)},svg);
    sv('line',{'class':'bl',x1:L,x2:L+PW,y1:y(0),y2:y(0)},svg);
    sv('text',{'class':'ax',x:x(0.7),y:12,'text-anchor':'middle'},svg,'σ = 0.7');
    sv('text',{'class':'ax',x:L,y:H-6},svg,'clean');
    sv('text',{'class':'ax',x:L+PW,y:H-6,'text-anchor':'end'},svg,'pure noise');
    dn={x:x,y:y,all:all,hi:hi,ol:ol};
    density();
  }

  function select(instant){
    if(!ac) return;
    ac.paths.forEach(function(p,i){
      var on=i===k;
      p.setAttribute('stroke',on?'#1d5fd8':'#d3d8e0'); p.setAttribute('stroke-width',on?2:1);
      p.style.transition='none'; p.style.strokeDasharray='none'; p.style.strokeDashoffset='0';
      ac.labs[i].setAttribute('class','dl'+(on?' on':''));
    });
    ac.g.appendChild(ac.paths[k]);
    if(!instant) drawIn(ac.paths[k],600,0);
    var yv=D.runs[String(SH[k])].y;
    ac.end.setAttribute('cx',ac.x(D.steps[D.steps.length-1])); ac.end.setAttribute('cy',ac.y(yv[yv.length-1]));
    tip(-1);
  }
  function tip(i){
    if(!ac) return;
    if(i<0){ ac.hov.style.opacity='0'; return; }
    var yv=D.runs[String(SH[k])].y, px=ac.x(D.steps[i]), py=ac.y(yv[i]);
    ac.hov.style.opacity='1';
    ac.vl.setAttribute('x1',px); ac.vl.setAttribute('x2',px);
    ac.dot.setAttribute('cx',px); ac.dot.setAttribute('cy',py);
    ac.tx.textContent=(D.steps[i]/1000).toFixed(1)+'k steps · '+Math.round(yv[i])+'%';
    ac.tx.setAttribute('x',clamp(px,ac.L+62,ac.L+ac.PW-62));
    ac.tx.setAttribute('y',py<ac.T+30?py+24:py-12);
  }
  function buildAcc(W){
    accBox.textContent='';
    var H=hOf(W), L=34, R=30, T=26, B=26, PW=W-L-R, PH=H-T-B, last=D.steps[D.steps.length-1];
    function x(s){ return L+s/last*PW; }
    function y(a){ return T+(1-a/100)*PH; }
    var svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'img','aria-label':'Line chart of test accuracy on simple addition against training step for six shifts. After 4.2k steps shift 1 reaches about 3 percent, shift 2 14, shift 3 50, shift 4 75, shift 8 and shift 15 about 100.'},accBox);
    [0,50,100].forEach(function(v){
      sv('line',{'class':'gr',x1:L,x2:L+PW,y1:y(v),y2:y(v)},svg);
      sv('text',{'class':'ax',x:L-8,y:y(v)+4,'text-anchor':'end'},svg,String(v));
    });
    sv('text',{'class':'ax',x:L,y:H-6},svg,'steps');
    [1000,2000,3000,4000].forEach(function(v){ sv('text',{'class':'ax',x:x(v),y:H-6,'text-anchor':'middle'},svg,(v/1000)+'k'); });
    var g=sv('g',{},svg), ends=[];
    var paths=SH.map(function(s,i){
      var yv=D.runs[String(s)].y;
      ends.push({i:i,y:y(yv[yv.length-1])+4});
      return sv('path',{'class':'ln',d:yv.map(function(v,j){ return (j?'L':'M')+x(D.steps[j]).toFixed(1)+' '+y(v).toFixed(1); }).join('')},g);
    });
    ends.sort(function(a,b){ return a.y-b.y; });
    for(var j=1;j<ends.length;j++) if(ends[j].y-ends[j-1].y<14) ends[j].y=ends[j-1].y+14;
    var labs=[];
    ends.forEach(function(e){ labs[e.i]=sv('text',{'class':'dl',x:L+PW+9,y:e.y,'font-size':13},svg,String(SH[e.i])); });
    var end=sv('circle',{r:3.5,fill:'#1d5fd8',stroke:'#fff','stroke-width':1.5},svg);
    var hov=sv('g',{'class':'hov'},svg);
    var vl=sv('line',{'class':'cur',y1:T,y2:T+PH},hov);
    var dot=sv('circle',{r:4,fill:'#1d5fd8',stroke:'#fff','stroke-width':1.5},hov);
    var tx=sv('text',{'class':'tip','text-anchor':'middle'},hov);
    var hit=sv('rect',{x:0,y:0,width:W,height:H,fill:'transparent'},svg);
    function at(ev){
      var r=svg.getBoundingClientRect(); if(!r.width) return;
      var s=((ev.clientX-r.left)*W/r.width-L)/PW*last;
      if(st) st.hold(true);
      tip(clamp(Math.round(s/100)-1,0,D.steps.length-1));
    }
    function leave(){ tip(-1); if(st) st.hold(false); }
    hit.addEventListener('pointermove',at); hit.addEventListener('pointerdown',at);
    hit.addEventListener('pointerleave',leave); hit.addEventListener('pointercancel',leave);
    ac={x:x,y:y,g:g,paths:paths,labs:labs,end:end,hov:hov,vl:vl,dot:dot,tx:tx,L:L,T:T,PW:PW};
    select(true);
  }

  fit(denBox,480,buildDen);
  fit(accBox,480,buildAcc);
  vS._v=SHARE[0]; vA._v=D.runs['1'].fin;
  st=stepper(root,{n:6,dur:1800,onStep:function(i,instant){
    k=i;
    if(stopS) stopS();
    stopS=tween(lnS,Math.log(SH[i]),instant?0:600,function(v){ lnS=v; density(); });
    num(vS,SHARE[i],0,instant?0:550);
    num(vA,D.runs[String(SH[i])].fin,1,instant?0:600);
    select(instant);
  }});
})();

/* answer clouds: 102 renderings of the answers 72, 73, 74 in four latents */
(function(){
  var root=$('#cl'); if(!root || !window.MTR) return;
  var C=window.MTR.cloud, ENC=['vae','dinov2b','mae','siglip2'];
  var ACC=[[100,57,97,94],[59,26,78,96],[9,10,38,86]];
  /* rho of the paper: adjacent answers, K = 1, answer tokens (repr_pairs_ans) */
  var RHO=[[0.3970,0.1788,0.3865,0.5049],[0.0363,0.1561,0.1046,0.2898],[0.0281,0.0503,0.0495,0.1946]];
  var RS=[['0.40','0.18','0.39','0.50'],['0.036','0.16','0.10','0.29'],['0.028','0.050','0.049','0.19']];
  function setRho(o,k,ms){
    var el=o.rho; if(!el) return;
    if(el._c) el._c();
    el._c=tween(el._v,RHO[k][o.e],ms,function(v){ el._v=v; el.textContent=v>=0.0995?v.toFixed(2):v.toFixed(3); },function(){ el.textContent=RS[k][o.e]; });
  }
  var COL=['127,127,127','242,142,43','31,119,180'];
  var NP=102, lab=[], dly=[], i;
  window.MTR.cloudN.forEach(function(n,j){ for(var q=0;q<n;q++) lab.push(j); });
  for(i=0;i<NP;i++) dly.push(((i*0.618034)%1)*0.38);
  var reg=0, stop=null;
  var panels=$$('.cp',root).map(function(el,e){
    var cv=$('canvas',el), ctx=null;
    try{ ctx=cv.getContext('2d'); }catch(err){}
    var o={cv:cv,ctx:ctx,enc:ENC[e],e:e,cur:tgt(ENC[e],0),from:null,to:null,val:$('.acv',el),rho:$('.rho',el),bar:$('.cpb i',el),w:0,dpr:0};
    o.val._v=ACC[0][e];
    if(o.rho) o.rho._v=RHO[0][e];
    return o;
  });
  function tgt(enc,r){
    var d=C[enc][r], t=new Float32Array(NP*2+6), j;
    for(j=0;j<NP*2;j++) t[j]=d.p[j];
    for(j=0;j<6;j++) t[NP*2+j]=d.m[j];
    return t;
  }
  function draw(o){
    var c=o.ctx; if(!c) return;
    var w=o.cv.clientWidth||200, dpr=Math.min(2,window.devicePixelRatio||1);
    if(w!==o.w || dpr!==o.dpr){ o.w=w; o.dpr=dpr; o.cv.width=Math.round(w*dpr); o.cv.height=Math.round(w*dpr); }
    var s=w*0.46/1000, r=clamp(w/88,1.7,2.6), P=o.cur, x, y, j;
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,w,w);
    for(j=0;j<NP;j++){
      x=w/2+P[2*j]*s; y=w/2-P[2*j+1]*s;
      if(x<r || x>w-r || y<r || y>w-r) continue;
      c.fillStyle='rgba('+COL[lab[j]]+',.75)';
      c.beginPath(); c.arc(x,y,r,0,6.2832); c.fill();
    }
    for(j=0;j<3;j++){
      x=w/2+P[NP*2+2*j]*s; y=w/2-P[NP*2+2*j+1]*s;
      c.beginPath(); c.arc(x,y,r*2,0,6.2832);
      c.fillStyle='#ffffff'; c.fill();
      c.lineWidth=1.5; c.strokeStyle='rgb('+COL[j]+')'; c.stroke();
    }
  }
  function go(r,instant,burst){
    reg=r;
    panels.forEach(function(o){
      o.to=tgt(o.enc,r); o.from=new Float32Array(o.cur);
      if(burst) for(var j=0;j<NP;j++){ o.from[2*j]=o.to[NP*2+2*lab[j]]; o.from[2*j+1]=o.to[NP*2+2*lab[j]+1]; }
    });
    if(stop) stop();
    stop=tween(0,1,instant?0:1500,function(t){
      panels.forEach(function(o){
        for(var j=0;j<NP;j++){
          var u=clamp((t-dly[j])/0.62,0,1), e=u<0.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
          o.cur[2*j]=o.from[2*j]+(o.to[2*j]-o.from[2*j])*e;
          o.cur[2*j+1]=o.from[2*j+1]+(o.to[2*j+1]-o.from[2*j+1])*e;
        }
        for(var m=NP*2;m<NP*2+6;m++) o.cur[m]=o.from[m]+(o.to[m]-o.from[m])*t;
        draw(o);
      });
    });
  }
  stepper(root,{n:3,dur:3600,onStep:function(k,instant){
    go(k,instant,false);
    panels.forEach(function(o){
      num(o.val,ACC[k][o.e],0,instant?0:900);
      setRho(o,k,instant?0:900);
      o.bar.style.width=ACC[k][o.e]+'%';
    });
  }});
  once(root,function(){ go(reg,false,true); },0.25);
  function redraw(){ panels.forEach(draw); }
  if('ResizeObserver' in window) new ResizeObserver(redraw).observe(root); else window.addEventListener('resize',redraw);
})();

/* reverse addition: three values of the operand a under noise, x = (1 - sigma) mu + sigma eps.
   One canvas (a = 73, one noise draw toward 74) is followed in every latent and read by the nearest mean. */
(function(){
  var root=$('#mx'); if(!root || !window.MTR || !window.MTR.mix) return;
  var M=window.MTR.mix, ENC=['vae','dinov2b','mae','siglip2'];
  var COL=['127,127,127','242,142,43','31,119,180'], NPT=64, SMAX=0.98, SMID=0.885;
  var out=$('#mxo'), range=$('#mxr'), pp=$('.pp',root), nz=$('.nz canvas',root);
  var seed=20261122;
  function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
  var xi=[], i;
  for(i=0;i<3*NPT;i++){ var u=1-rnd(), v=rnd(), m=Math.sqrt(-2*Math.log(u)); xi.push(m*Math.cos(6.2831853*v), m*Math.sin(6.2831853*v)); }
  /* pixel sketch of the noise on the canvas tile, shown at opacity sigma */
  if(nz){
    try{
      var NW=64, NH=20, g=nz.getContext('2d'), im, t;
      nz.width=NW; nz.height=NH; im=g.createImageData(NW,NH);
      for(i=0;i<NW*NH;i++){
        t=Math.round(clamp(196+40*Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(6.2831853*rnd()),0,255));
        im.data[4*i]=im.data[4*i+1]=im.data[4*i+2]=t; im.data[4*i+3]=255;
      }
      g.putImageData(im,0,0);
    }catch(err){}
  }
  var panels=$$('.cp',root).map(function(el,e){
    var cv=$('canvas',el), ctx=null, d=M.enc[ENC[e]], mm=0;
    try{ ctx=cv.getContext('2d'); }catch(err){}
    d.m.forEach(function(q){ mm=Math.max(mm,Math.abs(q)); });
    var ux=d.m[4]-d.m[2], uy=d.m[5]-d.m[3], un=Math.sqrt(ux*ux+uy*uy)||1;
    ux/=un; uy/=un;
    var cq=$$('.cq',root)[e]||el;
    return {cv:cv,ctx:ctx,d:d,mm:mm,e:e,un:un,box:$('.cpx',cq),num:$('.cpk b',cq),ch:null,rdw:$('.cpr',el),rd:$('.cpr b',el),
            tx:1.6*ux+0.4*uy,ty:1.6*uy-0.4*ux,px:0,py:0,hit:1,w:0,dpr:0};
  });
  var cur=0;
  /* per latent, measured: a readable (solid) and a wrong b still corrected (dashed).
     The ring sits where a reaches 90 %, the dot gives how often b is still corrected there. */
  /* the reader of the Readable lane, drawn: the followed VAE canvas between the means of 73 and 74 */
  var nmd=$('.nmd',root), nml=$('.nml',root), rdo=$('.rdo',root), nmg=$$('.nmg',root), RG=[[28,44],[84,20],[140,44]], NC=[84,36], NA=null;
  /* the same geometry as the VAE panel: noise pulls the three means together by (1 - sigma) while the canvas drifts,
     mapped onto the fixed layout of the rings */
  function mini(){
    if(!nmd) return;
    var o=panels[0], m=o.d.m, q=1-cur, j;
    if(!NA){ var det=(m[2]*m[5]-m[4]*m[3])||1; NA=[-56*m[3]/det, 56*m[2]/det, (-16*m[5]-8*m[3])/det, (16*m[4]+8*m[2])/det]; }
    var sc=1.5*o.mm/(1.5*q*o.mm+3*cur), g=q*sc;
    var x=clamp(NC[0]+sc*(NA[0]*o.px+NA[1]*o.py),4,164), y=clamp(NC[1]+sc*(NA[2]*o.px+NA[3]*o.py),4,60);
    for(j=0;j<nmg.length;j++){
      nmg[j].setAttribute('transform','translate('+((g-1)*(RG[j][0]-NC[0])).toFixed(1)+' '+((g-1)*(RG[j][1]-NC[1])).toFixed(1)+')');
      nmg[j].lastChild.setAttribute('opacity',clamp((g-0.2)/0.2,0,1).toFixed(2));
    }
    nmd.setAttribute('cx',x.toFixed(1)); nmd.setAttribute('cy',y.toFixed(1));
    nml.setAttribute('x1',x.toFixed(1)); nml.setAttribute('y1',y.toFixed(1));
    nml.setAttribute('x2',(NC[0]+g*(RG[o.hit][0]-NC[0])).toFixed(1)); nml.setAttribute('y2',(NC[1]+g*(RG[o.hit][1]-NC[1])).toFixed(1));
    if(rdo){ $('b',rdo).textContent=String(72+o.hit); rdo.classList.toggle('bad',o.hit!==1); }
  }
  /* per latent, measured: a readable (solid) and a wrong b still corrected (dashed), on a logit axis of sigma
     so that the high noise end is not squeezed. The vertical line sits where a is 90 % readable,
     the dot gives how often b is still corrected there. */
  var CS=M.csig, X0=0.3, X1=0.98;
  function lg(v){ v=clamp(v,0.02,0.995); return Math.log(v/(1-v)); }
  var G0=lg(X0), G1=lg(X1);
  function cursor(o){
    var h=o.ch; if(!h) return;
    if(cur<X0){ h.hov.style.opacity='0'; return; }
    h.hov.style.opacity='1';
    var x=h.x(cur).toFixed(1);
    h.line.setAttribute('x1',x); h.line.setAttribute('x2',x);
  }
  function chart(o,W){
    var box=o.box, d=o.d, k, p; if(!box) return; box.textContent='';
    var L=34, R=8, T=10, B=24, PH=Math.round(clamp(W*0.6,112,142)), H=T+PH+B, PW=W-L-R;
    function x(v){ return L+(lg(v)-G0)/(G1-G0)*PW; }
    function y(v){ return T+(1-v/100)*PH; }
    var svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,'aria-hidden':'true'},box);
    [0,50,100].forEach(function(v){ sv('line',{'class':'gr',x1:L,x2:L+PW,y1:y(v),y2:y(v)},svg); });
    sv('line',{'class':'gr dt',x1:L,x2:L+PW,y1:y(90),y2:y(90)},svg);
    [[0,'0'],[50,'50'],[90,'90%']].forEach(function(q){ sv('text',{'class':'ax',x:L-6,y:y(q[0])+4,'text-anchor':'end'},svg,q[1]); });
    [[0.3,'σ 0.3','start'],[0.7,'0.7','middle'],[0.9,'0.9','middle'],[0.98,'0.98','end']].filter(function(q){ return PW>=170 || q[0]!==0.7; }).forEach(function(q){
      sv('line',{'class':'tk0',x1:x(q[0]),x2:x(q[0]),y1:y(0),y2:y(0)+4},svg);
      sv('text',{'class':'ax',x:x(q[0]),y:H-5,'text-anchor':q[2]},svg,q[1]);
    });
    var id='mxclip'+o.e, clip=sv('rect',{x:0,y:0,width:W,height:H},sv('clipPath',{id:id},svg));
    var g=sv('g',{'clip-path':'url(#'+id+')'},svg);
    p='';
    for(k=0;k<M.sig.length;k++) if(M.sig[k]>=X0 && M.sig[k]<=X1) p+=(p?'L':'M')+x(M.sig[k]).toFixed(1)+' '+y(d.read[k]).toFixed(1);
    sv('path',{'class':'ln rd',d:p},g);
    p='M'+x(X0).toFixed(1)+' '+y(lerpAt(CS,d.corr,X0)).toFixed(1);
    for(k=0;k<CS.length;k++) if(CS[k]>X0 && CS[k]<X1) p+='L'+x(CS[k]).toFixed(1)+' '+y(d.corr[k]).toFixed(1);
    p+='L'+x(X1).toFixed(1)+' '+y(lerpAt(CS,d.corr,X1)).toFixed(1);
    sv('path',{'class':'ln co',d:p},g);
    var mk=sv('g',{'class':'mk'},svg), xs=x(d.s90).toFixed(1);
    sv('line',{'class':'at',x1:xs,x2:xs,y1:y(0),y2:y(100)},mk);
    sv('circle',{cx:xs,cy:y(90),r:3,fill:'#fff',stroke:'#1b1e24','stroke-width':1.5},mk);
    sv('circle',{cx:xs,cy:y(d.c90),r:5,fill:'#1d5fd8',stroke:'#fff','stroke-width':2},mk);
    var hov=sv('g',{'class':'hov'},svg);
    var line=sv('line',{'class':'cur',y1:T,y2:T+PH},hov);
    var hit=sv('rect',{x:0,y:0,width:W,height:H,fill:'transparent'},svg);
    function at(ev){
      var r=svg.getBoundingClientRect(); if(!r.width) return;
      hover=true; sync();
      var gg=G0+clamp(((ev.clientX-r.left)*W/r.width-L)/PW,0,1)*(G1-G0);
      set(1/(1+Math.exp(-gg)));
    }
    function leave(){ if(hover){ hover=false; sync(); } }
    hit.addEventListener('pointermove',at);
    hit.addEventListener('pointerdown',at);
    hit.addEventListener('pointerleave',leave);
    hit.addEventListener('pointercancel',leave);
    o.ch={x:x,y:y,W:W,clip:clip,mk:mk,hov:hov,line:line};
    cursor(o);
  }
  function reveal(o,i){
    var h=o.ch; if(!h) return;
    h.clip.setAttribute('width','0'); h.mk.style.opacity='0';
    if(o.num){ o.num._v=0; o.num.textContent='0'; }
    setTimeout(function(){
      tween(0,h.W,1500,function(v){ h.clip.setAttribute('width',v.toFixed(1)); },function(){
        h.mk.style.transition='opacity .5s'; h.mk.style.opacity='1';
        num(o.num,Math.round(o.d.c90),0,900);
      });
    },200+i*180);
  }
  function read(o){
    var q=1-cur, b=1, bd=1e18, j, dx, dy;
    o.px=q*o.d.m[2]+cur*o.tx; o.py=q*o.d.m[3]+cur*o.ty;
    for(j=0;j<3;j++){ dx=o.px-q*o.d.m[2*j]; dy=o.py-q*o.d.m[2*j+1]; if(dx*dx+dy*dy<bd){ bd=dx*dx+dy*dy; b=j; } }
    o.hit=b;
  }
  function draw(o){
    var c=o.ctx; if(!c) return;
    var w=o.cv.clientWidth||200, dpr=Math.min(2,window.devicePixelRatio||1);
    if(w!==o.w || dpr!==o.dpr){ o.w=w; o.dpr=dpr; o.cv.width=Math.round(w*dpr); o.cv.height=Math.round(w*dpr); }
    var s=cur, q=1-s, R=1.5*q*o.mm+3*s, k=w/2/R, r=clamp(w/88,1.7,2.6), x, y, j, p, a;
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,w,w);
    for(p=0;p<NPT;p++) for(j=0;j<3;j++){
      a=(j*NPT+p)*2;
      x=w/2+(q*o.d.m[2*j]+s*xi[a])*k; y=w/2-(q*o.d.m[2*j+1]+s*xi[a+1])*k;
      if(x<r || x>w-r || y<r || y>w-r) continue;
      c.fillStyle='rgba('+COL[j]+',.42)';
      c.beginPath(); c.arc(x,y,r,0,6.2832); c.fill();
    }
    /* the followed canvas: a line to the value the reader picks */
    x=w/2+o.px*k; y=w/2-o.py*k;
    c.beginPath(); c.moveTo(x,y); c.lineTo(w/2+q*o.d.m[2*o.hit]*k, w/2-q*o.d.m[2*o.hit+1]*k);
    c.lineWidth=1.25; c.strokeStyle='#1b1e24'; c.stroke();
    for(j=0;j<3;j++){
      var mx=w/2+q*o.d.m[2*j]*k, my=w/2-q*o.d.m[2*j+1]*k;
      c.beginPath(); c.arc(mx,my,r*2,0,6.2832);
      c.fillStyle='#ffffff'; c.fill();
      c.lineWidth=1.5; c.strokeStyle='rgb('+COL[j]+')'; c.stroke();
    }
    c.beginPath(); c.arc(x,y,r*1.5,0,6.2832);
    c.fillStyle='#1b1e24'; c.fill();
    c.lineWidth=1.5; c.strokeStyle='#ffffff'; c.stroke();
  }
  function set(s){
    cur=clamp(s,0,SMAX);
    panels.forEach(function(o){
      read(o);
      draw(o);
      cursor(o);
      if(o.rd){ o.rd.textContent=String(72+o.hit); o.rdw.classList.toggle('bad',o.hit!==1); }
    });
    mini();
    if(nz) nz.style.opacity=cur.toFixed(3);
    out.textContent='σ = '+cur.toFixed(2);
    range.value=String(cur);
  }
  /* autoplay: noise rises to the level where the latents disagree, waits there, goes to the top, then returns */
  var U1=4.4, H1=2.4, U2=1.8, H2=1.3, DN=1.3, H0=0.8, CYC=U1+H1+U2+H2+DN+H0;
  var ph=0, last=null, playing=false, userPaused=RM, vis=false, hover=false;
  function sAt(p){
    var u;
    if(p<U1){ u=p/U1; return SMID*(1-(1-u)*(1-u)); }
    p-=U1; if(p<H1) return SMID;
    p-=H1; if(p<U2){ u=p/U2; return SMID+(SMAX-SMID)*u*u*(3-2*u); }
    p-=U2; if(p<H2) return SMAX;
    p-=H2; if(p<DN){ u=p/DN; return SMAX*(1-u*u*(3-2*u)); }
    return 0;
  }
  function tick(now){
    if(!playing) return;
    if(last!==null) ph=(ph+Math.min(0.1,(now-last)/1000))%CYC;
    last=now;
    set(sAt(ph));
    requestAnimationFrame(tick);
  }
  function sync(){
    var want=vis && !userPaused && !hover;
    if(want && !playing){
      playing=true; last=null;
      ph=cur<=SMID ? U1*(1-Math.sqrt(1-cur/SMID)) : U1+H1+U2*(cur-SMID)/(SMAX-SMID);
      requestAnimationFrame(tick);
    }
    else if(!want && playing) playing=false;
    if(pp) pp.setAttribute('aria-pressed',String(!userPaused));
  }
  if(pp){ pp.setAttribute('type','button'); pp.addEventListener('click',function(){ userPaused=!userPaused; if(!HAS_IO) vis=true; sync(); }); }
  range.addEventListener('input',function(){ userPaused=true; sync(); set(+range.value); });
  panels.forEach(function(o){
    if(o.num) o.num.textContent=String(Math.round(o.d.c90));
    if(o.box) fit(o.box,240,function(W){ chart(o,W); });
  });
  set(RM?SMID:0);
  sync();
  var grid=$('.crv',root);
  if(grid) once(grid,function(){ panels.forEach(reveal); },0.45);
  if(HAS_IO) new IntersectionObserver(function(es){ vis=es[0].isIntersecting; sync(); },{threshold:0.25}).observe(root);
  function redraw(){ panels.forEach(draw); }
  if('ResizeObserver' in window) new ResizeObserver(redraw).observe(root); else window.addEventListener('resize',redraw);
})();

/* bar figures */
function barfig(root,dur){
  if(!root) return;
  var rows=$$('.brow',root).map(function(r){
    var o={r:r,v:r.getAttribute('data-v').split(',').map(Number),bar:$('.bt i',r),val:$('.bv',r)};
    o.val._v=o.v[0];
    return o;
  });
  stepper(root,{n:rows[0].v.length,dur:dur,onStep:function(k,instant){
    var mx=Math.max.apply(null,rows.map(function(o){ return o.v[k]; }));
    rows.forEach(function(o){
      o.bar.style.width=o.v[k]+'%';
      num(o.val,o.v[k],1,instant?0:800);
      o.r.classList.toggle('best',o.v[k]===mx);
    });
  }});
}
barfig($('#gen'),3400);

/* generation order on the word "playtime" */
(function(){
  var root=$('#ord'), gR=$('#gridR'), gC=$('#gridC'); if(!root||!gR||!gC) return;
  var WORD='playtime', out=$('#ordo');
  function build(grid,order){
    var cells=[];
    for(var r=0;r<2;r++) for(var c=0;c<8;c++){
      var d=document.createElement('div'), idx=order(r,c);
      d.className='cell'+(r?' lo':'');
      var em=document.createElement('em'); em.textContent=String(idx+1);
      var gl=document.createElement('b'); gl.textContent=WORD.charAt(c);
      d.appendChild(em); d.appendChild(gl);
      grid.appendChild(d);
      cells.push({el:d,idx:idx});
    }
    return cells;
  }
  var cells=build(gR,function(r,c){ return r*8+c; }).concat(build(gC,function(r,c){ return c*2+r; }));
  stepper(root,{n:17,start:16,dur:function(k){ return k===0?700:k===8?2400:k===16?3200:260; },onStep:function(k){
    cells.forEach(function(o){
      o.el.classList.toggle('on',o.idx<k);
      o.el.classList.toggle('new',o.idx===k-1 && k<16);
    });
    if(out) out.textContent=k+' of 16 tokens';
  }});
})();

/* hero: real sampling trajectories of the trained shift 1 model for 16 + 33, four seeds.
   One sprite per seed holds the 25 decoded sampler states (5 x 5, 512 x 198 each): pure noise, then one state per Euler step. */
(function(){
  var A=$('#cvA'); if(!A||!A.getContext) return;
  var ca=A.getContext('2d'); if(!ca) return;
  var W=A.width, H=A.height, FW=512, FH=198, NS=24;
  var card=$('#demo .dcard'), vA=$('#vA');
  var READ=['63','61','55','62'], im=[], ok=[], k=0;
  function put(s,f,al){ ca.globalAlpha=al; ca.drawImage(im[s],(f%5)*FW,Math.floor(f/5)*FH,FW,FH,0,0,W,H); }
  function show(s,p){
    var f=Math.min(NS,Math.floor(p)), r=p-f;
    put(s,f,1); if(r>0.01&&f<NS) put(s,f+1,r);
    ca.globalAlpha=1;
  }
  var lastL='';
  function label(done,step){
    if(!vA) return;
    var t=done?'Reads '+READ[k]+': wrong':'step '+(step<10?'0':'')+step+' / '+NS;
    if(t===lastL) return;
    lastL=t; vA.textContent=t; vA.classList.toggle('st',!done);
    if(card) card.classList.toggle('done',done);
  }
  function rest(){ if(!ok[k]) return; show(k,NS); label(true,NS); }
  function nxt(){ var n=(k+1)%READ.length; return ok[n]?n:(ok[0]?0:k); }
  function load(i){
    var g=new Image(); im[i]=g;
    g.onload=function(){ ok[i]=true; if(i===0){ if(!running) rest(); for(var q=1;q<READ.length;q++) load(q); if(vis) start(); } };
    g.src='img/hero_s'+i+'.webp';
  }

  var T=6.5, t0=null, vis=false, running=false;
  function tick(now){
    if(!vis){ running=false; return; }
    if(t0===null) t0=now-4600;
    var t=(now-t0)/1000;
    if(t>=T){ t0=now; t=0; k=nxt(); }
    if(t<0.5){ show(k,0); label(false,0); }
    else if(t<3.9){ var p=(t-0.5)/3.4*NS; show(k,p); label(false,Math.min(NS,Math.floor(p)+1)); }
    else if(t<6.15){ show(k,NS); label(true,NS); }
    else { var n=nxt(); show(k,NS); if(n!==k) put(n,0,Math.min(1,(t-6.15)/0.35)); ca.globalAlpha=1; label(false,0); }
    requestAnimationFrame(tick);
  }
  function start(){ if(running||RM||!ok[0]) return; running=true; t0=null; requestAnimationFrame(tick); }
  load(0);
  if(RM) return;
  if(HAS_IO){
    new IntersectionObserver(function(es){ vis=es[0].isIntersecting; if(vis) start(); },{threshold:0.15}).observe($('#demo'));
  } else { vis=true; start(); }
})();

/* abstract: opens in place */
(function(){
  var b=$('#absb'), w=$('#abs'); if(!b||!w) return;
  b.addEventListener('click',function(){
    var o=b.getAttribute('aria-expanded')!=='true';
    b.setAttribute('aria-expanded',String(o));
    w.classList.toggle('open',o);
  });
})();

/* multiplication: three held-out questions, model outputs of the direct and the scratchpad run */
(function(){
  var root=$('#mul'); if(!root) return;
  var D=['1388','854','6382'], C=['1328','874','6402'], k=0, timer=null;
  var sets=$$('.mim',root).map(function(m){ return $$('img',m); });
  var vd=$('#mvd'), vs=$('#mvs');
  function show(n){
    k=n;
    sets.forEach(function(s){ s.forEach(function(im,i){ im.classList.toggle('on',i===n); }); });
    if(vd) vd.textContent=D[n];
    if(vs) vs.textContent=C[n];
  }
  if(RM || !HAS_IO) return;
  new IntersectionObserver(function(es){
    clearInterval(timer);
    if(es[0].isIntersecting) timer=setInterval(function(){ show((k+1)%D.length); },3400);
  },{threshold:0.3}).observe(root);
})();

/* citation */
(function(){
  var btn=$('#copy'), src=$('#bibtex'); if(!btn||!src) return;
  function ok(){ btn.textContent='Copied'; setTimeout(function(){ btn.textContent='Copy'; },1600); }
  function fallback(){
    try{
      var r=document.createRange(); r.selectNodeContents(src);
      var s=window.getSelection(); s.removeAllRanges(); s.addRange(r);
      if(document.execCommand('copy')) ok();
    }catch(e){}
  }
  btn.addEventListener('click',function(){
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(src.textContent).then(ok,fallback);
    else fallback();
  });
})();
/* text continuation samples: each canvas is written in the order its model generates */
(function(){
  var root=$('#tw'); if(!root || RM || !HAS_IO) return;
  var N=16, TOK=N*N, WRITE=7000, HOLD=2600, items=[], t0=0, raf=0, on=false;
  $$('.story',root).forEach(function(st){
    var img=$('img',st), box=$('.tw',st), cv=document.createElement('canvas');
    cv.width=cv.height=608; cv.setAttribute('aria-hidden','true'); box.appendChild(cv);
    items.push({img:img, cv:cv, c:cv.getContext('2d'), o:st.dataset.o});
  });
  function cell(o,k){ if(o==='raster') return [k%N, (k/N)|0]; var line=(k/(2*N))|0, r=k%(2*N); return [(r/2)|0, line*2+(r%2)]; }
  function frame(it,u){
    var c=it.c, W=it.cv.width, s=W/N, img=it.img, k, n, q;
    if(!img.complete || !img.naturalWidth) return;
    c.globalAlpha=1; c.drawImage(img,0,0,W,W);
    if(it.o==='all'){
      if(u<1){
        c.globalAlpha=1-u;
        for(k=0;k<TOK;k++){ c.fillStyle=(((k/N)|0)%2)?'#dde7f3':'#e9f0f8'; c.fillRect((k%N)*s,((k/N)|0)*s,s+0.5,s+0.5); }
        c.strokeStyle='rgba(120,150,190,.28)'; c.lineWidth=1;
        for(k=0;k<TOK;k++) c.strokeRect((k%N)*s+0.5,((k/N)|0)*s+0.5,s,s);
        c.globalAlpha=1;
      }
      return;
    }
    n=Math.floor(u*TOK);
    for(k=n;k<TOK;k++){ q=cell(it.o,k); c.fillStyle=(q[1]%2)?'#dde7f3':'#e9f0f8'; c.fillRect(q[0]*s,q[1]*s,s+0.5,s+0.5); }
    c.strokeStyle='rgba(120,150,190,.28)'; c.lineWidth=1;
    for(k=n;k<TOK;k++){ q=cell(it.o,k); c.strokeRect(q[0]*s+0.5,q[1]*s+0.5,s,s); }
    if(n<TOK){ q=cell(it.o,n); c.strokeStyle='#222a30'; c.lineWidth=2.5; c.strokeRect(q[0]*s+1.5,q[1]*s+1.5,s-3,s-3); }
  }
  function tick(ts){
    if(!t0) t0=ts;
    var u=Math.min(1,((ts-t0)%(WRITE+HOLD))/WRITE);
    items.forEach(function(it){ frame(it,u); });
    raf=on?requestAnimationFrame(tick):0;
  }
  new IntersectionObserver(function(es){
    on=es[0].isIntersecting;
    if(on && !raf){ t0=0; raf=requestAnimationFrame(tick); }
  },{threshold:0.25}).observe(root);
})();
/* clips: play while on screen, a click pauses */
(function(){
  $$('.vbox').forEach(function(box){
    var v=$('video',box), btn=$('.vpp',box), bar=$('.vbar i',box), user=false, raf=0;
    if(!v) return;
    v.muted=true;
    if(RM || !HAS_IO){ v.controls=true; box.style.cursor='auto'; if(btn) btn.hidden=true; return; }
    function sync(){ box.classList.toggle('paused',v.paused); if(btn) btn.setAttribute('aria-pressed',String(!v.paused)); }
    function tick(){ if(bar && v.duration) bar.style.transform='scaleX('+(v.currentTime/v.duration)+')'; raf=v.paused?0:requestAnimationFrame(tick); }
    function play(){ var p=v.play(); if(p && p.catch) p.catch(function(){}); }
    v.addEventListener('play',function(){ sync(); if(!raf) raf=requestAnimationFrame(tick); });
    v.addEventListener('pause',sync);
    box.addEventListener('click',function(e){ if(e.target.closest && e.target.closest('.vbar')) return; if(v.paused){ user=false; play(); } else { user=true; v.pause(); } });
    var hit=$('.vbar',box), drag=false, was=false;
    function seek(e){ var r=hit.getBoundingClientRect(), x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)); if(v.duration){ v.currentTime=Math.min(v.duration-0.05,x*v.duration); bar.style.transform='scaleX('+x+')'; } }
    if(hit && bar){
      hit.addEventListener('pointerdown',function(e){ drag=true; was=!v.paused; v.pause(); box.classList.add('seek'); try{ hit.setPointerCapture(e.pointerId); }catch(_){} seek(e); e.preventDefault(); });
      hit.addEventListener('pointermove',function(e){ if(drag) seek(e); });
      function end(){ if(!drag) return; drag=false; box.classList.remove('seek'); if(was){ user=false; play(); } }
      hit.addEventListener('pointerup',end); hit.addEventListener('pointercancel',end);
    }
    new IntersectionObserver(function(es){ if(es[0].isIntersecting){ if(!user) play(); } else v.pause(); },{threshold:0.45}).observe(box);
  });
})();

/* the characters look at the pointer, and back at each other when it rests */
(function(){
  var ch=$$('.scene .msc').map(function(s){ return {s:s, pu:$$('.pu',s), x:0, y:0, tx:0, ty:0, hx:0, hy:0}; }), raf=0, rest=0;
  if(!ch.length) return;
  ch.forEach(function(c){
    var sc=c.s.closest('.scene'), end=sc.classList.contains('s-end');
    if(c.s.classList.contains('g')){ c.hx=end?0.5:-0.65; c.hy=-0.15; }
    else if(c.s.classList.contains('l')){ c.hx=end?-0.8:0.75; c.hy=0.05; }
    else { c.hx=0.2; c.hy=0.9; }
    c.x=c.tx=c.hx; c.y=c.ty=c.hy; put(c);
  });
  function put(c){ var t='translate('+(8.4*c.x).toFixed(2)+' '+(9*c.y).toFixed(2)+')'; c.pu.forEach(function(e){ e.setAttribute('transform',t); }); }
  function step(){
    var go=false;
    ch.forEach(function(c){ var dx=c.tx-c.x, dy=c.ty-c.y; if(Math.abs(dx)+Math.abs(dy)<0.01) return; c.x+=dx*0.14; c.y+=dy*0.14; put(c); go=true; });
    raf=go?requestAnimationFrame(step):0;
  }
  function wake(){ if(!raf) raf=requestAnimationFrame(step); }
  if(RM) return;
  window.addEventListener('pointermove',function(e){
    if(e.pointerType==='touch') return;
    var any=false;
    ch.forEach(function(c){
      var r=c.s.getBoundingClientRect(); if(r.bottom<0 || r.top>window.innerHeight) return;
      var dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height*0.42), n=Math.sqrt(dx*dx+dy*dy)||1, k=Math.min(1,n/90);
      c.tx=k*dx/n; c.ty=k*dy/n; any=true;
    });
    if(any) wake();
    clearTimeout(rest); rest=setTimeout(function(){ ch.forEach(function(c){ c.tx=c.hx; c.ty=c.hy; }); wake(); },2600);
  },{passive:true});
})();
})();
