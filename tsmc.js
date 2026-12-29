// The staircase shows reference excerpts. The gallery below uses the original model panels.
(function(data){
  var cards=[1,12,0,14].map(function(id){
    var story=data.stories[id];
    // Keep complete sentences on both sides of the continuation boundary.
    return [story.prefix.split('. ').pop(), story.true.match(/^[^.!?]*[.!?]/)[0]];
  });
  var palette=['#643ab2','#017467','#b44321','#2655a2','#ab2463','#396b29','#5537ad','#007789'];
  var faces=['Arial, sans-serif','Georgia, serif','"Trebuchet MS", sans-serif',
             '"Arial Rounded MT Bold", Arial, sans-serif','Verdana, sans-serif',
             '"Courier New", monospace','"Chalkboard SE", sans-serif','Palatino, serif'];

  // Set the line breaks and glyph positions once, so the letters stay put during the reveal.
  data.layoutCard=function(ctx,index){
    var id=index%cards.length, pair=cards[id], seed=73+id, color=id;
    function random(){ seed=seed*16807%2147483647; return seed/2147483647; }
    function lines(text){
      var words=text.split(' ').map(function(word){
        var tint=palette[color%palette.length], width=0;
        color+=1+Math.floor(random()*2);
        var letters=Array.from(word,function(ch){
          ctx.font='bold '+Math.round(53+random()*8)+'px '+faces[Math.floor(random()*faces.length)];
          var g={ch:ch,font:ctx.font,tint:tint,x:width,dy:(random()-.5)*5,angle:(random()-.5)*.24};
          width+=ctx.measureText(ch).width+2.6;
          return g;
        });
        return {width:width,letters:letters};
      });
      var total=words.reduce(function(n,w){return n+w.width+21;},0);
      var left=0, cut=1, best=Infinity;
      for(var i=0;i<words.length-1;i++){
        left+=words[i].width+21;
        var diff=Math.abs(total-2*left);
        if(diff<best){best=diff;cut=i+1;}
      }
      return [words.slice(0,cut),words.slice(cut)];
    }
    function block(text,y){
      var rows=lines(text), glyphs=[], widest=0;
      rows.forEach(function(row,j){
        var start=0;
        row.forEach(function(word){
          word.letters.forEach(function(g){g.x+=start;g.row=j;glyphs.push(g);});
          start+=word.width+21;
        });
        widest=Math.max(widest,start-21);
      });
      var scale=Math.min(1.15,934/widest);
      glyphs.forEach(function(g){g.x=44+g.x*scale;g.y=y+g.row*76+g.dy;g.scale=scale;});
      return glyphs;
    }
    ctx.save();
    var opening=block(pair[0],147), answer=block(pair[1],399);
    ctx.restore();
    return {opening:opening,answer:answer};
  };

  data.paintCard=function(ctx,w,h,card,count){
    ctx.save();
    ctx.scale(w/1024,h/528);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,528);
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    function heading(label,y,color,rule){
      ctx.font='bold 38px Arial, sans-serif';ctx.fillStyle=color;
      ctx.fillText(label,44,y);
      var start=44+ctx.measureText(label).width+23;
      ctx.fillStyle=rule;ctx.fillRect(start,y-13,980-start,3);
    }
    heading('Opening',65,'#52427f','#ded8ee');
    heading('Continuation',317,'#006c61','#c3e2dc');
    function letter(g){
      ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.angle);
      ctx.scale(g.scale,g.scale);ctx.font=g.font;ctx.fillStyle=g.tint;
      ctx.fillText(g.ch,0,0);ctx.restore();
    }
    card.opening.forEach(letter);
    for(var i=0;i<count;i++) letter(card.answer[i]);
    ctx.restore();
  };
  var fallback=document.querySelector('#mc-card');
  var ctx=fallback && fallback.getContext('2d');
  if(ctx){
    var first=data.layoutCard(ctx,0);
    data.paintCard(ctx,fallback.width,fallback.height,first,first.answer.length);
  }
})(window.TSMC);

(function(){
  var root=document.querySelector('#stylized-text'), stories=window.TSMC.stories, current=0;
  function show(index){
    current=(index+stories.length)%stories.length;
    var row=stories[current];
    root.querySelectorAll('img[data-mc]').forEach(function(el){
      var k=+el.dataset.mc;
      el.alt=el.closest('.mc-in') ? row.prefix : el.closest('.mc-ref') ? row.true : row.reads[k];
      el.src='img/tsmc/'+k+'-'+current+'.png?v=best100k';
    });
    root.querySelector('#mc-index').textContent=(current+1)+' of '+stories.length;
  }
  root.querySelector('[data-mc-prev]').addEventListener('click',function(){show(current-1);});
  root.querySelector('[data-mc-next]').addEventListener('click',function(){show(current+1);});
})();
