(function(){
  var root=document.querySelector('#stylized-text'), stories=window.TSMC.stories, current=0;
  function show(index){
    current=(index+stories.length)%stories.length;
    var row=stories[current];
    root.querySelectorAll('img[data-mc]').forEach(function(el){
      var k=+el.dataset.mc;
      el.alt=el.closest('.mc-in') ? row.prefix : el.closest('.mc-ref') ? row.true : row.reads[k];
      el.src='img/tsmc/'+k+'-'+current+'.png';
    });
    root.querySelector('#mc-index').textContent=(current+1)+' of '+stories.length;
  }
  root.querySelector('[data-mc-prev]').addEventListener('click',function(){show(current-1);});
  root.querySelector('[data-mc-next]').addEventListener('click',function(){show(current+1);});
})();
