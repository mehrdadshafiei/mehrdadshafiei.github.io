/* Demonstrations and field report viewer */
(()=>{'use strict';
const root=document.getElementById('fig4-lab');if(!root)return;
const $=n=>document.getElementById('f4-'+n),ns='http://www.w3.org/2000/svg',svg=$('network'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const labels=['t₁','t₂','t₃','tₙ'],names=['Video frames','Shared CNN','Channel attention','ConvLSTM memory','Frame attention','Output regression'];
const copies=[
'Consecutive images contain small changes caused by structural vibration. Four representative time steps are shown; each row follows the same processing path.',
'The same CNN is applied at every time step. Convolution, ReLU, batch normalization, and max pooling extract spatial feature maps while preserving a time sequence.',
'SFCA uses pooled channel statistics and the previous ConvLSTM hidden state to compute channel gains z. Brighter scaled strips represent stronger feature responses after weighting.',
'ConvLSTM combines the weighted feature maps with its recurrent memory. Purple arrows pass hidden and cell states forward in time; dashed amber paths show previous-hidden-state feedback to the next SFCA block.',
'TFFA assigns an importance weight α to each hidden state. The normalized weights sum to one and form the context c = Σ αₜhₜ. Adjust the scores to see the contribution paths change.',
'The aggregated context reaches the output regression layer, which estimates modal frequencies. Symbols f₁, f₂, … are shown because this explanatory animation has no trained model running.'
];
const defaults=[[.85,.35,.65],[.5,.9,.3],[.25,.65,.95],[.7,.4,.8]],responses=[[.8,.5,.7],[.55,.9,.35],[.3,.7,.95],[.75,.4,.85]];
let gains=defaults.map(a=>a.slice()),scores=[.7,1.5,.4,1.1],stage=0,selected=0,running=!motion.matches,visible=false,raf=0,last=0,elapsed=0;
function el(tag,attrs,parent=svg){const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));parent.appendChild(e);return e;}
function text(x,y,value,color='#b4cbe0',size=12,parent=svg){const t=el('text',{x,y,fill:color,'font-size':size,'text-anchor':'middle'},parent);t.textContent=value;return t;}
const defs=el('defs',{});for(const [id,col]of [['blue','#71b8ff'],['amber','#f4c567'],['purple','#b49aff'],['green','#72e5c3']]){const m=el('marker',{id:'f4-arrow-'+id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:6,markerHeight:6,orient:'auto'},defs);el('path',{d:'M0 0L10 5L0 10Z',fill:col},m);}
const cols=[65,223,410,635,839,1048],ys=[110,215,320,425],groups=[],maps=[],beamPaths=[],rowFrames=[],links=[],alphas=[],pips=[];
function path(d,color,width=1.5,dash='',arrow=''){return el('path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-dasharray':dash,...(arrow?{'marker-end':'url(#f4-arrow-'+arrow+')'}:{})});}
function cube(x,y,w,h,c,parent){el('path',{d:`M${x} ${y}l12 -9h${w}l-12 9Z`,fill:c,opacity:.8},parent);el('path',{d:`M${x+w} ${y}l12 -9v${h}l-12 9Z`,fill:c,opacity:.5},parent);return el('rect',{x,y,width:w,height:h,fill:c,stroke:'#b8ddff','stroke-opacity':.28},parent);}
cols.forEach((x,i)=>text(x,26,['VIDEO','CNN','SFCA → SCALED MAPS','ConvLSTM','TFFA','OUTPUT'][i],['#8dd8f5','#8dbdff','#edc56e','#bea8ff','#ffc97e','#8ce7b7'][i],12));
text(222,46,'Conv · ReLU · BN · Pool','#6e91b2',10);text(634,46,'Recurrent memory','#9d89c2',10);text(840,46,'All hidden states','#ad956e',10);
for(let r=0;r<4;r++){
const y=ys[r];rowFrames.push(el('rect',{x:10,y:y-41,width:750,height:80,rx:10,fill:'#122c40','fill-opacity':.25,stroke:'#335267','stroke-dasharray':'3 4'}));
text(28,y+56,labels[r],'#b2d8ee',11);
const row=[];
for(let i=0;i<4;i++)row.push(el('g',{}));groups.push(row);
for(let j=2;j>=0;j--){el('rect',{x:35-j*5,y:y-30+j*4,width:69,height:54,rx:3,fill:'#0c2836',stroke:'#37647c'},row[0]);}
el('path',{d:`M47 ${y-20}v35`,stroke:'#7696ac','stroke-width':3},row[0]);beamPaths.push(el('path',{d:`M48 ${y}Q73 ${y} 95 ${y-5}`,fill:'none',stroke:'#6fe2df','stroke-width':3},row[0]));
for(let j=0;j<4;j++)cube(140+j*27,y-28+j*5,22,56-j*10,['#547eaf','#52719e','#46638a','#32496e'][j],row[1]);
text(219,y+41,'shared weights','#6c94b8',9,row[1]);cube(335,y-22,36,43,'#9b711e',row[2]);
const strips=[];for(let c=0;c<3;c++){const x=427+c*21;cube(x,y-27,17,53,['#448ddd','#42c7c3','#c697e9'][c],row[2]);strips.push(row[2].lastChild);}maps.push(strips);
text(352,y+37,'zₜ,c','#e7c76a',11,row[2]);cube(602,y-22,57,44,'#7543ac',row[3]);text(631,y+6,'h'+labels[r].slice(1),'#f4e9ff',13,row[3]);
for(const [a,b,col,ar]of [[108,136,'#71b8ff','blue'],[271,329,'#71b8ff','blue'],[383,422,'#edc56e','amber'],[504,598,'#b49aff','purple']])path(`M${a} ${y}H${b}`,col,1.4,'',ar);
if(r<3){path(`M634 ${y+27}V${ys[r+1]-34}`,'#b49aff',2,'','purple');path(`M610 ${y+24}V${y+52}H352V${ys[r+1]-34}`,'#d5ac5e',1.2,'4 4','amber');}
const d=`M674 ${y}H${710+r*15}V${180+r*42}H800`;links.push(path(d,'#edbd68',2,'','amber'));alphas.push(text(748,ys[r]-10,'α'+labels[r].slice(1),'#f7cf89',11));
pips.push(el('circle',{cx:120,cy:y,r:4,fill:'#9cfff0',opacity:0}));
}
text(353,486,'Dashed paths: previous hidden state → next SFCA','#b49a6c',11);
const tffa=el('g',{});cube(804,151,63,187,'#b78022',tffa);text(836,235,'Σ αₜhₜ','#fff0c5',14,tffa);text(836,258,'context c','#ffdda0',11,tffa);
path('M882 245H927','#edbd68',2,'','amber');const context=el('g',{});for(let j=0;j<4;j++)cube(928+j*9,216,7,62,'#c98c49',context);path('M977 245H1007','#72e5c3',2,'','green');const out=el('g',{});cube(1014,169,67,151,'#326e46',out);['f₁','f₂','…','fₖ'].forEach((v,i)=>text(1048,200+i*29,v,'#d5ffe3',20,out));text(1048,353,'Modal','#a1d9b5',12);text(1048,371,'frequencies','#a1d9b5',12);
for(let i=0;i<6;i++){const b=document.createElement('button');b.type='button';b.textContent=(i+1)+' · '+names[i];b.addEventListener('click',()=>{pause();stage=i;elapsed=0;render();});$('steps').appendChild(b);}
for(let c=0;c<3;c++){const l=document.createElement('label');l.innerHTML='<span>Channel '+(c+1)+'</span><input id="f4-gain-'+c+'" type="range" min="0" max="100" step="1" aria-label="Channel '+(c+1)+' gain"><output id="f4-gain-value-'+c+'"></output>';$('channel-controls').appendChild(l);$('gain-'+c).addEventListener('input',e=>{gains[selected][c]=Number(e.target.value)/100;render();});}
for(let r=0;r<4;r++){const l=document.createElement('label');l.innerHTML='<span>'+labels[r]+' score</span><input id="f4-score-'+r+'" type="range" min="-20" max="30" step="1" aria-label="Attention score for '+labels[r]+'"><output id="f4-alpha-'+r+'"></output>';$('temporal-controls').appendChild(l);$('score-'+r).addEventListener('input',e=>{scores[r]=Number(e.target.value)/10;render();});}
function weights(){const exp=scores.map(s=>Math.exp(s-Math.max(...scores))),sum=exp.reduce((a,b)=>a+b,0);return exp.map(v=>v/sum);}
function render(){const alpha=weights();for(let r=0;r<4;r++){rowFrames[r].setAttribute('stroke',r===selected?'#70ddce':'#335267');rowFrames[r].setAttribute('fill-opacity',r===selected?.65:.15);for(let c=0;c<3;c++)maps[r][c].setAttribute('fill-opacity',String(.08+.92*gains[r][c]*responses[r][c]));groups[r].forEach((g,i)=>g.setAttribute('opacity',stage===i?1:.48));links[r].setAttribute('stroke-width',String(1+alpha[r]*8));links[r].setAttribute('opacity',stage>=4?.3+.7*alpha[r]:.2);alphas[r].textContent='α'+labels[r].slice(1)+' = '+alpha[r].toFixed(2);$('score-'+r).value=scores[r]*10;$('alpha-'+r).textContent=(alpha[r]*100).toFixed(1)+'%';}
[tffa,context,out].forEach((g,i)=>g.setAttribute('opacity',stage>=4+(i===2?1:0)?1:.4));
[...$('steps').children].forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===stage));});$('stage-title').textContent=(stage+1)+' / '+names[stage];$('stage-copy').textContent=copies[stage];$('frame-name').textContent=labels[selected];for(let c=0;c<3;c++){$('gain-'+c).value=Math.round(gains[selected][c]*100);$('gain-value-'+c).textContent=gains[selected][c].toFixed(2);}
$('channel-summary').textContent='Illustrative scaled responses: '+gains[selected].map((g,c)=>(g*responses[selected][c]).toFixed(2)).join(' · ');$('alpha-summary').textContent='Σ α = '+alpha.reduce((a,b)=>a+b,0).toFixed(3)+' · largest contribution: '+labels[alpha.indexOf(Math.max(...alpha))];animate();}
function animate(){const f=elapsed/2100;const starts=[35,140,335,602,804,1014],ends=[104,264,500,674,975,1081];pips.forEach((dot,r)=>{dot.setAttribute('opacity',running?.9:0);dot.setAttribute('cx',String(starts[stage]+(ends[stage]-starts[stage])*((f+r*.13)%1)));dot.setAttribute('cy',String(stage<4?ys[r]:245));const y=ys[r],delta=5*Math.sin(elapsed/300+r*1.4);beamPaths[r].setAttribute('d',`M48 ${y}Q73 ${y} 95 ${y+delta}`);});}
function sync(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;$('play').textContent=running?'Pause signal flow':'Play signal flow';$('play').setAttribute('aria-pressed',String(running));if(running&&visible&&!document.hidden)raf=requestAnimationFrame(tick);else animate();}
function pause(){running=false;sync();}
function tick(now){raf=0;if(!last)last=now;elapsed+=Math.min(now-last,80)*Number($('speed').value);last=now;if(elapsed>=2100){elapsed%=2100;stage=(stage+1)%6;render();}animate();if(running&&visible&&!document.hidden)raf=requestAnimationFrame(tick);}
$('play').addEventListener('click',()=>{running=!running;sync();});$('step').addEventListener('click',()=>{pause();stage=(stage+1)%6;elapsed=0;render();});$('reset').addEventListener('click',()=>{gains=defaults.map(a=>a.slice());scores=[.7,1.5,.4,1.1];stage=0;selected=0;elapsed=0;$('frame').value=0;$('speed').value=1;render();});$('frame').addEventListener('change',()=>{selected=Number($('frame').value);render();});
if('IntersectionObserver'in window)new IntersectionObserver(e=>{visible=e[0].isIntersecting;sync();},{threshold:.01}).observe(root);else visible=true;document.addEventListener('visibilitychange',sync);motion.addEventListener('change',()=>{if(motion.matches)pause();});render();sync();
})();

(() => {
  const panel = document.getElementById('pinn-paper-overview');
  const button = document.getElementById('pinn-motion');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = preference.matches;
  function sync() {
    panel.classList.toggle('pinn-paused', paused || document.hidden);
    button.textContent = paused ? 'Play animation' : 'Pause animation';
    button.setAttribute('aria-label', paused ? 'Play PINN animation' : 'Pause PINN animation');
    button.setAttribute('aria-pressed', String(!paused));
  }
  button.addEventListener('click', () => { paused = !paused; sync(); });
  preference.addEventListener('change', () => { paused = preference.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  sync();
})();

(() => {
 const panel = document.getElementById('ndechat-paper-overview');
 const preference = matchMedia('(prefers-reduced-motion: reduce)');
 const motion = document.getElementById('chatnde-motion');
 let paused = preference.matches, modality = 'ie', question = 'type';
 const samples = {
  ie: {caption:'Impact Echo map with a localized response anomaly near the upper section.', type:'Possible surface defect, including delamination.', location:'The anomalous response is near the upper section.', severity:'Possible structural weakness; further inspection is needed.'},
  gpr: {caption:'GPR attenuation map with a concentrated anomaly in the central and lower region.', type:'Possible deterioration indicated by increased attenuation.', location:'The highlighted attenuation anomaly is in the central and lower region.', severity:'The attenuation anomaly warrants review with the map scale and inspection context.'}
 };
 const questions = {type:'What type of defect is observed?',location:'Where is the anomalous region?',severity:'What does this indicate about condition?'};
 function tokens(el, text) {
  el.replaceChildren(...text.split(' ').map((word, i) => {
   const span = document.createElement('span'); span.textContent = word + ' '; span.style.setProperty('--token', i); return span;
  }));
 }
 function render() {
  panel.dataset.modality = modality;
  panel.querySelectorAll('[data-nde-modality]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ndeModality === modality)));
  panel.querySelectorAll('[data-nde-question]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ndeQuestion === question)));
  tokens(document.getElementById('chatnde-caption'), samples[modality].caption);
  document.getElementById('chatnde-question-text').textContent = questions[question];
  tokens(document.getElementById('chatnde-answer'), samples[modality][question]);
 }
 function sync() {
  panel.classList.toggle('chatnde-paused', paused || document.hidden);
  motion.textContent = paused ? 'Play animation' : 'Pause animation';
  motion.setAttribute('aria-pressed', String(!paused));
 }
 panel.querySelectorAll('[data-nde-modality]').forEach(b => b.addEventListener('click', () => {modality = b.dataset.ndeModality; render();}));
 panel.querySelectorAll('[data-nde-question]').forEach(b => b.addEventListener('click', () => {question = b.dataset.ndeQuestion; render();}));
 motion.addEventListener('click', () => {paused = !paused; sync();});
 preference.addEventListener('change', () => {paused = preference.matches; sync();});
 document.addEventListener('visibilitychange', sync);
 render(); sync();
})();

(() => {
 const panel=document.getElementById('vision-shm-overview');
 const button=document.getElementById('shm-motion');
 const slider=document.getElementById('shm-progress');
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=preference.matches, progress=preference.matches?100:0, frame=null, last=null, visible=true;
 const group=document.getElementById('shm-voxels');
 const cells=Array.from({length:112},(_,i)=>{
  const cell=document.createElementNS('http://www.w3.org/2000/svg','rect');
  cell.setAttribute('x',25+i%16*19.3);cell.setAttribute('y',56+Math.floor(i/16)*19.3);cell.setAttribute('width','19.3');cell.setAttribute('height','19.3');cell.setAttribute('stroke','#67b6ca');cell.setAttribute('stroke-width','.6');group.appendChild(cell);return cell;
 });
 function draw(){
  const fraction=progress/100, reveal=Math.max(0,(fraction-.2)/.8);
  cells.forEach((cell,i)=>{
   const x=i%16,y=Math.floor(i/16),inside=((x-6.7)**2/5.8+(y-3.1)**2/3.4)<1;
   const density=inside?1-reveal:.95;
   cell.setAttribute('fill',inside?`hsl(${193-density*7} 48% ${19+density*26}%)`:'#245165');
   cell.setAttribute('fill-opacity',inside?String(Math.max(.06,density)):'1');
   cell.setAttribute('stroke-opacity',inside?String(.2+.8*density):'1');
  });
  const stage=progress<20?0:progress<40?1:progress<85?2:3;
  const names=['Initial intact model','Map full-field responses to a common grid','Update stiffness with SIMP + MMA','Reconstruct the hidden damaged region'];
  document.getElementById('shm-status').textContent=names[stage];
  document.getElementById('shm-reconstruction-label').textContent=stage===3?'Reconstructed damaged region':stage===2?'Updating the stiffness distribution':'Initial intact model';
  document.getElementById('shm-damage-outline').setAttribute('opacity',String(Math.max(0,(fraction-.7)/.3)));
  document.getElementById('shm-residual').setAttribute('width',String(268*(1-.93*fraction)));
  for(let i=0;i<4;i++)document.getElementById('shm-stage-'+i).setAttribute('stroke',i===stage?'#94f6dc':'#3a5d70');
  slider.value=String(Math.round(progress));document.getElementById('shm-progress-value').textContent=Math.round(progress)+'%';
 }
 function animate(time){
  frame=null;if(paused||document.hidden||!visible){last=null;return;}
  if(last!==null)progress=Math.min(100,progress+Math.min(time-last,100)/180);
  last=time;draw();
  if(progress>=100){paused=true;sync();return;}
  frame=requestAnimationFrame(animate);
 }
 function sync(){
  const stopped=paused||document.hidden||!visible;
  panel.classList.toggle('shm-paused',stopped);button.textContent=paused?'Play animation':'Pause animation';button.setAttribute('aria-pressed',String(!paused));
  if(stopped&&frame!==null){cancelAnimationFrame(frame);frame=null;last=null;}
  if(!stopped&&frame===null)frame=requestAnimationFrame(animate);
 }
 button.addEventListener('click',()=>{paused=!paused;if(!paused&&progress>=100)progress=0;draw();sync();});
 document.getElementById('shm-replay').addEventListener('click',()=>{progress=0;paused=preference.matches;draw();sync();});
 slider.addEventListener('input',()=>{progress=Number(slider.value);paused=true;draw();sync();});
 preference.addEventListener('change',()=>{paused=preference.matches;if(paused)progress=100;draw();sync();});
 document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.02}).observe(panel);
 draw();sync();
})();

(() => {
 const panel=document.getElementById('modal-transfer-overview');
 const button=document.getElementById('dlvm-motion');
 const test=document.getElementById('dlvm-case');
 const mode=document.getElementById('dlvm-mode');
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const frequencies={baseline:[4.98,15.3,24.22,33.33,55.22,56.22,79.19,117.2,121.19],mass:[3.52,11.98,21.88,28.95,50.11,53.89,79.19,99.33,110.28]};
 let paused=preference.matches,phase=0,frame=null,last=null,visible=true;
 function render(){
  const values=frequencies[test.value], selected=Number(mode.value);
  document.getElementById('dlvm-result-title').textContent='Reported DLVM estimates · '+(test.value==='mass'?'added-mass':'baseline')+' top-view test (Hz)';
  document.getElementById('dlvm-frequencies').replaceChildren(...values.map((v,i)=>{
   const cell=document.createElement('div');cell.className='dlvm-frequency'+(i===selected?' dlvm-selected':'');
   const label=document.createElement('small');label.textContent='MODE '+(i+1);
   const value=document.createElement('b');value.textContent=v.toFixed(2);
   cell.append(label,value);return cell;
  }));
  document.getElementById('dlvm-added-mass').setAttribute('visibility',test.value==='mass'?'visible':'hidden');
  draw();
 }
 function draw(){
  const amplitude=14*Math.sin(phase);
  const points=Array.from({length:31},(_,i)=>{const u=i/30;return [(68+216*u).toFixed(2),(179+amplitude*u*u).toFixed(2)].join(',');});
  document.getElementById('dlvm-beam-motion').setAttribute('d','M'+points.join('L'));
  const offset=amplitude*.7;
  document.getElementById('dlvm-blade-motion').setAttribute('d',`M806 303Q${803+offset*.4} 218 ${813+offset} 145L${820+offset} 104 ${828+offset} 145Q${837+offset*.4} 218 834 303Z`);
  document.getElementById('dlvm-added-mass').setAttribute('transform',`translate(${offset} 0)`);
 }
 function animate(time){
  frame=null;if(paused||document.hidden||!visible){last=null;return;}
  if(last!==null)phase+=Math.min(time-last,100)/240;
  last=time;draw();frame=requestAnimationFrame(animate);
 }
 function sync(){
  const stopped=paused||document.hidden||!visible;panel.classList.toggle('dlvm-paused',stopped);
  button.textContent=paused?'Play animation':'Pause animation';button.setAttribute('aria-pressed',String(!paused));
  if(stopped&&frame!==null){cancelAnimationFrame(frame);frame=null;last=null;}
  if(!stopped&&frame===null)frame=requestAnimationFrame(animate);
 }
 test.addEventListener('change',render);mode.addEventListener('change',render);
 button.addEventListener('click',()=>{paused=!paused;sync();});
 preference.addEventListener('change',()=>{paused=preference.matches;sync();});document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.02}).observe(panel);
 render();sync();
})();

(() => {
 const panel=document.getElementById('bridge-rating-overview');
 const button=document.getElementById('femu-motion');
 const method=document.getElementById('femu-method');
 const slider=document.getElementById('femu-progress');
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=preference.matches,progress=preference.matches?100:0,frame=null,last=null,visible=true;
 const descriptions={hybrid:'FEMU-H combines strain, displacement and rotation with the first three identified natural frequencies.',static:'FEMU-S uses peak quasi-static strain, displacement and rotation measurements from live-load testing.',dynamic:'FEMU-D uses the first three natural frequencies identified from acceleration data through EFDD.'};
 function draw(){
  const measured=[],predicted=[],f=progress/100;
  for(let i=0;i<=60;i++){
   const u=i/60,x=510+425*u;
   const base=method.value==='static'?205-85*Math.sin(Math.PI*u):method.value==='dynamic'?190-65*Math.sin(5*Math.PI*u)*Math.exp(-u*1.8):200-70*Math.sin(Math.PI*u)+16*Math.sin(6*Math.PI*u);
   const mismatch=(1-f)*(30*Math.cos(2*Math.PI*u)+15);
   measured.push(x.toFixed(2)+','+base.toFixed(2));predicted.push(x.toFixed(2)+','+(base+mismatch).toFixed(2));
  }
  document.getElementById('femu-measured-curve').setAttribute('d','M'+measured.join('L'));
  document.getElementById('femu-model-curve').setAttribute('d','M'+predicted.join('L'));
  slider.value=String(Math.round(progress));document.getElementById('femu-progress-value').textContent=Math.round(progress)+'%';
  const stage=progress<20?0:progress<50?1:2;
  for(let i=0;i<3;i++)document.getElementById('femu-stage-'+i).setAttribute('stroke',i===stage?'#9df5db':'#3d6278');
  document.getElementById('femu-rating-label').textContent=progress>=100?'RF':'…';
 }
 function render(){panel.dataset.method=method.value;document.getElementById('femu-method-copy').textContent=descriptions[method.value];draw();}
 function animate(time){frame=null;if(paused||document.hidden||!visible){last=null;return;}if(last!==null)progress=Math.min(100,progress+Math.min(time-last,100)/180);last=time;draw();if(progress>=100){paused=true;sync();return;}frame=requestAnimationFrame(animate);}
 function sync(){const stopped=paused||document.hidden||!visible;panel.classList.toggle('femu-paused',stopped);button.textContent=paused?'Play animation':'Pause animation';button.setAttribute('aria-pressed',String(!paused));if(stopped&&frame!==null){cancelAnimationFrame(frame);frame=null;last=null;}if(!stopped&&frame===null)frame=requestAnimationFrame(animate);}
 button.addEventListener('click',()=>{paused=!paused;if(!paused&&progress>=100)progress=0;draw();sync();});
 slider.addEventListener('input',()=>{progress=Number(slider.value);paused=true;draw();sync();});
 method.addEventListener('change',render);
 document.getElementById('femu-restart').addEventListener('click',()=>{progress=0;paused=preference.matches;draw();sync();});
 preference.addEventListener('change',()=>{paused=preference.matches;if(paused)progress=100;draw();sync();});document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.02}).observe(panel);
 render();sync();
})();

(() => {
 const button=document.getElementById('sma-motion'),stories=document.getElementById('sma-stories');
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=preference.matches,elapsed=preference.matches?15:0,frame=null,last=null,visible=true;
 function shape(tag,attrs){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;}
 function building(id,cx,drift,protectedFrame){
  const g=document.getElementById(id),n=Number(stories.value);g.replaceChildren();
  for(let i=0;i<n;i++){
   const x0=cx+drift*i/n,x1=cx+drift*(i+1)/n,y0=294-i*204/n,y1=294-(i+1)*204/n,c=protectedFrame?'#86e2d1':'#e0a38d';
   for(const side of [-1,1])g.appendChild(shape('line',{x1:x0+side*48,y1:y0,x2:x1+side*48,y2:y1,stroke:c,'stroke-width':3}));
   g.appendChild(shape('line',{x1:x1-48,y1:y1,x2:x1+48,y2:y1,stroke:c,'stroke-width':3}));
   if(protectedFrame){g.appendChild(shape('line',{x1:x0-48,y1:y0,x2:x1+48,y2:y1,stroke:'#5e91a2','stroke-width':1.5}));g.appendChild(shape('rect',{x:(x0+x1)/2-9,y:(y0+y1)/2-3,width:18,height:6,rx:2,fill:'#eeca87'}));}
  }
 }
 function draw(){
  const t=Math.min(elapsed,15),shaking=t<9;
  const excitation=shaking?Math.sin(t*5)*Math.sin(Math.PI*t/9):0;
  const bare=shaking?36*excitation:21*(1-Math.exp(-(t-9)*2));
  const controlled=shaking?19*excitation:7*Math.exp(-(t-9)*1.5);
  const offset=shaking?17*excitation:7*Math.exp(-(t-9)*1.5);
  building('sma-bare-frame',643,bare,false);building('sma-protected-frame',857,controlled,true);
  document.getElementById('sma-piston').setAttribute('transform',`translate(${offset} 0)`);
  const g=document.getElementById('sma-bars');g.replaceChildren();
  for(const y of [72,157]){
   const compression=Math.abs(offset)*.5,left=142+compression/2,right=268-compression/2;
   g.appendChild(shape('rect',{x:78,y:y-8,width:left-78,height:16,rx:2,fill:'#eec77d'}));
   g.appendChild(shape('rect',{x:right,y:y-8,width:65+compression/2,height:16,rx:2,fill:'#eec77d'}));
   const points=[left+','+y];for(let i=0;i<=18;i++)points.push((left+(right-left)*i/18)+','+(y+(i%2?-11:11)));points.push(right+','+y);
   g.appendChild(shape('polyline',{points:points.join(' '),fill:'none',stroke:'#85e5d4','stroke-width':3}));
  }
  document.getElementById('sma-status').textContent=shaking?'Cyclic shaking':t<13?'Unloading and recentering':'After shaking · illustrative residual drift';
 }
 function animate(time){frame=null;if(paused||document.hidden||!visible){last=null;return;}if(last!==null)elapsed=Math.min(15,elapsed+Math.min(time-last,100)/1000);last=time;draw();if(elapsed>=15){paused=true;sync();return;}frame=requestAnimationFrame(animate);}
 function sync(){const stopped=paused||document.hidden||!visible;button.textContent=paused?'Play animation':'Pause animation';button.setAttribute('aria-pressed',String(!paused));if(stopped&&frame!==null){cancelAnimationFrame(frame);frame=null;last=null;}if(!stopped&&frame===null)frame=requestAnimationFrame(animate);}
 button.addEventListener('click',()=>{paused=!paused;if(!paused&&elapsed>=15)elapsed=0;draw();sync();});
 document.getElementById('sma-replay').addEventListener('click',()=>{elapsed=0;paused=preference.matches;draw();sync();});stories.addEventListener('change',draw);
 preference.addEventListener('change',()=>{paused=preference.matches;if(paused)elapsed=15;draw();sync();});document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.02}).observe(document.getElementById('sma-damper-overview'));
 draw();sync();
})();

(() => {
 const panel=document.getElementById('epnn-hysteresis-overview'),button=document.getElementById('epnn-motion'),type=document.getElementById('epnn-type'),rate=document.getElementById('epnn-rate');
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=preference.matches,phase=0,frame=null,last=null,visible=true;
 const explanations={symmetric:'Loading and unloading follow different paths even at the same input value.',asymmetric:'Asymmetry allows positive and negative loading branches to have different shapes.',deteriorating:'Deterioration can produce different output loops under repeated input cycles.',rate:'The input-rate channel enables identification of loops that change with excitation rate.'};
 function sample(angle,cycle=0){
  const x=Math.sin(angle),r=Number(rate.value),kind=type.value;
  const width=kind==='rate'?.14+.16*r:.25;
  let y=.64*Math.tanh(2*x)+width*Math.cos(angle);
  if(kind==='asymmetric')y+=.22*x*x;
  if(kind==='deteriorating')y*=1-.19*cycle;
  return {x,y};
 }
 function point(v){return [809+v.x*125,198-v.y*100];}
 function draw(){
  const angle=phase%(2*Math.PI),cycle=type.value==='deteriorating'?Math.floor(phase/(2*Math.PI))%3:0,v=sample(angle,cycle),p=point(v);
  document.getElementById('epnn-tracer').setAttribute('cx',p[0]);document.getElementById('epnn-tracer').setAttribute('cy',p[1]);
  document.getElementById('epnn-input-values').textContent=`x = ${v.x.toFixed(2)},  ẋ = ${(Number(rate.value)*Math.cos(angle)).toFixed(2)}  (normalized illustration)`;
 }
 function render(){
  const group=document.getElementById('epnn-loop-paths');group.replaceChildren();const count=type.value==='deteriorating'?3:1;
  for(let j=0;j<count;j++){
   const pts=Array.from({length:181},(_,i)=>point(sample(i/180*2*Math.PI,j)).map(v=>v.toFixed(2)).join(','));
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M'+pts.join('L')+'Z');path.setAttribute('fill','none');path.setAttribute('stroke',['#89e6d7','#b3a0ee','#edbd86'][j]);path.setAttribute('stroke-width','2.5');group.appendChild(path);
  }
  document.getElementById('epnn-explanation').textContent=explanations[type.value];document.getElementById('epnn-rate-value').textContent=Number(rate.value).toFixed(1)+'×';draw();
 }
 function animate(time){frame=null;if(paused||document.hidden||!visible){last=null;return;}if(last!==null)phase+=Math.min(time-last,100)/1200*Number(rate.value);last=time;draw();frame=requestAnimationFrame(animate);}
 function sync(){const stopped=paused||document.hidden||!visible;panel.classList.toggle('epnn-paused',stopped);button.textContent=paused?'Play animation':'Pause animation';button.setAttribute('aria-pressed',String(!paused));if(stopped&&frame!==null){cancelAnimationFrame(frame);frame=null;last=null;}if(!stopped&&frame===null)frame=requestAnimationFrame(animate);}
 type.addEventListener('change',()=>{phase=0;render();});rate.addEventListener('input',render);button.addEventListener('click',()=>{paused=!paused;sync();});
 preference.addEventListener('change',()=>{paused=preference.matches;sync();});document.addEventListener('visibilitychange',sync);
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.02}).observe(panel);
 render();sync();
})();

(() => {
  const frame = document.getElementById('active-twin-interactive');
  if (!frame) return;
  function fitAnimation() {
    const content = frame.contentDocument && frame.contentDocument.querySelector('main');
    if (!content) return;
    const fit = () => { frame.style.height = Math.ceil(content.getBoundingClientRect().height + 2) + 'px'; };
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(content);
  }
  frame.addEventListener('load', fitAnimation);
})();

(()=>{const dialog=document.getElementById('industry-image-dialog'),full=document.getElementById('industry-image-full'),caption=document.getElementById('industry-image-caption');if(!dialog)return;
document.querySelectorAll('[data-industry-image]').forEach(button=>button.addEventListener('click',()=>{full.src=button.dataset.industryImage;full.alt=button.querySelector('img').alt;caption.textContent=button.closest('figure').querySelector('h4').textContent;dialog.showModal();}));
document.getElementById('industry-image-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
})();

(()=>{
'use strict';
const root=document.getElementById('topology-optimization');if(!root)return;
const $=id=>document.getElementById('to-'+id),canvases=['observe','estimate','result'].map(id=>$(id)),contexts=canvases.map(c=>c.getContext('2d'));
const iteration=$('iteration'),config=$('config'),threshold=$('threshold'),play=$('play'),truth=$('truth'),motion=matchMedia('(prefers-reduced-motion: reduce)');
let running=!motion.matches,visible=false,last=0,frame=0,showTruth=false,spin=true,yaw=.32,pitch=.65,drag=null,hold=0;
function defect(x,y){const c=Number(config.value);if(c===1)return 0;const centers=c===2?[-.36,.36]:c===3?[-.36]:[0];return Math.max(...centers.map(cx=>Math.max(0,Math.min(1,Math.min((1-Math.abs(x-cx)/.145)*10,(1-Math.abs(y)/.98)*10)))));}
function stiffness(x,y,t){const p=t/350,learn=1-Math.exp(-p*5.4),noise=Math.sin(x*33+y*8)*Math.sin(y*19-x*21);return Math.max(.06,Math.min(1,.96-.85*defect(x,y)*learn+.26*noise*Math.sin(Math.PI*p)*(1-p)));}
// Shared scientific palette: blue = low stiffness, red = intact.
function rgb(v){const stops=[[34,40,185],[0,150,245],[35,225,178],[247,233,50],[243,94,33],[180,19,46]],a=Math.max(0,Math.min(4.999,v*5)),i=Math.floor(a),f=a-i;return stops[i].map((n,j)=>Math.round(n+(stops[i+1][j]-n)*f));}
function shade(c,s){return 'rgb('+c.map(x=>Math.round(Math.min(255,x*s))).join(',')+')';}
function drawPanel(ctx,canvas,mode){const W=canvas.clientWidth||280,H=canvas.clientHeight||300,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
const sc=Math.min((W-36)/220,(H-80)/120),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),t=Number(iteration.value),faces=[];
function project(x,y,z){const xx=x*cy-y*sy,yy=x*sy+y*cy,depth=yy*cp-z*sp;return [W/2+xx*sc,H*.48+(yy*sp-z*cp)*sc,depth];}
function face(points,col,edge){const ps=points.map(v=>project(...v));faces.push({ps,depth:ps.reduce((a,p)=>a+p[2],0)/ps.length,col,edge});}
function box(x,y,z,dx,dy,dz,col,mesh=false){const a=[x,y,z],b=[x+dx,y,z],c=[x+dx,y+dy,z],d=[x,y+dy,z],e=[x,y,z+dz],f=[x+dx,y,z+dz],g=[x+dx,y+dy,z+dz],h=[x,y+dy,z+dz],edge=mesh?'rgba(0,0,0,.24)':null;face([e,f,g,h],shade(col,1.05),edge);face([a,b,f,e],shade(col,.65),edge);face([b,c,g,f],shade(col,.80),edge);face([c,d,h,g],shade(col,.73),edge);face([d,a,e,h],shade(col,.83),edge);}
// Ground grid and soft specimen shadow anchor the floating geometry.
ctx.strokeStyle='#142c3a';ctx.lineWidth=.65;for(let x=-120;x<=120;x+=20){const a=project(x,-45,-10),b=project(x,45,-10);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}for(let y=-40;y<=40;y+=10){const a=project(-120,y,-10),b=project(120,y,-10);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
// Full coupon, shoulders, and gauge: true projected solid faces, with shallow backside recesses.
for(const x of [-100,60])box(x,-10,0,40,20,4,[113,144,166]);
for(const side of [-1,1])for(let k=0;k<5;k++){const x=side<0?-60+k*3:45+k*3,ww=side<0?10-k*.74:6.3+k*.74;box(x,-ww,0,3,ww*2,4,[130,158,180]);}
const nx=42,ny=8,dx=90/nx,dy=12.6/ny;
for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=(i+.5)/nx*2-1,y=(j+.5)/ny*2-1,px=-45+i*dx,py=-6.3+j*dy,v=stiffness(x,y,t);let col;
if(mode===0){const field=Math.max(0,Math.min(1,.5+.28*Math.sin(x*6+y*1.8)+.25*defect(x,y)));col=rgb(field);box(px,py,0,dx,dy,4,col);}
else if(mode===1)box(px,py,0,dx,dy,4,rgb(v),true);
else{const damaged=v<Number(threshold.value)/100;box(px,py,0,dx,dy,damaged?2:4,damaged?[35,115,245]:[243,108,63],true);}}
faces.sort((a,b)=>b.depth-a.depth);for(const f of faces){ctx.beginPath();f.ps.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.col;ctx.fill();if(f.edge){ctx.lineWidth=.35;ctx.strokeStyle=f.edge;ctx.stroke();}}
if(showTruth&&mode>0&&Number(config.value)!==1){const cs=Number(config.value)===2?[-.36,.36]:Number(config.value)===3?[-.36]:[0];ctx.strokeStyle='#ffffff';ctx.lineWidth=1.4;ctx.setLineDash([4,3]);for(const c of cs){const pts=[[c*45-6.525,-6.17,4.5],[c*45+6.525,-6.17,4.5],[c*45+6.525,6.17,4.5],[c*45-6.525,6.17,4.5]];ctx.beginPath();pts.map(p=>project(...p)).forEach((p,i)=>i?ctx.lineTo(...p.slice(0,2)):ctx.moveTo(...p.slice(0,2)));ctx.closePath();ctx.stroke();}ctx.setLineDash([]);}
// Applied tensile directions, drawn at the specimen ends.
ctx.strokeStyle='#62ebdb';ctx.lineWidth=1.6;for(const side of [-1,1]){const a=project(side*103,0,2),b=project(side*117,0,2);ctx.beginPath();ctx.moveTo(...a.slice(0,2));ctx.lineTo(...b.slice(0,2));ctx.stroke();const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);ctx.beginPath();ctx.moveTo(b[0]-6*Math.cos(angle-.5),b[1]-6*Math.sin(angle-.5));ctx.lineTo(...b.slice(0,2));ctx.lineTo(b[0]-6*Math.cos(angle+.5),b[1]-6*Math.sin(angle+.5));ctx.stroke();}
ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillStyle='#9fb8cc';ctx.fillText(mode===0?'DIC surface response':mode===1?'3D element stiffness xᵢ':'Recess geometry · 2 mm deep',W/2,H-32);ctx.fillStyle='#5d829c';ctx.fillText('DRAG TO ORBIT',W/2,H-15);
}
function render(){canvases.forEach((c,i)=>drawPanel(contexts[i],c,i));const t=Number(iteration.value);$('count').textContent=t+' / 350';$('threshold-value').value=(Number(threshold.value)/100).toFixed(2);$('stage').textContent=t===0?'INITIAL STIFFNESS FIELD':t<100?'LOCALIZE THE ANOMALY':t<260?'REFINE ELEMENT STIFFNESS':'RECONSTRUCTED FIELD';$('explanation').textContent=t<100?'Surface response constrains the initial model. Local stiffness changes reveal possible defects.':t<260?'Watch the colored element field evolve as the hidden recess locations become sharper.':'Compare the reconstructed recesses with the target outline. Change the threshold to explore classification.';}
function button(){play.textContent=running?'Pause animation':'Play animation';play.setAttribute('aria-pressed',String(running));}
function tick(now){frame=requestAnimationFrame(tick);if(!visible||document.hidden){last=now;return;}if(!last)last=now;const dt=Math.min(now-last,70);if(dt<33)return;last=now;if(running){if(Number(iteration.value)>=350){hold+=dt;if(hold>2400){hold=0;iteration.value=0;}}else iteration.value=Math.min(350,Number(iteration.value)+Math.max(1,Math.round(dt/42)));if(spin&&!drag)yaw+=dt*.00009;render();}}
function stop(){running=false;button();}
play.addEventListener('click',()=>{running=!running;button();});$('reset').addEventListener('click',()=>{iteration.value=0;hold=0;yaw=.32;pitch=.65;threshold.value=55;showTruth=false;truth.setAttribute('aria-pressed','false');render();});config.addEventListener('change',()=>{iteration.value=0;hold=0;render();});iteration.addEventListener('input',()=>{stop();render();});threshold.addEventListener('input',render);truth.addEventListener('click',()=>{showTruth=!showTruth;truth.setAttribute('aria-pressed',String(showTruth));render();});$('orbit').addEventListener('click',()=>{spin=!spin;$('orbit').setAttribute('aria-pressed',String(spin));});
for(const canvas of canvases){canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.008;pitch=Math.max(.18,Math.min(1.4,pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];render();});for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>drag=null);canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();yaw+=(e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0);pitch=Math.max(.18,Math.min(1.4,pitch+(e.key==='ArrowDown'?.1:e.key==='ArrowUp'?-.1:0)));render();});}
new ResizeObserver(render).observe(root);if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0;}).observe(root);else visible=true;motion.addEventListener('change',()=>{if(motion.matches)stop();});button();render();frame=requestAnimationFrame(tick);
})();

// Give wide technical drawings a full-width view and an optional closer look on small screens.
(() => {
  const diagrams = document.querySelectorAll('.pinn-diagram,.shm-canvas,.femu-canvas,.dlvm-canvas,.f4-scroll,.sma-canvas,.epnn-canvas');
  diagrams.forEach((box, index) => {
    const svg = box.querySelector('svg');
    if (!svg) return;
    const control = document.createElement('button');
    control.className = 'diagram-zoom';
    control.type = 'button';
    const width = parseFloat(svg.getAttribute('viewBox')?.split(/[, ]+/)[2]);
    box.classList.add('drawing');
    if (!box.id) box.id = 'drawing-' + (index + 1);
    control.setAttribute('aria-controls', box.id);
    box.before(control);
    function zoom(on) {
      box.classList.toggle('magnified', on);
      box.tabIndex = on ? 0 : -1;
      control.setAttribute('aria-expanded', String(on));
      control.textContent = on ? 'Fit diagram to screen' : 'Enlarge diagram';
      box.scrollLeft = 0;
    }
    function fit() {
      control.hidden = box.clientWidth >= Math.min(width || 900, 900);
      if (control.hidden) zoom(false);
    }
    control.addEventListener('click', () => zoom(!box.classList.contains('magnified')));
    zoom(false);
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(box);
  });
})();
