(function(){'use strict';
const app=document.getElementById('app'),$=s=>app.querySelector(s),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const IT=window.ITEMS,BK=window.BANK,{Engine,Flow,score,pass}=window.LT,KEY='whale-lt-v2',LV=[240,520,860,1240,1680];
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const HERO=[['hero','용사'],['hero_captain','선장'],['hero_nav','항해사'],['hero_smith','발명가']],FOE=['m_crab','m_jelly','m_puffer','gh_manta','m_angler','gh_seahorse','m_shark','m_gold','m_urchin'];
const ZONE=['햇살 바닷가','산호 마을','무지개 산호길','인어 왕국','가라앉은 도시','보물 동굴'],REL=['고래 석판','바다 수정','항해 나침반','거대 진주','보물 상자','황금 열쇠'];
const EAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 5V4L8 9zM16 8a5 5 0 0 1 0 8M18.5 5a9 9 0 0 1 0 14" stroke="currentColor" stroke-width="1.6" fill-rule="evenodd"/></svg>',MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4zm7-4h-2a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-4.1A7 7 0 0 0 19 11z"/></svg>';
const PAR={p:{t:[.25,.98],r:[0,1,2,3,4,5]},speech:[.01,.96],teacher:[.01,.98],blocks:[.05,.98],choice:[.25,.98]};
let G,audio,busy=false,packs={},preset={name:'',grade:'',hero:0,mode:SR?'speech':'blocks',ko:true};
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}},save=()=>{try{localStorage.setItem(KEY,JSON.stringify(G))}catch{}},clear=()=>{try{localStorage.removeItem(KEY)}catch{}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function sfx(n){try{const a=new Audio('snd/'+n+'.mp3');a.volume=.5;a.play().catch(()=>{})}catch{}}
const pn=(k,v)=>k==='p'?`p-${v+1}`:k==='l'?`l-${v+1}`:`${[240,520,860,1240,1680][v/6|0]}-${v%6+1}`;
function pack(k,v){const n=pn(k,v);return packs[n]||(packs[n]=fetch('q/'+n+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>{delete packs[n];return null}))}
function stop(){if(audio){audio.pause();audio.onended=null;audio=null}}
async function play(k,v,no){const p=await pack(k,v);if(!p)return false;stop();const b=atob(p[no]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const url=URL.createObjectURL(new Blob([u],{type:'audio/mpeg'}));const a=audio=new Audio(url);return new Promise(r=>{const e=x=>{URL.revokeObjectURL(url);r(x)};a.onended=()=>e(true);a.onerror=()=>e(false);a.play().catch(()=>e(false));setTimeout(()=>r(true),9000)})}
function toast(t){const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),4500)}
const bg=i=>`background-image:url(img/w${i}.jpg)`;

function home(){stop();const s=load();
 app.innerHTML=`<main class="scene home" style="${bg(4)}"><div class="crew"><img src="img/sq_turtle.webp" alt=""><img src="img/hero.webp" alt="고래 용사 웨일리"><img src="img/sq_octo.webp" alt=""></div><h1>웨일리의 보물 탐험</h1><p>문제를 잘 풀면 레벨 UP! 바닷속 보물을 모두 찾아요!</p><div class="row">${s?'<button class="big" id="re">이어서 하기</button>':''}<button class="big" id="st">${s?'새로 시작':'탐험 시작'}</button></div><div class="row" style="margin-top:16px"><button class="ghost" id="sm">성적표 예시</button><button class="ghost" id="ls">지난 성적표</button></div></main>`;
 $('#st').onclick=setup;$('#sm').onclick=()=>Report.show(sample(),home);$('#ls').onclick=()=>Report.list(home);if(s)$('#re').onclick=()=>{G=s;restore();step()}}

function setup(){const g=['유치','초1','초2','초3','초4','초5','초6','중1','중2','중3'];
 app.innerHTML=`<main class="scene" style="${bg(1)};padding:14px 0"><form class="panel"><h2>누가 탐험을 떠날까요?</h2><div class="f"><label>이름<input id="nm" maxlength="20" autocomplete="off" value="${E(preset.name)}"></label><label>학년<select id="gd"><option value="">고르기</option>${g.map(x=>`<option${x===preset.grade?' selected':''}>${x}</option>`).join('')}</select></label></div>
 <p class="lab">함께 갈 고래 친구</p><div class="pick">${HERO.map((h,i)=>`<button type="button" data-h="${i}" aria-pressed="${i===preset.hero}"><img src="img/${h[0]}.webp" alt="">${h[1]}</button>`).join('')}</div>
 <p class="lab">말하기 문제는 어떻게 풀까요?</p><div class="modes"><button type="button" data-m="speech" aria-pressed="${preset.mode==='speech'}"${SR?'':' disabled'}>마이크로 말하기<small>${SR?'컴퓨터가 듣고 채점합니다. 조용한 곳에서 해 주세요.':'이 브라우저에서는 쓸 수 없습니다. 크롬에서 열어 주세요.'}</small></button><button type="button" data-m="teacher" aria-pressed="${preset.mode==='teacher'}">선생님과 함께 말하기<small>아이가 말하면 선생님이 듣고 채점합니다. 가장 정확합니다.</small></button><button type="button" data-m="blocks" aria-pressed="${preset.mode==='blocks'}">낱말 블록 맞추기<small>마이크 없이 블록을 눌러 문장을 만듭니다. 말하기보다 쉬운 참고용입니다.</small></button></div>
 <label class="chk"><input type="checkbox" id="ko"${preset.ko?' checked':''}>그림 아래에 한국어 문장 보여 주기</label>
 <div class="row" style="margin-top:12px"><button class="big" type="submit">출발!</button></div></form></main>`;
 const keep=()=>{preset.name=$('#nm').value.trim();preset.grade=$('#gd').value;preset.ko=$('#ko').checked};
 app.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{preset.hero=+b.dataset.h;app.querySelectorAll('[data-h]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{preset.mode=b.dataset.m;app.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $('form').onsubmit=e=>{e.preventDefault();keep();if(!preset.name){toast('이름을 적어 주세요.');$('#nm').focus();return}
  G={id:'WE'+Date.now().toString(36).toUpperCase(),name:preset.name,grade:preset.grade,hero:preset.hero,mode:preset.mode,ko:preset.ko,at:Date.now(),ms:0,log:[],phase:'p',pearl:0,rel:0,used:{},bi:0,f:Flow.init()};restore();save();sfx('intro');
  zone('소리 바다로 출발!','소리를 잘 듣고 맞는 글자를 찾아요.','sub',step)}}
let eng;
function restore(){eng={p:new Engine(6),s:new Engine(30)};for(const a of G.log)eng[a.k].add(a.v,a.x,...par(a))}
const par=a=>a.k==='p'?PAR.p.t:PAR[a.m]||PAR.choice;
// 문항 찾기: S 말하기, W 문장 쓰기(블록), G 문법, V 단어, L 듣기, R 읽기
const pool=(t,v)=>t==='S'||t==='W'?IT.s[v]:t==='L'?BK.P[v]||[]:BK[t][v];
const item=a=>(a.k==='p'?IT.p[a.v]:pool(a.t||'S',a.v)).find(i=>i[0]===a.n);
const lvl=()=>G.phase==='p'?0:G.f.lv+1;
const vn=v=>`${LV[v/6|0]} ${v%6+1}권`;
function zone(h,p,img,next,cls=''){stop();const z=lvl();app.innerHTML=`<main class="scene zone" style="${bg(z)}"><img class="${img==='sub'?'sub':'r'}" src="img/${img}.webp" alt=""><h2 class="${cls}">${E(h)}</h2><p>${E(p)}</p><button class="big" id="n">좋아!</button></main>`;$('#n').onclick=()=>{sfx('go');next()};$('#n').focus()}
// 진행 막대: 남은 문항이 정해져 있지 않아 보물 기준으로 보여 준다
const PER=14;
function choose(){const e=eng.p,[c,hi]=PAR.p.t,v=e.next(c,hi,24,PAR.p.r);let l=IT.p[v].filter(i=>!G.used['p'+v+i[0]]);if(!l.length)return null;
 return{k:'p',t:'P',v,i:rare(l,v,'P')}}
const key=(t,v,i)=>(t==='W'||t==='L'?'S':t)+v+i[0];
// 아직 적게 나온 단원부터 고른다
function rare(l,v,t){const c={};G.log.forEach(a=>{if(a.v===v&&(a.t||'P')===t)c[a.u]=(c[a.u]||0)+1});const m=Math.min(...l.map(i=>c[i[1]]||0));l=l.filter(i=>(c[i[1]]||0)===m);return l[Math.random()*l.length|0]}
function pickItem(t,v){let o=[t];if(t==='B'){const b=v<12?['V','L','R']:v<18?['V','L','R','W']:['V','R','W'];o=b.map((_,n)=>b[(G.bi+n)%b.length]);G.bi++}
 for(const x of[...o,'S','G','V','R']){const l=pool(x,v).filter(i=>!G.used[key(x,v,i)]&&(x!=='S'||G.ko||i[5]));if(l.length)return{k:'s',t:x,v,i:rare(l,v,x)}}return null}
function step(){busy=false;
 if(G.phase==='p'){if(eng.p.done(8,18,24)){G.phase='s';save();const d=eng.p.dist();
   if(eng.p.top()[0].v<=1&&d[0]+d[1]+d[2]>.8)return finish();
   return zone('LEVEL 240 문이 열렸어!','말하기, 문법, 단어 문제를 잘 풀면 다음 레벨 문이 열려요.','sub',step)}
  const q=choose();return q?phon(q):finish()}
 if(G.cur){const c=G.cur,i=pool(c.t,c.v).find(x=>x[0]===c.n);return ask({k:'s',t:c.t,v:c.v,i})}
 const q=Flow.next(G.f,eng.s);save();
 if(q.ev==='end')return finish();
 if(q.ev==='up'){sfx('clear');return zone('LEVEL UP!',`${LV[G.f.lv-1]} 문제를 정말 잘 풀었어! 이제 ${LV[G.f.lv]} 문제가 열렸어요.`,'r'+G.f.lv,step,'up')}
 if(q.ev==='search')return zone('이제 보물찾기 시작!','나에게 딱 맞는 보물 자리를 찾아보자!','sub',step);
 if(q.start&&G.f.last){const b=G.f.last;if(q.v>b.v&&b.x.filter(Boolean).length>=3){sfx('go');toast(`한 권 UP! 이제 ${vn(q.v)} 문제야!`)}}
 const k=pickItem(q.t,q.v);if(!k)return finish();G.cur={t:k.t,v:k.v,n:k.i[0]};save();ask(k)}
function ask(q){q.t==='S'?sent(q,G.mode):q.t==='W'?sent(q,'blocks'):choice(q)}
const blank=s=>E(s).replace(/__/g,'<u class="bl"></u>');
const SAY={G:'빈칸에 알맞은 말을 골라 봐!',V:'무슨 뜻일까?',R:'잘 읽고 답을 골라 봐!',L:'소리를 듣고 맞는 그림을 골라 봐!'},TN={S:'말하기',W:'문장 쓰기',G:'문법',V:'단어',R:'읽기',L:'듣기'};
const spr=(v,no)=>{const l=IT.s[v],p=l.findIndex(x=>x[0]===no),r=Math.ceil(l.length/6);return`background-image:url(pic/${pn('s',v)}.webp);background-size:600% ${r*100}%;background-position:${p%6*20}% ${(p/6|0)*100/(r-1)}%`};
function choice({t,v,i}){window.GAME.cur={k:'s',t,v,i};const ans=t==='L'?i[0]:i[3],o=[ans,...i[4]].sort(()=>Math.random()-.5);
 const top=t==='L'?`<button class="ear" aria-label="다시 듣기">${EAR}</button>`:t==='R'?`<div class="card rd"><p lang="en">${blank(i[5])}</p><b>${blank(i[2])}</b></div>`:`<div class="card${t==='V'?' wd':''}" lang="en">${blank(i[2])}</div>`;
 frame(`<p class="say" role="status">${SAY[t]}</p>${top}<div class="opts t${t==='L'?' l':''}">${o.map((x,n)=>t==='L'?`<button data-o="${x}" aria-label="그림 ${n+1}" style="${spr(v,x)}"></button>`:`<button data-o="${E(x)}">${E(x)}</button>`).join('')}</div><button class="round" id="pw">모르겠어요</button>`);
 let t0=performance.now();const fin=(x,h)=>{if(!busy)answer({k:'s',t,v,i,x,h,s:null,ms:Math.max(0,performance.now()-t0),m:'choice'})};
 if(t==='L'){const pl=()=>play('l',v,i[0]);pl().then(ok=>{t0=performance.now();if(!ok&&!busy&&$('.say'))$('.say').textContent='소리가 안 나면 버튼을 눌러 봐!'});$('.ear').onclick=pl}
 app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>fin(b.dataset.o===ans,t==='L'?(b.dataset.o===ans?'맞는 그림':'다른 그림'):b.dataset.o));$('#pw').onclick=()=>fin(false,'(모르겠어요)')}
function badge(){if(G.phase==='p')return'<div class="lvb"><b>PHONICS</b></div>';const f=G.f,g=f.st==='gate',x=g?f.g:f.b?f.b.x:[],n=g?(x.length>=6?12:6):4;return`<div class="lvb"><b>LEVEL ${LV[(g?f.lv*6:f.b?f.b.v:f.lv*6)/6|0]}${!g&&f.b?` · ${f.b.v%6+1}권`:''}</b><span>${Array.from({length:n},(_,i)=>`<i class="${i<x.length?(x[i]?'y':'d'):''}"></i>`).join('')}</span></div>`}
function frame(inner){const n=G.log.length,z=lvl();app.innerHTML=`<main class="scene" style="${bg(z)}"><div class="hud">${badge()}<div class="rel" aria-label="모은 보물 ${G.rel}개">${REL.map((r,i)=>`<span class="${i<G.rel?'on':''}"><img src="img/r${i}.webp" alt=""></span>`).join('')}</div><div class="pearl"><i></i>${G.pearl}</div></div><div class="bar"><i style="width:${n%PER/PER*100}%"></i></div><div class="stage">${inner}</div><img class="hero" src="img/${HERO[G.hero][0]}.webp" alt=""><img class="foe" src="img/${FOE[n%FOE.length]}.webp" alt=""></main>`}
function phon({v,i}){window.GAME.cur={k:'p',v,i};const first=v===0,ans=first?i[2][0]:i[2],o=[ans,...i[4]].sort(()=>Math.random()-.5);
 frame(`<p class="say" role="status">${first?'첫소리 글자를 찾아봐!':'들리는 낱말을 찾아봐!'}</p><button class="ear" aria-label="다시 듣기">${EAR}</button><div class="opts">${o.map(x=>`<button data-o="${E(x)}">${E(first?x.toUpperCase()+x:x)}</button>`).join('')}</div>`);
 let t=performance.now();play('p',v,i[0]).then(ok=>{t=performance.now();if(!ok&&!busy&&$('.say'))$('.say').textContent='소리가 안 나면 버튼을 눌러 봐!'});$('.ear').onclick=()=>play('p',v,i[0]);
 app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{if(busy)return;answer({k:'p',v,i,x:b.dataset.o===ans,h:b.dataset.o,ms:Math.max(0,performance.now()-t),s:null})})}
const LOW=new Set();IT.s.flat().forEach(i=>i[2].split(' ').slice(1).forEach(w=>{const c=w.replace(/[.,!?]/g,'');if(/^[a-z]/.test(c))LOW.add(c.toLowerCase())}));
const words=a=>a.split(' ').map((w,n)=>{const c=w.replace(/[.,!?]/g,'');return n===0&&(LOW.has(c.toLowerCase())||/^(it's|he's|she's|they're|we're|you're|that's|there's|who|what|where|how|when|why|whose|is|are|do|does|did|can|may|will|these|those|this|my|his|her|our|their|don't)$/i.test(c))&&!/^I('|$)/.test(c)?c.toLowerCase():c});
const SWAP={is:'are',are:'is',was:'were',were:'was',he:'she',she:'he',a:'an',an:'a',this:'these',these:'this',that:'those',those:'that',"he's":"she's","she's":"he's","it's":'its',"don't":"doesn't","doesn't":"don't",do:'does',does:'do',in:'on',on:'in',at:'in',have:'has',has:'have',will:'was',"i'm":'I',can:'do'};
function sent({t:ty,v,i},M){window.GAME.cur={k:'s',t:ty,v,i};const pos=IT.s[v].indexOf(i),rows=Math.ceil(IT.s[v].length/6);
 const pic=`<div class="pic" role="img" aria-label="${E(G.ko?i[3]:'문제 그림')}" style="background-image:url(pic/${pn('s',v)}.webp);background-size:600% ${rows*100}%;background-position:${pos%6*20}% ${(pos/6|0)*100/(rows-1)}%"></div>`;
 const act=M==='speech'?`<button class="round" id="rp">다시 듣기</button><button class="mic" aria-label="눌러서 말하기">${MIC}</button><button class="round" id="pw">모르겠어요</button>`:M==='teacher'?`<button class="round" id="rp">다시 듣기</button><button class="ok">맞았어요</button><button class="no">아직이에요</button><button class="round" id="sa">정답 보기(선생님)</button>`:`<button class="round" id="rp">다시 듣기</button><button class="round" id="bk">지우기</button><button class="ok" id="dn">완성!</button><button class="round" id="pw">모르겠어요</button>`;
 const ws=words(i[2]);let tl=[];if(M==='blocks'){const d=[];ws.forEach(w=>{const s=SWAP[w.toLowerCase()];if(s&&!ws.includes(s)&&!d.includes(s)&&d.length<2)d.push(s)});const pool=[...new Set(IT.s[v].flatMap(x=>words(x[2])))].filter(w=>!ws.includes(w)&&!d.includes(w)&&/^[a-z]/.test(w)).sort(()=>Math.random()-.5);while(d.length<3&&pool.length)d.push(pool.pop());tl=[...ws,...d].sort(()=>Math.random()-.5)}
 frame(`<div class="q">${pic}${G.ko||ty==='W'?`<div class="ko">${E(i[3])}</div>`:''}</div>${M==='blocks'?`<div class="slot" aria-label="만든 문장"></div><div class="tiles">${tl.map((w,n)=>`<button class="w" data-n="${n}">${E(w)}</button>`).join('')}</div>`:''}<p class="say" role="status">${M==='blocks'?'블록을 눌러 영어 문장을 만들어 봐!':M==='teacher'?'영어로 말해 봐!':'빨간 마이크를 누르고 영어로 말해 봐!'}</p><div class="act">${act}</div>`);
 let t=performance.now();play('s',v,i[0]).then(()=>{t=performance.now()});$('#rp').onclick=()=>play('s',v,i[0]);
 const fin=(x,h,s,ms)=>answer({k:'s',v,i,t:ty,m:M,x,h,s,ms:ms??Math.max(0,performance.now()-t)});
 if($('#pw'))$('#pw').onclick=()=>{if(!busy)fin(false,'(모르겠어요)',0)};
 if(M==='teacher'){$('.ok').onclick=()=>busy||fin(true,'(선생님 확인)',null);$('.no').onclick=()=>busy||fin(false,'(선생님 확인)',null);$('#sa').onclick=()=>{$('.say').textContent=i[2]}}
 if(M==='blocks'){const pk=[];const dr=()=>{$('.slot').innerHTML=pk.map((n,a)=>`<button class="w" data-a="${a}">${E(tl[n])}</button>`).join('');app.querySelectorAll('.tiles .w').forEach(b=>b.disabled=pk.includes(+b.dataset.n));$('.slot').querySelectorAll('.w').forEach(b=>b.onclick=()=>{pk.splice(+b.dataset.a,1);dr()})};app.querySelectorAll('.tiles .w').forEach(b=>b.onclick=()=>{pk.push(+b.dataset.n);dr()});$('#bk').onclick=()=>{pk.pop();dr()};$('#dn').onclick=()=>{if(busy)return;if(!pk.length)return toast('블록을 먼저 눌러 봐!');const h=pk.map(n=>tl[n]).join(' ');fin(h===ws.join(' '),h,null)}}
 if(M==='speech')mic(i,fin,()=>t)}
function mic(i,fin,t0){const b=$('.mic'),say=$('.say');let rec=null,tries=0,best=null,first=null;
 b.onclick=()=>{if(busy)return;if(rec){rec.stop();return}stop();let got=false;const r=rec=new SR();r.lang='en-US';r.interimResults=true;r.maxAlternatives=5;r.continuous=false;
  r.onstart=()=>{b.classList.add('on');say.textContent='듣고 있어! 말해 봐!'};
  r.onresult=e=>{if(first===null)first=Math.max(0,performance.now()-t0());const x=e.results[e.results.length-1];if(!x.isFinal||got)return;got=true;
   for(let n=0;n<x.length;n++){const h=x[n].transcript.trim(),s=score(i[2],h);if(!best||s>best.s)best={h,s}}tries++;
   if(pass(i[2],best.h))fin(true,best.h,best.s,first);else if(tries<2&&best.s>=.4){say.textContent='거의 들렸어! 한 번만 더 또박또박!'}else fin(false,best.h,best.s,first)};
  r.onerror=e=>{got=got||false;if(e.error==='not-allowed'||e.error==='service-not-allowed'||e.error==='audio-capture'||e.error==='language-not-supported'){rec=null;G.mode='blocks';save();toast('여기서는 마이크를 쓸 수 없어서 낱말 블록으로 바꿨어요. 마이크로 하려면 크롬에서 열고 마이크를 허용해 주세요.');step()}else if(e.error==='network')say.textContent='인터넷 연결을 확인하고 다시 눌러 줘!'};
  r.onend=()=>{b.classList.remove('on');rec=null;if(!got&&!busy&&document.contains(b)&&say.textContent.startsWith('듣고'))say.textContent='잘 안 들렸어. 한 번 더 눌러 줘!'};
  try{r.start()}catch{rec=null}}}
async function answer(a){busy=true;stop();app.querySelectorAll('.stage button').forEach(b=>b.disabled=true);
 const m=a.k==='p'?'choice':a.m;const e={k:a.k,t:a.t,v:a.v,n:a.i[0],u:a.i[1],x:a.x?1:0,h:a.h,s:a.s==null?null:Math.round(a.s*100)/100,ms:Math.round(a.ms),m};
 eng[a.k].add(a.v,e.x,...par(e));G.log.push(e);if(a.k==='s'){Flow.push(G.f,e.x);G.cur=null;G.used[key(a.t,a.v,a.i)]=1}else G.used['p'+a.v+a.i[0]]=1;G.pearl+=a.x?10:3;
 const say=$('.say'),foe=$('.foe');$('.hero').classList.add('go');
 if(a.x){sfx('answer');say.textContent=['친구가 됐어!','멋지다!','최고야!','통했어!'][G.log.length%4];const s=document.createElement('div');s.className='shot';$('.scene').append(s);await wait(450);foe.classList.add('win');const r=foe.getBoundingClientRect();for(let n=0;n<10;n++){const d=document.createElement('div');d.className='star';d.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;--x:${Math.cos(n*.63)*130}px;--y:${Math.sin(n*.63)*130}px`;$('.scene').append(d)}}
 else{say.textContent=['좋은 도전이야!','다음 친구를 만나 보자!','진주 3개를 얻었어!'][G.log.length%3];foe.classList.add('stay')}
 $('.pearl').lastChild.textContent=G.pearl;
 const z=G.log.length%PER===0&&G.rel<5;if(z)G.rel++;save();await wait(a.x?850:900);
 if(z){sfx('clear');toast(REL[G.rel-1]+' 발견! 보물이 하나 늘었어!')}step()}
function finish(){G.rel=6;G.end=Date.now();G.done=true;clear();sfx('outro');Report.save(G);
 app.innerHTML=`<main class="scene zone" style="${bg(5)}"><img class="r" src="img/r4.webp" alt=""><h2>${E(G.name)}, 보물을 모두 찾았어!</h2><p>진주 ${G.pearl}개를 모았어요. 정말 잘했어요!</p><button class="big" id="n">성적표 보기</button></main>`;const g=G;$('#n').onclick=()=>Report.show(g,home)}
// 예시 성적표: 가상의 아이가 실제와 같은 순서로 푼 결과
function sample(){const keep=[G,eng,Math.random];let s=SEED;const R=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;Math.random=R;
 try{G={id:'SAMPLE',sample:true,name:'홍길동',grade:'초3',hero:0,mode:'teacher',ko:true,at:Date.now()-16*6e4,end:Date.now(),log:[],phase:'p',used:{},pearl:0,rel:0,bi:0,f:Flow.init()};restore();
 const TH={S:8.6,W:8.4,G:10.4,V:9.5,L:9.8,R:8.5};
 const put=(q,x)=>{const t=q.t,e={k:q.k,t,v:q.v,n:q.i[0],u:q.i[1],x,h:t==='S'?'(선생님 확인)':t==='W'?(x?q.i[2]:'(모르겠어요)'):t==='P'?(x?q.i[2]:q.i[4][0]):t==='L'?(x?'맞는 그림':'다른 그림'):x?q.i[3]:q.i[4][0],s:null,ms:1400+R()*3800,m:t==='S'?'teacher':t==='W'?'blocks':'choice'};eng[q.k].add(q.v,x,...par(e));G.log.push(e);if(q.k==='s'){Flow.push(G.f,x);G.used[key(t,q.v,q.i)]=1}else G.used['p'+q.v+q.i[0]]=1};
 const m=(v,th,sl)=>1/(1+Math.exp((v-th)/sl-Math.log(4)));
 while(!eng.p.done(8,18,24)){const q=choose();if(!q)break;put(q,R()<m(q.v,7,.8)||R()<.25?1:0)}
 G.phase='s';for(let n=0;n<200;n++){const f=Flow.next(G.f,eng.s);if(f.ev==='end')break;if(f.ev)continue;const q=pickItem(f.t,f.v);if(!q)break;put(q,R()<m(q.v,TH[q.t],1.1)||(!'SW'.includes(q.t)&&R()<.25)?1:0)}
 return G}finally{[G,eng,Math.random]=keep}}
const SEED=11;
window.GAME={home,par,PAR,pn,item,pool};home();
})();
