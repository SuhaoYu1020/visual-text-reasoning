/* s3.js -- shared parts of the 3D scenes of the page (2026-12-22): one WebGL renderer for all of them, camera, captions, input, characters, paper.
   The opening example and task tour loop in place. The scratchpad stage follows scroll position.
   Only the stage that fills most of the window is live: it holds the canvas, the others show their last picture.
   The scenes are in s3_scenes.js and gs3d.js.  Without WebGL every stage is replaced by the clip in #<id>-fb. */
(function(){
'use strict';
var T=window.THREE, D=window.S3_DATA, S3=window.S3={on:false}, NS='.gs3';
var RM=S3.RM=!!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), COARSE=S3.COARSE=!!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
S3.off=function(root){ root.classList.add('off'); var f=document.getElementById(root.id+'-fb'), v=f && f.querySelector('video'); if(!f) return; f.hidden=false; if(v && v.getAttribute('data-src')){ v.poster=v.getAttribute('data-poster'); v.src=v.getAttribute('data-src'); v.removeAttribute('data-src'); } };
function fail(){ [].forEach.call(document.querySelectorAll(NS),S3.off); }
var cv=document.createElement('canvas'), R; cv.className='gs3-cv'; cv.setAttribute('aria-hidden','true');
if(!T || !D){ fail(); return; }
try{ R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'}); }catch(e){ fail(); return; }
S3.on=true; S3.R=R; S3.cv=cv;

/* ---------- numbers and vectors ---------- */
var V=S3.V=function(x,y,z){ return new T.Vector3(x,y,z); }, DEG=S3.DEG=Math.PI/180;
function cl(v,a,b){ return v<a?a:v>b?b:v; } S3.cl=cl;
function io(u){ u=cl(u,0,1); return u*u*u*(u*(6*u-15)+10); } S3.io=io;
function mix(a,b,k){ return a+(b-a)*k; } S3.mix=mix;
function sm(u){ u=cl(u,0,1); return u*u*(3-2*u); } S3.sm=sm;
/* o[k] goes to a target like a heavy camera on a rail: critically damped, so it never starts with a jerk and never swings past; the speed is kept in o['v$'+k]; cap: highest speed */
function glide(o,k,to,w,dt,cap){ var n='v$'+k, x=o[k], v=o[n]||0, d=x-to, e=Math.exp(-w*dt), j, m; if(cap && Math.abs(d)>(m=cap*2/w)){ d=d<0?-m:m; to=x-d; } j=(v+w*d)*dt; o[n]=(v-w*j)*e; return o[k]=to+(d+j)*e; } S3.glide=glide;
function still(o,k,to,eps){ if(Math.abs(o[k]-to)<eps && Math.abs(o['v$'+k]||0)<eps*12){ o[k]=to; o['v$'+k]=0; return true; } return false; } S3.still=still;
/* the beat the scene shows, from the beat the page is at (raw): it follows the scroll without a pause, and when the scroll rests it settles on the nearest beat */
S3.scrub=function(NB){ var q={pd:0,raw:0,mag:0,snap:0,idle:9,dir:1};
  q.go=function(raw,dt,jump){
    var d=raw-q.raw, hold, g; q.raw=raw; if(RM || jump){ q.pd=raw; q.mag=q.v$pd=q.v$mag=0; q.snap=Math.round(raw); return raw; }
    if(Math.abs(d)>1e-5){ q.dir=d>0?1:-1; q.idle=0; } else { if(q.idle<0.2 && q.idle+dt>=0.2) q.snap=Math.round(raw); q.idle+=dt; }
    hold=q.idle>=0.2 || (q.mag>0.01 && (q.snap-raw)*q.dir>0); glide(q,'mag',hold?1:0,hold?6:13,dt); still(q,'mag',hold?1:0,0.0005); g=raw+(q.snap-raw)*q.mag;
    glide(q,'pd',g,10,dt,4); still(q,'pd',g,0.0004); return q.pd=cl(q.pd,0,NB); };
  q.old=function(raw){ return Math.abs(raw-q.raw)>0.3 || Math.abs(q.pd-q.raw)>0.55; };      /* the picture of a stage that is not live is out of date */
  return q; };
/* the camera path through the shots: passes every shot, its speed has no kink there (monotone cubic) */
S3.path=function(P,i,u){
  var a=P[i], b=P[i+1], z=P[Math.max(0,i-1)], y=P[Math.min(P.length-1,i+2)], u2=u*u, u3=u2*u, h0=2*u3-3*u2+1, h1=u3-2*u2+u, h2=3*u2-2*u3, h3=u3-u2;
  function t(p,q){ return p*q<=0?0:2*p*q/(p+q); } function f(z,a,b,y){ var d=b-a; return h0*a+h1*(i>0?t(a-z,d):0)+h2*b+h3*(i+2<P.length?t(d,y-b):0); }
  return {yaw:f(z.yaw,a.yaw,b.yaw,y.yaw),pitch:f(z.pitch,a.pitch,b.pitch,y.pitch),d:f(z.d,a.d,b.d,y.d),c:V(f(z.c.x,a.c.x,b.c.x,y.c.x),f(z.c.y,a.c.y,b.c.y,y.c.y),f(z.c.z,a.c.z,b.c.z,y.c.z))};
};
S3.BLUE=0x1d5fd8; S3.ORANGE=0xd2570f; S3.TEAL=0x067a69; S3.DEEP=0x04584c; S3.VIO=0x6941c6; S3.SLATE=0x3f4761; S3.INK=0x161823;
S3.css={blue:'#1d5fd8',orange:'#d2570f',teal:'#067a69',vio:'#6941c6',slate:'#3f4761',ink:'#161823',mute:'#767c8c'};

/* ---------- renderer, light, materials ---------- */
R.debug.checkShaderErrors=false; R.setClearColor(0,0); R.shadowMap.enabled=true; R.shadowMap.type=T.VSMShadowMap;
S3.env=(function(){                                          /* a studio to reflect: grey room, one big soft box, one strip */
  var s=new T.Scene(), add=function(w,h,x,y,z,v){ var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(v,v,v),side:T.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({color:new T.Color(0.62,0.61,0.6),side:T.BackSide})));
  add(12,8,-8,11,9,3.4); add(3,12,13,5,4,1.8); add(14,5,0,3,-15,1.2); add(30,30,0,-9,0,0.5);
  var p=new T.PMREMGenerator(R), t=p.fromScene(s,0.035).texture; p.dispose(); return t;
})();
var key=S3.key=new T.DirectionalLight(0xffffff,2.3), KP=V(-5.5,12,7.5); key.castShadow=true; key.position.copy(KP);
key.shadow.mapSize.set(COARSE?512:1024,COARSE?512:1024); key.shadow.radius=4.5; key.shadow.blurSamples=10; key.shadow.bias=-0.0004; key.shadow.camera.near=1; key.shadow.camera.far=34;
var LR=V(0,1,0).cross(KP).normalize(), LU=KP.clone().normalize().cross(LR), LA=V();
function light(scene,r,at){ var px=2*r/key.shadow.mapSize.x, a=at.dot(LR), b=at.dot(LU); at=LA.copy(at).addScaledVector(LR,Math.round(a/px)*px-a).addScaledVector(LU,Math.round(b/px)*px-b); if(key.parent!==scene) scene.add(key,key.target); var c=key.shadow.camera; if(c.right!==r){ c.left=c.bottom=-r; c.right=c.top=r; c.updateProjectionMatrix(); } key.target.position.copy(at); key.position.copy(at).add(KP); }
S3.light=light;

function rrect(w,h,r){ var s=new T.Shape(), x=w/2, y=h/2; s.moveTo(-x+r,-y); s.lineTo(x-r,-y); s.absarc(x-r,-y+r,r,-Math.PI/2,0); s.lineTo(x,y-r); s.absarc(x-r,y-r,r,0,Math.PI/2); s.lineTo(-x+r,y); s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI); s.lineTo(-x,-y+r); s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5); return s; }
function slab(shape,d,b,cs){ var g=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:4,curveSegments:cs||14}); g.translate(0,0,-(d-2*b)/2); return g; }
function gloss(c,r,cc){ return new T.MeshPhysicalMaterial({color:c,roughness:r===undefined?0.42:r,clearcoat:cc===undefined?0.18:cc,clearcoatRoughness:0.35,envMapIntensity:0.5}); }
function mint(c){ return new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0.16,roughness:0.88,envMapIntensity:0.5}); }
function mesh(g,m,x,y,z,cast){ var o=new T.Mesh(g,m); o.position.set(x||0,y||0,z||0); o.castShadow=!!cast; return o; }
function lathe(r,h,e){ var p=[new T.Vector2(r,0),new T.Vector2(r,(h-e)*0.5)], i; for(i=0;i<=8;i++) p.push(new T.Vector2(r-e+e*Math.cos(i/8*Math.PI/2),h-e+e*Math.sin(i/8*Math.PI/2))); p.push(new T.Vector2(0,h)); return new T.LatheGeometry(p,96); }
S3.rrect=rrect; S3.slab=slab; S3.gloss=gloss; S3.mint=mint; S3.mesh=mesh; S3.lathe=lathe;
S3.floor=function(sc,y){ var f=mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:0.17,color:0x1e2226}),0,y||0,0); f.rotation.x=-Math.PI/2; f.receiveShadow=true; sc.add(f); return f; };
S3.disc=function(sc,r,x,z){ var a=mesh(lathe(r,0.1,0.05),mint(0x96c4b5),x||0,-0.1,z||0); a.receiveShadow=true; sc.add(a); (sc.userData.discs=sc.userData.discs||[]).push(a); return a; };      /* wider on a tall stage, so that its edge does not run through the text */
S3.plinth=function(sc,r,h,x,z){ var a=mesh(lathe(r,h,0.05),mint(0xaed4c8),x||0,0,z||0,true); a.receiveShadow=true; sc.add(a); return a; };
/* a rounded block that stands on y = 0; geometry of unit depth is not reused because the edge has to stay round */
S3.block=function(w,h,d,r,m){ var g=slab(rrect(w,d,r),h,0.03); g.rotateX(-Math.PI/2); g.translate(0,h/2,0); var o=mesh(g,m,0,0,0,true); o.receiveShadow=true; return o; };
S3.arrow=function(len,col,w){ var g=new T.Group(), m=gloss(col,0.4,0.4); w=w||0.03; g.add(mesh(new T.CylinderGeometry(w,w,1,18),m,0,0,0,true),mesh(new T.ConeGeometry(w*3,w*7.4,28),m,0,0,0,true)); var o={g:g,m:m,len:function(L,f){ f=f||1; g.visible=L>w*8; var b=Math.max(0.01,L-w*7); g.children[0].scale.set(f,b,f); g.children[0].position.y=b/2; g.children[1].position.y=L-w*3.7; g.children[1].scale.set(f,1,f); }}; o.len(len); return o; };
S3.pointTo=function(a,from,to){ var d=to.clone().sub(from), L=d.length(); a.g.position.copy(from); a.g.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); a.len(L); return a; };

/* ---------- paper with a drawing on it ---------- */
var MONO='S3Mono, "DejaVu Sans Mono", monospace', SANS='Figtree, Arial, sans-serif'; S3.MONO=MONO; S3.SANS=SANS;
var ANI=Math.min(8,R.capabilities.getMaxAnisotropy());
S3.canvasTex=function(w,h){ var c=document.createElement('canvas'); c.width=w; c.height=h; var t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=ANI; return {c:c,x:c.getContext('2d'),t:t,W:w,H:h}; };
var paperM=null; S3.paperMat=function(){ return paperM=paperM||new T.MeshStandardMaterial({color:0xa0a0a0,emissive:0xffffff,emissiveIntensity:0.68,roughness:0.9,envMapIntensity:0.6}); };
S3.sheet=function(w,h,px,back){                              /* a white card, w x h, drawn on a canvas px wide; back: a second canvas behind */
  var g=new T.Group(), c=S3.canvasTex(px,Math.round(px*h/w)), s=mesh(slab(rrect(w,h,0.035),0.05,0.012,6),S3.paperMat(),0,0,0,true), f=mesh(new T.PlaneGeometry(w-0.03,h-0.03),new T.MeshBasicMaterial({map:c.t}),0,0,0.0258), o={g:g,w:w,h:h,c:c,face:f,key:'',hit:s};
  g.add(s,f,S3.soft(w,h));
  o.draw=function(k,fn,cc){ if(o.key===k) return false; o.key=k; cc=cc||c; cc.x.setTransform(1,0,0,1,0,0); cc.x.globalAlpha=1; cc.x.fillStyle='#fff'; cc.x.fillRect(0,0,cc.W,cc.H); fn(cc.x,cc.W,cc.H); cc.t.needsUpdate=true; return true; };
  if(back){ o.b=S3.canvasTex(px,c.H); var b=mesh(new T.PlaneGeometry(w-0.03,h-0.03),new T.MeshBasicMaterial({map:o.b.t}),0,0,-0.0258); b.rotation.y=Math.PI; g.add(b); o.b.x.fillStyle='#fff'; o.b.x.fillRect(0,0,px,c.H); back(o.b.x,px,c.H); }
  return o;
};
var softT=null;
S3.soft=function(w,h){                                       /* the soft shadow of a card on the air behind it, as on the wall of the clips; seen from the front only */
  if(!softT){ var c=document.createElement('canvas'), x=c.getContext('2d'), i; c.width=c.height=128; for(i=0;i<30;i++){ x.fillStyle='rgba(30,34,38,0.052)'; var r=i*0.9, m=4+r; x.beginPath(); if(x.roundRect) x.roundRect(m,m,128-2*m,128-2*m,Math.max(2,26-r)); else x.rect(m,m,128-2*m,128-2*m); x.fill(); } softT=new T.CanvasTexture(c); }
  var p=0.34, m=mesh(new T.PlaneGeometry(w+p,h+p),new T.MeshBasicMaterial({map:softT,transparent:true,opacity:0.34,depthWrite:false}),0.05,-0.07,-0.07); m.renderOrder=-1; return m;
};
S3.rim=function(w,h,col){ return mesh(slab(rrect(w+0.12,h+0.12,0.08),0.04,0.014,8),new T.MeshStandardMaterial({color:col,roughness:0.5}),0,0,-0.022); };
/* text of the task images: 28 px letters on a canvas 256 px wide, as in the data set */
var CH=16.86, X0=7;
S3.line=function(x,W,s,row,col,from,y0){ var z=W/256; x.font='bold '+(28*z)+'px '+MONO; x.textAlign='left'; x.textBaseline='alphabetic'; x.fillStyle=col||S3.css.ink; for(var i=0;i<s.length;i++) x.fillText(s[i],(X0+CH*((from||0)+i))*z,((y0===undefined?41:y0)+37*row)*z); };
S3.qa=function(x,W,q,a,col){ S3.line(x,W,'Q: '+q+' = ?',0); S3.line(x,W,'A:',1); if(a) S3.line(x,W,a,1,col||S3.css.teal,3); };
S3.cross=function(x,W,n,row,k,y0){ var z=W/256, r=9*z, X=(X0+CH*(3+n)+13)*z, Y=((y0===undefined?41:y0)+37*row-10)*z; x.globalAlpha=k; x.fillStyle=S3.css.orange; x.beginPath(); x.arc(X,Y,r,0,7); x.fill(); x.strokeStyle='#fff'; x.lineWidth=2.6*z; x.lineCap='round'; x.beginPath(); [1,-1].forEach(function(s){ x.moveTo(X-3.6*z,Y-3.6*s*z); x.lineTo(X+3.6*z,Y+3.6*s*z); }); x.stroke(); x.globalAlpha=1; };
S3.cell=function(x,W,H,at,f){ f=cl(f,0,at.n-1); var i=Math.min(at.n-1,Math.floor(f)), a=f-i; x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high'; x.drawImage(at.img,0,i*at.h,at.w,at.h,0,0,W,H); if(a>0.01 && i+1<at.n){ x.globalAlpha=a; x.drawImage(at.img,0,(i+1)*at.h,at.w,at.h,0,0,W,H); x.globalAlpha=1; } };

/* ---------- boards of tiles that turn over one by one ---------- */
S3.tiles=function(nx,ny,w,h,px,tint){                        /* set(k, turn 0..1, lift): 0 = blank side, 1 = its piece of the picture */
  var n=nx*ny, tw=w/nx, th=h/ny, g=0.014, d=0.05, c=S3.canvasTex(px,Math.round(px*h/w)), pos=new Float32Array(n*72), nor=new Float32Array(n*72), uv=new Float32Array(n*48), col=new Float32Array(n*72), ix=[], ix2=[], base=[], A=new T.Color(tint||0xcfe3dc), B=new T.Color(0xe9ece8);
  var F=[[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[0,0,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1],[0,0,-1]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1],[0,1,0]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[0,-1,0]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1],[1,0,0]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,0,0]]];
  for(var k=0;k<n;k++){ var q=k%nx, r=Math.floor(k/nx); base.push([(q+0.5)*tw-w/2,h/2-(r+0.5)*th]); for(var f=0;f<6;f++) for(var v=0;v<4;v++){ var j=k*24+f*4+v, z=f===1?((q+r)%2?A:B):null; if(f===0){ uv[2*j]=(q+(v===1||v===2?1-g*0.3:g*0.3))/nx; uv[2*j+1]=1-(r+(v<2?1-g*0.3:g*0.3))/ny; } else { uv[2*j]=0.001; uv[2*j+1]=0.999; } col[3*j]=z?z.r:f?0.93:1; col[3*j+1]=z?z.g:f?0.93:1; col[3*j+2]=z?z.b:f?0.93:1; if(v===0) (f?ix2:ix).push(j,j+1,j+2,j,j+2,j+3); } }
  var G=new T.BufferGeometry(); G.setAttribute('position',new T.BufferAttribute(pos,3)); G.setAttribute('normal',new T.BufferAttribute(nor,3)); G.setAttribute('uv',new T.BufferAttribute(uv,2)); G.setAttribute('color',new T.BufferAttribute(col,3)); G.setIndex(ix.concat(ix2)); G.addGroup(0,ix.length,0); G.addGroup(ix.length,ix2.length,1);
  var m=mesh(G,[new T.MeshStandardMaterial({map:c.t,emissive:0xffffff,emissiveMap:c.t,emissiveIntensity:0.68,color:0xa0a0a0,roughness:0.9,envMapIntensity:0.6}),new T.MeshStandardMaterial({vertexColors:true,emissive:0xbcd6cd,emissiveIntensity:0.5,color:0xb8b8b8,roughness:0.85,envMapIntensity:0.55})],0,0,0,true), st=new Float32Array(n).fill(-1), o={m:m,c:c,n:n,nx:nx,ny:ny,tw:tw,th:th,base:base,w:w,h:h}; m.frustumCulled=false;
  o.set=function(k,t,lift){ var key=t+(lift||0)*7; if(st[k]===key) return; st[k]=key; var a=Math.PI*(1-t), ca=Math.cos(a), sa=Math.sin(a), hx=tw/2-g/2, hy=th/2-g/2, b=base[k], L=(lift||0)+Math.sin(a)*tw*0.55, p=k*72; for(var f=0;f<6;f++) for(var v=0;v<4;v++){ var e=F[f][v], N=F[f][4], x=e[0]*hx, z=e[2]*d/2; pos[p]=b[0]+x*ca+z*sa; pos[p+1]=b[1]+e[1]*hy; pos[p+2]=L-x*sa+z*ca; nor[p]=N[0]*ca+N[2]*sa; nor[p+1]=N[1]; nor[p+2]=-N[0]*sa+N[2]*ca; p+=3; } G.attributes.position.needsUpdate=G.attributes.normal.needsUpdate=true; };
  o.white=function(){ c.x.fillStyle='#fff'; c.x.fillRect(0,0,c.W,c.H); }; o.white(); for(k=0;k<n;k++) o.set(k,0,0);
  return o;
};
S3.speck=(function(){ var c=null; return function(){ if(c) return c; c=document.createElement('canvas'); c.width=c.height=64; var x=c.getContext('2d'), s=7, r=function(){ s=(s*16807)%2147483647; return s/2147483647; }; for(var i=0;i<256;i++){ var v=196+r()*58; x.fillStyle='rgb('+[v+r()*12-6,v+r()*12-6,v+r()*12-6].map(Math.round).join()+')'; x.fillRect((i%16)*4,Math.floor(i/16)*4,4,4); } return c; }; })();

/* ---------- characters: geometry of mascots.body (R = 1), feet at the origin of .g ---------- */
var ball=new T.SphereGeometry(1,36,24), shared={};
function once(k,f){ return shared[k]||(shared[k]=f()); }
function shade(c,k){ return new T.Color(c).multiplyScalar(k); }
S3.crown=function(){
  var g=new T.Group(), gold=new T.MeshPhysicalMaterial({color:0xf0b429,roughness:0.28,metalness:0.35,clearcoat:0.5,envMapIntensity:0.9}), dk=new T.MeshPhysicalMaterial({color:0xc4820c,roughness:0.35,metalness:0.35,envMapIntensity:0.8}), red=gloss(0xc42854,0.2,0.8), z=0.00138, s=new T.Shape();
  [[90,470],[40,130],[240,290],[400,50],[560,290],[760,130],[710,470]].forEach(function(p,i){ s[i?'lineTo':'moveTo']((p[0]-400)*z,(470-p[1])*z); });
  g.add(mesh(slab(s,0.2,0.02),gold,0,0,0,true),mesh(slab(rrect(0.89,0.13,0.035),0.26,0.02),dk,0,0,0,true));
  [[58,134],[400,50],[742,134]].forEach(function(p){ var b=mesh(ball,gold,(p[0]-400)*z,(470-p[1])*z,0,true); b.scale.setScalar(0.06); g.add(b); }); [-0.235,0,0.235].forEach(function(x){ var b=mesh(ball,red,x,0,0.13); b.scale.set(0.036,0.036,0.02); g.add(b); });
  return g;
};
S3.who=function(o){                                          /* o.col, o.s (size), o.llm: the round one */
  var g=new T.Group(), body=new T.Group(), face=new T.Group(), eyes=[], pups=[], mouth={}, lids=[], S=o.s||0.66, col=o.col||S3.TEAL, dk=shade(col,0.5), white=once('w',function(){ var m=gloss(0xffffff,0.22,0.6); m.envMapIntensity=0.72; return m; }), ink=once('i',function(){ return gloss(0x161823,0.2,0.8); }), hl=once('h',function(){ return new T.MeshBasicMaterial({color:0xffffff}); }), dark=gloss(shade(col,0.42),0.5), H=o.llm?0.94:0.86;
  body.position.y=H*S; body.scale.setScalar(S); g.add(body); body.add(face);
  if(o.llm){ var b=mesh(new T.SphereGeometry(0.94,64,44),gloss(col,0.42,0.3),0,0,0,true); body.add(b); face.position.z=0.845; face.scale.setScalar(0.94); }
  else {
    body.add(mesh(once('fr',function(){ var r=rrect(2,1.72,0.22); r.holes.push(new T.Path(rrect(1.78,1.5,0.15).getPoints(18))); return slab(r,0.62,0.05); }),gloss(dk,0.4),0,0,0,true),mesh(once('in',function(){ return slab(rrect(1.84,1.56,0.16),0.48,0.02); }),gloss(col,0.5),0,0,0,true));
    body.add(mesh(once('hl',function(){ var h=new T.Shape(); h.moveTo(-0.92,-0.78); [[-0.42,-0.36],[-0.1,-0.6],[0.35,-0.2],[0.92,-0.78]].forEach(function(p){ h.lineTo(p[0],p[1]); }); return slab(h,0.06,0.012); }),gloss(shade(col,0.72),0.55),0,0,0.245)); face.position.z=0.27;
  }
  [-0.36,0.36].forEach(function(x){
    var e=new T.Group(), w=mesh(ball,white), p=new T.Group(), b=mesh(ball,ink), h=mesh(ball,hl,0.036,0.04,0.03);
    e.position.set(x,0.14,0); if(o.llm) e.rotation.y=x*0.55; w.scale.set(0.2,0.224,0.075); b.scale.set(0.108,0.108,0.03); h.scale.set(0.03,0.03,0.012); p.add(b,h); e.add(w,p); face.add(e); eyes.push(e); pups.push(p);
    if(o.llm){ var l=mesh(new T.SphereGeometry(1,30,14,0,Math.PI*2,0,Math.PI*0.42),gloss(shade(col,0.86),0.5),0,0,0); l.scale.set(0.225,0.25,0.115); e.add(l); lids.push(l); }
  });
  function tube(cx,cy,rx,ry,a,b,m,r){ var pts=[],i,t; for(i=0;i<=24;i++){ t=(a+(b-a)*i/24)*DEG; pts.push(V(cx+rx*Math.cos(t),cy+ry*Math.sin(t),0)); } var q=new T.Group(); q.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,r,10),m)); [pts[0],pts[24]].forEach(function(p){ var c=mesh(ball,m,p.x,p.y,0); c.scale.setScalar(r); q.add(c); }); return q; }
  function at(n,q,y){ var p=new T.Group(); q.position.y-=y; p.position.set(0,y,0.012); if(o.llm) p.rotation.x=0.3; p.add(q); face.add(p); mouth[n]={o:p,k:0}; }
  at('smile',tube(0,-0.26,0.28,0.24,200,340,white,0.036),-0.42); at('sad',tube(0,-0.52,0.22,0.18,25,155,white,0.036),-0.4); at('flat',(function(){ var q=new T.Group(), c=mesh(new T.CylinderGeometry(0.036,0.036,0.36,12),white,0,-0.38,0); c.rotation.z=Math.PI/2; q.add(c); [-0.18,0.18].forEach(function(x){ var b=mesh(ball,white,x,-0.38,0); b.scale.setScalar(0.036); q.add(b); }); return q; })(),-0.38);
  var w=new T.Group(), wm=mesh(ball,white,0,-0.37,0); wm.scale.set(0.1,0.112,0.05); w.add(wm); at('wow',w,-0.37);
  var br=new T.Group(); [-1,1].forEach(function(s){ var c=new T.LineCurve3(V(s*0.18,0.5,0),V(s*0.54,0.41,0)); br.add(mesh(new T.TubeGeometry(c,2,0.03,10),dark)); [c.v1,c.v2].forEach(function(p){ var b=mesh(ball,dark,p.x,p.y,0); b.scale.setScalar(0.03); br.add(b); }); }); at('brow',br,0.45);
  var c={g:g,body:body,S:S,H:H,mood:'smile',tx:0,ty:0,lx:0,ly:0,yaw:0,turn:0,crown:null,look:null,blink:2+Math.random()*3,bt:0,smug:0,head:V()};
  if(o.crown){ c.crown=S3.crown(); c.crown.position.y=H-0.01; c.crown.rotation.z=0.08; body.add(c.crown); }
  c.gaze=function(p){ c.look=p; };
  c.tick=function(s,dt){                                     /* s: the scene that owns it */
    var ax=s.ax, tx=c.tx, ty=c.ty, k, y=s.yaw*0.62+c.turn;
    if(c.look){ g.getWorldPosition(c.head); c.head.y+=H*S*g.scale.y; var d=c.look.clone().sub(c.head).normalize(); tx=cl(d.dot(ax.r)*1.15,-1,1); ty=cl(d.dot(ax.u)*1.15,-1,1); y+=tx*13; }
    if(RM) c.yaw=y; else glide(c,'yaw',y,11,dt); body.rotation.set(-0.03,c.yaw*DEG-g.rotation.y,0);
    if(RM){ c.lx=tx; c.ly=ty; } else { glide(c,'lx',tx,13,dt); glide(c,'ly',ty,13,dt); } if(Math.abs(c.lx-tx)+Math.abs(c.ly-ty)+Math.abs(c.yaw-y)*0.05>0.004) s.moving=true;
    var ln=Math.max(1,Math.hypot(c.lx,c.ly)), ex=c.lx/ln*0.084, ey=c.ly/ln*0.095, ez=0.074*Math.sqrt(Math.max(0,1-ex*ex/0.04-ey*ey/0.05)); pups.forEach(function(q){ q.position.set(ex,ey,ez); });
    c.blink-=dt; if(c.blink<0){ c.bt=0.16; c.blink=3+Math.random()*2.6; } if(c.bt>0){ c.bt-=dt; if(!RM) s.moving=true; } k=(!RM && c.bt>0)?1-0.93*Math.sin(Math.PI*cl(c.bt/0.16,0,1)):1; eyes.forEach(function(q){ q.scale.y=k; });
    ['smile','sad','flat','wow','brow'].forEach(function(n){ var q=mouth[n], on=(n===c.mood || (n==='brow' && c.mood==='sad') || (n==='smile' && c.mood==='smug'))?1:0; if(RM) q.k=on; else glide(q,'k',on,20,dt); if(!still(q,'k',on,0.004)) s.moving=true; q.o.visible=q.k>0.02; q.o.scale.set(Math.max(q.k,0.02),Math.max(q.k,0.02),1); });
    if(lids.length){ k=c.mood==='smug'?1:0; if(RM) c.smug=k; else glide(c,'smug',k,18,dt); if(Math.abs(c.smug-k)>0.004) s.moving=true; lids.forEach(function(l){ l.visible=c.smug>0.03; l.rotation.x=(1-c.smug)*-1.1; }); }
  };
  return c;
};

/* ---------- camera ---------- */
var tanF=Math.tan(15*DEG);
function axes(yaw,pitch){ var y=yaw*DEG, p=pitch*DEG, f=V(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)), r=V(Math.cos(y),0,-Math.sin(y)); return {f:f,r:r,u:V().crossVectors(f,r)}; }
/* the camera looks from yaw, pitch; distance and centre are found so that all points fit into box = [left, right, low, top] of the picture (-1..1) */
S3.fit=function(W,H,yaw,pitch,pts,box,min){
  var a=axes(yaw,pitch), c=V(), d=12, asp=W/H, q=V(), n, i; pts.forEach(function(p){ c.add(p); }); c.multiplyScalar(1/pts.length);
  for(n=0;n<48;n++){
    var x0=9,x1=-9,y0=9,y1=-9;
    for(i=0;i<pts.length;i++){ q.copy(pts[i]).sub(c); var z=Math.max(0.5,d-q.dot(a.f))*tanF, x=q.dot(a.r)/(z*asp), y=q.dot(a.u)/z; x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); }
    var k=Math.max((x1-x0)/(box[1]-box[0]),(y1-y0)/(box[3]-box[2]));
    c.addScaledVector(a.r,((x0+x1)-(box[0]+box[1]))/2*d*tanF*asp*0.8).addScaledVector(a.u,((y0+y1)-(box[2]+box[3]))/2*d*tanF*0.8); d*=Math.pow(cl(k,0.5,2),0.6);
  }
  return {yaw:yaw,pitch:pitch,d:Math.max(d,min||3),c:c};
};
function blend(a,b,k){ return {yaw:mix(a.yaw,b.yaw,k),pitch:mix(a.pitch,b.pitch,k),d:mix(a.d,b.d,k),c:a.c.clone().lerp(b.c,k)}; }
S3.box=function(x,y,z,w,h,d){ var o=[],i; for(i=0;i<8;i++) o.push(V(x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2)); return o; };

/* ---------- which stage is live ---------- */
var list=[], live=null, raf=0, last=0, dpr=Math.min(window.devicePixelRatio||1,2), PX=3.6e6, fr=[], was=null, sz='';
function size(o){ var d=Math.max(1,Math.min(dpr,Math.sqrt(PX/(o.W*o.H)))), k=o.W+'x'+o.H+'@'+d; if(k===sz) return; sz=k; R.setPixelRatio(d); R.setSize(o.W,o.H,false); }
function snap(o){ var k=Math.min(1.5,dpr), s=o.snap; s.width=Math.round(o.W*k); s.height=Math.round(o.H*k); s.getContext('2d').drawImage(cv,0,0,s.width,s.height); }
function claim(o){
  if(live===o) return;
  if(live && live.ready){ live.draw(); snap(live); live.snap.style.visibility=''; }
  live=o; o.stage.insertBefore(cv,o.snap.nextSibling); o.snap.style.visibility='hidden'; size(o); o.need=true;
}
function prepare(o){ if(o.ready) return; o.ready=true; S3.measure(o); o.init(); o.layout(); o.root.classList.add('ready'); }
function flash(o){                                           /* draw everything once, also what is still hidden, into one pixel: later nothing has to be compiled or uploaded in the middle of a move */
  if(o.flashed) return; o.flashed=true; var h=[], f=[]; o.scene.traverse(function(m){ if(!m.visible){ m.visible=true; h.push(m); } if(m.isMesh && m.frustumCulled){ m.frustumCulled=false; f.push(m); } });
  R.setScissor(0,0,1,1); R.setScissorTest(true); o.draw(); R.setScissorTest(false); h.forEach(function(m){ m.visible=false; }); f.forEach(function(m){ m.frustumCulled=true; });
}
function warm(o){                                            /* build a scene ahead of time and keep a picture of how it looks when it comes into view; the shaders are compiled beside the page, not in its way */
  prepare(o); if(o.flashed) return Promise.resolve(); light(o.scene,7,LA.set(0,0,0));
  return Promise.race([R.compileAsync(o.scene,o.cam),new Promise(function(r){ setTimeout(r,4000); })]).catch(function(){}).then(function(){ if(o.flashed) return; if(o===live){ size(o); flash(o); o.draw(); } else again(o); });
}
function again(o){ size(o); o.tick(0,0.5); flash(o); o.draw(); snap(o); if(live && live.ready){ size(live); live.draw(); } }
function pace(dt,o){                                         /* fewer pixels when the picture falls behind; back again when that did not help */
  if(!fr || dt>0.25) return; fr.push(dt); if(fr.length<36) return; var m=fr.sort(function(a,b){ return a-b; })[18]; fr=[];
  if(was && m>was.m*0.93){ dpr=was.d; fr=null; } else if(m>0.0195 && R.getPixelRatio()>1){ was={d:dpr,m:m}; dpr=Math.max(1,R.getPixelRatio()*0.78); } else { was=null; return; } size(o);
}
function loop(now){
  raf=0; var best=null, bv=0, vh=window.innerHeight, any=false, d0=Math.max(0,(now-last)/1000), dt=Math.min(0.05,d0); last=now;
  list.forEach(function(o){ if(!o.vis) return; any=true; var r=o.stage.getBoundingClientRect(), v=Math.min(r.bottom,vh)-Math.max(r.top,0)+(o===live?0.06*vh:0); if(v>bv){ bv=v; best=o; } });
  if(!any || !S3.go) return;
  raf=requestAnimationFrame(loop); if(!best) return;
  if(!best.ready) prepare(best); claim(best); if(!best.flashed){ best.tick(0); flash(best); best.need=true; }
  list.forEach(function(o){ if(o!==best && o.vis && o.ready && o.old()) again(o); });      /* after a jump through the page the picture of a stage at the edge is out of date */
  if(best.tick(dt)){ pace(d0,best); best.draw(); }
}
function wake(){ if(!raf && S3.go){ last=performance.now(); if(fr) fr=[]; raf=requestAnimationFrame(loop); } }
var IO=new IntersectionObserver(function(es){ es.forEach(function(e){ list.forEach(function(o){ if(o.stage===e.target){ o.vis=e.isIntersecting; if(o.vis && o===live) o.need=true; } }); }); wake(); },{rootMargin:'60px 0px'});
S3.add=function(o){                                          /* o: root, stage, init(), layout(), tick(dt, enter) -> draw?, draw(), scene, cam, old(): its picture is out of date */
  o.snap=document.createElement('canvas'); o.snap.className='gs3-snap'; o.snap.setAttribute('aria-hidden','true'); o.stage.insertBefore(o.snap,o.stage.firstChild); list.push(o); IO.observe(o.stage);
  new ResizeObserver(function(){ var r=o.stage.getBoundingClientRect(); if(o.ready && r.width && (Math.round(r.width)!==o.W || Math.round(r.height)!==o.H)){ o.layout(); if(o===live) size(o); else o.stale=true; o.need=true; wake(); } }).observe(o.stage);
};
S3.measure=function(o){ var r=o.stage.getBoundingClientRect(); o.W=Math.max(1,Math.round(r.width)); o.H=Math.max(1,Math.round(r.height)); o.stick=parseFloat(getComputedStyle(o.stage).top)||0; };
cv.addEventListener('webglcontextlost',function(e){ e.preventDefault(); }); cv.addEventListener('webglcontextrestored',function(){ if(live) live.need=true; });

/* ---------- one scene of s3_scenes.js ---------- */
S3.scene=function(id,def){
  var root=document.getElementById(id); if(!root) return;
  var $=function(s){ return root.querySelector(s); }, $$=function(s){ return [].slice.call(root.querySelectorAll(s)); };
  var c={root:root,stage:$('.gs3-stage'),scene:new T.Scene(),cam:new T.PerspectiveCamera(30,1,0.1,160),W:1,H:1,pd:0,i:0,u:0,bi:0,yaw:0,ax:axes(0,0),own:0,ownAt:0,need:true,moving:false,who:[],hits:[],labs:[],hot:null,s:{},val:{},shots:[],$:$,$$:$$,time:0,look:V()};
  var inp=$('.gs3-in'), cap=$('.gs3-cap'), lines=$$('.gs3-l'), tool=$$('.gs3-tt > *'), B=def.beats, NB=B.length-1, TAIL=0.7, orb={x:0,y:0,tx:0,ty:0,at:null}, hov={x:0,y:0,tx:0,ty:0}, drag=null, shown=-1, sig='', enter=0, sc=S3.scrub(NB), hq=null, en={e:0}, tw=null, cur=null, ray=new T.Raycaster(), nd=new T.Vector2();
  c.beats=B; c.NB=NB; c.scene.environment=S3.env; c.portrait=function(){ return c.W/c.H<0.95; };
  c.add=function(){ for(var i=0;i<arguments.length;i++) c.scene.add(arguments[i]); return arguments[0]; };
  c.fo=function(o,k,to,rate,dt,eps){ if(RM) return o[k]=to; glide(o,k,to,rate*1.6,dt); if(!still(o,k,to,eps||0.0015)) c.moving=true; return o[k]; };
  c.mx=function(k,z){ var a=B[c.i][k], b=B[Math.min(NB,c.i+1)][k]; return mix(a===undefined?z||0:a,b===undefined?z||0:b,c.u); };
  c.person=function(o){ var w=S3.who(o); c.who.push(w); c.scene.add(w.g); return w; };
  c.hit=function(m,o){ m.userData.hit=o; o.m=m; c.hits.push(o); return o; };   /* o: name (for the keyboard), on(), ok() */
  c.lab=function(html,cls){ var e=document.createElement('span'); e.className='gs3-g '+(cls||''); e.innerHTML=html; e.setAttribute('aria-hidden','true'); c.stage.insertBefore(e,cap); var o={e:e,p:V(),on:false,ax:-50,ay:-50,dy:0,set:function(p,on){ o.p.copy(p); o.on=on; },html:function(h){ if(o.h!==h){ o.h=h; e.innerHTML=h; } }}; c.labs.push(o); return o; };
  c.under=function(l){ l.ay=0; l.dy=5; return l; };                 /* a label that hangs under its point */
  c.take=function(){ c.own=1; c.ownAt=sc.raw; c.need=true; };
  function release(){ c.own=0; c.val={}; if(tw && tw.to) c.fly(null); if(def.release) def.release(c); c.need=true; }
  c.fly=function(shot){ tw={from:cur||c.shots[c.bi],to:shot,t:RM?1:0}; if(shot){ c.take(); orb.tx=orb.ty=0; } c.flying=!!shot; c.need=true; };
  c.shot=function(yaw,pitch,pts,min){ return S3.fit(c.W,c.H,yaw,pitch,pts,c.free,min); };
  /* a slider: scroll moves it, the viewer can take it over */
  c.slide=function(name,to,dt){ var v=c.val[name]; return c.slideTo(name,v===undefined?to:v,dt,v===undefined?30:16); };
  c.slideTo=function(name,t,dt,rate){ var e=c.sl[name]; if(c.s[name]===undefined) c.s[name]=t; c.fo(c.s,name,t,rate,dt,0.0008); if(e){ var x=e._drag?c.val[name]:c.s[name]; if(!e._drag && Math.abs(+e.value/1000-x)>0.0008) e.value=Math.round(x*1000); var P=(cl(x,0,1)*100).toFixed(1)+'%'; if(e._p!==P){ e._p=P; e.style.setProperty('--p',P); } } return c.s[name]; };
  c.near=function(x,y,z,r){ var f=c.ax.f, l=Math.hypot(f.x,f.z)||1; return V(x+f.x/l*r,y,z+f.z/l*r); };      /* a point r in front of (x, y, z), seen from the camera: labels stay under their object */
  c.capt=function(j){ c.cap=j; shown=-1; c.need=true; }; c.cap=null;      /* show the text of another beat (while the camera visits a part) */
  c.sl={}; $$('input[type=range]').forEach(function(e){ var n=e.getAttribute('data-n'); c.sl[n]=e; e.addEventListener('input',function(){ e._drag=true; c.val[n]=+e.value/1000; c.take(); clearTimeout(e._t); e._t=setTimeout(function(){ e._drag=false; },240); }); });
  /* a row of choices */
  c.pk={};
  c.seg=function(name,fn){ $$('[data-seg="'+name+'"] button').forEach(function(b){ b.addEventListener('click',function(){ c.take(); c.pick(name,b.getAttribute('data-v')); fn(b.getAttribute('data-v')); }); }); };
  c.pick=function(name,v){ if(c.pk[name]===v) return; c.pk[name]=v; $$('[data-seg="'+name+'"] button').forEach(function(b){ b.setAttribute('aria-pressed',b.getAttribute('data-v')===v?'true':'false'); }); c.need=true; };
  c.text=function(sel,s,col){ var e=typeof sel==='string'?$(sel):sel; if(!e) return; if(e._s!==s){ e._s=s; e.innerHTML=s; } if(col!==undefined && e._c!==col){ e._c=col; e.style.color=col; } };

  /* input on the stage */
  function xy(e){ var r=inp.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; }
  function at(p){ nd.set(p.x/c.W*2-1,1-p.y/c.H*2); ray.setFromCamera(nd,c.cam); var h=ray.intersectObjects(c.hits.filter(function(o){ return !o.ok || o.ok(); }).map(function(o){ return o.m; }),true), o; for(var i=0;i<h.length;i++){ o=h[i].object; while(o && !o.userData.hit) o=o.parent; if(o) return o.userData.hit; } return null; }
  inp.addEventListener('pointerdown',function(e){ if(e.button || !c.ready) return; var p=xy(e); drag={id:e.pointerId,x:p.x,y:p.y,px:p.x,py:p.y,far:0,o:at(p)}; try{ inp.setPointerCapture(e.pointerId); }catch(x){} inp.classList.add('grab'); });
  inp.addEventListener('pointermove',function(e){
    if(!c.ready) return; var p=xy(e);
    if(drag && drag.id===e.pointerId){ drag.far=Math.max(drag.far,Math.hypot(p.x-drag.x,p.y-drag.y)); if(drag.far>5 && !def.autoplay){ var L=def.orb||[70,-14,40]; orb.at=sc.raw; orb.tx=cl(orb.tx-(p.x-drag.px)*0.24,-L[0],L[0]); orb.ty=cl(orb.ty+(p.y-drag.py)*0.16,L[1],L[2]); } drag.px=p.x; drag.py=p.y; c.need=true; return; }
    if(e.pointerType==='touch') return; hov.tx=p.x/c.W*2-1; hov.ty=p.y/c.H*2-1; hq=p; c.need=true;
  });
  function up(e){ if(!drag || drag.id!==e.pointerId) return; var d=drag; drag=null; inp.classList.remove('grab'); if(d.o && d.far<7 && e.type!=='pointercancel') d.o.on(); c.need=true; }
  inp.addEventListener('pointerup',up); inp.addEventListener('pointercancel',up); inp.addEventListener('pointerleave',function(){ hov.tx=hov.ty=0; hq=null; c.hot=null; c.need=true; });

  c.init=function(){ def.build(c); var ul=$('.gs3-k'); c.hits.forEach(function(o){ if(!o.name) return; var b=document.createElement('button'); b.type='button'; b.textContent=o.name; b.addEventListener('click',function(){ o.on(); }); b.addEventListener('focus',function(){ c.hot=o; c.need=true; }); b.addEventListener('blur',function(){ if(c.hot===o) c.hot=null; c.need=true; }); ul.appendChild(b); }); c.pd=sc.go(target(),0,true); };
  c.layout=function(){
    S3.measure(c); c.cam.aspect=c.W/c.H; c.cam.updateProjectionMatrix(); var W=c.W, H=c.H, capH=cap.offsetHeight+(parseFloat(getComputedStyle(cap).bottom)||20);
    c.free=[-1+2*(W<700?12:30)/W,1-2*(W<700?12:30)/W,-1+2*capH/H+0.04,1-2*Math.max(18,H*0.04)/H]; var ds=W/H<1.35?2.6:1; (c.scene.userData.discs||[]).forEach(function(d){ d.scale.set(ds,1,ds); }); if(def.place) def.place(c);
    c.shots=B.map(function(b){ var f=c.free.slice(), m=(typeof b.pad==='function'?b.pad(c):b.pad)||[0,0,0,0]; f=[f[0]+m[0],f[1]-m[1],f[2]+m[2],f[3]-m[3]]; return S3.fit(W,H,b.yaw,b.pitch,b.pts(c),f,b.min); }); if(tw && tw.to){ tw=null; c.flying=false; } c.need=true;
  };
  function target(){
    if(def.autoplay) return c.playhead || 0;
    var r=root.getBoundingClientRect(), range=Math.max(1,r.height-c.H); enter=cl((r.top-c.stick)/c.H,0,1); return cl((c.stick-r.top)/range*(NB+TAIL),0,NB); }
  function show(){ var q=c.cap===null?c.bi:c.cap, nt=tool.length>0; lines.forEach(function(l,j){ l.classList.toggle('on',j===q); l.setAttribute('aria-hidden',j===q?'false':'true'); }); tool.forEach(function(t){ var on=(' '+t.getAttribute('data-b')+' ').indexOf(' '+q+' ')>=0; t.classList.toggle('on',on); t.inert=!on; if(on) nt=false; }); c.stage.classList.toggle('nt',nt); if(def.beat && c.was!==c.bi){ c.was=c.bi; def.beat(c); } }
  c.tick=function(dt,fix){
    var p=target(), e0, h; c.pd=sc.go(p,dt,def.autoplay || fix!==undefined); if(def.autoplay) en.e=0; else if(RM || fix!==undefined) en.e=fix===undefined?enter:fix; else { glide(en,'e',enter,14,dt); still(en,'e',enter,0.0004); } e0=en.e;
    if(hq && !drag){ h=at(hq); hq=null; if(h!==c.hot){ c.hot=h; inp.style.cursor=h?'pointer':''; } }
    c.i=S3.cl(Math.floor(c.pd),0,NB-1); c.f=c.pd-c.i; c.u=sm((c.f-0.08)/0.84); c.bi=c.u<0.5?c.i:c.i+1; c.time+=dt; c.moving=false; c.enter=e0;
    if(c.own && Math.abs(p-c.ownAt)>0.3) release();
    if(orb.at!==null && Math.abs(p-orb.at)>0.3){ orb.tx=orb.ty=0; orb.at=null; }
    if(c.bi!==shown){ shown=c.bi; show(); }
    /* camera */
    if(!drag){ glide(hov,'x',hov.tx,6,dt); glide(hov,'y',hov.ty,6,dt); } if(RM){ orb.x=orb.tx; orb.y=orb.ty; } else { glide(orb,'x',orb.tx,drag?22:9,dt); glide(orb,'y',orb.ty,drag?22:9,dt); }
    var st=S3.path(c.shots,c.i,c.f); st.d+=Math.sin(Math.PI*c.u)*((def.arc===undefined?0.8:def.arc)+0.42*Math.max(0,c.shots[c.i].c.distanceTo(c.shots[c.i+1].c)-4));      /* a long way: pull back, travel, come closer */
    if(tw){ tw.t=RM?1:Math.min(1,tw.t+dt/1.05); if(tw.t<1) c.moving=true; st=blend(tw.from,tw.to||st,mix(sm(tw.t),io(tw.t),0.5)); if(tw.t>=1 && !tw.to) tw=null; } cur=st;
    var par=RM||COARSE||def.autoplay?0:1, yaw=c.yaw=st.yaw+orb.x+hov.x*2.2*par+(RM?0:e0*(def.enter===undefined?22:def.enter)), pit=cl(st.pitch+orb.y+hov.y*1.3*par+(RM?0:e0*8),1.2,86), d=st.d*(1+Math.min(0.35,Math.abs(orb.x)/260))+(RM?0:e0*1.4);
    c.ax=axes(yaw,pit); c.pitch=pit; c.look.copy(st.c); c.cam.position.copy(st.c).addScaledVector(c.ax.f,d); c.cam.lookAt(st.c); c.cam.updateMatrixWorld();
    def.frame(c,dt); c.who.forEach(function(w){ w.tick(c,dt); });
    var s=[c.pd,yaw,pit,d,st.c.x,st.c.y,st.c.z].map(function(v){ return v.toFixed(4); }).join(), go=c.need||c.moving||s!==sig||!!drag||c.labs.some(function(l){ return l.on!==l.was; }); sig=s; c.need=false; return go;
  };
  c.old=function(){ return sc.old(target()); };
  c.draw=function(){
    light(c.scene,def.sh||7,c.look);
    c.labs.forEach(function(l){ if(l.on!==l.was){ l.was=l.on; l.e.classList.toggle('on',l.on); } if(!l.on) return; var q=l.p.clone().project(c.cam); var X='translate('+((q.x+1)/2*c.W).toFixed(2)+'px,'+((1-q.y)/2*c.H+l.dy).toFixed(2)+'px) translate('+l.ax+'%,'+l.ay+'%)'; if(l.tf!==X){ l.tf=X; l.e.style.transform=X; } });
    R.render(c.scene,c.cam);
  };
  S3.add(c); return c;
};

/* ---------- start: fonts and pictures first, then the scenes, the nearest first ---------- */
function img(o){ return new Promise(function(ok){ var i=new Image(); o.img=i; i.onerror=function(){ ok(); }; i.onload=function(){ if(!window.createImageBitmap) return ok(); createImageBitmap(i).then(function(b){ o.img=b; ok(); },function(){ ok(); }); }; i.src=o.src; }); }
S3.pics=[];                                                 /* pictures other scripts wait for */
S3.start=function(){
  var j=S3.pics.slice(); ['gen','ok','lie','mula','mulb','looks','sty','out'].forEach(function(k){ j.push(img(D[k])); }); D.pages=D.pages.map(function(s){ var o={src:s}; j.push(img(o)); return o; });
  if('FontFace' in window) j.push(new FontFace('S3Mono','url('+D.font+')',{weight:'700'}).load().then(function(f){ document.fonts.add(f); },function(){}));
  if(document.fonts && document.fonts.load) j.push(Promise.race([document.fonts.load('600 40px Figtree').catch(function(){}),new Promise(function(r){ setTimeout(r,2500); })]));
  Promise.all(j).then(function(){
    S3.go=true; wake(); var idle=window.requestIdleCallback||function(f){ return setTimeout(f,60); };
    var far=function(o){ var r=o.stage.getBoundingClientRect(), h=window.innerHeight; return r.top>h?r.top-h:r.bottom<0?-r.bottom:0; };
    (function next(){ var q=list.filter(function(o){ return !o.flashed; }).sort(function(a,b){ return far(a)-far(b); }); if(q.length) idle(function(){ warm(q[0]).then(next); },{timeout:1200}); })();
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ list.forEach(function(o){ if(o.ready){ o.layout(); o.need=true; } }); });
  });
};
})();
