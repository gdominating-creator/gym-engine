// Keep the left navigation on iPhone without shrinking the whole desktop canvas.
// Native initial scale and no zoom limits preserve readable text and pinch zoom.
if(/iPhone|iPod/i.test(navigator.userAgent)||navigator.platform==='iPhone'){
  const viewport=document.querySelector('meta[name="viewport"]');
  if(viewport)viewport.content='width=device-width,initial-scale=1,viewport-fit=cover';
  document.documentElement.dataset.phoneLayout='desktop';
}
