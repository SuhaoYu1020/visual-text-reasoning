/* gs3d.js -- Gradient Similarity as a 3D scene.
   The page scroll drives the camera through the beats in BEATS; between them everything is interpolated, so it also runs backwards.
   The model (the green character) stands in the middle, training images float around it, and each arrow points at one image:
   the angle between the arrows is the real angle in this scene. It is an illustration, not measured gradients.
   Viewers can drag the view, click an image (moves the active arrow) and drag an arrow tip.
   Needs s3.js (renderer, light, which stage is live) and gs3d_img.js; without WebGL the clip in #gs3d-fb is shown. */
(function(){
'use strict';
var root=document.getElementById('gs3d'); if(!root) return;
var stage=root.querySelector('.gs3-stage'), cv=root.querySelector('.gs3-in'), S3=window.S3, T=window.THREE, IMG=window.GS3D_IMG;
var RM=!!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), COARSE=!!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
if(!S3 || !S3.on) return;                                     /* s3.js has shown the clip already */
if(!IMG){ S3.off(root); return; }
var R3=S3.R, me={root:root,stage:stage}, glide=S3.glide, still=S3.still;

/* ---------- small helpers ---------- */
var V=function(x,y,z){ return new T.Vector3(x,y,z); }, UP=V(0,1,0), DEG=Math.PI/180;
function cl(v,a,b){ return v<a?a:v>b?b:v; }
function io(u){ u=cl(u,0,1); return u*u*u*(u*(6*u-15)+10); }
function mix(a,b,k){ return a+(b-a)*k; }
function slerp(a,b,k,o){                                      /* between two unit vectors */
  var d=cl(a.dot(b),-1,1), th=Math.acos(d); o=o||V();
  if(th<1e-4) return o.copy(b);
  if(th>3.13){ o.copy(a).lerp(V(0,1,0.01),Math.sin(k*Math.PI)).normalize(); return k>0.5?o.lerp(b,(k-0.5)*2).normalize():o; }
  var s=Math.sin(th), p=Math.sin((1-k)*th)/s, q=Math.sin(k*th)/s;
  return o.set(a.x*p+b.x*q,a.y*p+b.y*q,a.z*p+b.z*q);
}
var BLUE=0x1d5fd8, ORANGE=0xd2570f, TEAL=0x067a69, DEEP=0x04584c;

/* ---------- floor ---------- */
var scene=new T.Scene(), cam=new T.PerspectiveCamera(30,1,0.1,120); scene.environment=S3.env; me.scene=scene; me.cam=cam;

function rrect(w,h,r){ var s=new T.Shape(), x=w/2, y=h/2; s.moveTo(-x+r,-y); s.lineTo(x-r,-y); s.absarc(x-r,-y+r,r,-Math.PI/2,0); s.lineTo(x,y-r); s.absarc(x-r,y-r,r,0,Math.PI/2); s.lineTo(-x+r,y); s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI); s.lineTo(-x,-y+r); s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5); return s; }
function slab(shape,d,b){ var g=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:5,curveSegments:18}); g.translate(0,0,-(d-2*b)/2); return g; }
function gloss(c,r,cc){ return new T.MeshPhysicalMaterial({color:c,roughness:r===undefined?0.42:r,clearcoat:cc===undefined?0.18:cc,clearcoatRoughness:0.35,envMapIntensity:0.5}); }
function mesh(g,m,x,y,z,cast){ var o=new T.Mesh(g,m); o.position.set(x||0,y||0,z||0); o.castShadow=!!cast; return o; }

(function(){                                                 /* the mint stage: a wide disc and a small plinth, both with a rounded edge */
  function disc(r,h,e){ var p=[new T.Vector2(r,0),new T.Vector2(r,(h-e)*0.5)], i; for(i=0;i<=8;i++) p.push(new T.Vector2(r-e+e*Math.cos(i/8*Math.PI/2),h-e+e*Math.sin(i/8*Math.PI/2))); p.push(new T.Vector2(0,h)); return new T.LatheGeometry(p,128); }
  var m=new T.MeshStandardMaterial({color:0x96c4b5,emissive:0x96c4b5,emissiveIntensity:0.16,roughness:0.9,envMapIntensity:0.5}), a=mesh(disc(5.5,0.1,0.05),m,0,-0.1,0), b=mesh(disc(1.02,0.24,0.05),new T.MeshStandardMaterial({color:0xaed4c8,emissive:0xaed4c8,emissiveIntensity:0.16,roughness:0.75,envMapIntensity:0.55}),0,0,0,true);
  a.receiveShadow=b.receiveShadow=true; scene.add(a,b);
  var f=mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:0.17,color:0x1e2226}),0,-0.1,0); f.rotation.x=-Math.PI/2; f.receiveShadow=true; scene.add(f);
})();

/* ---------- textures ---------- */
var need=true, left=0, ORIGIN=V();                                        /* need: draw a frame even if nothing moved */
function tex(k){ var t=new T.Texture(), i=new Image(); left++; S3.pics.push(new Promise(function(ok){ function put(){ t.image=i; t.needsUpdate=true; left--; need=true; ok(); } i.onerror=ok; i.onload=function(){ if(i.decode) i.decode().then(put,put); else put(); }; })); i.src=IMG[k]; t.colorSpace=T.SRGBColorSpace; t.anisotropy=Math.min(8,R3.capabilities.getMaxAnisotropy()); return t; }

/* ---------- the character: geometry of mascots.body / studio_skin.gen ---------- */
var S=0.66, ORG=V(0,0.24+0.86*S,0), body=new T.Group(), face=new T.Group(), eyes=[], pups=[], mouth={};
(function(){
  body.position.copy(ORG); body.scale.setScalar(S); scene.add(body);
  var o=rrect(2,1.72,0.22); o.holes.push(new T.Path(rrect(1.78,1.5,0.15).getPoints(18)));
  body.add(mesh(slab(o,0.62,0.05),gloss(DEEP,0.4),0,0,0,true));
  body.add(mesh(slab(rrect(1.84,1.56,0.16),0.48,0.02),gloss(TEAL,0.5),0,0,0,true));
  var hill=new T.Shape(); hill.moveTo(-0.92,-0.78); [[-0.42,-0.36],[-0.1,-0.6],[0.35,-0.2],[0.92,-0.78]].forEach(function(p){ hill.lineTo(p[0],p[1]); });
  body.add(mesh(slab(hill,0.06,0.012),gloss(0x056354,0.55),0,0,0.245));
  face.position.z=0.27; body.add(face);
  var white=gloss(0xffffff,0.22,0.6), ink=gloss(0x161823,0.2,0.8), dark=gloss(0x04443b,0.5); white.envMapIntensity=0.72;
  var ball=new T.SphereGeometry(1,40,28);
  [-0.36,0.36].forEach(function(x){
    var e=new T.Group(), w=mesh(ball,white), p=new T.Group(), b=mesh(ball,ink), h=mesh(ball,new T.MeshBasicMaterial({color:0xffffff}),0.036,0.04,0.03);
    e.position.set(x,0.14,0); w.scale.set(0.2,0.224,0.075); b.scale.set(0.108,0.108,0.03); h.scale.set(0.03,0.03,0.012); p.add(b,h); e.add(w,p); face.add(e); eyes.push(e); pups.push(p);
  });
  function tube(cx,cy,rx,ry,a,b,m,r){ var pts=[],i,t; for(i=0;i<=24;i++){ t=(a+(b-a)*i/24)*DEG; pts.push(V(cx+rx*Math.cos(t),cy+ry*Math.sin(t),0)); } var g=new T.Group(), q=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,r,12),m); g.add(q); [pts[0],pts[24]].forEach(function(p){ var c=mesh(ball,m,p.x,p.y,0); c.scale.setScalar(r); g.add(c); }); return g; }
  function at(n,g,y){ var o=new T.Group(); g.position.y-=y; o.position.set(0,y,0.012); o.add(g); face.add(o); mouth[n]={o:o,k:0}; }
  at('smile',tube(0,-0.26,0.28,0.24,200,340,white,0.036),-0.42);
  at('sad',tube(0,-0.52,0.22,0.18,25,155,white,0.036),-0.4);
  var w=new T.Group(), wm=mesh(ball,white,0,-0.37,0); wm.scale.set(0.1,0.112,0.05); w.add(wm); at('wow',w,-0.37);
  var br=new T.Group(); [-1,1].forEach(function(g){ var c=new T.LineCurve3(V(g*0.18,0.5,0),V(g*0.54,0.41,0)); br.add(mesh(new T.TubeGeometry(c,2,0.03,10),dark)); [c.v1,c.v2].forEach(function(p){ var b=mesh(ball,dark,p.x,p.y,0); b.scale.setScalar(0.03); br.add(b); }); }); at('brow',br,0.45);
  var bd=new T.Group(), c=mesh(new T.CylinderGeometry(0.27,0.27,0.1,48),dark,0,0,0,true); c.rotation.x=Math.PI/2; bd.add(c);
  bd.add(mesh(new T.PlaneGeometry(0.5,0.5),new T.MeshBasicMaterial({map:tex('theta'),transparent:true}),0,0,0.053)); bd.position.set(0.86,-0.56,0.34); body.add(bd);
})();
function setMood(m,dt){ ['smile','sad','wow','brow'].forEach(function(n){ var q=mouth[n], on=(n===m || (n==='brow' && m==='sad'))?1:0; if(RM) q.k=on; else glide(q,'k',on,20,dt); still(q,'k',on,0.004); q.o.visible=q.k>0.02; q.o.scale.set(Math.max(q.k,0.02),Math.max(q.k,0.02),1); }); }

/* ---------- training images around the model ---------- */
var RAD=4.25, LEN=3.05, CARD=1.2;
/* one direction per kind; the pairs the story uses are far apart: dog-cat 108 deg, 49-81 91 deg */
var KIND={ dog:[-0.967,0.22,-0.15], n49:[-0.357,0.671,-0.65], cat:[0.36,0.80,0.45], n81:[0.939,0.25,-0.25] };
var LIST=[['dog1','dog',0.2,0.74,'golden retriever, sitting'],['dog2','dog',0.2,-0.7,'golden retriever, running'],['dog4','dog',-1.2,0.06,'corgi'],
  ['cat1','cat',-0.72,0.32,'orange cat'],['cat2','cat',0.72,0.5,'black cat'],['cat3','cat',0.16,-0.98,'white cat'],
  ['n49a','n49',0,0.68,'49'],['n49b','n49',-0.78,-0.74,'49 in a serif font'],['n49c','n49',0.78,-0.74,'49 in a script font'],
  ['n81a','n81',-0.08,0.74,'81'],['n81b','n81',-0.08,-0.7,'81 in a serif font'],['n81c','n81',1.32,0.06,'81 in a script font']];
var cards=[], by={}, slabG=slab(rrect(CARD,CARD,0.07),0.07,0.016), rimG=slab(rrect(CARD+0.13,CARD+0.13,0.12),0.05,0.016), photoG=new T.ShapeGeometry(rrect(CARD-0.1,CARD-0.1,0.035),8), pickG=new T.PlaneGeometry(CARD+0.2,CARD+0.2);
(function(){ var p=photoG.attributes.position, u=photoG.attributes.uv, w=CARD-0.1; for(var i=0;i<p.count;i++) u.setXY(i,p.getX(i)/w+0.5,p.getY(i)/w+0.5); })();
LIST.forEach(function(l){
  var home=V().fromArray(KIND[l[1]]).normalize().multiplyScalar(RAD); home.x+=l[2]; home.y+=l[3]; var rad=home.length(); home.normalize();
  var g=new T.Group(), paper=new T.MeshStandardMaterial({color:0xa0a0a0,emissive:0xffffff,emissiveIntensity:0.68,roughness:0.9,envMapIntensity:0.6,transparent:true}), pic=new T.MeshBasicMaterial({map:tex(l[0]),transparent:true}), rim=new T.MeshStandardMaterial({color:BLUE,roughness:0.5,transparent:true,opacity:0});
  var s=mesh(slabG,paper,0,0,0,true), q=mesh(photoG,pic,0,0,0.0365), r=mesh(rimG,rim,0,0,-0.03), hit=mesh(pickG,new T.MeshBasicMaterial({visible:false})); q.renderOrder=2; s.renderOrder=1;
  g.add(r,s,q,hit); scene.add(g);
  var o={k:l[0],kind:l[1],name:l[4],home:home,dir:home.clone(),rad:rad,rad0:rad,g:g,paper:paper,pic:pic,rim:rim,hit:hit,a:0,s:0.84,r:0,v:V()}; hit.userData.c=o; cards.push(o); by[l[0]]=o;
});

/* ---------- arrows and the wedge between them ---------- */
function mkArrow(col){
  var g=new T.Group(), m=gloss(col,0.36,0.5), s=mesh(new T.CylinderGeometry(0.052,0.052,1,24),m,0,0,0,true), h=mesh(new T.ConeGeometry(0.15,0.38,36),m,0,0,0,true); g.add(s,h); g.position.copy(ORG); scene.add(g);
  return {g:g,s:s,h:h,dir:V(0,1,0),len:0,fat:1};
}
function putArrow(a){ var L=a.len; a.g.visible=L>0.5; if(!a.g.visible) return; var b=L-0.36; a.s.scale.set(a.fat,b,a.fat); a.s.position.y=b/2; a.h.position.y=L-0.19; a.h.scale.set(a.fat,1,a.fat); a.g.quaternion.setFromUnitVectors(UP,a.dir); }
var SAME=29;                                                  /* degrees: images of one kind are at most 21 apart, others at least 37 (checked) */
var A={b:mkArrow(BLUE),o:mkArrow(ORANGE)}, BASE=ORG.clone();      /* BASE: where the arrows start, just behind the character */
var NW=40, wg=new T.BufferGeometry(), eg=new T.BufferGeometry(), W1=1.55, W0=1.5;
wg.setAttribute('position',new T.BufferAttribute(new Float32Array((NW+2)*3),3)); eg.setAttribute('position',new T.BufferAttribute(new Float32Array((NW+1)*6),3));
(function(){ var i,a=[],b=[]; for(i=0;i<NW;i++){ a.push(0,i+1,i+2); b.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2); } wg.setIndex(a); eg.setIndex(b); })();
var wm=new T.MeshBasicMaterial({color:BLUE,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}), em=new T.MeshBasicMaterial({color:BLUE,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false});
var wedge=new T.Mesh(wg,wm), edge=new T.Mesh(eg,em); wedge.position.copy(ORG); edge.position.copy(ORG); wedge.frustumCulled=edge.frustumCulled=false; wedge.renderOrder=3; edge.renderOrder=4; scene.add(wedge,edge);
var tv=V(), CB=new T.Color(BLUE), CO=new T.Color(ORANGE);
function putWedge(k,sim){
  wedge.visible=edge.visible=k>0.01; if(!wedge.visible) return;
  var p=wg.attributes.position, q=eg.attributes.position, i; p.setXYZ(0,0,0,0);
  for(i=0;i<=NW;i++){ slerp(A.b.dir,A.o.dir,i/NW,tv); p.setXYZ(i+1,tv.x*W1,tv.y*W1,tv.z*W1); q.setXYZ(2*i,tv.x*W0,tv.y*W0,tv.z*W0); q.setXYZ(2*i+1,tv.x*W1,tv.y*W1,tv.z*W1); }
  p.needsUpdate=q.needsUpdate=true; wm.color.copy(CO).lerp(CB,sim); em.color.copy(wm.color); wm.opacity=0.2*k; em.opacity=0.75*k;
}

function reach(d){ var a=0,b=0; cards.forEach(function(c){ var w=Math.exp(70*(d.dot(c.dir)-1)); a+=w*c.rad; b+=w; }); return b<1e-9?LEN:cl(a/b-1.14,2.35,3.3); }   /* arrows end a little before the image they point at */

/* ---------- the story: which arrows, which images, where the camera stands ---------- */
var near81=by.n49a.home.clone().multiplyScalar(by.n49a.rad).add(V(1.42,0.1,0)), nearR=near81.length(); near81.normalize();              /* where the wrong answer goes when it pulls the same way */
var BEATS=[
  {b:'dog1',o:null,bl:0,yaw:20,pitch:3,see:[],mood:'smile'},
  {b:'dog1',o:null,bl:1,yaw:-10,pitch:9,see:['dog1'],mood:'smile'},
  {b:'dog1',o:'dog2',bl:1,yaw:-34,pitch:7,see:['dog1','dog2'],mood:null},
  {b:'dog1',o:'cat1',bl:1,yaw:6,pitch:12,see:['dog1','cat1'],mood:null},
  {b:'n49a',o:'n49b',bl:1,yaw:26,pitch:3,see:['n49a','n49b'],mood:null,num:1},
  {b:'n49a',o:'n81a',bl:1,yaw:4,pitch:14,see:['n49a','n81a'],mood:null,num:1},
  {b:'n49a',o:'n81a',bl:1,yaw:-24,pitch:5,see:['n49a','=near'],mood:'sad',num:1,near:1,bad:1},
  {b:'dog1',o:'cat1',bl:1,yaw:0,pitch:10,see:null,mood:null,free:1}
], NB=BEATS.length-1, TAIL=0.7;
function beatDir(b,w){ var k=b[w]; return k===null?null:(b.near && k==='n81a')?near81:by[k].home; }

/* the camera stands at yaw, pitch; distance and centre are found so that all points of a beat fit into the free part of the stage */
var W=1, H=1, stick=0, shots=[], tanF=Math.tan(15*DEG);
function axes(yaw,pitch){ var y=yaw*DEG, p=pitch*DEG, f=V(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)), r=V(Math.cos(y),0,-Math.sin(y)); return {f:f,r:r,u:V().crossVectors(f,r)}; }
function fit(yaw,pitch,pts,box,min){
  var a=axes(yaw,pitch), c=V(0,1.2,0), d=12, asp=W/H, q=V(), n, i;
  for(n=0;n<40;n++){
    var x0=9,x1=-9,y0=9,y1=-9;
    for(i=0;i<pts.length;i++){ q.copy(pts[i]).sub(c); var z=(d-q.dot(a.f))*tanF, x=q.dot(a.r)/(z*asp), y=q.dot(a.u)/z; x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); }
    var k=Math.max((x1-x0)/(box[1]-box[0]),(y1-y0)/(box[3]-box[2]));
    c.addScaledVector(a.r,((x0+x1)-(box[0]+box[1]))/2*d*tanF*asp*0.8).addScaledVector(a.u,((y0+y1)-(box[2]+box[3]))/2*d*tanF*0.8);
    d*=Math.pow(cl(k,0.5,2),0.6);
  }
  if(d<min) d=min;
  return {yaw:yaw,pitch:pitch,d:d,c:c};
}
function around(p,r){ var o=[],i; for(i=0;i<8;i++) o.push(V(p.x+(i&1?r:-r),p.y+(i&2?r:-r),p.z+(i&4?r:-r)*0.4)); return o; }
function layout(){
  S3.measure(me); W=me.W; H=me.H; stick=me.stick; cam.aspect=W/H; cam.updateProjectionMatrix();
  var capH=cap.offsetHeight+capB(), low=-1+2*capH/H+0.03, top=1-2*Math.max(16,H*0.03)/H, side=1-2*(W<700?10:26)/W;
  shots=BEATS.map(function(b,i){
    var pts;
    if(i===0){ pts=around(ORG,0.86); return fit(b.yaw,b.pitch,pts,[-0.62*Math.min(1,H/W*1.1),0.62*Math.min(1,H/W*1.1),low+0.06,top-0.1],3); }
    pts=[V(-0.75,0,0),V(0.75,0,0),V(0,0,0.8)].concat(around(ORG,0.8));
    (b.see||cards.map(function(c){ return c.k; }).filter(function(k){ return W/H>0.95 || (k!=='dog4' && k!=='n81c'); })).forEach(function(k){ var nr=k==='=near', d=nr?near81:by[k].home; pts=pts.concat(around(ORG.clone().addScaledVector(d,nr?nearR:by[k].rad),CARD*(b.see?0.64:0.55))); });
    return fit(b.yaw,b.pitch,pts,[-side,side,low,b.num?top-2*Math.min(48,H*0.07)/H:top],4.5);
  });
  need=true;
}
function capB(){ return parseFloat(getComputedStyle(cap).bottom)||20; }

/* ---------- viewer input ---------- */
var cap=root.querySelector('.gs3-cap'), lines=[].slice.call(root.querySelectorAll('.gs3-l')), ver=root.querySelector('.gs3-v'), verT=ver.querySelector('span'), tools=root.querySelector('.gs3-t'), tb=[].slice.call(tools.querySelectorAll('button')), lab={b:root.querySelector('.gs3-g.b'),o:root.querySelector('.gs3-g.o')};
var orb={x:0,y:0,tx:0,ty:0}, hov={x:0,y:0,tx:0,ty:0}, drag=null, act='o', hot=null;
/* own: what the viewer chose. It takes over from the story (w goes to 1) and gives way when the page is scrolled on */
var own={w:0,on:0,at:0,b:{k:'dog1',from:V(),to:by.dog1.home.clone(),dir:by.dog1.home.clone(),t:1},o:{k:'cat1',from:V(),to:by.cat1.home.clone(),dir:by.cat1.home.clone(),t:1}};
function turn(w,k){ var q=own[w]; q.k=k; q.from.copy(A[w].dir); q.dir.copy(q.from); q.to.copy(by[k].home); q.t=0; }
function take(){ if(own.on) return; own.on=1; own.at=sc.raw; ['b','o'].forEach(function(w){ var b=BEATS[Math.round(pd)], k=b[w]||(w==='o'?'cat1':'dog1'); own[w].k=k; own[w].from.copy(A[w].dir); own[w].dir.copy(A[w].dir); own[w].to.copy(by[k].home); own[w].t=0; }); }
function choose(k,w){ take(); w=w||act; var z=w==='b'?'o':'b'; if(own[z].k===k) turn(z,own[w].k); turn(w,k); }
function setAct(w){ act=w; tb.forEach(function(b){ b.setAttribute('aria-pressed',b.getAttribute('data-w')===w?'true':'false'); }); need=true; }
tb.forEach(function(b){ b.addEventListener('click',function(){ setAct(b.getAttribute('data-w')); }); });
(function(){                                                 /* the images as buttons for the keyboard */
  var ul=root.querySelector('.gs3-k'); cards.forEach(function(c){ var b=document.createElement('button'); b.type='button'; b.textContent='Point the arrow at: '+c.name; b.addEventListener('click',function(){ choose(c.k); }); b.addEventListener('focus',function(){ hot=c; need=true; }); b.addEventListener('blur',function(){ if(hot===c) hot=null; need=true; }); ul.appendChild(b); });
})();
var ray=new T.Raycaster(), nd=new T.Vector2();
function xy(e){ var r=cv.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; }
function aim(p){ nd.set(p.x/W*2-1,1-p.y/H*2); ray.setFromCamera(nd,cam); }
function cardAt(p){ aim(p); var h=ray.intersectObjects(cards.map(function(c){ return c.hit; }),false); return h.length?h[0].object.userData.c:null; }
function toScreen(v){ var q=v.clone().project(cam); return {x:(q.x+1)/2*W,y:(1-q.y)/2*H}; }
function tipAt(p,touch){ var best=null, bd=touch?40:26; ['b','o'].forEach(function(w){ var a=A[w]; if(a.len<LEN*0.8) return; var s=toScreen(BASE.clone().addScaledVector(a.dir,a.len-0.15)), d=Math.hypot(s.x-p.x,s.y-p.y); if(d<bd){ bd=d; best=w; } }); return best; }
function dragTip(w,p){                                       /* the point of the sphere of images under the pointer, on the side the arrow is on */
  aim(p); var o=ray.ray.origin.clone().sub(ORG), d=ray.ray.direction, b=o.dot(d), c=o.lengthSq()-RAD*RAD, q=b*b-c, cur=own[w].dir, n;
  if(q<=0) n=o.addScaledVector(d,-b); else { q=Math.sqrt(q); var n1=o.clone().addScaledVector(d,-b-q), n2=o.clone().addScaledVector(d,-b+q); n=n1.dot(cur)>n2.dot(cur)?n1:n2; }
  n.normalize(); if(n.y<0.04){ n.y=0.04; n.normalize(); } own[w].goal=n;
}
cv.addEventListener('touchstart',function(e){ var t=e.touches[0]; if(e.touches.length===1 && tipAt(xy(t),true)) e.preventDefault(); },{passive:false});
cv.addEventListener('pointerdown',function(e){
  if(e.button) return; var p=xy(e), w=tipAt(p,e.pointerType==='touch');
  drag={id:e.pointerId,x:p.x,y:p.y,px:p.x,py:p.y,far:0,tip:w,card:w?null:cardAt(p)};
  if(w){ take(); setAct(w); own[w].t=1; own[w].dir.copy(A[w].dir); dragTip(w,p); }
  try{ cv.setPointerCapture(e.pointerId); }catch(x){} cv.classList.add('grab');
});
cv.addEventListener('pointermove',function(e){
  var p=xy(e);
  if(drag && drag.id===e.pointerId){
    drag.far=Math.max(drag.far,Math.hypot(p.x-drag.x,p.y-drag.y));
    if(drag.tip) dragTip(drag.tip,p);
    else if(drag.far>5){ orb.at=sc.raw; orb.tx=cl(orb.tx-(p.x-drag.px)*0.28,-105,105); orb.ty=cl(orb.ty+(p.y-drag.py)*0.18,-12,52); }
    drag.px=p.x; drag.py=p.y; need=true; return;
  }
  if(e.pointerType==='touch') return;
  hov.tx=p.x/W*2-1; hov.ty=p.y/H*2-1; hq=p; need=true;
});
function up(e){
  if(!drag || drag.id!==e.pointerId) return; var d=drag; drag=null; cv.classList.remove('grab');
  if(d.tip){ var q=own[d.tip], best=null, m=-2; cards.forEach(function(c){ var v=c.home.dot(q.goal||q.dir); if(v>m && own[d.tip==='b'?'o':'b'].k!==c.k){ m=v; best=c; } }); q.goal=null; turn(d.tip,best.k); }
  else if(d.card && d.far<7 && e.type!=='pointercancel') choose(d.card.k);
  need=true;
}
cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',function(){ hov.tx=hov.ty=0; hq=null; hot=null; need=true; });

/* ---------- one frame ---------- */
var pd=0, sc=S3.scrub(NB), hq=null, en={e:0}, enter=0, shown=-1, verK=0, sim=0, blink=3, bt=0, lk={x:0,y:0}, ty_={y:0}, SM={k:0}, turnY=0, D1=V(), D2=V(), eye=V(), look=V(), lastKey='';
function target(){ var r=root.getBoundingClientRect(), range=Math.max(1,r.height-H); enter=cl((r.top-stick)/H,0,1); return cl((stick-r.top)/range*(NB+TAIL),0,NB); }
function tick(dt,fix){
  if(me.need){ me.need=false; need=true; }
  var p=target(), e0, hc, ht; pd=sc.go(p,dt,fix!==undefined); if(RM || fix!==undefined) en.e=fix===undefined?enter:fix; else { glide(en,'e',enter,14,dt); still(en,'e',enter,0.0004); } e0=en.e;
  if(hq && !drag){ ht=tipAt(hq); hot=ht?null:cardAt(hq); hq=null; cv.style.cursor=ht?'grab':hot?'pointer':''; }
  /* where we are between two beats: v for the camera, u for the things in the scene */
  var i=cl(Math.floor(pd),0,NB-1), v=pd-i, u=S3.sm((v-0.08)/0.84), a=BEATS[i], b=BEATS[i+1], nowB=u<0.5?a:b, bi=u<0.5?i:i+1;
  if(own.on && Math.abs(p-own.at)>(nowB.free?0.9:0.3)) own.on=0;
  if(orb.at!==undefined && Math.abs(p-orb.at)>0.3){ orb.tx=orb.ty=0; orb.at=undefined; }
  if(RM) own.w=own.on; else glide(own,'w',own.on,12,dt); still(own,'w',own.on,0.002);
  ['b','o'].forEach(function(w){ var q=own[w]; if(q.goal){ slerp(q.dir,q.goal,1-Math.exp(-22*dt),D1); q.dir.copy(D1).normalize(); } else if(q.t<1){ q.t=RM?1:Math.min(1,q.t+dt/0.75); slerp(q.from,q.to,io(q.t),q.dir); } });

  /* arrows */
  var db=slerp(beatDir(a,'b'),beatDir(b,'b'),u,D1), oa=beatDir(a,'o')||beatDir(a,'b'), ob=beatDir(b,'o')||beatDir(b,'b'), dd=slerp(oa,ob,u,D2);
  var la=mix(a.bl,b.bl,io(u*1.15)), lo=mix(a.o?1:0,b.o?1:0,io(u*1.15));
  if(own.w>0){ db=slerp(db,own.b.dir,io(own.w)); dd=slerp(dd,own.o.dir,io(own.w)); la=Math.max(la,own.w); lo=Math.max(lo,own.w); }
  A.b.dir.copy(db).normalize(); A.o.dir.copy(dd).normalize(); A.b.len=reach(A.b.dir)*la; A.o.len=reach(A.o.dir)*lo;
  ['b','o'].forEach(function(w){ var f=(drag && drag.tip===w)?1.3:1; if(RM) A[w].fat=f; else { glide(A[w],'fat',f,20,dt); still(A[w],'fat',f,0.001); } putArrow(A[w]); });
  var ang=Math.acos(cl(A.b.dir.dot(A.o.dir),-1,1))/DEG, same=ang<SAME, s1=same?1:0; if(RM) SM.k=s1; else glide(SM,'k',s1,17,dt); still(SM,'k',s1,0.003); sim=cl(SM.k,0,1);
  var bad=nowB.bad && own.w<0.5, pair=io((lo-0.75)*4); putWedge(pair,bad?0:sim);

  /* images: the ones in play come forward, the rest step back */
  var free=own.w>0.5?1:mix(a.free?1:0,b.free?1:0,u), kb=own.w>0.5?own.b.k:nowB.b, ko=own.w>0.5?own.o.k:nowB.o, moving=false;
  var n=mix(a.near?1:0,b.near?1:0,u)*(1-own.w);
  slerp(by.n81a.home,near81,n,by.n81a.dir); by.n81a.rad=mix(by.n81a.rad0,nearR,n);
  var play=[]; cards.forEach(function(c){ c.v.copy(c.g.position).applyMatrix4(cam.matrixWorldInverse); if((c.k===kb && la>0.5)||(c.k===ko && lo>0.5)) play.push(c); });
  cards.forEach(function(c){
    var inB=(c.k===kb && la>0.5), inO=(c.k===ko && lo>0.5), on=inB||inO, ta=on?1:bi===0?0.0:free>0.5?1:0.34, ts=on?1.07:free>0.5?0.94:0.84, th=(c===hot && !drag)?1:0, tr=on?1:0;
    if(on) c.rim.color.setHex(inB?BLUE:ORANGE); else if(th){ c.rim.color.setHex(act==='b'?BLUE:ORANGE); tr=0.55; }
        if(!on && ta>0) play.forEach(function(q){ if(c.v.z>q.v.z && Math.abs(c.v.x/c.v.z-q.v.x/q.v.z)<CARD*0.5*(1/-c.v.z+1/-q.v.z) && Math.abs(c.v.y/c.v.z-q.v.y/q.v.z)<CARD*0.5*(1/-c.v.z+1/-q.v.z)) ta=free>0.5?0.3:0; });
    var r=RM?60:14; glide(c,'a',ta,r,dt); glide(c,'s',ts+0.05*th,r,dt); glide(c,'r',tr,r,dt); c.a=cl(c.a,0,1); c.r=cl(c.r,0,1);
    if(Math.abs(c.a-ta)+Math.abs(c.s-ts-0.05*th)+Math.abs(c.r-tr)>0.004) moving=true;
    c.g.visible=c.a>0.02; c.paper.opacity=c.pic.opacity=c.a; c.rim.opacity=c.r*c.a; c.rim.visible=c.r>0.01; c.g.children[1].castShadow=c.a>0.6; c.g.scale.setScalar(c.s);
    c.g.position.copy(ORG).addScaledVector(c.dir,c.rad+(1-c.s)*1.2);
  });

  /* camera */
  if(!drag || drag.tip){ glide(hov,'x',hov.tx,6,dt); glide(hov,'y',hov.ty,6,dt); }
  if(RM){ orb.x=orb.tx; orb.y=orb.ty; } else { glide(orb,'x',orb.tx,drag?22:9,dt); glide(orb,'y',orb.ty,drag?22:9,dt); } var P=S3.path(shots,i,v);
  var par=RM||COARSE?0:1, yaw=P.yaw+orb.x+hov.x*2.2*par+(RM?0:e0*26), pit=cl(P.pitch+orb.y+hov.y*1.3*par+(RM?0:e0*10),1.2,64), far=Math.min(1,Math.abs(orb.x)/60+Math.max(0,orb.y)/60);
  var d=P.d+Math.sin(Math.PI*u)*0.9*(i>0?1:0)+(RM?0:e0*1.5), c=look.copy(P.c);
  if(far>0){ var all=shots[NB]; d=mix(d,Math.max(d,all.d*0.98),far); c.lerp(V(0,all.c.y,0),far); }
  var ax=axes(yaw,pit); eye.copy(c).addScaledVector(ax.f,d); cam.position.copy(eye); cam.lookAt(c); cam.updateMatrixWorld();
  cards.forEach(function(q){ var s=q.g.position.x/RAD; q.g.rotation.set(-pit*DEG*0.5,yaw*DEG*0.72-s*0.2,0,'YXZ'); });

  /* the character: turns a little to what pulls it, eyes on the newest target */
  var o=lo>0.5?A.o.dir:A.b.dir, wt=la>0.5?1:0, by_=yaw*0.62+(wt?cl(o.x,-1,1)*9:0); if(RM) ty_.y=by_; else glide(ty_,'y',by_,11,dt); turnY=ty_.y; body.rotation.set(-0.03,turnY*DEG,0);
  var ry=(yaw-turnY)*DEG*0.6, tx=wt?cl(o.x*Math.cos(yaw*DEG)-o.z*Math.sin(yaw*DEG),-1,1):cl(hov.x*0.9+Math.sin(ry)*0.8,-1,1), ty=wt?cl(o.y*1.05-0.1,-1,1):cl(-hov.y*0.8,-1,1);
  if(RM){ lk.x=tx; lk.y=ty; } else { glide(lk,'x',tx,13,dt); glide(lk,'y',ty,13,dt); } var ln=Math.max(1,Math.hypot(lk.x,lk.y)), ex=lk.x/ln*0.084, ey=lk.y/ln*0.095;
  pups.forEach(function(q){ q.position.set(ex,ey,0.074*Math.sqrt(Math.max(0,1-ex*ex/0.04-ey*ey/0.05))); });
  blink-=dt; if(blink<0){ bt=0.16; blink=3+Math.random()*2.6; } if(bt>0) bt-=dt; var bk=(!RM && bt>0)?1-0.93*Math.sin(Math.PI*cl(bt/0.16,0,1)):1; eyes.forEach(function(q){ q.scale.y=bk; });
  setMood(nowB.mood && own.w<0.5?nowB.mood:lo<0.5?'smile':same?'smile':'wow',dt);

  BASE.set(-Math.sin(turnY*DEG)*0.24,0,-Math.cos(turnY*DEG)*0.24).add(ORG); A.b.g.position.copy(BASE); A.o.g.position.copy(BASE); wedge.position.copy(BASE); edge.position.copy(BASE);

  /* text */
  if(bi!==shown || own.on!==root._own){ shown=bi; root._own=own.on; var li=own.on?NB:bi; lines.forEach(function(l,j){ l.classList.toggle('on',j===li); l.setAttribute('aria-hidden',j===li?'false':'true'); }); tools.classList.toggle('on',!!(own.on||BEATS[bi].free)); root.classList.toggle('num',!!(BEATS[bi].num && !own.on)); }
  var vk=(same?'s':'d')+(bad?'x':''); if(vk!==lastKey){ lastKey=vk; verT.textContent=same?'similar directions':'different directions'; ver.style.color=same&&!bad?'#1d5fd8':'#c04c08'; }
  ver.classList.toggle('on',pair>0.6 && (own.on || u<0.06 || u>0.93));      /* no verdict while the story turns an arrow */
  ['b','o'].forEach(function(w){ var q=A[w], z=A[w==='b'?'o':'b'], el=lab[w], k=q.len>2.3 && bi>0; el.classList.toggle('on',k); if(!k) return;
    var m=toScreen(BASE.clone().addScaledVector(q.dir,q.len*0.62)), m2=toScreen(BASE.clone().addScaledVector(q.dir,q.len*0.72)), nx=m.y-m2.y, ny=m2.x-m.x, l=Math.hypot(nx,ny)||1, s=toScreen(BASE.clone().addScaledVector(z.dir,LEN*0.6)); nx/=l; ny/=l;
    var side=z.len>1?((s.x-m.x)*nx+(s.y-m.y)*ny>0?-1:1):(w==='b'?-1:1); nx*=side; ny*=side;
    el.style.transform='translate('+(m.x+nx*16).toFixed(1)+'px,'+(m.y+ny*16).toFixed(1)+'px) translate('+(-50+50*nx).toFixed(0)+'%,'+(-50+50*ny).toFixed(0)+'%)'; });

  /* draw only when something moves */
  var st=[pd,e0,yaw,pit,d,own.w,own.b.t,own.o.t,A.o.fat,A.b.fat,lk.x,lk.y,turnY,sim,mouth.smile.k,mouth.sad.k,mouth.wow.k].map(function(v){ return v.toFixed(4); }).join();
  var go=need || moving || bt>0 || !!drag || st!==tick.st; tick.st=st; need=left>0; return go;
}
if(COARSE) root.querySelector('.gs3-tap').textContent='Tap';
me.init=function(){ setAct('o'); layout(); pd=sc.go(target(),0,true); }; me.layout=layout; me.tick=tick; me.old=function(){ return sc.old(target()); }; me.draw=function(){ S3.light(scene,7,ORIGIN); R3.render(scene,cam); };
S3.add(me);
})();
