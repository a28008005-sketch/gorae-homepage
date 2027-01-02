(function(){'use strict';
const app=document.getElementById('app'),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),IT=window.ITEMS;
const LV=['240','520','860','1240','1680'],LS='whale-lt-results';
const ST={B:['Be Verbs & Identification','be동사와 소개하기'],N:['Quantity & Possession','개수와 소유'],D:['Place & Time','위치와 시간'],K:['Description & Comparison','묘사와 비교'],P:['Present & Daily Life','현재와 일상'],C:['Present & Past Continuous','진행형'],T:['Past Events','과거'],F:['Future Plans','미래'],M:['Ability & Obligation','능력, 허락, 의무'],S:['Sentence Expansion','문장 확장과 연결'],A:['Perfect & Passive','완료와 수동']};
const PU=['첫소리','짧은 모음','긴 모음(매직 e)','이어지는 자음','모음 짝과 r 소리','여러 소리와 복습'];
const MODE={speech:'마이크 말하기(컴퓨터 채점)',teacher:'말하기(선생님 채점)',blocks:'낱말 블록(참고용)',choice:'듣고 고르기'};
const pct=(c,n)=>Math.round(c/n*100),med=a=>{if(!a.length)return null;a=a.slice().sort((x,y)=>x-y);const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
const gr=(c,n)=>n<3?['–','표본 부족',0]:(p=>p>=90?['EE','Exceeding',4]:p>=80?['ME','Meeting',3]:p>=60?['AE','Approaching',2]:['BE','Beginning',1])(c/n*100);
const item=a=>GAME.item(a),ty=a=>a.k==='p'?'P':a.t||'S';
const SK={S:['Speaking','그림 보고 영어로 말하기'],G:['Grammar','권별 문법'],V:['Vocabulary','단어 뜻'],L:['Listening','듣고 그림 고르기'],R:['Reading','대화와 글 읽기'],W:['Sentence Writing','낱말로 문장 쓰기']},SN={P:'파닉스',S:'말하기',G:'문법',V:'단어',L:'듣기',R:'읽기',W:'쓰기'};
const STG=[['입문','기본 문장과 짧은 대화'],['초급','문장 확장과 생활 표현, 짧은 글 읽기'],['중급','문단과 초등 심화 읽기'],['중등 연결','중등 문법과 시험형 읽기, 서술형'],['중등 완성','중등 총정리와 고등 연계 읽기']];
// 영역 하나만으로 본 시작 권의 80% 범위
const band=l=>{if(l.length<8)return null;const e=new LT.Engine(30);l.forEach(a=>e.add(a.v,a.x,...GAME.par(a)));const d=e.dist();let c=0,a=-1,b=-1,m=-1;d.forEach((p,v)=>{c+=p;if(a<0&&c>=.1)a=v;if(m<0&&c>=.5)m=v;if(b<0&&c>=.9)b=v});return{a,b,m}};
const strand=a=>{const i=item(a);return ty(a)==='G'?IT.s[a.v].find(x=>x[1]===a.u)[6]:i[6]};
const qt=a=>{const i=item(a),t=ty(a);return t==='P'?(a.v===0?i[2]+'의 첫소리':i[2]):t==='G'?i[2].replace('__','['+i[3]+']'):t==='V'?i[2]+' = '+i[3]:t==='R'?i[2].replace('__','[ ]')+' ('+i[3]+')':i[2]};
const sl=t=>t>=30?'1680 완료':`${LV[t/6|0]} ${t%6+1}권`,pl=t=>t>=6?'파닉스 완료':`파닉스 ${t+1}권`;
const sum=l=>[l.filter(a=>a.x).length,l.length];
function calc(g){const e={p:new LT.Engine(6),s:new LT.Engine(30)};for(const a of g.log)e[a.k].add(a.v,a.x,...GAME.par(a));
 const P=e.p.top(),S=e.s.top(),q=g.log.filter(a=>a.k==='s'),s=q.filter(a=>ty(a)==='S'),w=q.filter(a=>'SW'.includes(ty(a))),gm=q.filter(a=>ty(a)==='G'),p=g.log.filter(a=>a.k==='p'),hasS=q.length>0;
 const usePh=P[0].v<6&&(!hasS||S[0].v<6),T=usePh?P:S,L=usePh?pl:sl;
 const c=T.slice(0,3).map(x=>({t:L(x.v),v:x.v,p:x.p})),amb=c[1].p>=.25;
 return{P,S,q,s,w,gm,p,hasS,usePh,c,amb,start:c[0]}}
function comment(g,r){const o=[],N=g.name;
 o.push(r.start.v>=(r.usePh?6:30)?`${N} 학생은 센텐스뱅크 1680까지의 내용을 안정적으로 해냈습니다. 중등 과정 상담을 권합니다.`:`${N} 학생의 권장 시작 교재는 ${r.start.t}입니다.${r.amb?` 다만 ${r.c[1].t}과 차이가 크지 않아, 첫 수업에서 두 권의 문장을 함께 확인한 뒤 정하는 것이 좋습니다.`:''}`);
 const bs=band(r.s),bg=band(r.gm);if(r.gm.length>=6){const[c,n]=sum(r.gm),miss=[...new Set(r.gm.filter(a=>!a.x).map(a=>BANK.L[a.v][a.u-1]))].slice(0,3);o.push(`문법은 ${n}문항 중 ${c}문항을 맞혔습니다.${miss.length?` ${miss.join(', ')} 내용을 다시 확인해 주세요.`:''}`);if(bs&&bg&&Math.abs(bs.m-bg.m)>=4)o.push(bs.m<bg.m?'문법 이해에 비해 말하기가 약한 편이어서, 아는 문장을 소리 내어 말하는 연습이 필요합니다.':'말하기에 비해 문법이 약한 편이어서, 문장을 만드는 규칙을 함께 짚어 주는 수업이 필요합니다.')}
 const by={};[...r.w,...r.gm].forEach(a=>{const t=strand(a);(by[t]=by[t]||[]).push(a)});const q=Object.entries(by).filter(x=>x[1].length>=4).map(([t,l])=>[t,...sum(l)]).sort((a,b)=>b[1]/b[2]-a[1]/a[2]);
 if(q.length>1){const a=q[0],b=q[q.length-1];if(a[1]/a[2]>=.8)o.push(`${ST[a[0]][1]} 영역은 ${a[2]}문항 중 ${a[1]}문항을 맞혀 강점으로 보입니다.`);if(b[1]/b[2]<.8)o.push(`${ST[b[0]][1]} 영역은 ${b[2]}문항 중 ${b[1]}문항을 맞혀 연습이 더 필요합니다.`)}
 if(r.P[0].v<6){const[c,n]=sum(r.p);o.push(r.usePh?`파닉스는 ${n}문항 중 ${c}문항을 맞혔습니다.`:`파닉스는 ${pl(r.P[0].v)} 내용에서 흔들리는 부분이 있어, 교재 수업과 함께 보충하기를 권합니다.`)}
 else o.push('파닉스는 6권까지 안정적입니다.');
 return o.join(' ')}
const head=(g,t,k)=>`<div class="hd"><img src="img/logo.png" alt="고래영어 Whale English"><div><b>${t}</b>${k}</div></div>`;
const foot=(g,i,n)=>`<div class="ft"><span>${E(g.name)} · ${E(g.id)}</span><span>Page ${i} / ${n}</span></div>`;
function html(g){const r=calc(g),all=g.log,pages=[];const d=new Date(g.at),ds=`${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}.`,mins=Math.max(1,Math.round(((g.end||g.at)-g.at)/6e4));
 const smp=g.sample?'<div class="smp" aria-hidden="true">SAMPLE</div>':'',fl=all.filter(a=>a.edit).length;
 const cell=(l,st)=>{const[c,n]=sum(l);if(!n)return`<td class="${st?'st':''}">–${st?'<small><br>START</small>':''}</td>`;return`<td class="g${n<3?'':gr(c,n)[2]}${st?' st':''}"><b>${n<3?'·':pct(c,n)+'%'}</b><small>${c}/${n}${st?' START':''}</small></td>`};
 const row=(n,k,o)=>`<tr><th scope="row">${n}</th>${[0,1,2,3,4,5].map(v=>cell(all.filter(a=>a.k===k&&a.v===o+v),(k==='p')===r.usePh&&r.start.v===o+v)).join('')}</tr>`;
 const sumB=r.c.filter(x=>x.p>=.05);
 pages.push(`${head(g,'Placement Assessment Report','신규생 레벨테스트 성적표')}
 <div class="info"><div><span>Student 이름</span><b>${E(g.name)}</b></div><div><span>Grade 학년</span><b>${E(g.grade||'–')}</b></div><div><span>Date 응시일</span><b>${ds} (약 ${mins}분)</b></div><div><span>Speaking Method 말하기 방식</span><b>${E(MODE[g.mode])}</b></div><div><span>Phonics 파닉스</span><b>${r.p.length}문항</b></div><div><span>Speaking 말하기</span><b>${r.s.length}문항</b></div><div><span>Grammar 문법</span><b>${r.gm.length}문항</b></div><div><span>Core Skills 기본 실력</span><b>${r.q.length-r.s.length-r.gm.length}문항</b></div></div>
 <div class="place"><div><p>Recommended Starting Point 권장 시작 교재</p><p class="t">${E(r.start.v===30&&!r.usePh?'중등 과정 상담':r.start.t)}</p><p>${r.amb?`<b>${E(r.c[1].t)}</b>도 가능성이 높습니다. 첫 수업에서 확인해 주세요.`:'다른 권보다 가능성이 뚜렷하게 높습니다.'}</p></div><div><p style="margin-bottom:6px">권별 추정 가능성</p><div class="pb">${sumB.map(x=>`<span>${E(x.t)}</span><em><i style="width:${x.p*100}%"></i></em><span>${Math.round(x.p*100)}%</span>`).join('')}</div></div></div>
 <h3>Achievement Map<small>교재와 권별로 실제 맞힌 문항</small></h3><div class="scroll"><table class="map"><thead><tr><th></th>${[1,2,3,4,5,6].map(x=>`<th scope="col">Vol. ${x}</th>`).join('')}</tr></thead><tbody>${row('Phonics','p',0)}${LV.map((l,i)=>row('Level '+l,'s',i*6)).join('')}</tbody></table></div>
 <p class="key"><span><i style="background:#0f6b4f"></i>EE 90% 이상</span><span><i style="background:#8fcfae"></i>ME 80~89%</span><span><i style="background:#ffe08a"></i>AE 60~79%</span><span><i style="background:#f4ab8d"></i>BE 60% 미만</span><span><i style="background:#eef1f5"></i>·&nbsp;3문항 미만, –&nbsp;묻지 않음</span></p>
 <h3>Teacher's Comment<small>종합 의견 (눌러서 고칠 수 있습니다)</small></h3><textarea class="ta" id="cm" aria-label="종합 의견">${E(g.comment??comment(g,r))}</textarea>
 <p class="sm">문항은 아이의 답에 따라 바뀌므로, 맞힌 비율은 다른 학생과 비교하는 점수가 아닙니다. 시작 권은 말하기, 문법, 기본 실력을 합쳐 익힌 정도가 처음으로 80%에 못 미칠 것으로 추정되는 권입니다.</p>`);
 const by={};[...r.w,...r.gm].forEach(a=>{const t=strand(a);(by[t]=by[t]||[]).push(a)});
 const line=(a,b,l)=>{const[c,n]=sum(l),G=gr(c,n);return`<tr><td><b>${a}</b><br><span class="sm">${b}</span></td><td class="n">${c} / ${n}</td><td style="width:26%"><em><i style="width:${n?c/n*100:0}%"></i></em></td><td class="n">${n<3?'–':pct(c,n)+'%'}</td><td><span class="gr" title="${G[1]}">${G[0]}</span></td></tr>`};
 const th='<thead><tr><th>Area 영역</th><th class="n">맞힘 / 문항</th><th></th><th class="n">비율</th><th>등급</th></tr></thead>';
 const tp={'Statements|평서문':[],'Negatives|부정문':[],'Questions|질문 만들기':[]};r.w.forEach(a=>{const t=item(a)[2];tp[/\?$/.test(t)?'Questions|질문 만들기':/n't\b|\bnot\b|\bnever\b/i.test(t)?'Negatives|부정문':'Statements|평서문'].push(a)});
 const len={'Short|짧은 문장 (4낱말 이하)':[],'Medium|보통 문장 (5~6낱말)':[],'Long|긴 문장 (7낱말 이상)':[]};r.w.forEach(a=>{const n=item(a)[2].split(' ').length;len[n<5?'Short|짧은 문장 (4낱말 이하)':n<7?'Medium|보통 문장 (5~6낱말)':'Long|긴 문장 (7낱말 이상)'].push(a)});
 const sp=r.s.filter(a=>a.m==='speech'&&a.h!=='(모르겠어요)'),rt=med(sp.map(a=>a.ms)),wa=sp.length?Math.round(sp.reduce((x,a)=>x+a.s,0)/sp.length*100):null,prt=med(r.p.map(a=>a.ms));
 const phv=[0,1,2,3,4,5].map(v=>[v,r.p.filter(a=>a.v===v)]).filter(x=>x[1].length);
 if(r.hasS)pages.push(core(g,r,line,th));
 pages.push(`${head(g,'Detailed Skills Analysis','영역별 정밀 분석')}
 ${r.hasS?`<h3>Language Strands<small>문장 영역별 성취 (말하기, 문법, 쓰기를 합친 결과)</small></h3><table class="tb">${th}<tbody>${Object.keys(ST).filter(t=>by[t]).map(t=>line(ST[t][0],ST[t][1],by[t])).join('')}</tbody></table>
 <div class="two"><div><h3>Sentence Type<small>문장 종류</small></h3><table class="tb"><tbody>${Object.entries(tp).filter(x=>x[1].length).map(([k,l])=>line(...k.split('|'),l)).join('')}</tbody></table></div><div><h3>Sentence Length<small>문장 길이</small></h3><table class="tb"><tbody>${Object.entries(len).filter(x=>x[1].length).map(([k,l])=>line(...k.split('|'),l)).join('')}</tbody></table></div></div>`:'<p>파닉스 기초 단계여서 말하기와 문법 문항은 진행하지 않았습니다.</p>'}
 <div class="two"><div><h3>Phonics Decoding<small>파닉스 소리 찾기</small></h3><table class="tb"><tbody>${phv.map(([v,l])=>line('Vol. '+(v+1),PU[v],l)).join('')}</tbody></table><p class="sm">보기 4개 중 하나를 고르므로, 모르고도 맞히는 경우를 시작 권 계산에서 덜어 냈습니다.</p></div><div><h3>Response Record<small>반응 기록</small></h3><table class="tb"><tbody>${prt!=null?`<tr><td>소리를 듣고 글자를 고른 시간 (중앙값)</td><td class="n">${(prt/1000).toFixed(1)}초</td></tr>`:''}${rt!=null?`<tr><td>그림을 보고 말을 시작한 시간 (중앙값)</td><td class="n">${(rt/1000).toFixed(1)}초</td></tr>`:''}${wa!=null?`<tr><td>말한 낱말이 정답과 맞은 비율 (평균)</td><td class="n">${wa}%</td></tr>`:''}<tr><td>모르겠다고 넘긴 문항</td><td class="n">${r.q.filter(a=>a.h==='(모르겠어요)').length}개</td></tr>${fl?`<tr><td>선생님이 채점을 고친 문항</td><td class="n">${fl}개</td></tr>`:''}</tbody></table></div></div>
`);
 pages.push(path(g,r));
 const R=26;for(let b=0;b<all.length;b+=R)pages.push(`${head(g,'Item Record','문항별 기록')}<table class="tb lg" style="margin-top:12px"><thead><tr><th>No.</th><th>교재</th><th>영역</th><th>문항</th><th>아이의 답</th><th class="h n">낱말 일치</th><th>채점</th></tr></thead><tbody>${all.slice(b,b+R).map((a,j)=>{const i=item(a),n=b+j;return`<tr><td>${n+1}</td><td>${a.k==='p'?pl(a.v):sl(a.v)}</td><td>${SN[ty(a)]}</td><td>${E(qt(a))}</td><td>${E(a.h)}</td><td class="h n">${a.s==null?'–':Math.round(a.s*100)+'%'}</td><td><button class="${a.x?'y':'x'}" data-f="${n}" aria-label="${n+1}번 채점 바꾸기, 지금은 ${a.x?'맞음':'틀림'}">${a.x?'O':'X'}</button></td></tr>`}).join('')}</tbody></table>`);
 return pages.map((p,i)=>`<section class="pg">${smp}${p}${foot(g,i+1,pages.length)}</section>`).join('')}
// 다음 목표: 시작 교재의 내용과 앞뒤 레벨 비교를 글로 적는다
const jo=(w,a,b)=>{const m=String(w).match(/[가-힣0-9]/g),c=m?m[m.length-1]:'';const k=/[0-9]/.test(c)?'013678'.includes(c):(c.charCodeAt(0)-44032)%28>0;return w+(k?a:b)};
function path(g,r){const D=window.PATHWAY,N=E(g.name),v=r.start.v,ph=r.usePh,done=!ph&&v>=30,L=done?4:v/6|0,k=v%6;
 const at=(t,x)=>g.log.filter(a=>(a.k==='p')===t&&a.v===x),lv=x=>x<0?r.p:r.q.filter(a=>(a.v/6|0)===x),rate=l=>{const[c,n]=sum(l);return n?`${n}문항 중 ${c}문항 (${pct(c,n)}%)`:'묻지 않음'};
 const nm=x=>x<0?'파닉스':x>4?'중등 과정':String(LV[x]),me=ph?-1:L,col=me<0?[-1,0,1]:[me-1,me,me+1];
 const info=x=>x<0?['읽기 준비','소리와 글자 잇기, 낱말 읽기','–','낱말 단위','글자와 소리의 규칙','낱말 읽기']:x>4?['중등 과정','상담에서 안내','–','–','–','–']:[STG[x][0],STG[x][1],`${D.n[x]}문장 (누적 ${D.cum[x].toLocaleString()})`,`평균 ${D.avg[x]}낱말`,D.gr[x],D.rd[x]];
 const I=col.map(info),rows=['단계','학습 내용','교재 문장 수','문장 길이','핵심 문법','읽기'];
 const cmp=`<div class="scroll"><table class="tb cmp"><thead><tr><th></th>${col.map(x=>`<th class="${x===me?'me':''}">${nm(x)}${x===me?(done?' (마친 단계)':' (시작 레벨)'):''}</th>`).join('')}</tr></thead><tbody>${rows.map((t,i)=>`<tr><td>${t}</td>${col.map((x,j)=>`<td class="${x===me?'me':''}">${E(I[j][i])}</td>`).join('')}</tr>`).join('')}<tr><td>${N} 학생의 결과</td>${col.map(x=>`<td class="${x===me?'me':''}"><b>${x>4?'–':rate(lv(x))}</b></td>`).join('')}</tr></tbody></table></div>`;
 const P=[];let book='';
 if(done){P.push(`${N} 학생은 센텐스뱅크의 마지막 단계인 1680까지 안정적으로 해냈습니다. 1680은 문장의 ${D.long[4]}%가 7낱말 이상이고 현재완료와 수동태까지 다루는 교재여서, 중등 핵심 문법의 바탕은 갖춘 것으로 보입니다.`,'다음 목표는 배운 문장을 긴 글 읽기와 서술형 쓰기로 넓히는 것입니다. 구체적인 교재는 상담에서 정해 주세요.')}
 else{const units=ph?null:BANK.L[v],here=at(ph,v),low=g.log.filter(a=>(a.k==='p')===ph&&a.v<v&&a.v>=v-3);
  const tested=ph?[]:units.map((u,i)=>[u,r.gm.filter(a=>a.v===v&&a.u===i+1)]).filter(x=>x[1].length),miss=tested.filter(x=>x[1].some(a=>!a.x)).map(x=>x[0]);
  book=`<p>${ph?D.p[v]:D.v[v]}</p>`+(ph?'':`<p>네 단원에서 <b>${units.map((u,i)=>'①②③④'[i]+' '+E(u)).join(' ')}</b> 순서로 배웁니다. 문장 길이는 평균 ${D.vavg[L][k].toFixed(1)}낱말입니다.${miss.length?` 이번 테스트에서는 ${miss.length===4?'네 단원의 문법에서 모두':units.map((u,i)=>miss.includes(u)?'①②③④'[i]:'').join('')+' 단원의 문법에서'} 틀린 문항이 있었으므로 수업에서 특히 눈여겨봐 주세요.`:''}</p>`);
  const[lc,ln]=sum(low),[hc,hn]=sum(here);
  P.push(`<b>현재 위치.</b> ${v===0&&ph?'소리와 글자를 잇는 첫 단계부터 차근차근 시작하는 것이 좋습니다.':ln>=3&&hn?`${ph?pl(v):sl(v)} 앞의 권들에서는 ${ln}문항 중 ${lc}문항(${pct(lc,ln)}%)을, ${ph?pl(v):sl(v)}에서는 ${hn}문항 중 ${hc}문항(${pct(hc,hn)}%)을 맞혔습니다. ${hc/hn>=.8?'이 권에서도 맞힌 비율이 높지만, 다음 권까지의 답을 함께 계산하면 이 권부터 확인하며 시작하는 것이 안전합니다.':'전체 답을 함께 계산했을 때 익힌 정도가 80% 아래로 내려가기 시작하는 곳이 이 권으로 추정됩니다.'}`:`전체 답을 함께 계산했을 때 익힌 정도가 80% 아래로 내려가기 시작하는 곳이 ${ph?pl(v):sl(v)}으로 추정됩니다.`}`);
  if(ph)P.push(`<b>다음 레벨과의 차이.</b> 240은 낱말이 아니라 평균 ${D.avg[0]}낱말의 문장을 말하는 단계입니다. 낱말을 소리 내어 읽는 힘이 있어야 문장을 외우지 않고 읽을 수 있으므로, 파닉스를 먼저 다지는 편이 빠릅니다.`);
  else{P.push(L?`<b>이전 레벨과의 차이.</b> ${jo(LV[L-1],'이','가')} ${D.go[L-1]}에 집중했다면, ${jo(LV[L],'은','는')} ${D.go[L]}이 목표입니다. 7낱말 이상의 긴 문장도 ${D.long[L-1]}%에서 ${D.long[L]}%로 늘어납니다.`:`<b>파닉스와의 차이.</b> 파닉스가 낱말을 읽는 단계라면, 240은 ${D.go[0]}이 목표입니다.`);
   P.push(L<4?`<b>다음 레벨과의 차이.</b> ${jo(LV[L+1],'은','는')} ${D.gr[L+1]}까지 다루고 문장도 평균 ${D.avg[L+1]}낱말로 길어집니다. ${LV[L]} 내용을 80% 이상 바로 말할 수 있을 때 올라가면 무리가 없습니다.`:`<b>다음 단계와의 차이.</b> 1680을 마치면 센텐스뱅크 과정이 끝나고 중등 과정으로 이어집니다. 문법을 아는 데서 그치지 않고 긴 문장으로 바로 말하고 쓸 수 있는지가 기준이 됩니다.`)}
  const left=(ph?6:6)-k;P.push(`<b>학습 목표.</b> ${ph?pl(v):sl(v)}부터 ${ph?'파닉스':LV[L]} 6권까지 ${left===1?'한 권이 남아 있습니다':`모두 ${left}권을 배웁니다`}. 권마다 ${ph?'낱말을 보고 바로 읽는':'그림을 보고 영어로 바로 말하는'} 비율이 80%를 넘으면 다음 권으로 넘어갑니다.`)}
 return`${head(g,'Next Learning Goals','시작 교재 안내와 레벨 비교 분석')}<div class="pw">${done?'':`<h3>${E(r.start.t)}<small>시작 교재에서 배우는 내용</small></h3>${book}`}
 <h3>Level Comparison<small>앞뒤 레벨과 비교</small></h3>${cmp}
 <h3>Comparative Analysis<small>비교 분석</small></h3>${P.map(x=>`<p>${x}</p>`).join('')}</div>
 <div class="sig"><span>Assessor 담당 선생님</span><span>Director 원장</span><span>Parent 학부모</span></div>`}
function core(g,r,line,th){const gt=g.f?.gates||[],sk=Object.keys(SK).map(t=>[t,r.q.filter(a=>ty(a)===t)]).filter(x=>x[1].length);
 const bl=(n,l)=>{const b=band(l);return b?`<tr><td><b>${n}</b></td><td>${b.a===b.b?sl(b.a):sl(b.a)+' ~ '+sl(b.b)}</td><td><div class="rg"><i style="left:${b.a/31*100}%;width:${(b.b-b.a+1)/31*100}%"></i></div></td></tr>`:''};
 const pt={};r.gm.forEach(a=>{const k=a.v*4+a.u;(pt[k]=pt[k]||{v:a.v,l:BANK.L[a.v][a.u-1],x:[]}).x.push(a.x)});const P=Object.entries(pt).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 return`${head(g,'Core Skills Profile','레벨 도전 기록과 영역별 실력')}
 <h3>Level Challenge<small>레벨별 도전 결과</small></h3><table class="tb"><thead><tr><th>Level</th><th>단계</th><th class="n">맞힘 / 문항</th><th>결과</th></tr></thead><tbody>${LV.map((l,i)=>{const t=gt.find(x=>x.l===i);return`<tr><td><b>${l}</b></td><td>${STG[i][0]} <span class="sm">${STG[i][1]}</span></td><td class="n">${t?t.c+' / '+t.n:'–'}</td><td>${t?(t.up?'<span class="gr up">LEVEL UP</span>':'<span class="gr">여기서 멈춤</span>'):'<span class="sm">도전하지 않음</span>'}</td></tr>`}).join('')}</tbody></table>
 <h3>Skills Profile<small>영역별 성취</small></h3><table class="tb">${th}<tbody>${sk.map(([t,l])=>line(SK[t][0],SK[t][1],l)).join('')}</tbody></table>
 <h3>Estimated Range by Skill<small>영역별로 따로 본 시작 권 범위 (80% 신뢰 범위)</small></h3><table class="tb rt"><tbody>${bl('말하기',r.s)}${bl('문법',r.gm)}${bl('기본 실력',r.q.filter(a=>'VLRW'.includes(ty(a))))}</tbody></table>
 <h3>Grammar Checklist<small>확인한 문법</small></h3><div class="gc">${P.map(p=>`<div><span>${sl(p.v)}</span><b>${E(p.l)}</b><em>${p.x.map(x=>x?'<i class="y">O</i>':'<i class="x">X</i>').join('')}</em></div>`).join('')}</div>`}
let db=null;const ready=(async()=>{try{db=await Promise.race([window.claude?.use?.('db'),new Promise(r=>setTimeout(()=>r(null),8000))])||null}catch{db=null}})();
const loc=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch{return{}}};
async function save(g){if(g.sample)return;const d=JSON.parse(JSON.stringify(g));delete d.used;const a=loc();a[g.id]=d;try{localStorage.setItem(LS,JSON.stringify(a))}catch{}
 await ready;if(db)try{await db.doc('results/'+g.id).set(d)}catch{}}
async function list(back){app.innerHTML='<main class="rp"><div class="tools"><button class="l" id="bk">처음으로</button></div><section class="pg"><h3>지난 성적표</h3><div id="li">불러오는 중입니다.</div></section></main>';app.querySelector('#bk').onclick=back;
 await ready;const a=loc();if(db)try{const s=await Promise.race([db.collection('results').get(),new Promise((_,r)=>setTimeout(r,10000))]);s.docs.forEach(x=>a[x.id]=JSON.parse(JSON.stringify(x.data())))}catch{}
 const el=app.querySelector('#li');if(!el)return;const l=Object.values(a).sort((x,y)=>y.at-x.at);if(!l.length){el.textContent='아직 저장된 성적표가 없습니다.';return}
 el.innerHTML=`<table class="tb"><tbody>${l.map((g,i)=>`<tr><td>${new Date(g.at).toLocaleDateString('ko-KR')}</td><td><b>${E(g.name)}</b> ${E(g.grade)}</td><td>${E(calc(g).start.t)}</td><td class="n"><button data-i="${i}" style="min-height:44px;padding:0 14px;border-radius:8px;background:#0b2d52;color:#fff">열기</button></td></tr>`).join('')}</tbody></table>`;el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>show(l[+b.dataset.i],back))}
const js=u=>new Promise((r,j)=>{if(document.querySelector(`script[src="${u}"]`))return r();const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=()=>{s.remove();j()};document.head.append(s)});
// PDF에 그림이 들어가도록 그림을 미리 데이터로 바꾼다
async function inline(box){const bmp=async u=>createImageBitmap(await(await fetch(u)).blob()),cv=(b,x,y,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const k=c.getContext('2d');k.fillStyle='#fff';k.fillRect(0,0,w,h);k.drawImage(b,x,y,w,h,0,0,w,h);return c.toDataURL('image/png')};const set=(el,u)=>{el.src=u;return el.decode()};
 const L=await bmp('img/logo.png'),lu=cv(L,0,0,L.width,L.height);for(const i of box.querySelectorAll('.hd img'))await set(i,lu);}
async function pdf(g,b){const t=b.textContent;b.disabled=true;b.textContent='만드는 중입니다';let box;try{
 await js('lib/html2canvas.min.js');await js('lib/jspdf.umd.min.js');
 box=document.createElement('div');box.className='rp pdf';box.style.cssText='position:absolute;left:-9999px;top:0;width:860px;padding:0;background:#fff';box.innerHTML=html(g);document.body.append(box);await inline(box);const c=box.querySelector('#cm'),dv=document.createElement('p');dv.textContent=g.comment??c.value;dv.style.lineHeight=1.65;c.replaceWith(dv);
 const P=new jspdf.jsPDF({unit:'mm',format:'a4'});const pg=[...box.querySelectorAll('.pg')];for(let i=0;i<pg.length;i++){const k=await html2canvas(pg[i],{scale:1.8,backgroundColor:'#fff',windowWidth:1100});const s=Math.min(210/k.width,297/k.height);if(i)P.addPage();P.addImage(k.toDataURL('image/jpeg',.88),'JPEG',(210-k.width*s)/2,0,k.width*s,k.height*s)}
 const blob=P.output('blob'),fn=`레벨테스트_${g.name}.pdf`;const dl=await window.claude?.use?.('downloads');if(dl)await dl.save({filename:fn,data:blob});else if(!window.claude){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;a.click()}else throw 0;b.textContent='저장했습니다'}catch{b.textContent='저장하지 못했습니다. 다시 눌러 주세요'}
 box?.remove();b.disabled=false;setTimeout(()=>{if(document.contains(b))b.textContent=t},3500)}
function show(g,back){app.innerHTML=`<main class="rp"><div class="tools"><button id="pd">PDF로 저장</button><button class="l" id="bk">처음으로</button></div><p class="note">${g.sample?'가상의 아이가 푼 <b>예시 성적표</b>입니다. 실제 학생의 기록이 아닙니다.':g.mode==='blocks'?'낱말 블록으로 푼 결과여서 실제 말하기 실력보다 높게 나올 수 있습니다.':'문항별 기록에서 O, X를 누르면 채점을 고칠 수 있고, 시작 권이 다시 계산됩니다.'}</p>${html(g)}</main>`;scrollTo(0,0);
 app.querySelector('#bk').onclick=back;app.querySelector('#pd').onclick=e=>pdf(g,e.currentTarget);const c=app.querySelector('#cm');c.style.height=c.scrollHeight+8+'px';c.onchange=()=>{g.comment=c.value;save(g)};
 app.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const a=g.log[+b.dataset.f],y=scrollY;a.x=a.x?0:1;a.edit=!a.edit;save(g);show(g,back);scrollTo(0,y);app.querySelector(`[data-f="${b.dataset.f}"]`)?.focus()})}
window.Report={show,save,list,calc};
})();
