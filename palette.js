const gymPaletteDefaults={background:'#f4f5f0',surface:'#ffffff',text:'#203229',accent:'#203e30',sidebar:'#edf0e7'};
function normalizeGymPalette(value){const out={...gymPaletteDefaults};for(const name of Object.keys(out))if(/^#[0-9a-f]{6}$/i.test(value?.[name]))out[name]=value[name].toLowerCase();return out}
function gymRgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
function gymMix(a,b,t){const x=gymRgb(a),y=gymRgb(b);return '#'+x.map((v,i)=>Math.round(v*(1-t)+y[i]*t).toString(16).padStart(2,'0')).join('')}
function gymLuminance(hex){return gymRgb(hex).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0)}
function gymContrast(a,b){const x=gymLuminance(a),y=gymLuminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const gymThemeTokens=['fg','bg','surface','sidebar','strong','branddot','line','buttonline','cardline','surfaceborder','inputline','searchline','emptyline','badge','track','numberbg','inputbg','record','warm','secondary','trash','uploadline','uploadbg','previewbg','noticebg','noticefg','error','errorline',...Array.from({length:10},(_,i)=>'muted'+(i+1)),'on-accent','custom-accent'];
function applyGymTheme(theme,palette){
  const selected=['dark','custom'].includes(theme)?theme:'light',root=document.documentElement;
  for(const token of gymThemeTokens)root.style.removeProperty('--'+token);
  root.dataset.theme=selected;
  let background=selected==='dark'?'#111912':'#f4f5f0';
  if(selected==='custom'){
    const p=normalizeGymPalette(palette),line=gymMix(p.surface,p.text,.22),muted=gymMix(p.surface,p.text,.72),soft=gymMix(p.surface,p.accent,.10);
    background=p.background;
    const vars={fg:p.text,bg:p.background,surface:p.surface,sidebar:p.sidebar,strong:p.accent,branddot:p.accent,line,buttonline:line,cardline:line,surfaceborder:line,inputline:line,searchline:line,emptyline:line,badge:soft,track:soft,numberbg:soft,inputbg:gymMix(p.surface,p.background,.5),record:p.text,warm:muted,secondary:muted,trash:muted,uploadline:line,uploadbg:soft,previewbg:soft,noticebg:soft,noticefg:p.text,error:gymLuminance(p.surface)<.2?'#f2ad98':'#914d3b',errorline:line,'custom-accent':p.accent,'on-accent':gymContrast(p.accent,'#ffffff')>=gymContrast(p.accent,'#111912')?'#ffffff':'#111912'};
    for(let i=1;i<=10;i++)vars['muted'+i]=muted;
    for(const [token,value] of Object.entries(vars))root.style.setProperty('--'+token,value);
  }
  root.style.colorScheme=selected==='dark'||selected==='custom'&&gymLuminance(background)<.2?'dark':'light';
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=background;
  try{localStorage.setItem('gym-theme',selected)}catch{}
}
window.applyGymTheme=applyGymTheme;
try{const saved=JSON.parse(localStorage.getItem('forma-v1')||'{}');applyGymTheme(saved.settings?.theme||localStorage.getItem('gym-theme')||'light',saved.settings?.customPalette)}catch{applyGymTheme('light')}
