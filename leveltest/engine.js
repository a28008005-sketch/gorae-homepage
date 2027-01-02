// 시작 권 추정: 권이 올라갈수록 익힌 비율이 줄어든다고 보고, 답할 때마다 "처음으로 80%가 안 되는 권"의 확률을 새로 계산한다.
(function(root){'use strict';
const SL=[.2,.5,1,1.5,2.5,4],LG=Math.log(4);
function Engine(nV){
  const g=[];for(let th=-1;th<=nV+1;th+=.25)for(const s of SL){const m=[];let T=nV;for(let v=0;v<nV;v++){m[v]=1/(1+Math.exp((v-th)/s-LG));if(m[v]<.8&&T===nV)T=v}g.push({m,T})}
  this.n=nV;this.g=g;this.w=g.map(()=>1/g.length);this.seen=Array(nV).fill(0);this.log=[];
}
Engine.prototype={
  add(v,x,c,hi){let t=0;for(let i=0;i<this.g.length;i++){const p=c+(hi-c)*this.g[i].m[v];t+=this.w[i]*=x?p:1-p}for(let i=0;i<this.w.length;i++)this.w[i]/=t;this.seen[v]++;this.log.push({v,x})},
  dist(){const d=Array(this.n+1).fill(0);this.g.forEach((g,i)=>d[g.T]+=this.w[i]);return d},
  top(){const d=this.dist(),o=d.map((p,v)=>({v,p})).sort((a,b)=>b.p-a.p);return o},
  next(c,hi,cap,ramp,lo=0,up=1e9){
    const L=this.log,ok=v=>v>=lo&&v<=up&&v<this.n&&this.seen[v]<cap;
    if(L.length<ramp.length&&L.every(a=>a.x)&&ok(ramp[L.length]))return ramp[L.length];
    const best=this.top()[0].v;
    if(L.length>3&&L.slice(-3).every(a=>!a.x))for(let v=Math.max(lo,best-3);v>=0;v--)if(ok(v)&&!(v===L[L.length-1].v))return v;
    let bv=-1,bs=1e9;const H=a=>{let s=0,t=0;for(const x of a)t+=x;if(t<=0)return 0;for(const x of a)if(x>0)s-=x*Math.log(x/t);return s};
    for(let v=0;v<this.n;v++){if(!ok(v))continue;const a=Array(this.n+1).fill(0),b=a.slice();
      for(let i=0;i<this.g.length;i++){const g=this.g[i],p=c+(hi-c)*g.m[v];a[g.T]+=this.w[i]*p;b[g.T]+=this.w[i]*(1-p)}
      const s=H(a)+H(b);if(s<bs){bs=s;bv=v}}
    return bv},
  done(min,mid,max){const n=this.log.length,p=this.top()[0].p;return n>=max||(n>=mid&&p>=.6)||(n>=min&&p>=.9)}
};
const CT={"i'm":'i am',"you're":'you are',"we're":'we are',"they're":'they are',"he's":'he is',"she's":'she is',"it's":'it is',"that's":'that is',"what's":'what is',"where's":'where is',"who's":'who is',"there's":'there is',"here's":'here is',"how's":'how is',"let's":'let us',"don't":'do not',"doesn't":'does not',"didn't":'did not',"isn't":'is not',"aren't":'are not',"wasn't":'was not',"weren't":'were not',"can't":'can not',"cannot":'can not',"couldn't":'could not',"won't":'will not',"shouldn't":'should not',"mustn't":'must not',"haven't":'have not',"hasn't":'has not',"wouldn't":'would not',"i've":'i have',"we've":'we have',"they've":'they have',"i'd":'i would',"gonna":'going to',"wanna":'want to',"ok":'okay',"tv":'tv',"t.v.":'tv',"t-shirt":'tshirt',"vet's":'vet is'};
const HM={to:'two',too:'two',sea:'see',for:'four',hour:'our',whose:'who is',by:'buy',bye:'buy',sun:'son',ate:'eight',flower:'flour',there:'their',hear:'here',right:'write',ant:'aunt',mail:'male',tale:'tail',weigh:'way',aunt:'aunt',meet:'meat',one:'won',grey:'gray',pare:'pear',pair:'pear',bear:'bare',red:'read',blew:'blue',no:'know',knight:'night',wear:'where',hole:'whole',plain:'plane',male:'male',mommy:'mom',tee:'t'};
const ON='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),TN='0 0 twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function num(n){n=+n;if(n<20)return ON[n];if(n<100)return TN[n/10|0]+(n%10?' '+ON[n%10]:'');if(n<1000)return ON[n/100|0]+' hundred'+(n%100?' '+num(n%100):'');return n<10000?(n%1000===0?ON[n/1000]+' thousand':num(n/100|0)+' '+num(n%100)):String(n)}
function norm(s){
  s=s.toLowerCase().replace(/[’‘]/g,"'").replace(/\$\s?(\d+)/g,'$1 dollars').replace(/(\d+):00/g,"$1 o'clock").replace(/(\d+):(\d+)/g,'$1 $2').replace(/(\d+)(st|nd|rd|th)\b/g,(m,a)=>({1:'first',2:'second',3:'third',5:'fifth',8:'eighth',9:'ninth',12:'twelfth'})[a]||num(a)+'th').replace(/\d+/g,num).replace(/-/g,' ').replace(/[^a-z' ]/g,' ');
  let w=s.split(/\s+/).filter(Boolean).map(x=>x.replace(/^'+|'+$/g,''));
  w=w.flatMap(x=>(CT[x]||x).split(' ')).flatMap(x=>(HM[x]||x).replace(/'/g,'').split(' '));
  return w}
const ART={a:1,an:1,the:1};
// 낱말 단위 비교. 관사가 빠지거나 다르면 절반만 깎는다.
function score(ref,hyp){const a=norm(ref),b=norm(hyp),c=(x,y)=>x===y?0:(ART[x]&&ART[y]?.5:1),k=x=>ART[x]?.5:1;
  if(a.join('')===b.join(''))return 1;
  let d=[0];for(const y of b)d.push(d[d.length-1]+k(y));
  for(const x of a){const p=d;d=[p[0]+k(x)];for(let j=0;j<b.length;j++)d.push(Math.min(p[j+1]+k(x),d[j]+k(b[j]),p[j]+c(x,b[j])))}
  return Math.max(0,1-d[d.length-1]/a.length)}
// 통과: 낱말의 80% 이상이 맞고 틀린 정도가 한 낱말 이내
function pass(ref,hyp){const s=score(ref,hyp),n=norm(ref).length;return s>=.8&&(1-s)*n<=1.01}

// 레벨 관문: 권마다 한 문항씩 6문항. 5개 이상이면 레벨업, 4개면 6문항 더(12개 중 10개 이상), 연속 3개나 그 이상 틀리면 그 레벨에서 멈추고 권을 찾는다.
const GT='SGSBSGGSBSGS',BT='SGSB';
const Flow={
  init:()=>({lv:0,st:'gate',g:[],b:null,bs:[],gates:[]}),
  push(f,x){(f.st==='gate'?f.g:f.b.x).push(x?1:0)},
  next(f,e){
    const end=()=>{f.st='end';return{ev:'end'}};
    if(f.st==='end')return{ev:'end'};
    if(f.st==='gate'){const n=f.g.length,c=f.g.reduce((a,b)=>a+b,0),w=n-c,last=f.lv===4;
      const up=(n===6&&c>=5&&!last)||(n===12&&c>=10),stop=!up&&((n>2&&f.g.slice(-3).every(a=>!a))||w>=3);
      if(up||stop){f.gates.push({l:f.lv,c,n,up:up?1:0});f.g=[];if(up){if(last)return end();f.lv++;return{ev:'up'}}f.st='vol';return{ev:'search'}}
      return{v:f.lv*6+n%6,t:GT[n],n}}
    const lo=Math.max(0,f.lv*6-6),hi=f.lv*6+7;
    if(f.b){if(f.b.x.length<4)return{v:f.b.v,t:BT[f.b.x.length],n:f.b.x.length};
      const b=f.b;f.bs.push(b);f.b=null;f.last=b;
      const n=f.bs.length*4,p=e.top()[0].p,x=f.bs.slice(-2).flatMap(a=>a.x);
      if((n>=24&&p>=.8)||(n>=36&&p>=.6)||n>=48||(x.length===8&&x.slice(-5).every(a=>!a)&&b.v===lo))return end()}
    const v=e.next(.1,.97,16,[],lo,hi);if(v<0)return end();f.b={v,x:[]};return{v,t:BT[0],n:0,start:1}}
};
root.LT={Engine,Flow,norm,score,pass};
if(typeof module!=='undefined')module.exports=root.LT;
})(typeof window!=='undefined'?window:globalThis);
