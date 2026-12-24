/* Interactive scenes. Data and sample images are in s3_data.js. */
(function(){
'use strict';
var S3=window.S3; if(!S3 || !S3.on) return;
var T=window.THREE, D=window.S3_DATA, V=S3.V, cl=S3.cl, io=S3.io, sm=S3.sm, mix=S3.mix, C=S3.css, RM=S3.RM, box=S3.box, mesh=S3.mesh;
function pct(v,n){ return v.toFixed(n===undefined?1:n)+'%'; }
function cat(){ return [].concat.apply([],arguments); }
function off(m,k){ m.visible=k>0.004; m.scale.setScalar(Math.max(k,0.004)); }

/* ======================================================= Can a Diffusion Model Do Addition? */
(function(){
  var W=1.5, H=W*100/256, Q=[['16 + 33','64'],['88 + 67','129'],['24 + 32','29'],['66 + 98','156'],['51 + 31','75'],['50 + 76','134'],['27 + 60','71'],['72 + 78','183'],['61 + 28','88'],['95 + 59','139'],['53 + 36','72'],['78 + 62','143'],['11 + 84','92'],['89 + 70','126'],['67 + 11','71'],['93 + 34','149']];
  function sum(q){ var a=q.split(' + '); return String(+a[0]+ +a[1]); }
  var BIG=V(), BS=1.85;
  S3.base=S3.scene('s3-base',{autoplay:true,sh:5.6,beats:[
    {yaw:-16,pitch:5,pts:function(c){ return c.pa; }},{yaw:12,pitch:4,pts:function(c){ return c.pa; }},{yaw:0,pitch:4,pts:function(c){ return c.pb; }}],
  build:function(c){
    S3.floor(c.scene,-0.1); c.d=S3.disc(c.scene,6.4); c.me=c.person({s:0.6}); c.at=V(); c.cards=Q.map(function(q,j){
      var s=S3.sheet(W,H,j?640:1024,function(x,w){ S3.qa(x,w,q[0],sum(q[0])); }); c.add(s.g); s.q=q; s.v=0; s.t=0; s.hv=0; s.p=V();
      s.o=c.hit(s.hit,{name:'Show the right answer to '+q[0],on:function(){ c.take(); c.holdUntil=performance.now()+2400; s.t=s.t?0:1; c.last=s.t?s:null; },ok:function(){ return s.g.visible && (c.bi===2 || (j===0 && c.bi===1)); }}); return s; });
  },
  place:function(c){
    var p=c.portrait(), nx=p?3:4, n=p?12:16, ny=n/nx, dx=1.64, dy=0.74, y0=p?1.5:0.55, cx=p?0:0.62, R=9; c.n=n;
    c.cards.forEach(function(s,j){ var a=((j%nx)-(nx-1)/2)*dx/R; s.slot=V(cx+R*Math.sin(a),y0+(ny-1-Math.floor(j/nx))*dy,-1+R-R*Math.cos(a)); s.ry=-a; });
    c.home=p?V(0,0,1.1):V(-3.55,0,0.5); if(p) BIG.set(0,1.75,0); else BIG.set(1.05,1.3,0.1); c.from=p?V(-0.2,0,0.7):V(-1.5,0,0.5); c.pa=cat(box(BIG.x,BIG.y,BIG.z,W*BS,H*BS,0.2),box(c.from.x,0.52,c.from.z,1.3,1.1,0.4)); c.pb=cat(box(cx,y0+(ny-1)*dy/2,-0.6,nx*dx,ny*dy,0.4),box(c.home.x,0.5,c.home.z,1.2,1,0.5));
  },
  release:function(c){ c.cards.forEach(function(s){ s.t=0; }); c.last=null; },
  frame:function(c,dt){
    var p=c.pd>=1?1:io(cl(c.pd/0.7,0,1)), w=c.i>=1?c.u:0, x1=c.i>=1?1:cl((c.pd-0.72)*6,0,1), xs=c.i>=1?cl((c.u-0.62)/0.38,0,1):0, a=c.cards[0];
    a.draw([Math.round(p*80),Math.round(x1*10)].join(),function(x,W,H){
      S3.qa(x,W,Q[0][0],'');
      x.globalAlpha=sm(cl((p-0.18)/0.65,0,1));
      S3.cell(x,W,H,D.out,0);
      x.globalAlpha=1;
      if(x1>0) S3.cross(x,W,2,1,x1);
    });
    c.cards.forEach(function(s,j){
      var k=sm(cl(w*1.45-j/c.n*0.45,0,1)), h=c.fo(s,'hv',c.hot===s.o?1:0,12,dt), f=c.fo(s,'v',s.t,6.5,dt); s.g.visible=j<c.n && (j===0 || k>0.01); if(!s.g.visible) return;
      if(j){ var r=Math.round(cl(xs*2.6-1.6*j/c.n,0,1)*6); s.draw(String(r),function(x,W){ S3.qa(x,W,s.q[0],s.q[1],C.orange); if(r) S3.cross(x,W,s.q[1].length,1,r/6); }); }
      s.g.position.copy(BIG).lerp(s.slot,k); s.g.position.z+=Math.sin(Math.PI*k)*(j?0.9:0.5)+h*0.08+Math.sin(Math.PI*cl(f,0,1))*0.55-(j?0.12*(1-k):0); s.g.scale.setScalar((j?mix(0.35,1,k):mix(BS,1,k))*(1+0.03*h)); s.g.rotation.set(0,mix(-0.12,s.ry,k)+Math.PI*f,0);
    });
    c.me.g.position.copy(c.from).lerp(c.home,w); c.me.mood=c.last?'smile':c.pd<0.72?'flat':'sad'; c.at.copy(c.last?c.last.g.position:w>0.5?c.cards[5].g.position:BIG); c.me.gaze(c.at);
    c.d.position.set(mix(0,c.portrait()?0:-0.6,w),-0.1,0);
  }});
})();

/* ======================================================= Visual Text Reasoning: four tasks */
(function(){
  var DX=3.3, X=[0,DX,DX*2,DX*3+1], HS=[0.5,1.2,1.8,1.8], COL=[0xc3e3d9,0x8fc6b5,0xc5bce6,0xc5bce6], CW=2.12, SH=CW*250/640, TH=CW*330/640;
  var ADD=[['16 + 33','49'],['88 + 67','155'],['24 + 32','56'],['35 + 41','76']], MUL=[['83 × 16','1328'],['57 × 83','4731'],['45 × 26','1170']];
  function sheetQ(x,W,q,a,n){ var z=W/640; x.font='bold '+66*z+'px '+S3.MONO; x.textAlign='left'; x.textBaseline='alphabetic'; x.fillStyle=C.ink; x.fillText('Q: '+q+' = ?',44*z,104*z); x.fillText('A:',44*z,200*z); if(a){ x.fillStyle=C.teal; x.fillText(a.slice(0,n),44*z+3*66*0.602*z,200*z); } }
  function step(i){ return V(X[i],HS[i],0); }
  function show(i){ return function(c){ var p=step(i), h=i===2?TH:SH; return cat(box(p.x+0.42,p.y+h/2,-0.1,CW,h,0.1),box(p.x-1.22,p.y+0.38,0.5,0.8,0.8,0.3),box(p.x,p.y-0.2,0.6,2.9,0.3,0.8)); }; }
  function low(c){ return c.portrait()?[0,0,0,0.62]:null; }
  S3.tasks=S3.scene('s3-tasks',{autoplay:true,sh:7,arc:1.6,beats:[
    {yaw:-8,pitch:7,pts:function(c){ return cat(box(-7.35,0.75,0,2,1.3,0.2),box(-2.65,0.75,0,2,1.3,0.2)); }},{yaw:8,pitch:9,pts:show(0)},{yaw:15,pitch:7,pts:show(1)},{yaw:7,pitch:7,pts:show(2),pad:low},{yaw:13,pitch:5,pts:show(3),pad:low},
    {yaw:0,pitch:9,pts:function(c){ return box(X[3]/2,1.72,0,X[3]+DX+0.45,3.65,2.9); },pad:function(c){ return [0,0,(c.W<740?294:128)/c.H,42/c.H]; }}],
  build:function(c){
    S3.floor(c.scene,0); c.me=c.person({s:0.44}); c.at=V();
    c.steps=HS.map(function(h,i){ var b=S3.block(DX-0.03,h,2.9,i<2?0.05:0.18,S3.mint(COL[i])); b.position.set(X[i],0,0); c.add(b); return b; });
    c.q=[0,1,2,3].map(function(i){
      var h=i===2?TH:SH, s=S3.sheet(CW,h,1024), p=step(i), hg=s.hg=new T.Group(); hg.position.set(p.x+0.42,p.y+0.035,-0.15); hg.add(s.g); s.g.position.set(0,h/2,0); s.g.rotation.y=-0.06; c.add(hg); s.n=0; s.t=9; s.hv=0; s.y=p.y+h/2;
      s.o=c.hit(s.hit,{name:['Another addition','Another look of the answer','Another story','Another multiplication'][i],on:function(){
        c.take();
        var now=performance.now();
        if(c.bi===5){
          if(c.now!==i){
            c.now=i;
            c.fly(c.shot([8,15,7,13][i],7,show(i)(c)));
            c.capt(i+1);
          }
          c.returnAt=now+3600;
          c.holdUntil=c.returnAt+1250;
        }else c.holdUntil=now+2400;
        s.n++; s.t=RM?9:0;
      },ok:function(){ return c.bi===5 || c.bi===i+1; }}); return s; });
    var a=c.a=S3.sheet(CW,SH,1024), b=c.b=S3.sheet(CW,SH,1024); a.g.position.set(-7.25,0.75,0); b.g.position.set(-2.75,0.75,0); a.g.rotation.y=0.12; b.g.rotation.y=-0.12; c.add(a.g,b.g); c.wt=RM?9:-1;
    a.draw('q',function(x,W){ sheetQ(x,W,'16 + 33'); }); c.ar=[S3.arrow(0.62,S3.TEAL,0.034),S3.arrow(0.62,S3.TEAL,0.034)]; S3.pointTo(c.ar[0],V(-6.08,0.75,0),V(-5.62,0.75,0)); S3.pointTo(c.ar[1],V(-4.4,0.75,0),V(-3.94,0.75,0)); c.add(c.ar[0].g,c.ar[1].g);
    c.hit(b.hit,{name:'Write the answer again',on:function(){ c.wt=0; c.holdUntil=performance.now()+1800; },ok:function(){ return c.bi===0; }}); c.l=[c.lab('image in','q-t'),c.lab('image out','q-t')];
    var tasks=Array.from(document.querySelectorAll('#s3-tasks-fb > div'));
    c.nm=tasks.map(function(task){
      var n=task.querySelector('h3').textContent, l=c.lab(n,'q-nm'); l.ay=-100; l.t=n; return l;
    });
    c.modes=tasks.map(function(task){ return c.under(c.lab(task.querySelector('.task-modes').innerHTML,'task-modes')); });
    var rows=tasks.map(function(task,i){
      var note=task.querySelector('.task-modes strong');
      if(note) return '<tr><th>'+c.nm[i].t+'</th><td colspan="2">'+note.outerHTML+'</td></tr>';
      var values=task.querySelectorAll('.task-modes b');
      return '<tr><th>'+c.nm[i].t+'</th><td>'+values[0].outerHTML+'</td><td>'+values[1].outerHTML+'</td></tr>';
    });
    c.compactModes=c.under(c.lab('<table><thead><tr><th>Task</th><th>Reasoning</th><th>Rendering</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>','task-comparison'));
    c.divider=c.lab('','task-divider'); c.divider.ay=-100;
  },
  beat:function(c){
    if(c.bi===0) c.wt=RM?9:0;
    if(c.bi>0 && c.bi<5 && !RM) c.q[c.bi-1].t=-0.35;
  },
  release:function(c){ c.now=null; c.capt(null); },
  frame:function(c,dt){
    if(c.now!=null && performance.now()>=c.returnAt){
      c.now=null; c.fly(null); c.capt(null);
    }
    // Use the same clock for the camera and the writing. A tapped card can
    // still reveal its example while the viewer has paused the tour.
    var elapsed=c.clock||0, delta=Math.max(0,elapsed-(c.previousClock||0));
    c.previousClock=elapsed;
    var writing=performance.now()<c.holdUntil?dt:delta;
    if(c.fk===undefined) c.fk=0;
    if(c.wt>=0 && c.wt<2 && writing){ c.wt+=writing; c.moving=true; }
    var k=cl(c.wt/1.3,0,1); c.b.draw(String(Math.round(k*40)),function(x,W,H){ sheetQ(x,W,'16 + 33','49',2); if(k<1){ x.globalAlpha=1-io(k)*io(k); x.fillStyle='#fff'; x.fillRect(0,0,W,H); x.globalAlpha=0.5*Math.sqrt(1-k); x.imageSmoothingEnabled=true; x.drawImage(S3.speck(),0,0,40,16,0,0,W,H); x.globalAlpha=1; } });
    c.fo(c,'fk',c.now!=null?1:0,5,dt);
    c.q.forEach(function(s,i){
      if(s.t<3 && writing){ s.t+=writing; c.moving=true; } var h=c.fo(s,'hv',c.hot===s.o?1:0,12,dt), t=s.t, n, up=mix(i===c.i-1||c.i===5?1:0,i===c.i||c.i+1===5?1:0,c.u); if(c.now!=null) c.nl=c.now; up=mix(up,i===c.nl?1:0,c.fk||0); s.g.position.z=h*0.1; s.hg.rotation.x=-(1-up)*Math.PI/2; s.hg.visible=up>0.004;
      if(i===0 || i===3){ var L=i?MUL:ADD, q=L[s.n%L.length]; n=t<0.35?0:Math.min(q[1].length,1+Math.floor((t-0.35)/0.11)); s.draw(s.n+'|'+n,function(x,W){ sheetQ(x,W,q[0],q[1],n); }); }
      else if(i===1){ n=Math.round(cl((t-0.3)/0.4,0,1)*8); s.draw(s.n+'|'+n,function(x,W){ var a=D.sty, z=W/640; sheetQ(x,W,'16 + 33'); x.globalAlpha=n/8; x.drawImage(a.img,0,(s.n%a.n)*a.h,a.w,a.h,118*z,116*z,522*z,130*z); x.globalAlpha=1; }); }
      else { var P=D.tales[s.n%D.tales.length], tot=P[1][0].length+P[1][1].length; n=Math.round(cl((t-0.4)/1.1,0,1)*tot); s.draw(s.n+'|'+n,function(x,W){ var z=W/640, m=n; x.font='bold '+30.5*z+'px '+S3.MONO; x.textBaseline='alphabetic'; x.fillStyle=C.ink; P[0].forEach(function(l,j){ x.fillText(l,36*z,(52+41*j)*z); }); x.fillStyle=C.teal; P[1].forEach(function(l,j){ x.fillText(l.slice(0,Math.max(0,m)),36*z,(52+41*(5+j))*z); m-=l.length; }); }); }
    });
    /* Multiplication sits across a gap so the last two tasks have no implied order. */
    function spot(j){ return j<0?V(-5,0,0.15):V(X[j]-1.24,HS[j],0.45); }
    var a=Math.min(3,c.i-1), b=Math.min(3,c.i), A=spot(a), B=spot(b); c.me.g.position.copy(A).lerp(B,c.u); if(a!==b) c.me.g.position.y+=Math.sin(Math.PI*c.u)*0.45; if(c.i>=4){ c.me.g.position.z-=0.85*c.u; c.me.g.position.x-=0.06*c.u; } if(c.fk>0){ var fk=io(c.fk); c.me.g.position.lerp(spot(c.nl),fk); c.me.g.position.y+=Math.sin(Math.PI*fk)*0.5; } c.me.g.scale.setScalar(mix(c.i===0?1.35:1,1,c.u));
    c.me.mood='smile'; if(c.now!=null) c.at.copy(c.q[c.now].hg.position).setY(c.q[c.now].y); else if(c.bi===0) c.at.copy(c.wt<0.1?c.a.g.position:c.b.g.position); else c.at.copy(c.q[Math.min(3,c.bi-1)].hg.position).setY(c.q[Math.min(3,c.bi-1)].y); c.me.gaze(c.at);
    var gone=c.i===0?sm((c.u-0.4)/0.5):1; off(c.a.g,1-gone); off(c.b.g,1-gone); c.ar.forEach(function(r){ r.g.visible=gone<0.5; });
    var overview=c.bi===5 && c.now==null && c.u>0.88, compact=c.W<740;
    c.nm.forEach(function(label,i){
      label.html(compact?label.t.replace(' ','<br>'):label.t);
      label.set(V(X[i],HS[i]+TH+0.2,-0.1),overview);
      c.modes[i].set(V(X[i],-0.13,1.45),overview && !compact);
    });
    c.compactModes.set(V(X[3]/2,-0.13,1.45),overview && compact);
    var mid=(X[2]+X[3])/2, base=V(mid,0,1.45);
    c.divider.set(base,overview);
    if(overview){
      var height=(V(mid,3.28,1.45).project(c.cam).y-base.project(c.cam).y)*c.H/2;
      c.divider.e.style.height=Math.round(height)+'px';
    }
    c.l[0].set(V(-7.25,1.38,0),c.bi===0); c.l[1].set(V(-2.75,1.38,0),c.bi===0);
  }});
})();

/* ======================================================= Bonus 2: Visual scratchpads */
(function(){
  var W=2.75, H=W*154/256, Y=2.3, P=function(){ return cat(box(0,Y+0.05,0,2*W+0.35,H+0.5,0.3),box(0,0.6,1,1.1,1.2,0.4)); };
  S3.scene('s3-bonus',{sh:5.4,beats:[{yaw:-10,pitch:4,pts:P,p:0,w:0},{yaw:10,pitch:4,pts:P,p:1,w:0},{yaw:0,pitch:5,pts:function(){ return cat(P(),box(0,1.5,1,1,1,0.3)); },p:1,w:1}],
  build:function(c){
    S3.floor(c.scene,-0.1); S3.disc(c.scene,7); S3.plinth(c.scene,0.82,0.18,0,1); c.me=c.person({s:0.52,crown:true}); c.me.g.position.set(0,0.18,1); c.at=V();
    c.b=[['mula',-1,'Answer only','34.9%','#c04c08'],['mulb',1,'Steps first, in the same image','99.6%',C.teal]].map(function(q){ var s=S3.sheet(W,H,1024); s.g.position.set(q[1]*(W/2+0.12),Y,-0.2); s.g.rotation.y=-q[1]*0.13; s.q=q; c.add(s.g); s.l=c.lab(q[2],'q-st'); s.n=c.lab(q[3],'q-num'); s.n.e.style.color=q[4]; return s; });
  },
  frame:function(c,dt){
    var p=c.slide('p',c.mx('p'),dt), w=c.mx('w'), f=p*10, sh=cl((p-0.88)*9,0,1), k=sm(cl(w*1.4-0.3,0,1));
    c.b.forEach(function(s,j){ s.draw(String(Math.round(p*300)),function(x,W,H){
        S3.cell(x,W,H,D[s.q[0]],f); if(sh>0){ x.globalAlpha=sh; x.fillStyle='#fff'; x.fillRect(0,0,W,H); if(!j){ S3.line(x,W,'Q: 83 × 16 = ?',0,C.ink,0,69); S3.line(x,W,'A:',1,C.ink,0,69); S3.line(x,W,'1388',1,C.orange,3,69); S3.cross(x,W,4,1,sh,69); } else { S3.line(x,W,'Q: 83 × 16 = ?',0,C.ink,0,31); S3.line(x,W,'83 × 6 = 498',1,C.teal,0,31); S3.line(x,W,'83 × 10 = 830',2,C.teal,0,31); S3.line(x,W,'A:',3,C.ink,0,31); S3.line(x,W,'1328',3,C.teal,3,31); } x.globalAlpha=1; } });
      s.l.set(V(s.g.position.x,Y+H/2+0.2,-0.2),true); s.n.set(V(s.q[1]*(W/2+0.3),Y-H/2-0.36,0),w>0.6); });
    if(c.bi===1) c.text(c.$$('.gs3-h')[1],p>0.86?'1388 is wrong, 1328 is right':'Can it work step by step inside one image?');
    c.me.crown.visible=k>0.01; c.me.crown.position.y=c.me.H-0.01+(1-k)*3.2; c.me.crown.rotation.z=0.08+(1-k)*0.5; c.me.mood=k>0.8||p>0.95?'smile':'flat'; c.at.copy(c.b[1].g.position); if(w>0.5) c.at.set(0,1.6,9); c.me.gaze(c.at);
  }});
})();
})();
