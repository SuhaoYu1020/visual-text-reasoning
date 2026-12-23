/* s3_scenes.js -- the 3D scenes of the page, one per former clip (2026-12-22); the engine is s3.js, the text of the beats is in studio_skin.py,
   pictures and numbers come from s3_data.js (mk_s3_data.py).  Order as on the page: base, tasks, parts, find1, find2, find3, find4, bonus. */
(function(){
'use strict';
var S3=window.S3; if(!S3 || !S3.on) return;
var T=window.THREE, D=window.S3_DATA, V=S3.V, cl=S3.cl, io=S3.io, sm=S3.sm, mix=S3.mix, C=S3.css, RM=S3.RM, box=S3.box, mesh=S3.mesh;
function pct(v,n){ return v.toFixed(n===undefined?1:n)+'%'; }
function cat(){ return [].concat.apply([],arguments); }
function off(m,k){ m.visible=k>0.004; m.scale.setScalar(Math.max(k,0.004)); }

/* ======================================================= Can a Diffusion Model Do Addition? */
(function(){
  var W=1.5, H=W*100/256, Q=[['16 + 33','63'],['88 + 67','129'],['24 + 32','29'],['66 + 98','156'],['51 + 31','75'],['50 + 76','134'],['27 + 60','71'],['72 + 78','183'],['61 + 28','88'],['95 + 59','139'],['53 + 36','72'],['78 + 62','143'],['11 + 84','92'],['89 + 70','126'],['67 + 11','71'],['93 + 34','149']];
  function sum(q){ var a=q.split(' + '); return String(+a[0]+ +a[1]); }
  var BIG=V(), BS=1.85;
  S3.scene('s3-base',{sh:5.6,beats:[
    {yaw:-16,pitch:5,pts:function(c){ return c.pa; }},{yaw:12,pitch:4,pts:function(c){ return c.pa; }},{yaw:0,pitch:4,pts:function(c){ return c.pb; }}],
  build:function(c){
    S3.floor(c.scene,-0.1); c.d=S3.disc(c.scene,6.4); c.me=c.person({s:0.6}); c.at=V(); c.cards=Q.map(function(q,j){
      var s=S3.sheet(W,H,j?640:1024,function(x,w){ S3.qa(x,w,q[0],sum(q[0])); }); c.add(s.g); s.q=q; s.v=0; s.t=0; s.hv=0; s.p=V();
      s.o=c.hit(s.hit,{name:'Show the right answer to '+q[0],on:function(){ c.take(); s.t=s.t?0:1; c.last=s.t?s:null; },ok:function(){ return s.g.visible && (c.bi===2 || (j===0 && c.bi===1)); }}); return s; });
  },
  place:function(c){
    var p=c.portrait(), nx=p?3:4, n=p?12:16, ny=n/nx, dx=1.64, dy=0.74, y0=p?1.5:0.55, cx=p?0:0.62, R=9; c.n=n;
    c.cards.forEach(function(s,j){ var a=((j%nx)-(nx-1)/2)*dx/R; s.slot=V(cx+R*Math.sin(a),y0+(ny-1-Math.floor(j/nx))*dy,-1+R-R*Math.cos(a)); s.ry=-a; });
    c.home=p?V(0,0,1.1):V(-3.55,0,0.5); if(p) BIG.set(0,1.75,0); else BIG.set(1.05,1.3,0.1); c.from=p?V(-0.2,0,0.7):V(-1.5,0,0.5); c.pa=cat(box(BIG.x,BIG.y,BIG.z,W*BS,H*BS,0.2),box(c.from.x,0.52,c.from.z,1.3,1.1,0.4)); c.pb=cat(box(cx,y0+(ny-1)*dy/2,-0.6,nx*dx,ny*dy,0.4),box(c.home.x,0.5,c.home.z,1.2,1,0.5));
  },
  release:function(c){ c.cards.forEach(function(s){ s.t=0; }); c.last=null; },
  frame:function(c,dt){
    var p=c.pd>=1?1:io(cl(c.pd/0.7,0,1)), w=c.i>=1?c.u:0, x1=c.i>=1?1:cl((c.pd-0.72)*6,0,1), sharp=cl((p-0.86)*8,0,1), xs=c.i>=1?cl((c.u-0.62)/0.38,0,1):0, a=c.cards[0];
    a.draw([Math.round(p*200),Math.round(x1*10)].join(),function(x,W,H){ S3.cell(x,W,H,D.gen,p*11); if(sharp>0){ x.globalAlpha=sharp; x.fillStyle='#fff'; x.fillRect(0,0,W,H); S3.qa(x,W,Q[0][0],Q[0][1],C.orange); x.globalAlpha=1; } if(x1>0) S3.cross(x,W,2,1,x1); });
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
  var DX=3.3, HS=[0.5,1.2,1.9,2.6], COL=[0xc3e3d9,0x8fc6b5,0x3f9079,0x22685a], CW=2.12, SH=CW*250/640, TH=CW*330/640;
  var ADD=[['16 + 33','49'],['88 + 67','155'],['24 + 32','56'],['35 + 41','76']], MUL=[['83 × 16','1328'],['57 × 83','4731'],['45 × 26','1170']];
  function sheetQ(x,W,q,a,n){ var z=W/640; x.font='bold '+66*z+'px '+S3.MONO; x.textAlign='left'; x.textBaseline='alphabetic'; x.fillStyle=C.ink; x.fillText('Q: '+q+' = ?',44*z,104*z); x.fillText('A:',44*z,200*z); if(a){ x.fillStyle=C.teal; x.fillText(a.slice(0,n),44*z+3*66*0.602*z,200*z); } }
  function step(i){ return V(i*DX,HS[i],0); }
  function show(i){ return function(c){ var p=step(i), h=i===3?TH:SH; return cat(box(p.x+0.42,p.y+h/2,-0.1,CW,h,0.1),box(p.x-1.22,p.y+0.38,0.5,0.8,0.8,0.3),box(p.x,p.y-0.2,0.6,2.9,0.3,0.8)); }; }
  function low(c){ return c.portrait()?[0,0,0,0.62]:null; }                    /* on a tall stage the white text has to stay on the dark step */
  S3.scene('s3-tasks',{sh:7,enter:16,arc:1.6,beats:[
    {yaw:-8,pitch:7,pts:function(c){ return cat(box(-7.35,0.75,0,2,1.3,0.2),box(-2.65,0.75,0,2,1.3,0.2)); }},{yaw:8,pitch:9,pts:show(0)},{yaw:15,pitch:7,pts:show(1)},{yaw:7,pitch:7,pts:show(2),pad:low},{yaw:13,pitch:5,pts:show(3),pad:low},
    {yaw:-17,pitch:11,pts:function(c){ return cat(box(-0.15,0.5,0.4,2.9,1,1.6),box(3*DX,HS[3]+TH/2,0,2.8,TH+0.5,1),box(3*DX,0.2,1.2,2.6,0.2,0.2)); }}],
  build:function(c){
    S3.floor(c.scene,0); c.me=c.person({s:0.44}); c.at=V();
    c.steps=HS.map(function(h,i){ var b=S3.block(DX-0.03,h,2.9,0.05,S3.mint(COL[i])); b.position.set(i*DX,0,0); c.add(b); return b; });
    c.q=[0,1,2,3].map(function(i){
      var h=i===3?TH:SH, s=S3.sheet(CW,h,1024), p=step(i), hg=s.hg=new T.Group(); hg.position.set(p.x+0.42,p.y+0.035,-0.15); hg.add(s.g); s.g.position.set(0,h/2,0); s.g.rotation.y=-0.06; c.add(hg); s.n=0; s.t=9; s.hv=0; s.y=p.y+h/2;
      s.o=c.hit(s.hit,{name:['Another addition','Another look of the answer','Another multiplication','Another story'][i],on:function(){ c.take(); if(c.bi===5 && c.now!==i){ c.now=i; c.fly(c.shot([8,15,7,13][i],7,show(i)(c))); c.capt(i+1); } s.n++; s.t=RM?9:0; },ok:function(){ return c.bi===5 || c.bi===i+1; }}); return s; });
    var a=c.a=S3.sheet(CW,SH,1024), b=c.b=S3.sheet(CW,SH,1024); a.g.position.set(-7.25,0.75,0); b.g.position.set(-2.75,0.75,0); a.g.rotation.y=0.12; b.g.rotation.y=-0.12; c.add(a.g,b.g); c.wt=RM?9:-1;
    a.draw('q',function(x,W){ sheetQ(x,W,'16 + 33'); }); c.ar=[S3.arrow(0.62,S3.TEAL,0.034),S3.arrow(0.62,S3.TEAL,0.034)]; S3.pointTo(c.ar[0],V(-6.08,0.75,0),V(-5.62,0.75,0)); S3.pointTo(c.ar[1],V(-4.4,0.75,0),V(-3.94,0.75,0)); c.add(c.ar[0].g,c.ar[1].g);
    c.hit(b.hit,{name:'Write the answer again',on:function(){ c.wt=0; },ok:function(){ return c.bi===0; }}); c.l=[c.lab('image in','q-t'),c.lab('image out','q-t')]; c.nm=['Addition','Stylized addition','Multiplication','Text continuation'].map(function(n){ var l=c.lab(n,'q-nm'); l.ay=-100; l.t=n; return l; });
  },
  beat:function(c){ if(c.bi>0 && c.bi<5 && !c.own && !RM && c.q[c.bi-1].t>2){ c.q[c.bi-1].t=-0.35; } },
  release:function(c){ c.now=null; c.capt(null); },
  frame:function(c,dt){
    if(c.fk===undefined) c.fk=0; if(c.wt<0 && c.enter<0.3) c.wt=0; if(c.wt>=0 && c.wt<2){ c.wt+=dt; c.moving=true; }
    var k=cl(c.wt/1.3,0,1); c.b.draw(String(Math.round(k*40)),function(x,W,H){ sheetQ(x,W,'16 + 33','49',2); if(k<1){ x.globalAlpha=1-io(k)*io(k); x.fillStyle='#fff'; x.fillRect(0,0,W,H); x.globalAlpha=0.5*Math.sqrt(1-k); x.imageSmoothingEnabled=true; x.drawImage(S3.speck(),0,0,40,16,0,0,W,H); x.globalAlpha=1; } });
    c.fo(c,'fk',c.now!=null?1:0,5,dt);
    c.q.forEach(function(s,i){
      if(s.t<3){ s.t+=dt; c.moving=true; } var h=c.fo(s,'hv',c.hot===s.o?1:0,12,dt), t=s.t, n, up=mix(i===c.i-1||c.i===5?1:0,i===c.i||c.i+1===5?1:0,c.u); if(c.now!=null) c.nl=c.now; up=mix(up,i===c.nl?1:0,c.fk||0); s.g.position.z=h*0.1; s.hg.rotation.x=-(1-up)*Math.PI/2; s.hg.visible=up>0.004;
      if(i===0 || i===2){ var L=i?MUL:ADD, q=L[s.n%L.length]; n=t<0.35?0:Math.min(q[1].length,1+Math.floor((t-0.35)/0.11)); s.draw(s.n+'|'+n,function(x,W){ sheetQ(x,W,q[0],q[1],n); }); }
      else if(i===1){ n=Math.round(cl((t-0.3)/0.4,0,1)*8); s.draw(s.n+'|'+n,function(x,W){ var a=D.sty, z=W/640; sheetQ(x,W,'16 + 33'); x.globalAlpha=n/8; x.drawImage(a.img,0,(s.n%a.n)*a.h,a.w,a.h,118*z,116*z,522*z,130*z); x.globalAlpha=1; }); }
      else { var P=D.tales[s.n%D.tales.length], tot=P[1][0].length+P[1][1].length; n=Math.round(cl((t-0.4)/1.1,0,1)*tot); s.draw(s.n+'|'+n,function(x,W){ var z=W/640, m=n; x.font='bold '+30.5*z+'px '+S3.MONO; x.textBaseline='alphabetic'; x.fillStyle=C.ink; P[0].forEach(function(l,j){ x.fillText(l,36*z,(52+41*j)*z); }); x.fillStyle=C.teal; P[1].forEach(function(l,j){ x.fillText(l.slice(0,Math.max(0,m)),36*z,(52+41*(5+j))*z); m-=l.length; }); }); }
    });
    /* the character walks from the two images up the stairs */
    function spot(j){ return j<0?V(-5,0,0.15):V(j*DX-1.24,HS[j],0.45); }
    var a=Math.min(3,c.i-1), b=Math.min(3,c.i), A=spot(a), B=spot(b); c.me.g.position.copy(A).lerp(B,c.u); if(a!==b) c.me.g.position.y+=Math.sin(Math.PI*c.u)*0.45; if(c.i>=4){ c.me.g.position.z-=0.85*c.u; c.me.g.position.x-=0.06*c.u; } if(c.fk>0){ var fk=io(c.fk); c.me.g.position.lerp(spot(c.nl),fk); if(c.nl<3) c.me.g.position.y+=Math.sin(Math.PI*fk)*0.5; } c.me.g.scale.setScalar(mix(c.i===0?1.35:1,1,c.u));
    c.me.mood='smile'; if(c.now!=null) c.at.copy(c.q[c.now].hg.position).setY(c.q[c.now].y); else if(c.bi===0) c.at.copy(c.wt<0.1?c.a.g.position:c.b.g.position); else c.at.copy(c.q[Math.min(3,c.bi-1)].hg.position).setY(c.q[Math.min(3,c.bi-1)].y); c.me.gaze(c.at);
    var gone=c.i>=4?c.u:0; off(c.a.g,1-gone); off(c.b.g,1-gone); c.ar.forEach(function(r){ r.g.visible=gone<0.5; }); c.q.forEach(function(s,i){ c.nm[i].html(c.portrait()?c.nm[i].t.replace(' ','<br>'):c.nm[i].t); c.nm[i].set(V(i*DX+0.42,s.y+(i===3?TH:SH)/2+0.13,-0.1),c.bi===5 && c.now==null); });
    c.l[0].set(V(-7.25,1.38,0),c.bi===0); c.l[1].set(V(-2.75,1.38,0),c.bi===0);
  }});
})();

/* ======================================================= In Principle, We Look at Three Parts */
(function(){
  var R=5.2, ZC=3.1, Y=1.02, ANG={img:-66,enc:-43,z:-23,n:-7,mod:16,out:42,loss:67}, ENC={VAE:0x5c7ec4,MAE:0xb26c46,SigLIP2:0x168c7a}, HOW={MMDiT:'All at once.','AR DiT':'One by one, denoised.',STARFlow:'One by one, in one pass.'}, OBJ={fm:'Undo the noise. But which noise levels?',nf:'Make the right image likely.'};
  function P(a,y,r){ a*=S3.DEG; r=r||R; return V(r*Math.sin(a),y||0,ZC-r*Math.cos(a)); }
  function around(k,w,h,d){ var p=P(ANG[k]); return box(p.x,h/2,p.z,w,h,d||0.6); }
  function label(w,h,px){ var t=S3.canvasTex(px,Math.round(px*h/w)), m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t.t,transparent:true})); m.renderOrder=3; m.say=function(s){ if(m.s===s) return; m.s=s; t.x.clearRect(0,0,t.W,t.H); t.x.fillStyle='#fff'; t.x.font='600 '+t.H*0.62+'px '+S3.SANS; t.x.textAlign='center'; t.x.textBaseline='middle'; t.x.fillText(s,t.W/2,t.H*0.52); t.t.needsUpdate=true; }; return m; }
  S3.scene('s3-parts',{sh:6.4,enter:14,beats:[
    {yaw:0,pitch:17,pts:function(c){ return c.all; }},
    {yaw:-30,pitch:12,pts:function(){ return cat(around('z',0.6,2.1),around('loss',1.7,1.7)); }},
    {yaw:26,pitch:10,pts:function(){ return cat(around('img',1.6,1.6),around('n',0.6,2.1)); }},
    {yaw:-10,pitch:8,pts:function(){ return cat(around('n',0.4,1.8),around('mod',1.5,2.5),around('out',1.5,1.4)); }},
    {yaw:0,pitch:20,pts:function(c){ return c.all; }}],
  build:function(c){
    S3.floor(c.scene,-0.1); var d=S3.disc(c.scene,10.5,0,0.6); c.enc='VAE'; c.obj='fm'; c.arch='MMDiT'; c.at=V(); c.k={o:0,r:0,a:0}; c.all=cat(around('img',1.6,1.5),around('loss',1.7,1.7),around('mod',1.2,2.3),box(0,0.3,3.1,1,0.7,0.4));
    function put(g,k,y){ g.position.copy(P(ANG[k],y||0)); g.rotation.y=-ANG[k]*S3.DEG*0.75; c.add(g); return g; }
    c.im=S3.sheet(1.7,1.7*100/256,640); c.im.draw('a',function(x,W){ S3.qa(x,W,'16 + 33','49'); }); put(c.im.g,'img',Y); c.pr=S3.sheet(1.55,1.55*100/256,640); c.pr.draw('a',function(x,W){ S3.qa(x,W,'16 + 33','49'); }); put(c.pr.g,'out',Y);
    c.eb=S3.block(1.25,2,1.1,0.16,S3.gloss(S3.SLATE,0.45,0.3)); put(c.eb,'enc'); c.el=label(1.15,0.36,460); c.el.position.set(0,1.02,0.556); c.eb.add(c.el);
    c.mb=S3.block(1.5,2.4,1.2,0.16,S3.gloss(S3.SLATE,0.45,0.3)); put(c.mb,'mod'); c.ml=label(1.35,0.36,540); c.ml.position.set(0,2.08,0.606); c.mb.add(c.ml);
    var cg=S3.slab(S3.rrect(0.3,0.3,0.04),0.3,0.03,6), SQ=[0.8,1.1,0.92,1.16,0.86]; c.sq=SQ; c.z=[]; c.nz=[]; c.tk=[]; c.gr=new T.CanvasTexture(S3.speck()); c.gr.colorSpace=T.SRGBColorSpace; c.gr.magFilter=T.NearestFilter;
    SQ.forEach(function(v,i){ var y=0.3+0.36*i, a=mesh(cg,S3.gloss(0xffffff,0.5,0.1),0,0,0,true), b=mesh(cg,S3.gloss(0xffffff,0.6,0.1),0,0,0,true), g=mesh(new T.PlaneGeometry(0.27,0.27),new T.MeshBasicMaterial({map:c.gr,transparent:true}),0,0,0.156), e=mesh(cg,S3.gloss(0xcdece5,0.45,0.2),0,0.34+0.33*i,0.6,true); put(a,'z',y); put(b,'n',y); b.add(g); b.n=g; e.scale.set(0.9,0.9,0.5); c.mb.add(e); c.z.push(a); c.nz.push(b); c.tk.push(e); });
    var LW=1.75, LH=0.98; c.lc=S3.sheet(LW,LH,640); put(c.lc.g,'loss',Y);
    [['img','enc',0.95,0.74],['enc','z',0.74,0.27],['z','n',0.27,0.27],['n','mod',0.27,0.86],['mod','out',0.86,0.9],['out','loss',0.88,0.98]].forEach(function(l){ var a=P(ANG[l[0]],Y,R+0.02), b=P(ANG[l[1]],Y,R+0.02), u=b.clone().sub(a).normalize(), r=S3.arrow(1,S3.INK,0.024); S3.pointTo(r,a.addScaledVector(u,l[2]),b.addScaledVector(u,-l[3])); c.add(r.g); });
    c.me=c.person({s:0.38}); c.w={x:0,z:3.1}; c.nl=c.lab('+ noise','q-i'); c.tag=[c.lab('Objective','q-t'),c.lab('Representation','q-t'),c.lab('Architecture','q-t')]; c.t={o:9,r:9,a:9};
    c.seg('obj',function(v){ c.obj=v; c.t.o=0; }); c.seg('enc',function(v){ c.enc=v; c.t.r=0; }); c.seg('arch',function(v){ c.arch=v; c.t.a=0; });
    function look(b,fn){ return {on:function(){ if(c.bi===4){ c.take(); c.fly(c.shot(c.beats[b].yaw,c.beats[b].pitch,c.beats[b].pts(c))); c.capt(b); } else if(c.bi===b) fn(); },ok:function(){ return c.bi===4 || c.bi===b; }}; }
    function next(name,L,k,t){ return function(){ var v=L[(L.indexOf(c[k])+1)%L.length]; c.take(); c[k]=v; c.pick(name,v); c.t[t]=0; }; }
    var a=look(2,next('enc',Object.keys(ENC),'enc','r')), b=look(3,next('arch',Object.keys(HOW),'arch','a')), e=look(1,next('obj',['fm','nf'],'obj','o')); a.name='Representation'; b.name='Architecture'; e.name='Objective'; c.hit(c.eb,a); c.hit(c.mb,b); c.hit(c.lc.hit,e); c.nz.forEach(function(m){ c.hit(m,{on:e.on,ok:e.ok}); });
    c.colE=new T.Color(S3.SLATE); c.colM=new T.Color(S3.SLATE); c.tmp=new T.Color();
  },
  beat:function(c){ if(!RM){ if(c.bi===3) c.t.a=0; if(c.bi===1) c.t.o=0; } },
  release:function(c){ c.capt(null); },
  frame:function(c,dt){
    var part=c.cap==null?c.bi:c.cap, r=function(k,on){ return c.fo(c.k,k,on?1:0,6,dt); }, ko=r('o',part===1), kr=r('r',part===2), ka=r('a',part===3), end=c.bi===4 && c.cap==null; ['o','r','a'].forEach(function(k){ if(c.t[k]<3){ c.t[k]+=dt; c.moving=true; } });
    /* colours: a part is dark until it is its turn */
    var ec=ENC[c.enc], rate=RM?1:1-Math.exp(-7*dt); c.tmp.setHex(kr>0.5?ec:S3.SLATE); if(Math.abs(c.tmp.r-c.colE.r)+Math.abs(c.tmp.g-c.colE.g)+Math.abs(c.tmp.b-c.colE.b)>0.004) c.moving=true; c.colE.lerp(c.tmp,rate); c.eb.material.color.copy(c.colE); c.el.say(kr>0.5?c.enc:'Encoder');
    c.tmp.setHex(ka>0.5?S3.TEAL:S3.SLATE); if(Math.abs(c.tmp.r-c.colM.r)+Math.abs(c.tmp.g-c.colM.g)>0.004) c.moving=true; c.colM.lerp(c.tmp,rate); c.mb.material.color.copy(c.colM); c.ml.say(ka>0.5?c.arch:'Model');
    if(!c.colZ) c.colZ=new T.Color(ec); c.tmp.setHex(ec); if(Math.abs(c.tmp.r-c.colZ.r)+Math.abs(c.tmp.b-c.colZ.b)>0.004) c.moving=true; c.colZ.lerp(c.tmp,rate);
    var nf=c.fo(c.s,'nf',c.obj==='nf'?1:0,7,dt), lv=mix(0.72,0.16,nf); c.z.forEach(function(m,i){ m.material.color.copy(c.colZ).multiplyScalar(c.sq[i]); c.nz[i].material.color.copy(c.z[i].material.color); c.nz[i].n.material.opacity=lv; });
    /* how the model writes: all tokens together, one after another in small steps, or one after another at once */
    var ta=c.t.a, on=ka>0.5; c.tk.forEach(function(m,i){ var j=4-i, v=!on?1:c.arch==='MMDiT'?cl(ta/1.3,0,1):c.arch==='AR DiT'?cl((ta-0.12-0.36*j)/0.34,0,1):cl((ta-0.12-0.17*j)/0.07,0,1); if(on && c.arch==='AR DiT') v=Math.floor(v*4)/4; m.material.color.setHex(0x0a5a4e).lerp(c.tmp.setHex(0xd8f2ec),io(v)); m.position.z=0.6+0.1*io(v); });
    /* the loss: the arrow turns onto its target, or the bell moves onto the image */
    var u=RM?1:io(cl((c.t.o-0.25)/0.9,0,1)), fm=c.obj==='fm'; c.lc.draw(c.obj+Math.round(u*60),function(x,W,H){ loss(x,W,H,fm,u); });
    c.nl.set(P((ANG.z+ANG.n)/2,c.portrait()?2.35:Y+0.26),part===1 || c.bi===0); c.tag[0].set(P(ANG.loss,Y+(c.portrait()?0.95:0.72)),end); c.tag[1].set(P(ANG.enc,2.24),end); c.tag[2].set(P(ANG.mod,2.66),end);
    var to=part===1?P(37,0,3.75):part===2?P(-57,0,3.8):part===3?P(38,0,3.8):V(0,0,3.1); c.fo(c.w,'x',to.x,5,dt); c.fo(c.w,'z',to.z,5,dt); c.me.g.position.set(c.w.x,0,c.w.z); c.me.g.scale.setScalar(mix(1.15,1,Math.max(ko,kr,ka)));
    c.me.mood=end?'smile':c.bi===0?'sad':'flat'; c.at.copy(part===1?c.lc.g.position:part===2?P(ANG.enc,1.2):part===3?P(ANG.mod,1.4):V(0,1.2,-1)); c.me.gaze(c.at);
    c.text('.gs3-l:nth-child(2) .gs3-s',OBJ[c.obj]); c.text('.gs3-l:nth-child(4) .gs3-s',HOW[c.arch]);
  }});
  function loss(x,W,H,fm,u){
    var z=W/330, I='italic '+(fm?52:42)*z+'px Georgia, "Times New Roman", serif', N=(fm?48:39)*z+'px Georgia, "Times New Roman", serif', b, X, i; function ar(a,L,col){ var X0=34*z, Y0=142*z, ex=X0+Math.cos(a)*L*z, ey=Y0-Math.sin(a)*L*z, h=15*z; x.strokeStyle=x.fillStyle=col; x.lineWidth=5.5*z; x.beginPath(); x.moveTo(X0,Y0); x.lineTo(ex-Math.cos(a)*h,ey+Math.sin(a)*h); x.stroke(); x.beginPath(); x.moveTo(ex,ey); [2.62,-2.62].forEach(function(t){ x.lineTo(ex+Math.cos(a+t)*h*1.25,ey-Math.sin(a+t)*h*1.25); }); x.fill(); }
    x.textBaseline='alphabetic'; x.textAlign='left'; x.fillStyle=C.mute; x.font='600 '+19*z+'px '+S3.SANS; x.fillText('loss',20*z,32*z);
    if(fm){ b=(52-44*(1-u))*S3.DEG; ar(52*S3.DEG,112,'#a4a8b4'); ar(b,112,C.teal); x.fillStyle=C.ink; x.beginPath(); x.arc(34*z,142*z,6.5*z,0,7); x.fill(); X=146*z; [['‖',N,C.ink],['v',I,C.teal],['−',N,C.ink],['v',I,'#8f94a3'],['‖',N,C.ink]].forEach(function(g){ x.font=g[1]; x.fillStyle=g[2]; x.fillText(g[0],X,112*z); var w=x.measureText(g[0]).width; if(g[2]===C.teal){ x.strokeStyle=C.teal; x.lineWidth=2.6*z; x.beginPath(); x.moveTo(X+w*0.24,78*z); x.lineTo(X+w*0.6,68*z); x.lineTo(X+w*0.96,78*z); x.stroke(); } X+=w+1.5*z; }); x.font=26*z+'px Georgia, serif'; x.fillStyle=C.ink; x.fillText('2',X,88*z); }
    else { var mu=48+52*u, sg=24-10*u, f=function(v){ return Math.exp(-Math.pow((v-mu)/sg,2)/2)*24/sg*46; }; x.beginPath(); x.moveTo(14*z,142*z); for(i=14;i<=150;i+=2) x.lineTo(i*z,(142-f(i))*z); x.lineTo(150*z,142*z); x.closePath(); x.fillStyle='rgba(6,122,105,.22)'; x.fill(); x.strokeStyle=C.teal; x.lineWidth=4*z; x.stroke(); x.strokeStyle=C.ink; x.lineWidth=2*z; x.beginPath(); x.moveTo(12*z,142*z); x.lineTo(152*z,142*z); x.stroke(); x.fillStyle=C.ink; x.beginPath(); x.arc(100*z,142*z,7*z,0,7); x.fill(); x.fillStyle=C.teal; x.beginPath(); x.arc(100*z,(142-f(100))*z,6*z,0,7); x.fill(); X=158*z; [['−log ',N,C.ink],['p',I,C.teal],['(',N,C.ink],['x',I,C.ink],[')',N,C.ink]].forEach(function(g){ x.font=g[1]; x.fillStyle=g[2]; x.fillText(g[0],X,112*z); X+=x.measureText(g[0]).width+0.5*z; }); }
  }
})();

/* ======================================================= Finding 1: Reasoning Is Learned Where Gradients Differ */
(function(){
  var W=2.05, H=W*100/256, BX=15, AX=2.9, TOP=2.1, SHIFT=[1,2,3,4,8,15], ACC=[2.1,14.3,49.8,74.9,99.8,99.9], N=90, L=1.95;
  function cosAt(s){ var a=D.sig, b=D.cos, i; if(s<=a[0]) return b[0]; for(i=1;i<a.length;i++) if(s<=a[i]) return mix(b[i-1],b[i],(s-a[i-1])/(a[i]-a[i-1])); return b[b.length-1]; }
  function dens(x,s){ var t=x/(s-(s-1)*x), z=Math.log(t/(1-t)); return Math.exp(-z*z/2)/(t*(1-t))*s/Math.pow(s-(s-1)*x,2)/2.5066; }     /* logit-normal noise levels after shift s */
  var PEAK=0; for(var q=1;q<400;q++) PEAK=Math.max(PEAK,dens(q/400,15));
  function gx(v){ return BX-AX+2*AX*v; }
  function acc(v){ var f=v*5, i=Math.min(4,Math.floor(f)); return mix(ACC[i],ACC[i+1],io(f-i)); }
  var pa=function(){ return cat(box(-2.05,0.92,0.4,2.2,0.95,0.2),box(2.05,0.92,0.4,2.2,0.95,0.2),box(0,1.1,0,1.4,2.2,0.4)); }, pb=function(c){ var p=c.portrait(); return cat(box(BX,1.1,0,2*AX+0.3,2.5,1),box(BX-AX-0.75,0.4,0.5,0.8,0.8,0.4),box(BX,0.1,1.1,2*AX,0.2,0.4),box(BX,p?5.3:3.62,OZ,p?2*AX:4*OX+0.1,p?4.9:1.5,0.2)); }, OW=1.62, OH=OW*100/256, OX=1.74, OY=0.76, OZ=-0.7;
  S3.scene('s3-find1',{sh:6,beats:[{yaw:-10,pitch:4,pts:pa,s:0.1},{yaw:10,pitch:6,pts:pa,s:1},{yaw:-14,pitch:12,pts:pb,s:1,h:0},{yaw:12,pitch:10,pts:pb,s:1,h:1}],
  build:function(c){
    S3.floor(c.scene,-0.1); S3.disc(c.scene,7.2); S3.disc(c.scene,7.6,BX,0); S3.plinth(c.scene,0.92,0.2,0,0); c.me=c.person({s:0.56}); c.me.g.position.set(0,0.2,0); c.o=V(0,0.2+0.86*0.56,-0.2);
    c.cards=[[-1,'ok','49',C.blue,S3.BLUE],[1,'lie','56',C.orange,S3.ORANGE]].map(function(k){ var s=S3.sheet(W,H,1024), m; s.g.position.set(k[0]*2.05,0.9,0.4); s.g.rotation.y=-k[0]*0.2; m=S3.rim(W,H,k[4]); s.g.add(m); s.k=k; c.add(s.g); return s; });
    c.ab=S3.arrow(L,S3.BLUE,0.05); c.ao=S3.arrow(L,S3.ORANGE,0.05); c.add(c.ab.g,c.ao.g); c.ll=[c.lab('right answer','b'),c.lab('wrong answer','o')];
    /* the angle between the arrows */
    c.wn=36; c.wg=new T.BufferGeometry(); c.wg.setAttribute('position',new T.BufferAttribute(new Float32Array((c.wn+2)*3),3)); var ix=[],i; for(i=0;i<c.wn;i++) ix.push(0,i+1,i+2); c.wg.setIndex(ix); c.wm=new T.MeshBasicMaterial({transparent:true,opacity:0.24,side:T.DoubleSide,depthWrite:false}); c.we=new T.Mesh(c.wg,c.wm); c.we.frustumCulled=false; c.add(c.we);
    /* the second place: noise levels from clean to noise, how similar the gradients are, and where the training steps go */
    var pts=D.sig.map(function(s,i){ return V(gx(s),0.06+TOP*D.cos[i],-0.45); }); pts.unshift(V(gx(0.02),pts[0].y,-0.45));
    var blue=S3.gloss(S3.BLUE,0.35,0.5), path=new T.CurvePath(); for(i=1;i<pts.length;i++) path.add(new T.LineCurve3(pts[i-1],pts[i])); c.add(mesh(new T.TubeGeometry(path,240,0.045,10),blue,0,0,0,true)); pts.slice(1).forEach(function(p){ var m=mesh(new T.SphereGeometry(0.085,20,14),blue,p.x,p.y,p.z,true); c.add(m); });
    var wall=new T.Shape(); wall.moveTo(pts[0].x,0); pts.forEach(function(p){ wall.lineTo(p.x,p.y); }); wall.lineTo(pts[pts.length-1].x,0); c.add(mesh(new T.ShapeGeometry(wall),new T.MeshBasicMaterial({color:S3.BLUE,transparent:true,opacity:0.1,side:T.DoubleSide,depthWrite:false}),0,0,-0.46));
    c.hg=new T.BufferGeometry(); c.hp=new Float32Array((N+1)*4*3); c.hg.setAttribute('position',new T.BufferAttribute(c.hp,3)); ix=[]; for(i=0;i<N;i++){ var a=4*i, e=a+4; ix.push(a,e,e+1,a,e+1,a+1, a+1,e+1,e+2,a+1,e+2,a+2, a+3,a+2,e+2,a+3,e+2,e+3); } c.hg.setIndex(ix); c.hill=mesh(c.hg,new T.MeshPhysicalMaterial({color:0x2a9a86,roughness:0.5,clearcoat:0.2,envMapIntensity:0.5,side:T.DoubleSide,flatShading:false}),0,0,0,true); c.hill.frustumCulled=false; c.add(c.hill);
    /* what the models wrote for eight test questions: real outputs, one row of D.out per shift and card */
    c.outs=D.outq.map(function(q,j){ var s=S3.sheet(OW,OH,768); s.g.visible=false; s.hit.castShadow=false; c.add(s.g); s.q=q; s.r=-1; s.t=1; s.to=null; return s; });
    c.m2=c.person({s:0.42}); c.m2.g.position.set(BX-AX-0.72,0,0.5); c.l2=[c.lab('gradient similarity','b'),c.lab('training steps','q-t'),c.lab('clean','q-i'),c.lab('noise','q-i')]; c.at=V(); c.a2=V(); c.hs=-1;
  },
  frame:function(c,dt){
    var s=c.slide('s',c.mx('s'),dt), th=Math.acos(cl(cosAt(s),-1,1)), same=th/S3.DEG<29, a=c.i<2, n=Math.round(s*100), sh=cl((0.24-s)*9,0,1);
    c.cards.forEach(function(k,j){ k.draw(String(n),function(x,W,H){ S3.cell(x,W,H,D[k.k[1]],s*25); if(sh>0){ x.globalAlpha=sh; x.fillStyle='#fff'; x.fillRect(0,0,W,H); S3.qa(x,W,'16 + 33',k.k[2],k.k[3]); x.globalAlpha=1; } }); c.ll[j].set(V(k.g.position.x,k.g.position.y+0.56,k.g.position.z),c.bi<2); });
    c.o.set(0,0.2+0.86*0.56,-0.22); [[c.ab,-1],[c.ao,1]].forEach(function(q){ q[0].g.position.copy(c.o); q[0].g.rotation.set(0,0,-q[1]*th/2); q[0].len(L); });
    var p=c.wg.attributes.position, i, r=1.02; p.setXYZ(0,c.o.x,c.o.y,c.o.z); for(i=0;i<=c.wn;i++){ var t=-th/2+th*i/c.wn; p.setXYZ(i+1,c.o.x+r*Math.sin(t),c.o.y+r*Math.cos(t),c.o.z); } p.needsUpdate=true; c.wm.color.setHex(same?S3.BLUE:S3.ORANGE);
    c.me.mood=same?'flat':'smile'; c.me.gaze(c.at.set(0,2.2,1.2));
    if(c.bi<2){ c.text(c.H1||(c.H1=c.$$('.gs3-h')[c.bi]),same?'similar directions':'different directions',same?C.blue:'#c04c08'); c.text(c.S1||(c.S1=c.$$('.gs3-s')[c.bi]),s<0.45?'Low noise: the answer is already visible.':s<0.75?'More noise: the answer disappears.':'High noise: the model has to work it out.'); }
    if(c.bi!==c._b){ c._b=c.bi; c.H1=c.S1=null; }
    /* the shift moves the training steps towards noise */
    var v=c.val.h===undefined?c.mx('h'):Math.round(c.val.h*5)/5, h=c.slideTo('h',v,dt,9), f=h*5, j=Math.min(4,Math.floor(f)), sf=Math.exp(mix(Math.log(SHIFT[j]),Math.log(SHIFT[j+1]),f-j)), pk=0, px=0;
    if(Math.abs(h-c.hs)>0.0004){ c.hs=h; for(i=0;i<=N;i++){ var x=0.003+0.994*i/N, d=0.02+dens(x,sf)/PEAK*TOP*0.97, o=i*12, X=gx(x); if(d>pk){ pk=d; px=X; } c.hp[o]=X; c.hp[o+1]=0; c.hp[o+2]=0.62; c.hp[o+3]=X; c.hp[o+4]=d; c.hp[o+5]=0.56; c.hp[o+6]=X; c.hp[o+7]=d; c.hp[o+8]=0.1; c.hp[o+9]=X; c.hp[o+10]=0; c.hp[o+11]=0.04; } c.pk=V(px,pk,0.35); c.hg.attributes.position.needsUpdate=true; c.hg.computeVertexNormals(); }
    var A=acc(h), B=c.bi>=2; c.l2[0].set(V(gx(0.24),TOP+0.32,-0.45),B); c.l2[1].set(V(Math.min(c.pk.x,gx(0.86)),c.pk.y+0.24,0.35),B); c.l2[2].set(V(gx(0.05),0,1.15),B); c.l2[3].set(V(gx(0.96),0,1.15),B);
    if(B) c.text(c.$$('.gs3-l')[c.bi].querySelector('.gs3-h'),pct(A,A<10?1:0)+' accuracy',A<60?'#c04c08':C.teal), c.text(c.$$('.gs3-l')[c.bi].querySelector('.gs3-s'),h<0.1?'Usual training is mostly at low noise.':h>0.9?'Shift it to high noise, and the model learns to add.':'Shift the training to higher noise.');
    /* a card turns over when the model at the new shift wrote something else */
    var row=Math.round(h*5), pt=c.portrait(), nx=pt?2:4, sc=pt?1.7:1; c.outs.forEach(function(k,j){
      k.g.visible=c.i>=2 || (c.i===1 && c.u>0.3); if(!k.g.visible) return; var x=j%nx, y=Math.floor(j/nx), ny=8/nx;
      if(k.r<0) k.r=row; else if(k.r!==row && k.t>=1){ if(RM || k.q.a[k.r]===k.q.a[row]) k.r=row; else { k.t=-0.1*(x+y); k.to=row; } }
      if(k.t<1){ k.t=Math.min(1,k.t+dt*1.7); c.moving=true; if(k.t>=0.5 && k.to!==null){ k.r=row; k.to=null; } }
      var f=sm(cl(k.t,0,1)), a=Math.PI*(f<0.5?f:f-1), r=k.r; k.g.position.set(BX+(x-(nx-1)/2)*OX*sc,(pt?3.42:3.24)+(ny-1-y)*OY*sc,OZ+Math.sin(Math.PI*f)*0.3); k.g.scale.setScalar(sc); k.g.rotation.set(a,0,0);
      k.draw(String(r),function(X,W,H){ S3.cell(X,W,H,D.out,r*8+j); if(!k.q.ok[r]) S3.cross(X,W,k.q.a[r].length,1,1); }); });
    c.m2.mood=A<30?'sad':A<90?'flat':'smile'; c.m2.gaze(c.a2.set(BX,3.4,1.5));
  }});
})();

/* ======================================================= Finding 2: A Good Latent */
(function(){
  var S=3.5, A=1.52, R=0.072, K='fpb', E=[['v','VAE'],['d','DINOv2-B'],['m','MAE'],['s','SigLIP2']], COL=[0x7a6ed0,S3.ORANGE,0x0a8c7a], CSS=['#5f52bd','#c04c08','#067a69'], DX=3.86, DZ=4.42, WORD=['Many fonts','Many poses','Both at once'];
  var tight=function(c){ return c.W/c.H<1.35; }, top=function(c){ return cat(tight(c)?box(1.1,0.3,2.3,0.7,0.6,0.4):box(2.42,0.3,1.25,0.8,0.6,0.4),box(0,0.1,0.1,S+0.3,0.4,S+0.1),box(0,0.95,-2.3,2.6,1.5,0.4)); }, grid=function(c){ return c.portrait()?box(-0.95,0.1,-0.1,3*DX+1.9,0.3,4*DZ+0.9):box(-0.7,0.1,-0.35,4*DX+1.4,0.3,3*DZ+0.9); };
  /* the place of latent j under variation q: latents side by side, on a tall stage one below the other */
  function slot(c,j,q){ return c.portrait()?V((q-1)*DX,0,(j-1.5)*DZ):V((j-1.5)*DX,0,(q-1)*DZ); }
  S3.scene('s3-find2',{sh:6.6,orb:[60,-34,34],beats:[{yaw:-10,pitch:40,pts:top,q:0},{yaw:6,pitch:44,pts:top,q:1},{yaw:-8,pitch:40,pts:top,q:2},{yaw:14,pitch:52,pts:function(c){ return cat(box(0,0.1,0,S+0.1,0.4,S+0.1),tight(c)?box(1.1,0.3,2.3,0.7,0.6,0.4):box(2.42,0.3,1.25,0.8,0.6,0.4)); },q:2},{yaw:0,pitch:70,pts:grid,q:2}],
  build:function(c){
    S3.floor(c.scene,0); var g=new T.SphereGeometry(R,18,12), white=new T.MeshPhysicalMaterial({color:0xf4f3ef,roughness:0.55,clearcoat:0.2,envMapIntensity:0.55}), green=S3.mint(0xb9ddd1), rim=(function(){ var o=S3.rrect(S,S,0.24); o.holes.push(new T.Path(S3.rrect(S-0.16,S-0.16,0.17).getPoints(14))); var e=S3.slab(o,0.26,0.03); e.rotateX(-Math.PI/2); e.translate(0,0.13,0); return e; })();
    /* twelve trays, the first is the VAE of the beats before; every marble is a real latent */
    var small=new T.SphereGeometry(R*1.12,12,9); c.tr=[]; [2,1,0].forEach(function(q){ E.forEach(function(e,j){
      var t={g:new T.Group(),e:e[0],name:e[1],j:j,q:q,k:-1,hv:0,sh:1}, m=j===3?green:white, b=S3.block(S-0.04,0.12,S-0.04,0.22,m), r=mesh(rim,m,0,0,0,true), n=D.cloud[e[0]+K[q]].n, i=0; r.receiveShadow=true; t.n=n[0]+n[1]+n[2]; t.b=new T.InstancedMesh(c.tr.length?small:g,new T.MeshPhysicalMaterial({roughness:0.24,clearcoat:0.6,clearcoatRoughness:0.2,envMapIntensity:0.75}),t.n); t.b.castShadow=true; t.b.frustumCulled=false; t.b.raycast=function(){}; n.forEach(function(w,a){ while(w--) t.b.setColorAt(i++,new T.Color(COL[a])); });
      var pad=new T.Mesh(new T.PlaneGeometry(DX-0.04,DZ-0.04),new T.MeshBasicMaterial({visible:false})); pad.rotation.x=-Math.PI/2; pad.position.set(0,0.02,0.3); t.g.add(b,r,t.b,pad); c.add(t.g); t.l=c.lab('','q-tray'); t.o=c.hit(t.g,{name:'Look at '+e[1]+', '+WORD[q].toLowerCase(),on:function(){ if(c.bi!==4) return; if(c.now===t){ c.now=null; c.fly(null); return; } c.now=t; var p=slot(c,j,q); c.fly(c.shot(-8,50,box(p.x,0.2,p.z,S,0.5,S))); },ok:function(){ return c.bi===4 && (c.now===null || c.now===t); }}); c.tr.push(t); }); });
    c.hd=E.map(function(e){ return c.lab(e[1],'q-hd'); }); c.rw=['Fonts','Poses','Both'].map(function(w){ return c.lab(w,'q-hd'); }); c.rowEnd=function(){ var p=c.portrait(); c.hd.forEach(function(l){ l.ax=p?-100:-50; }); c.rw.forEach(function(l){ l.ax=p?-50:-100; }); };
    c.lk=S3.sheet(2.5,1.25,1024); c.add(c.lk.g); c.pin=['72','73','74'].map(function(s,i){ var l=c.lab(s,'q-pin'); l.e.style.color=CSS[i]; return l; });
    c.d1=S3.arrow(0.4,S3.BLUE,0.026); c.d2=S3.arrow(0.4,S3.BLUE,0.026); c.sp=mesh(new T.SphereGeometry(1,40,26),new T.MeshPhysicalMaterial({color:S3.ORANGE,transparent:true,opacity:0.2,roughness:0.3,depthWrite:false}),0,0,0); c.rg=mesh(new T.TorusGeometry(1,0.018,10,72),new T.MeshBasicMaterial({color:S3.ORANGE}),0,0,0); c.rg.rotation.x=Math.PI/2; c.add(c.d1.g,c.d2.g,c.sp,c.rg); c.dl=c.lab('distance','b q-pl'); c.sl2=c.lab('spread','o q-pl');
    c.me=c.person({s:0.36}); c.at=V(); c.now=null; c.M=new T.Matrix4();
  },
  release:function(c){ c.now=null; },
  frame:function(c,dt){
    var q=c.mx('q'), i=Math.min(1,Math.floor(q)), f=io(q-i), w=c.i===3?c.u:c.i>3?1:0, M=c.M, pt=c.portrait(), all=w>0.8 && c.now===null;
    c.tr.forEach(function(t,j){
      var k=j?sm(cl(w*1.4-0.05*(t.j+2*(2-t.q)),0,1)):1, h=c.fo(t,'hv',c.hot===t.o && c.now===null?1:0,12,dt), p=slot(c,t.j,t.q), sh=c.fo(t,'sh',c.now!==null && c.now!==t?0:1,9,dt); t.g.visible=k>0.01 && sh>0.01; if(!t.g.visible){ t.l.on=false; return; }
      if(j) t.g.position.copy(p).multiplyScalar(mix(1.35,1,k)); else t.g.position.set(0,0,0).lerp(p,w); t.g.position.y=h*0.08+(1-k)*0.5; t.g.scale.setScalar(mix(0.6,1,k)*sh);
      var Q=j?t.q:q, a0=j?t.q:i, a1=j?t.q:i+1, ff=j?0:f; if(Math.abs(Q-t.k)>0.0005){ t.k=Q; var a=D.cloud[t.e+K[a0]], b=D.cloud[t.e+K[a1]]||a, n; for(n=0;n<t.n;n++){ var x=cl(mix(a.xy[2*n],b.xy[2*n],ff),-1.05,1.05), y=cl(mix(a.xy[2*n+1],b.xy[2*n+1],ff),-1.05,1.05); M.makeTranslation(x*A,0.12+R,-y*A); t.b.setMatrixAt(n,M); } t.b.instanceMatrix.needsUpdate=true; }
      t.ac=j?D.acc[t.e+K[t.q]]:mix(D.acc[t.e+K[a0]],D.acc[t.e+K[a1]],ff); t.rh=D.rho[t.e+K[t.q]]; t.rt=t.rh<0.095?t.rh.toFixed(3):t.rh.toFixed(2);
      t.l.html('<i style="color:'+(t.ac<20?'#c04c08':t.j===3?C.teal:C.ink)+'">'+Math.round(t.ac)+'%</i> <small>ρ '+t.rt+'</small>'); t.l.set(V(t.g.position.x,0.1,t.g.position.z+S/2+0.22),all);
    });
    c.rowEnd(); c.hd.forEach(function(l,j){ l.e.style.color=j===3?C.teal:C.ink; l.set(pt?V(-DX-S/2-0.16,0.1,(j-1.5)*DZ):V((j-1.5)*DX,0.1,-DZ-S/2-0.42),all); }); c.rw.forEach(function(l,k){ l.set(pt?V((k-1)*DX,0.1,-1.5*DZ-S/2-0.42):V(-1.5*DX-S/2-0.2,0.1,(k-1)*DZ),all); });
    /* the numbers at the centre of each answer */
    var t=c.now||c.tr[0], g=c.now, a=D.cloud[t.e+K[g?g.q:i]].m, b=D.cloud[t.e+K[g?g.q:i+1]].m, m=[0,1,2].map(function(j){ return V(t.g.position.x+mix(a[2*j],b[2*j],f)*A,0.42,t.g.position.z-mix(a[2*j+1],b[2*j+1],f)*A); }); c.pin.forEach(function(l,j){ l.set(m[j],(w<0.4 && !(c.bi===3 && j===2)) || c.now!==null); });
    var lk=1-(c.i===2?c.u:c.i>2?1:0); c.lk.g.position.set(0,0.78,-2.35); c.lk.g.rotation.x=-0.5; off(c.lk.g,io(lk)); if(lk>0) c.lk.draw(String(Math.round(q*20)),function(x,W,H){ S3.cell(x,W,H,D.looks,q); });
    /* rho: the distance of two answers over the spread of one */
    var r=c.i===2?cl(c.u*2-1,0,1):c.i===3?1-cl(c.u*2,0,1):0, p2=m[0], p3=m[1], sd=D.cloud.vb.sd*A*1.7, mid=p2.clone().add(p3).multiplyScalar(0.5), dir=p3.clone().sub(p2), len=dir.length()/2; dir.normalize(); r=io(r); c.d1.g.visible=c.d2.g.visible=c.sp.visible=c.rg.visible=r>0.02;
    if(r>0.02){ mid.y=0.66; [[c.d1,1],[c.d2,-1]].forEach(function(e){ e[0].g.position.copy(mid); e[0].g.quaternion.setFromUnitVectors(V(0,1,0),dir.clone().multiplyScalar(e[1])); e[0].g.scale.setScalar(1); e[0].len(Math.max(0.215,len)*r,1); }); c.sp.position.set(p3.x,0.16,p3.z); c.sp.scale.set(sd*r,sd*r*0.5,sd*r); c.rg.position.set(p3.x,0.17,p3.z); c.rg.scale.setScalar(sd*r); }
    c.dl.set(V(mid.x-0.1,0.9,mid.z-0.12),r>0.7); c.sl2.set(V(p3.x+sd*0.72,0.3,p3.z+sd*0.84),r>0.7);
    var H=c.$$('.gs3-l')[c.bi].querySelector('.gs3-h'), v=c.tr[0].ac; if(c.bi<3) c.text(H,Math.round(v)+'% accuracy',v<20?'#c04c08':C.ink); if(c.bi===4){ var U=H.parentNode.querySelector('.gs3-s'); if(!c.T4) c.T4=U.innerHTML; c.text(H,g?t.name+': '+Math.round(t.ac)+'%':'SigLIP2 keeps answers apart',!g || t.j===3?C.teal:t.ac<20?'#c04c08':C.ink); c.text(U,g?WORD[t.q]+', ρ = '+t.rt:c.T4); }
    c.me.g.position.copy(tight(c)?V(1.1,0,2.3):V(2.42,0,1.25)); off(c.me.g,1-io(cl(w*2.2,0,1))); c.me.mood=v<20?'sad':v<80?'flat':'smile'; c.at.copy(c.tr[0].g.position); c.me.gaze(c.at);
  }});
})();

/* ======================================================= Finding 3: Noise Control Is Hard */
(function(){
  var X=[-2.95,0,2.95], NX=10, NY=4, BW=2.78, BH=BW*100/256, HT=2.3, H0=0.22, M=[{n:'MMDiT',how:'all at once',c:S3.SLATE,css:C.slate,v:[85.7,57.1],k:['shift 3','shift 15']},{n:'AR DiT',how:'one by one, many steps',c:S3.BLUE,css:C.blue,v:[94.8,53.7],k:['noisy prefix','clean prefix']},{n:'STARFlow',how:'one by one, one step',c:S3.TEAL,css:C.teal,v:[95.7,95.7]}];
  var pa=function(){ return cat(box(0,1.32,0,2*2.95+BW,2.6,0.6)); }, pb=function(){ return cat(box(0,1.75,0,2*2.95+2,3.3,0.8),box(0,0.05,1.7,2*2.95+1.4,0.3,0.4)); };
  function plain(){ var p=S3.sheet(BW,BH,1000); return {m:p.g,c:{x:p.c.x,t:p.c.t}}; }
  S3.scene('s3-find3',{sh:6.4,beats:[{yaw:-12,pitch:5,pts:pa,p:0,w:0},{yaw:10,pitch:5,pts:pa,p:1,w:0},{yaw:-8,pitch:9,pts:pb,p:1,w:1,b:0},{yaw:8,pitch:9,pts:pb,p:1,w:1,b:1}],
  build:function(c){
    S3.floor(c.scene,-0.1); S3.disc(c.scene,8.4);
    c.st=M.map(function(m,j){
      var s={x:X[j],m:m,b:0,set:null,at:V()}, bo=s.bo=j?S3.tiles(NX,NY,BW,BH,1000,0xcfe3dc):plain(), col=s.col=mesh(new T.CylinderGeometry(0.84,0.84,1,72),S3.gloss(m.c,0.45,0.3),X[j],0,0,true), top=s.top=mesh(S3.lathe(0.9,0.09,0.04),S3.mint(0xcfe7df),X[j],0,0,true); col.receiveShadow=top.receiveShadow=true; c.add(col,top); bo.m.position.set(X[j],2.02,-0.62); c.add(bo.m);
      s.me=c.person({s:0.5,col:m.c}); s.name=c.lab('<b style="color:'+m.css+'">'+m.n+'</b>','q-st'); s.num=c.lab('','q-num q-w');
      if(m.k){ var g=s.kn=new T.Group(), pan=S3.block(1.06,0.78,0.3,0.1,S3.gloss(0xf1f4f0,0.5,0.3)), dial=s.dial=new T.Group(), d=mesh(new T.CylinderGeometry(0.21,0.235,0.13,48),S3.gloss(m.c,0.32,0.6),0,0,0.06,true), pt=mesh(S3.slab(S3.rrect(0.05,0.2,0.02),0.03,0.008,6),new T.MeshBasicMaterial({color:0xffffff}),0,0.1,0.13); d.rotation.x=Math.PI/2; dial.add(d,pt); dial.position.set(0,0.33,0.15); g.add(pan,dial); [[-0.75,S3.TEAL],[0.75,S3.ORANGE]].forEach(function(q){ var u=mesh(new T.SphereGeometry(0.05,18,12),S3.gloss(q[1],0.4,0.5),Math.sin(q[0])*0.36,0.33+Math.cos(q[0])*0.36,0.155); g.add(u); }); g.position.set(X[j],0,1.5); c.add(g); s.hv=0; s.o=c.hit(g,{name:'Turn the noise knob of '+m.n,on:function(){ c.take(); s.set=s.b>0.5?0:1; },ok:function(){ return c.bi>=2; }}); }
      s.kl=c.under(c.lab('','q-kn')); return s; });
    c.img=S3.canvasTex(1000,391); S3.qa((c.img.x.fillStyle='#fff',c.img.x.fillRect(0,0,1000,391),c.img.x),1000,'16 + 33','49'); c.st.forEach(function(s){ s.bo.c.x.drawImage(c.img.c,0,0); s.bo.c.t.needsUpdate=true; });
  },
  release:function(c){ c.st.forEach(function(s){ s.set=null; }); },
  frame:function(c,dt){
    var p=c.slide('p',c.mx('p'),dt), w=c.mx('w'), bad=c.mx('b'), n=p*(NX*NY+2.8), k, sp=S3.speck();
    c.st.forEach(function(s,j){
      var bo=s.bo, x=bo.c.x, m=s.m, key=Math.round(p*900), up=1-sm(cl(w*1.6,0,1)); off(bo.m,up); bo.m.position.y=2.02+(1-up)*0.7;
      if(up>0.01 && s.key!==key){ s.key=key; for(k=0;k<NX*NY;k++) if(j) bo.set(k,sm(j===1?(n-k)*0.8:(n-k)*0.5),0);
        if(j<2){ x.globalAlpha=1; x.drawImage(c.img.c,0,0); if(j===0){ var a=1-p; if(a>0.01){ x.globalAlpha=Math.pow(a,0.7); x.fillStyle='#fff'; x.fillRect(0,0,1000,391); x.globalAlpha=0.95*Math.pow(a,0.55); x.imageSmoothingEnabled=false; x.drawImage(sp,0,0,64,25,0,0,1000,391); } } else for(k=Math.max(0,Math.floor(n)-3);k<=Math.min(NX*NY-1,Math.floor(n));k++){ var v=Math.floor(cl((n-k-0.3)/2.4,0,1)*4)/4; if(v<1){ var X0=(k%NX)*100, Y0=Math.floor(k/NX)*391/NY; x.globalAlpha=1-v; x.imageSmoothingEnabled=false; x.drawImage(sp,(k%5)*8,(k%3)*8,16,16,X0,Y0,100,391/NY); } } x.globalAlpha=1; bo.c.t.needsUpdate=true; } }
      var b=c.fo(s,'b',s.set===null?(m.k?bad:0):s.set,s.set===null?30:6,dt), ac=mix(m.v[0],m.v[1],b), h=H0+(ac/100*HT)*sm(cl(w*1.25-0.1*j,0,1)); s.col.scale.y=h-0.05; s.col.position.y=(h-0.05)/2; s.top.position.y=h-0.09; s.me.g.position.set(s.x,h,0.05);
      s.me.mood=c.bi<2?(p>0.98?'smile':'flat'):ac<70?'sad':'smile'; s.me.gaze(s.at.set(s.x,c.bi<2?1.9:h+0.6,c.bi<2?0.2:9)); s.name.html('<b style="color:'+m.css+'">'+m.n+'</b>'+(c.bi<2?'<br>'+(c.portrait()?m.how.replace(', ',',<br>'):m.how):'')); s.name.ay=c.bi<2?0:-50; s.name.set(c.bi<2?c.near(s.x,0,0.05,0.95):V(s.x,h+1.12,0),true); s.num.html(pct(ac)); s.num.set(c.near(s.x,Math.max(1.02,h*0.62),0,0.85),w>0.75);
      if(j===1 && c.bi===3){ var ok=c.st[0].b<0.5 && s.b<0.5; c.text(c.$$('.gs3-h')[3],ok?'With the right noise':'With the wrong noise',ok?C.teal:'#c04c08'); }
      if(m.k){ var q=io(cl(w*2-0.9,0,1)), hh=c.fo(s,'hv',c.hot===s.o?1:0,12,dt); off(s.kn,q*(1+0.06*hh)); s.dial.rotation.z=mix(0.75,-0.75,b); s.kl.html(m.k[b>0.5?1:0]); s.kl.e.style.color=b>0.5?'#c04c08':C.teal; s.kl.set(c.near(s.x,0,1.5,0.18),w>0.75); } else { s.kl.html('nothing to tune'); s.kl.e.style.color=C.teal; s.kl.set(c.near(s.x,0,0,1.0),w>0.75); }
    });
  }});
})();

/* ======================================================= Finding 4: Order Matters for AR */
(function(){
  var W8='playtime', BW=4.6, BH=1.15, PX=13, CX=27, PW=2.15, N=16, Y1=3.02, Y2=1.62;
  var PG=[['MMDiT','all at once',22,C.ink],['STARFlow','row by row',65,'#c04c08'],['STARFlow','column by column',90,C.teal]], CO=[['MMDiT','',21.8,0x9aa0ae],['AR DiT','',51.5,0x9aa0ae],['STARFlow','rows',65,0x9aa0ae],['STARFlow','columns',90,S3.TEAL],['Language','model',90,S3.VIO]];
  var pa=function(){ return cat(box(0,(Y1+Y2)/2,0,BW,Y1-Y2+BH+0.7,0.2),box(0,0.4,1.1,1,0.8,0.3)); }, pb=function(){ return box(PX,1.35,0,2*2.4+PW,2.6,0.4); }, pc=function(){ return box(CX,1.95,0,4*1.42+1.2,4.1,0.8); };
  S3.scene('s3-find4',{sh:6,arc:1.2,beats:[{yaw:-10,pitch:4,pts:pa,p:0,w:0,k:0},{yaw:8,pitch:4,pts:pa,p:0.5,w:0,k:0},{yaw:-8,pitch:5,pts:pb,p:1,w:1,k:0},{yaw:10,pitch:7,pts:pc,p:1,w:1,k:1}],
  build:function(c){
    S3.floor(c.scene,-0.1); S3.disc(c.scene,6.4); [PX,CX].forEach(function(x){ S3.disc(c.scene,6.6,x,0); }); c.at=V(); c.a2=V(1,4,30);
    c.bo=[[Y1,'row',C.orange,S3.ORANGE],[Y2,'col',C.teal,S3.TEAL]].map(function(q){ var b=S3.tiles(8,2,BW,BH,1200,0xcfe3dc), x=b.c.x, s=150, i; b.white(); x.font='bold '+240+'px '+S3.MONO; x.textAlign='center'; x.textBaseline='alphabetic'; x.fillStyle=C.ink; for(i=0;i<8;i++) x.fillText(W8[i],(i+0.5)*s,206); b.c.t.needsUpdate=true; b.m.position.y=q[0]; c.add(b.m); b.o=q[1];
      var g=b.f=new T.Group(), m=S3.gloss(q[3],0.4,0.4), w=b.tw, h=b.th, e=0.035; [[0,h/2,w+e,e],[0,-h/2,w+e,e],[-w/2,0,e,h+e],[w/2,0,e,h+e]].forEach(function(r){ g.add(mesh(new T.BoxGeometry(r[2],r[3],0.09),m,r[0],r[1],0,true)); }); c.add(g); b.l=c.lab('','q-st'); return b; });
    c.me=c.person({s:0.46}); c.me.g.position.set(0,0,1.1);
    c.pg=PG.map(function(q,j){ var s=S3.sheet(PW,PW,720); s.g.position.set(PX+(j-1)*2.4,1.22,0); c.add(s.g); s.l=c.under(c.lab('','q-st')); s.hv=0; s.o=c.hit(s.hit,{name:'Read the story of '+q[0]+', '+q[1],on:function(){ if(c.now===j){ c.now=null; c.fly(null); } else { c.now=j; c.fly(c.shot(0,2,box(s.g.position.x,1.22,0,PW,PW,0.1))); } },ok:function(){ return c.bi===2; }}); return s; }); c.now=null; c.pg[0].g.rotation.y=0.1; c.pg[2].g.rotation.y=-0.1;
    c.co=CO.map(function(q,j){ var x=CX+(j-2)*1.42, m=mesh(new T.CylinderGeometry(0.5,0.5,1,64),S3.gloss(q[3],0.45,0.3),x,0,0,true), t=mesh(S3.lathe(0.54,0.07,0.03),S3.mint(0xe3efea),x,0,0,true); c.add(m,t); return {x:x,m:m,t:t,v:q[2],l:c.under(c.lab(q[0]+(q[1]?'<br>'+q[1]:''),'q-st q-s')),n:c.lab('','q-num '+(j>2?'q-w':''))}; });
    c.g=c.person({s:0.42}); c.lm=c.person({s:0.4,llm:true,col:S3.VIO,crown:true}); c.grid=S3.canvasTex(16,16); for(var r=0;r<16;r++){ c.grid.x.fillStyle=r%2?'#e2ece9':'#eaf2f0'; c.grid.x.fillRect(0,r,16,1); }
  },
  release:function(c){ c.now=null; },
  frame:function(c,dt){
    var p=c.slide('p',c.mx('p'),dt), n=p*16, k, w=c.mx('w'), ck=c.mx('k');
    c.bo.forEach(function(b){ for(k=0;k<16;k++){ var q=b.o==='row'?k:(k%2)*8+Math.floor(k/2); b.set(q,sm((n*1.08-k)/1.9),0); } var f=Math.min(15,Math.floor(n+0.001)), t=b.base[b.o==='row'?f:(f%2)*8+Math.floor(f/2)]; b.f.visible=n<15.98; if(b.fx===undefined){ b.fx=t[0]; b.fy=t[1]; } c.fo(b,'fx',t[0],15,dt); c.fo(b,'fy',t[1],15,dt); b.f.position.set(b.fx,b.m.position.y+b.fy,0.05); b.l.html(b.o==='row'?'<b style="color:#c04c08">Row by row</b>':'<b style="color:'+C.teal+'">Column by column</b>'); b.l.set(V(0,b.m.position.y+BH/2+0.17,0),c.bi<2); });
    c.me.mood=n<7?'flat':'smile'; c.at.copy(c.bo[1].f.position); c.me.gaze(c.at);
    c.pg.forEach(function(s,j){ var h=c.fo(s,'hv',c.hot===s.o?1:0,12,dt); s.g.position.z=h*0.14; var kn=Math.floor(w*N*N); if(j && s.n0!==undefined && kn>s.n0 && kn<N*N){ page(c,s.c.x,s.c.W,s.c.H,j,w,s.n0); s.c.t.needsUpdate=true; s.n0=kn; s.key=''; } else if(!j || kn!==s.n0){ s.draw(j?kn+'p':String(Math.round(w*60)),function(x,W,H){ page(c,x,W,H,j,w,-1); }); s.n0=kn; } s.l.html('<b style="color:'+PG[j][3]+'">'+PG[j][2]+'% fluent</b><br>'+PG[j][0]+(c.portrait()?',<br>'+PG[j][1].replace('column by','column<br>by'):', '+PG[j][1])); s.l.set(c.near(s.g.position.x,0.02,0,0.3),c.bi===2 && w>0.9 && c.now===null); }); if(c.bi===2){ var L=c.$$('.gs3-l')[2], g=c.now===null?null:PG[c.now]; if(!c.T2) c.T2=L.querySelector('.gs3-s').innerHTML; c.text(L.querySelector('.gs3-h'),g?g[2]+'% fluent':'Column order writes better stories',g?g[3]:C.ink); c.text(L.querySelector('.gs3-s'),g?g[0]+', '+g[1]:c.T2); }
    c.co.forEach(function(q,j){ var g=sm(cl(ck*1.8-0.6-0.05*(4-j),0,1)), h=0.12+q.v/100*2.75*g; q.m.scale.y=h-0.04; q.m.position.y=(h-0.04)/2; q.t.position.y=h-0.07; q.h=h; q.l.set(c.near(q.x,0,0,0.6),c.bi===3); q.n.html(Math.round(q.v*g)+'%'); q.n.set(j>2?c.near(q.x,Math.max(0.5,h*0.55),0,0.5):V(q.x,h+0.2,0),c.bi===3); });
    c.g.g.position.set(c.co[3].x,c.co[3].h,0); c.lm.g.position.set(c.co[4].x,c.co[4].h,0); c.g.mood='smile'; c.lm.mood=ck>0.9?'wow':'smug'; c.g.gaze(c.a2.set(CX+3,3.6,6)); c.lm.tx=-0.8; c.lm.ty=0;
  }});
  function page(c,x,W,H,j,u,from){
    var m=W*0.035, s=W-2*m, z=s/N, im=D.pages[j].img, k, n=Math.floor(u*N*N), X, Y; if(j===0){ x.drawImage(im,m,m,s,s); if(u<1){ x.globalAlpha=1-u*u; x.fillStyle='#fff'; x.fillRect(0,0,W,H); x.globalAlpha=0.7*Math.pow(1-u,0.6); x.imageSmoothingEnabled=true; x.drawImage(S3.speck(),0,0,W,H); x.globalAlpha=1; } return; }
    if(u>=1){ x.drawImage(im,m,m,s,s); return; } if(from<0){ x.imageSmoothingEnabled=false; x.drawImage(c.grid.c,m,m,s,s); x.imageSmoothingEnabled=true; } var q=im.width/N;
    for(k=Math.max(0,from);k<=n && k<N*N;k++){ if(j===1){ X=k%N; Y=Math.floor(k/N); } else { var l=Math.floor(k/(2*N)), r=k%(2*N); X=Math.floor(r/2); Y=2*l+r%2; } if(k<n) x.drawImage(im,X*q,Y*q,q,q,m+X*z,m+Y*z,z+0.5,z+0.5); else { x.fillStyle=j===1?C.orange:C.teal; x.fillRect(m+X*z,m+Y*z,z,z); } }
  }
})();

/* ======================================================= Bonus: Inner CoT Helps! */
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
