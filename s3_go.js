/* s3_go.js -- last script: start the 3D scenes once all of them are registered */
(function(){ var S3=window.S3; if(!S3 || !S3.on) return; if(S3.COARSE) [].forEach.call(document.querySelectorAll('.gs3-tap'),function(e){ e.textContent='Tap'; }); S3.start(); })();
