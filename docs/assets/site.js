(()=>{
const $=s=>document.querySelector(s),PAL=['#1f77b4','#d62728','#2ca02c','#ff7f0e','#9467bd','#8c564b'],GREY='#b9c0cc',D={},CH={},P=new URLSearchParams(location.search);
let sel=[],season,MLB=null;
const G=t=>t.games||1,rt=(a,b)=>a/(b||1),pg=document.body.dataset.page;
const LG=t=>t.line_games>0,sm=(a,i,j)=>a.slice(i,j).reduce((x,y)=>x+y,0),rec=(w,l)=>`${w}-${l}`;
const sc=t=>((D.scores&&D.scores.seasons&&D.scores.seasons[season])||{})[t.team_id];

const CATS={
strength:{page:'strength.html',title:'Team strength & luck',blurb:'Who is really good, and who is only lucky.',unit:'Pennant Score (0 to 100)',f:t=>(sc(t)||{}).score,d:0,best:1,cta:'Open the full strength & luck dashboard'},
offense:{page:'offense.html',title:'Offense',blurb:'How well each team scores.',unit:'Runs per game',f:t=>t.runs_scored/G(t),d:2,best:1,
 cols:[['Runs/G',t=>t.runs_scored/G(t),2,1],['Hits/G',t=>t.hits_for/G(t),2,1],['Runs per hit',t=>rt(t.runs_scored,t.hits_for),3,1],['Times shut out',t=>t.shutouts_against,0,-1],['Blowout wins (5+ runs)',t=>t.blowout_wins,0,1],['Scoring innings %',t=>LG(t)?100*t.scoring_innings/t.innings_batted:null,1,1],['Big innings (3+ runs)',t=>LG(t)?t.big_innings:null,0,1],['Runs in 7th+ (% of runs)',t=>LG(t)?100*sm(t.runs_by_inning,6,10)/Math.max(1,sm(t.runs_by_inning,0,10)):null,1,0]],
 note:'The free data has team totals and inning-by-inning scores, with no batting average, walks, or exit velocity. Runs per hit is a rough sign of how efficiently hits turn into runs. Big innings are innings with three or more runs.'},
pitching:{page:'pitching.html',title:'Pitching & defense',blurb:'How well each team prevents runs: pitching and fielding together.',unit:'Runs allowed per game',f:t=>t.runs_allowed/G(t),d:2,best:-1,
 cols:[['Runs allowed/G',t=>t.runs_allowed/G(t),2,-1],['Hits allowed/G',t=>t.hits_against/G(t),2,-1],['Runs per hit allowed',t=>rt(t.runs_allowed,t.hits_against),3,-1],['Shutouts pitched',t=>t.shutouts_pitched,0,1],['Blowout losses (5+ runs)',t=>t.blowout_losses,0,-1],['Errors/G',t=>t.errors/G(t),3,-1],['Runs allowed in 7th+ /G',t=>LG(t)?sm(t.runs_allowed_by_inning,6,10)/t.line_games:null,2,-1]],
 note:'Runs allowed combine pitching and defense, and the free data cannot separate them, starters from relievers, or strikeouts from balls in play. Errors are a weak, old-fashioned fielding measure: they miss range and positioning, and real defensive metrics need tracking data that is not free.'},
gameflow:{page:'gameflow.html',title:'Game flow',blurb:'How games are won and lost: comebacks, walk-offs, and blown leads.',unit:'Comeback wins',f:t=>LG(t)?t.comeback_wins:null,d:0,best:1,
 cols:[['Comeback wins',t=>LG(t)?t.comeback_wins:null,0,1],['Lead after 6: W-L',t=>LG(t)?100*t.led_after_six_wins/(t.led_after_six||1):null,0,1,t=>LG(t)?rec(t.led_after_six_wins,t.blown_leads):'–'],['Blown leads',t=>LG(t)?t.blown_leads:null,0,-1],
 ['Walk-off W-L',t=>LG(t)?t.walkoff_wins-t.walkoff_losses:null,0,1,t=>LG(t)?rec(t.walkoff_wins,t.walkoff_losses):'–'],['Heartbreak losses',t=>LG(t)?t.heartbreak_losses:null,0,-1],
 ['Blowout games (5+ runs)',t=>t.blowout_wins+t.blowout_losses,0,0],['One-run games',t=>t.one_run_wins+t.one_run_losses,0,0],['Extra-inning games',t=>t.extra_wins+t.extra_losses,0,0]],
 note:'Built from inning-by-inning scores. A comeback win is a win after trailing through six innings, a blown lead is a loss after leading through six, and a heartbreak loss is a blown lead or a walk-off loss. This is a team-level view: it cannot say who gave up the lead.'},
close:{page:'closegames.html',title:'Close games',blurb:'How teams fare when games are tight.',unit:'Win % in one-run games',f:t=>100*rt(t.one_run_wins,t.one_run_wins+t.one_run_losses),d:0,best:1,
 cols:[['One-run W-L',t=>t.one_run_wins-t.one_run_losses,0,1,t=>rec(t.one_run_wins,t.one_run_losses)],['One-run win %',t=>100*rt(t.one_run_wins,t.one_run_wins+t.one_run_losses),0,1],['Close-game luck (z)',t=>t.one_run_z,2,0],['Extra-inning W-L',t=>t.extra_wins-t.extra_losses,0,1,t=>rec(t.extra_wins,t.extra_losses)],['Luck (wins)',t=>t.luck,1,0]],
 note:'True clutch hitting needs play-by-play data we do not have for free. Close-game records are mostly luck and rarely repeat, so a z above +1.5 or below -1.5 is a flag, not a talent.'}
};

const rows=()=>((D.standings&&D.standings.seasons&&D.standings.seasons[season]&&D.standings.seasons[season].teams)||[]);
const qs=()=>{const p=new URLSearchParams();if(sel.length)p.set('teams',sel.join(','));p.set('season',season);return '?'+p};
const num=(v,d)=>v==null||isNaN(v)?'–':Number(v).toFixed(d);
const f1=v=>v==null||isNaN(v)?'–':(Number(v)>0?'+':'')+(Math.round(Number(v)*10)===0?'0.0':Number(v).toFixed(1));
const col=a=>PAL[Math.max(0,sel.indexOf(a))%PAL.length];
function mk(id,cfg){try{if(!window.Chart||!$('#'+id))return;if(CH[id])CH[id].destroy();CH[id]=new Chart($('#'+id),cfg)}catch(e){}}

function head(){
 document.title=(pg==='home'?'':((CATS[pg]||{}).title||{race:'Playoff race',archive:'Scoreboard'}[pg]||'')+' · ')+'Pennant Math';
 const A=(h,l,k)=>`<a href="${h}${qs()}" class="${k===pg?'on':''}">${l}</a>`;
 $('#hd').innerHTML=`<h1 class="logo"><a href="index.html${qs()}"><img src="assets/logo-header.png" alt="Pennant Math"></a></h1>`+
  (pg==='home'?`<p class="subhead">The state of Major League Baseball, by the numbers.</p>`:'')+
  `<nav>${A('index.html','Overview','home')}${A('strength.html','Strength & Luck','strength')}${A('closegames.html','Close Games','close')}${A('archive.html','Games','archive')}${A('race.html','Playoff race','race')}<details class="menu ${['offense','pitching','gameflow'].includes(pg)?'on':''}"><summary>More stats</summary><div class="drop">${['offense','pitching','gameflow'].map(k=>A(CATS[k].page,CATS[k].title,k)).join('')}</div></details>${A('methods.html','Methods','x')}</nav>`;
}

function seasonPick(){
 const all=Object.keys(D.standings.seasons).sort(),ok=all.filter(k=>D.standings.seasons[k].as_of),ss=ok.length?ok:all;
 season=ss.includes(P.get('season'))?P.get('season'):ss[ss.length-1];
 return {ss,html:`<label>Season <select id="sn">${ss.map(s=>`<option ${s===season?'selected':''}>${s}</option>`).join('')}</select></label>`};
}

function setSel(a){
 sel=a;try{localStorage.setItem('pm_teams',sel.join(','))}catch(e){}
 history.replaceState(null,'','?'+qs().slice(1));head();
 if(pg==='home'){picker();strip();home()}
}

function picker(){
 const box=$('#pick');if(!box)return;const g={};
 rows().forEach(t=>{(g[`${t.league==='American'?'AL':'NL'} ${t.division}`]??=[]).push(t)});
 box.innerHTML=Object.keys(g).sort().map(k=>`<h4>${k}</h4>`+g[k].map(t=>`<label><input type="checkbox" value="${t.abbreviation}" ${sel.includes(t.abbreviation)?'checked':''}> ${t.name}</label>`).join('')).join('');
 box.onchange=()=>{const now=[...box.querySelectorAll('input:checked')].map(i=>i.value);setSel([...sel.filter(a=>now.includes(a)),...now.filter(a=>!sel.includes(a))])};
 const cl=$('#clear');if(cl)cl.onclick=()=>setSel([]);
}

const TAG={walkoff:'Walk-off',comeback:'Comeback',upset:'Upset',extras:'Extra innings',one_run:'One-run',blowout:'Blowout',shutout:'Shutout',postseason:'Postseason'},
 pc=x=>(x*100).toFixed(0)+'%',io=p=>p==null?'–':p>=.9995?'In':p<=.0005?'Out':pc(p),
 dl=(x,y)=>{const d=Math.round((y-x)*100);return d===0?'no change':(d>0?'▲ +':'▼ ')+d+' pts'},
 tags=g=>(g.tags||[]).map(x=>`<span class="tag">${TAG[x]||x}</span>`).join('');
const st=o=>o.after>=.9995?(o.div_after>=.9995?'Division winner':'Wild card'):o.after<=.0005?'Out':`Div ${pc(o.div_after||0)} · WC ${pc(Math.max(0,o.after-(o.div_after||0)))}`;
let RR=null;

function strip(){
 const m=sel.map(a=>rows().find(t=>t.abbreviation===a)).filter(Boolean),R=RR;
 $('#mine').hidden=!m.length;$('#pickSum').textContent=sel.length?sel.join(', '):'Pick your teams';
 $('#mine').innerHTML=m.length?`<h2>Your teams</h2><div class="chips">${m.map(t=>{
  const g=R&&R.games&&R.games.find(x=>x.home.id==t.team_id||x.away.id==t.team_id),o=R&&R.odds&&R.odds[t.team_id];
  let line='No game on '+(R&&R.meta?R.meta.date:'that day');
  if(g){const h=g.home.id==t.team_id,me=h?g.home_runs:g.away_runs,th=h?g.away_runs:g.home_runs;line=`${me>th?'W':'L'} ${me}-${th} ${h?'vs':'@'} ${h?g.away.abbr:g.home.abbr} ${tags(g)}`}
  const live=o&&o.after>.0005&&o.after<.9995;
  return `<div class="chip" style="border-color:${col(t.abbreviation)}"><b>${t.name}</b> ${rec(t.wins,t.losses)}<br>${line}<br>Playoffs ${o?st(o)+(live?' ('+dl(o.before,o.after)+')':''):'–'} · Pennant Score ${num((sc(t)||{}).score,0)}</div>`;
 }).join('')}</div>`:'';
}

function picRows(R,l,n){
 return rows().filter(t=>t.league===l&&R&&R.odds&&R.odds[t.team_id]).sort((x,y)=>(R.odds[y.team_id].after-R.odds[x.team_id].after)||(R.odds[y.team_id].div_after-R.odds[x.team_id].div_after)).slice(0,n).map(t=>{
  const o=R.odds[t.team_id];
  return `<tr class="${sel.includes(t.abbreviation)?'sel':''}"><td>${t.name}</td><td>${rec(t.wins,t.losses)}</td><td>${st(o)}</td><td>${o.after>.0005&&o.after<.9995?dl(o.before,o.after):''}</td></tr>`;
 }).join('');
}

const t0=d=>new Date(d+'T12:00:00').getTime(),
 fmtD=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}),
 heatBg=p=>`background:rgba(21,115,71,${(Math.min(1,p)*.85).toFixed(2)});${p>.55?'color:#fff':''}`;

function sampleDays(days,step,count){
 const out=[],end=t0(days[days.length-1]);let at=t0(days[0]);
 while(at<=end){const f=days.filter(d=>t0(d)<=at);out.push(f[f.length-1]);at+=step*864e5}
 out.push(days[days.length-1]);const u=[...new Set(out)];return count?u.slice(-count):u;
}

function heatTable(A,teams,dates,metric,opt){
 opt=opt||{};const k=new Map(A.meta.ids.map((id,i)=>[id,i])),last=A.days[Object.keys(A.days).sort().pop()],done=last.po.every(x=>x===0||x===1000),
  val=(t,d)=>{const i=k.get(t.team_id),x=A.days[d];return metric==='dv'?x.dv[i]/1000:metric==='wc'?Math.max(0,x.po[i]-x.dv[i])/1000:x.po[i]/1000},
  res=t=>{const i=k.get(t.team_id),r=st({after:last.po[i]/1000,div_after:last.dv[i]/1000});return done&&r==='Out'?'Missed':r},
  row=t=>`<tr class="${sel.includes(t.abbreviation)?'sel':''}"><td>${opt.compact?t.abbreviation:t.name}</td>${dates.map(d=>{const v=val(t,d);return `<td class="hc" style="${heatBg(v)}" title="${t.abbreviation}, ${fmtD(d)}: ${pc(v)}">${opt.link?`<a href="archive.html?season=${season}&date=${d}${sel.length?'&teams='+sel.join(','):''}">${Math.round(v*100)}</a>`:Math.round(v*100)}</td>`}).join('')}<td class="rs">${res(t)}</td></tr>`;
 return `<div class="scroll"><table class="heat"><tr><th>${opt.compact?'':'Team'}</th>${dates.map(d=>`<th>${fmtD(d)}</th>`).join('')}<th>${done?'Result':'Now'}</th></tr>${opt.groups?opt.groups.map(g=>`<tr class="grp"><td colspan="${dates.length+2}">${g[0]}</td></tr>${g[1].map(row).join('')}`).join(''):teams.map(row).join('')}</table></div>`;
}

function oddsProb(t){
 const o=D.odds&&D.odds.meta&&D.odds.meta.season==season&&Array.isArray(D.odds.teams)?D.odds.teams.find(x=>x.team_id==t.team_id):null;
 if(o&&o.p_playoffs!=null)return o.p_playoffs;
 const ro=RR&&RR.odds&&RR.odds[t.team_id];return ro&&ro.after!=null?ro.after:null;
}

function priorBaselineRpg(){
 const prior=Object.keys((D.standings&&D.standings.seasons)||{}).filter(k=>k<season&&D.standings.seasons[k].complete);
 if(!prior.length)return null;
 let runs=0,games=0;
 prior.forEach(k=>{const ts=D.standings.seasons[k].teams||[];runs+=ts.reduce((s,t)=>s+(t.runs_scored||0),0);games+=ts.reduce((s,t)=>s+(t.games||0),0)});
 return games?runs/games:null;
}

function renderStateOfMlb(a){
 const el=$('#state-mlb');if(!el)return;
 const active=rows().filter(t=>t.games>0);
 const totalTeamGames=active.reduce((s,t)=>s+(t.games||0),0);
 const totalGames=Math.round(totalTeamGames/2);
 const totalRuns=active.reduce((s,t)=>s+(t.runs_scored||0),0);
 const runsPerTeamGame=totalTeamGames?totalRuns/totalTeamGames:null;
 const baseRpg=priorBaselineRpg();
 let rpgNote='Per team per game';
 if(runsPerTeamGame!=null&&baseRpg!=null){
  const diff=((runsPerTeamGame-baseRpg)/baseRpg)*100;
  rpgNote=`${diff>=0?'▲ +':'▼ '}${Math.abs(diff).toFixed(1)}% vs. prior seasons (${baseRpg.toFixed(2)})`;
 }
 const oneRunGames=Math.round(active.reduce((s,t)=>s+(t.one_run_wins||0)+(t.one_run_losses||0),0)/2);
 const closePct=totalGames?100*(oneRunGames/totalGames):null;
 const lg=(MLB&&MLB.league)||{};
 const hrPg=lg.hr_per_game!=null?Number(lg.hr_per_game).toFixed(2):'–';
 const avgVal=lg.avg!=null?Number(lg.avg).toFixed(3).replace(/^0/,''):'–';
 const kPct=lg.k_pct!=null?Number(lg.k_pct).toFixed(1)+'%':'–';
 const dateLabel=a.as_of?fmtD(a.as_of):'n/a';
 const cards=[
  ['Runs / game',runsPerTeamGame!=null?runsPerTeamGame.toFixed(2):'–',rpgNote],
  ['Home runs / game',hrPg,'MLB Stats API · per team/game'],
  ['Batting average',avgVal,'MLB Stats API · MLB hitting'],
  ['Strikeout rate',kPct,'MLB Stats API · K / PA'],
  ['Close-game %',closePct!=null?closePct.toFixed(1)+'%':'–','Games decided by 1 run']
 ];
 el.innerHTML=`<div class="sec-head"><h2>The State of MLB</h2><span class="sec-sub">Through ${dateLabel} · ${totalGames} games played${a.complete?' (final)':''}</span></div>`+
  `<div class="snap-grid">${cards.map(([l,v,b])=>`<div class="snap-card"><span class="lbl">${l}</span><span class="val">${v==null?'–':v}</span><span class="base">${b}</span></div>`).join('')}</div>`;
}

function renderPennantPicture(){
 const el=$('#pennant-picture');if(!el)return;
 const active=rows().filter(t=>t.games>0);
 if(!active.length){el.innerHTML=`<h2>The Pennant Picture</h2><p class="note">No team records available for ${season}.</p>`;return}
 const getScore=t=>{const s=sc(t);return s&&s.score!=null?Number(s.score):-1};
 const ranked=[...active].sort((a,b)=>(getScore(b)-getScore(a))||((b.win_pct||0)-(a.win_pct||0)));
 const contenders=ranked.slice(0,10),inMix=ranked.slice(10,20),falling=ranked.slice(20);
 const tierTable=(title,pill,list)=>`<div class="tier-box"><h3><span>${title}</span><span class="tier-pill">${pill}</span></h3><table><tr><th>Team</th><th>W-L</th><th>Score</th><th>Luck</th><th>PO</th></tr>`+
  list.map(t=>{
   const s=(sc(t)||{}).score,po=oddsProb(t);
   return `<tr class="${sel.includes(t.abbreviation)?'sel':''}"><td>${t.abbreviation}</td><td>${rec(t.wins,t.losses)}</td><td>${s==null?'–':Number(s).toFixed(0)}</td><td class="${(t.luck||0)>=0?'up':'dn'}">${f1(t.luck)}</td><td>${po==null?'–':io(po)}</td></tr>`;
  }).join('')+'</table></div>';
 el.innerHTML=`<div class="sec-head"><h2>The Pennant Picture</h2><span class="sec-sub">Grouped by Pennant Score (0–100); Luck = actual minus expected wins</span></div>`+
  `<div class="tiers">${tierTable('Contenders','1–10',contenders)}${tierTable('In the mix','11–20',inMix)}${tierTable('Falling behind','21–30',falling)}</div>`+
  `<p class="note">Full standings, Elo ratings, and expected wins live on <a href="strength.html${qs()}">Strength &amp; Luck</a>.</p>`;
}

function renderBigPicture(R,a){
 const el=$('#big-picture');if(!el)return;
 const active=rows().filter(t=>t.games>0);
 const getScore=t=>{const s=sc(t);return s&&s.score!=null?Number(s.score):-1};
 const topScore=[...active].sort((x,y)=>getScore(y)-getScore(x))[0];
 const secondScore=[...active].sort((x,y)=>getScore(y)-getScore(x))[1];
 const luckiest=[...active].sort((x,y)=>(y.luck??-99)-(x.luck??-99))[0];
 const unluckiest=[...active].sort((x,y)=>(x.luck??99)-(y.luck??99))[0];
 const bestRd=[...active].sort((x,y)=>(y.run_diff??-999)-(x.run_diff??-999))[0];
 const bullets=[];
 if(topScore){
  const gap=secondScore?getScore(topScore)-getScore(secondScore):null;
  bullets.push(`<b>Top of the board:</b> ${topScore.name} (${rec(topScore.wins,topScore.losses)}) lead MLB in Pennant Score at ${getScore(topScore).toFixed(0)}${gap!=null&&gap>0?`, ${gap.toFixed(0)} points ahead of ${secondScore.name}`:''}${bestRd?`, with ${bestRd.name} pacing the league in run differential (${f1(bestRd.run_diff)})`:''}.`);
 }
 if(luckiest&&unluckiest){
  bullets.push(`<b>Luck extremes:</b> ${luckiest.name} have outperformed their run differential by ${f1(luckiest.luck)} wins, while ${unluckiest.name} sit ${f1(unluckiest.luck)} wins behind expected performance.`);
 }
 if(R&&R.summary&&R.summary.biggest_upset){
  const u=R.summary.biggest_upset;
  bullets.push(`<b>Latest slate shock:</b> ${u.winner} defeated ${u.loser} despite entering with just a ${pc(u.p_winner)} pre-game win probability.`);
 }else{
  const highZ=[...active].filter(t=>Math.abs(t.one_run_z||0)>=1.5).sort((x,y)=>Math.abs(y.one_run_z)-Math.abs(x.one_run_z))[0];
  if(highZ){
   bullets.push(`<b>Close-game regression watch:</b> ${highZ.name} (${rec(highZ.one_run_wins,highZ.one_run_losses)} in 1-run games, z = ${f1(highZ.one_run_z)}) show the sharpest one-run divergence through ${a.as_of||'the latest update'}.`);
  }
 }
 el.innerHTML=`<div class="callout-kicker">The Big Picture · Three Things to Know</div>`+
  `<ul class="bp-list">${bullets.map(b=>`<li>${b}</li>`).join('')}</ul>`;
}

function renderCompetitive(A){
 const el=$('#competitive-mlb');if(!el)return;
 const active=rows().filter(t=>t.games>0);
 const totalGames=Math.round(active.reduce((s,t)=>s+(t.games||0),0)/2);
 const oneRun=Math.round(active.reduce((s,t)=>s+(t.one_run_wins||0)+(t.one_run_losses||0),0)/2);
 const extras=Math.round(active.reduce((s,t)=>s+(t.extra_wins||0)+(t.extra_losses||0),0)/2);
 const extraPct=totalGames?((extras/totalGames)*100).toFixed(1)+'%':'–';
 const comebacks=active.reduce((s,t)=>s+(t.comeback_wins||0),0);
 const comebackPct=totalGames?((comebacks/totalGames)*100).toFixed(1)+'%':'–';
 let avgMargin=null;
 if(A&&A.days){
  let marginSum=0,marginGames=0;
  Object.values(A.days).forEach(d=>(d.g||[]).forEach(g=>{if(typeof g[2]==='number'&&typeof g[3]==='number'&&!(g[6]||[]).includes('postseason')){marginSum+=Math.abs(g[3]-g[2]);marginGames++}}));
  if(marginGames)avgMargin=marginSum/marginGames;
 }
 el.innerHTML=`<div class="sec-head"><h2>How Competitive Is Baseball?</h2><a class="inline-link" href="closegames.html${qs()}">Close Games analysis →</a></div>`+
  `<div class="snap-grid">`+
  `<div class="snap-card"><span class="lbl">Average winning margin</span><span class="val">${avgMargin!=null?avgMargin.toFixed(2)+' runs':'–'}</span><span class="base">${avgMargin!=null?'Regular-season games':'Available when archive is built'}</span></div>`+
  `<div class="snap-card"><span class="lbl">Games decided by 1 run</span><span class="val">${oneRun}</span><span class="base">Total one-run decisions</span></div>`+
  `<div class="snap-card"><span class="lbl">Comeback-win %</span><span class="val">${comebackPct}</span><span class="base">${comebacks} wins after trailing thru 6</span></div>`+
  `<div class="snap-card"><span class="lbl">Extra-inning %</span><span class="val">${extraPct}</span><span class="base">${extras} extra-inning games</span></div>`+
  `</div>`;
}

function renderStrengthLuck(){
 const el=$('#strength-luck-home');if(!el)return;
 const r=rows().filter(t=>t.games>0);
 const hasScore=r.some(t=>sc(t)&&sc(t).score!=null);
 const pts=r.map(t=>{const s=(sc(t)||{}).score;return {x:s!=null?Number(s):(t.pyth_win_pct!=null?t.pyth_win_pct*100:50),y:t.luck??0,label:t.abbreviation,name:t.name,sel:sel.includes(t.abbreviation)}});
 const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
 const xPad=hasScore?4:2,yPad=1.5;
 const xMin=xs.length?Math.min(...xs)-xPad:0,xMax=xs.length?Math.max(...xs)+xPad:100;
 const yMin=ys.length?Math.min(...ys)-yPad:-10,yMax=ys.length?Math.max(...ys)+yPad:10;
 const xMid=(xMin+xMax)/2;
 el.innerHTML=`<div class="sec-head"><h2>Strength vs. Luck</h2><a class="inline-link" href="strength.html${qs()}">Full Strength &amp; Luck page →</a></div>`+
  `<p class="note">Each dot represents one MLB club. Moving right indicates stronger underlying performance (${hasScore?'Pennant Score':'expected win %'}), while moving up or down measures Luck—the gap between actual wins and Pythagorean expected wins. Clubs above the dashed zero line have banked more wins than their run differential suggests; clubs below it have underperformed their underlying play.</p>`+
  `<div class="cv-lg"><canvas id="homeQuad"></canvas></div>`;
 mk('homeQuad',{type:'scatter',data:{datasets:[
  {label:'Clubs',data:pts.filter(p=>!p.sel),backgroundColor:pts.filter(p=>!p.sel).map(p=>p.y>=0?'rgba(21,115,71,.78)':'rgba(180,35,24,.78)'),pointRadius:5},
  {label:'Selected',data:pts.filter(p=>p.sel),backgroundColor:'#1E3A8A',pointRadius:7},
  {type:'line',label:'Zero luck',data:[{x:xMin,y:0},{x:xMax,y:0}],borderColor:'#667085',borderDash:[4,4],pointRadius:0,borderWidth:1.2},
  {type:'line',label:'Midpoint',data:[{x:xMid,y:yMin},{x:xMid,y:yMax}],borderColor:'#cbd5e1',borderDash:[2,4],pointRadius:0,borderWidth:1}
 ]},options:{maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>c.raw&&c.raw.label?`${c.raw.name} (${c.raw.label}): Strength ${c.raw.x.toFixed(1)}, Luck ${f1(c.raw.y)}`:''}}},
  scales:{x:{min:xMin,max:xMax,title:{display:true,text:hasScore?'Pennant Score (0–100)':'Expected Win % (scaled)'}},y:{min:yMin,max:yMax,title:{display:true,text:'Luck (Actual Wins − Expected Wins)'}}}}});
}

function renderTeamLeaders(){
 const el=$('#team-leaders');if(!el)return;
 const active=rows().filter(t=>t.games>0);
 if(!active.length)return;
 const mTeams=(MLB&&MLB.teams)||{};
 const withMlb=active.map(t=>({...t,mlb:mTeams[String(t.team_id)]||mTeams[t.team_id]||null}));
 const topBy=(fn,dir,fmt)=>[...withMlb].filter(t=>fn(t)!=null).sort((a,b)=>(fn(b)-fn(a))*dir).slice(0,3).map(t=>`<tr class="${sel.includes(t.abbreviation)?'sel':''}"><td>${t.abbreviation}</td><td>${fmt(fn(t))}</td></tr>`).join('');
 const offRows=topBy(t=>t.mlb&&t.mlb.ops!=null?t.mlb.ops:t.runs_scored/G(t),1,v=>v.toFixed(3).replace(/^0/,''));
 const pitRows=topBy(t=>t.mlb&&t.mlb.era!=null?t.mlb.era:t.runs_allowed/G(t),-1,v=>v.toFixed(2));
 const defRows=topBy(t=>t.mlb&&t.mlb.fielding_pct!=null?t.mlb.fielding_pct:null,1,v=>v.toFixed(3).replace(/^0/,''));
 const ldr=(MLB&&MLB.leaders)||{};
 const fmtPlayers=list=>(list||[]).slice(0,3).map(p=>`<tr><td>${p.player}</td><td>${p.ops!=null?p.ops.toFixed(3).replace(/^0/,''):p.hr!=null?p.hr:p.era!=null?p.era.toFixed(2):'–'}</td></tr>`).join('');
 const opsRows=fmtPlayers(ldr.top_ops);
 const hrRows=fmtPlayers(ldr.top_hr);
 const eraRows=fmtPlayers(ldr.best_era);
 el.innerHTML=`<div class="sec-head"><h2>Club &amp; Player Leaders</h2><span class="sec-sub">MLB Stats API season totals &amp; qualified leaders</span></div>`+
  `<div class="leaders-grid">`+
  `<div class="ldr-box"><h3><span>Club OPS</span><a class="inline-link" href="offense.html${qs()}">Offense →</a></h3><table><tr><th>Club</th><th>OPS</th></tr>${offRows}</table></div>`+
  `<div class="ldr-box"><h3><span>Club ERA</span><a class="inline-link" href="pitching.html${qs()}">Pitching →</a></h3><table><tr><th>Club</th><th>ERA</th></tr>${pitRows}</table></div>`+
  `<div class="ldr-box"><h3><span>Club Fielding %</span><a class="inline-link" href="gameflow.html${qs()}">Game Flow →</a></h3><table><tr><th>Club</th><th>FLD%</th></tr>${defRows||'<tr><td colspan="2">–</td></tr>'}</table></div>`+
  `<div class="ldr-box"><h3><span>Player Leaders</span><span class="tier-pill">Qualified</span></h3>`+
  `${opsRows?`<p class="note">Top OPS</p><table>${opsRows}</table>`:''}`+
  `${hrRows?`<p class="note">Top HR</p><table>${hrRows}</table>`:''}`+
  `${eraRows?`<p class="note">Best ERA</p><table>${eraRows}</table>`:''}`+
  `${!opsRows&&!hrRows&&!eraRows?'<p class="note">Run fetch_mlb_stats.py to populate player leaders.</p>':''}</div>`+
  `</div>`;
}

function renderTodaysGames(R){
 const el=$('#todays-games');if(!el)return;
 if(!R||!Array.isArray(R.games)||!R.games.length){
  el.innerHTML=`<div class="sec-head"><h2>Today's Games</h2><a class="inline-link" href="archive.html${qs()}">Scoreboard archive →</a></div><p class="note">No game slate in the latest recap feed.</p>`;
  return;
 }
 el.innerHTML=`<div class="sec-head"><h2>Recent Slate (${(R.meta&&R.meta.date)||''})</h2><a class="inline-link" href="archive.html${qs()}">All game days →</a></div>`+
  `<div class="games-compact">${R.games.map(g=>{
   const hi=sel.includes(g.home.abbr)||sel.includes(g.away.abbr);
   const winProb=g.p_winner!=null?`Pre-game ${pc(g.p_winner)}`:'';
   return `<div class="g-row ${hi?'sel':''}"><div><b>${g.away.abbr}</b> ${g.away_runs} @ <b>${g.home.abbr}</b> ${g.home_runs}<br>${tags(g)}</div><div class="g-meta">${g.innings>9?g.innings+' inn':((R.meta&&R.meta.season_complete)?'Final':'Recap')}${winProb?'<br>'+winProb:''}</div></div>`;
  }).join('')}</div>`;
}

function renderNumbersWorth(a){
 const el=$('#numbers-worth');if(!el)return;
 const active=rows().filter(t=>t.games>0);
 const totalGames=Math.round(active.reduce((s,t)=>s+(t.games||0),0)/2);
 const homeWins=active.reduce((s,t)=>s+(t.home_wins||0),0);
 const hasHomeWins=active.some(t=>typeof t.home_wins==='number');
 const homeRate=hasHomeWins&&totalGames?((homeWins/totalGames)*100).toFixed(1)+'%':'–';
 const shutouts=active.reduce((s,t)=>s+(t.shutouts_pitched||0),0);
 const flaggedOneRun=active.filter(t=>Math.abs(t.one_run_z||0)>=1.5).length;
 const tightRace=active.filter(t=>{const p=oddsProb(t);return p!=null&&p>=0.15&&p<=0.85}).length;
 const tiles=[
  [totalGames,'MLB games played'],
  [homeRate,'Home win percentage'],
  [shutouts,'Shutouts pitched'],
  [flaggedOneRun,'Teams with |1-run z| ≥ 1.5'],
  [tightRace,'Clubs between 15%–85% PO odds']
 ];
 el.innerHTML=`<div class="sec-head"><h2>Numbers Worth Knowing</h2><span class="sec-sub">Season ${season} · as of ${(a&&a.as_of)||'n/a'}</span></div>`+
  `<div class="facts-grid">${tiles.map(([v,l])=>`<div class="fact"><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
}

function renderExplore(){
 const el=$('#explore-pm');if(!el)return;
 const items=[
  ['strength.html','Strength & Luck','Who is actually good—and who is just getting lucky?'],
  ['closegames.html','Close Games','Which clubs consistently find themselves in tight games?'],
  ['archive.html','Games','Inspect game-by-game results, tags, and daily shifts.'],
  ['race.html','Playoff Race','Track division and wild-card odds across the season.'],
  ['methods.html','Methods','How Pennant Math calculates ratings, luck, and odds.']
 ];
 el.innerHTML=`<h2>Explore Pennant Math</h2><div class="explore-grid">${items.map(([h,t,d])=>`<a class="ex-card" href="${h}${qs()}"><b>${t}</b><span>${d}</span></a>`).join('')}</div>`;
}

function digest(R,heading,note,extra){
 const S=R.summary;
 $('#scores').innerHTML=R.games.map(g=>`<span class="sc"><b class="${g.winner==='away'?'w':''}">${g.away.abbr} ${g.away_runs}</b> @ <b class="${g.winner==='home'?'w':''}">${g.home.abbr} ${g.home_runs}</b></span>`).join('')||'<span class="note">No games.</span>';
 const key=(n,l)=>`<div class="key"><b>${n}</b><span>${l}</span></div>`,up=R.movers.up[0],pl=(n,w)=>n===1?w:w+'s';
 if($('#keys'))$('#keys').innerHTML=key(S.games,pl(S.games,'game'))+key(S.upsets,pl(S.upsets,'upset'))+key(S.walkoffs,pl(S.walkoffs,'walk-off'))+key(S.comebacks,pl(S.comebacks,'comeback'))+key(S.extras,pl(S.extras,'extra-inning game'))+key(S.one_run,pl(S.one_run,'one-run game'))+(up?key(`${up.abbr} ${dl(up.before,up.after).replace(' pts','')}`,'biggest gain in playoff odds'):'');
 const bu=S.biggest_upset;if($('#gamesT'))$('#gamesT').innerHTML=`<h2>${heading}</h2>${bu?`<p>Biggest upset: <b>${bu.winner}</b> beat <b>${bu.loser}</b>, a ${pc(bu.p_winner)} shot beforehand.</p>`:''}
 <div class="scroll"><table><tr><th>Game</th><th>Tags</th><th>Winner's chance beforehand</th></tr>${R.games.map(g=>`<tr class="${sel.includes(g.home.abbr)||sel.includes(g.away.abbr)?'sel':''}"><td>${g.away.abbr} ${g.away_runs}, ${g.home.abbr} ${g.home_runs}</td><td>${tags(g)}</td><td>${pc(g.p_winner)}</td></tr>`).join('')}</table></div>`;
 const mv=(l,m)=>`<h3>${l}</h3>${m.length?`<ul>${m.map(x=>`<li><b>${x.abbr}</b> ${io(x.before)} → ${io(x.after)} <span class="${x.after>x.before?'up':'dn'}">${dl(x.before,x.after)}</span></li>`).join('')}</ul>`:'<p class="note">None.</p>'}`;
 const pic=l=>picRows(R,l,8);
 if($('#means'))$('#means').innerHTML=`<h2>What it means for the season</h2><div class="two"><div>${R.movers.up.length||R.movers.down.length||!extra?mv('Gained the most playoff odds',R.movers.up)+mv('Lost the most',R.movers.down):extra}</div><div><h3>Playoff picture</h3>${['American','National'].map(l=>`<p class="note">${l} League</p><table>${pic(l)}</table>`).join('')}<p><a class="btn" href="race.html${qs()}">See how the race unfolded →</a></p></div></div><p class="note">${note}</p>`;
}

async function loadMlbStats(){
 for(const u of [`data/mlb_stats_${season}.json`,'data/mlb_stats.json']){
  try{const r=await fetch(u);if(r.ok)return await r.json()}catch(e){}
 }
 return null;
}

async function home(){
 const R=RR,a=(D.standings&&D.standings.seasons&&D.standings.seasons[season])||{};
 let A=null;try{A=await loadArchive()}catch(e){A=null}
 MLB=await loadMlbStats();
 if($('#asof'))$('#asof').textContent=`Season ${season} · through ${a.as_of||'n/a'}${a.complete?' (final)':''}`;
 if(R&&Array.isArray(R.games)&&$('#scores')){
  $('#scores').innerHTML=R.games.map(g=>`<span class="sc"><b class="${g.winner==='away'?'w':''}">${g.away.abbr} ${g.away_runs}</b> @ <b class="${g.winner==='home'?'w':''}">${g.home.abbr} ${g.home_runs}</b></span>`).join('')||'<span class="note">No games.</span>';
 }else if($('#scoreRow')){$('#scoreRow').hidden=true}
 const safe=fn=>{try{fn()}catch(e){}};
 safe(()=>renderStateOfMlb(a));
 safe(()=>renderPennantPicture());
 safe(()=>renderBigPicture(R,a));
 safe(()=>renderCompetitive(A));
 safe(()=>renderStrengthLuck());
 safe(()=>renderTeamLeaders());
 safe(()=>renderTodaysGames(R));
 safe(()=>renderNumbersWorth(a));
 safe(()=>renderExplore());
}

function fromArchive(A,cur){
 const days=Object.keys(A.days).sort(),i=days.indexOf(cur),d0=A.days[cur],prev=i>0?A.days[days[i-1]].po:A.meta.pre,T=id=>rows().find(t=>t.team_id==id)||{abbreviation:'?',name:'?'},ref=id=>({id,abbr:T(id).abbreviation,name:T(id).name});
 const games=d0.g.map(([a,h,ar,hr,inn,pw,tg])=>({away:ref(a),home:ref(h),away_runs:ar,home_runs:hr,innings:inn,winner:hr>ar?'home':'away',p_winner:pw/1000,tags:tg})),cnt=t=>games.filter(g=>g.tags.includes(t)).length,odds={},ch=[];
 A.meta.ids.forEach((id,k)=>{const b=prev[k]/1000,a=d0.po[k]/1000;odds[id]={before:b,after:a,div_after:d0.dv[k]/1000};ch.push([a-b,id])});ch.sort((x,y)=>y[0]-x[0]);
 const mover=id=>({...ref(id),before:odds[id].before,after:odds[id].after}),u=games.filter(g=>g.tags.includes('upset')).sort((x,y)=>x.p_winner-y.p_winner)[0];
 return{meta:{date:cur,season_complete:d0.po.every(x=>x===0||x===1000)},summary:{games:games.length,upsets:cnt('upset'),walkoffs:cnt('walkoff'),comebacks:cnt('comeback'),extras:cnt('extras'),one_run:cnt('one_run'),biggest_upset:u?{winner:u[u.winner].abbr,loser:u[u.winner==='home'?'away':'home'].abbr,p_winner:u.p_winner}:null},games,odds,
  movers:{up:ch.filter(c=>c[0]>=.005).slice(0,5).map(c=>mover(c[1])),down:ch.filter(c=>c[0]<=-.005).slice(-5).reverse().map(c=>mover(c[1]))}};
}
const loadArchive=()=>fetch(`data/archive_${season}.json`).then(r=>r.ok?r.json():null).catch(()=>null);
async function getRecap(){if(D.recap&&D.recap.meta&&D.recap.meta.season==season)return D.recap;const A=await loadArchive();if(!A||!A.days)return null;const days=Object.keys(A.days).sort();return fromArchive(A,days[days.length-1])}
async function archive(){const A=await loadArchive();
 if(!A){$('#digest').innerHTML='<p class="note">The archive for this season is not built yet. Run the workflow with build_archive ticked.</p>';return}
 const days=Object.keys(A.days).sort(),inp=$('#day');inp.min=days[0];inp.max=days[days.length-1];let cur=days.includes(P.get('date'))?P.get('date'):days[days.length-1];$('#asof').textContent=`Season ${season} archive · ${days.length} game days`;
 function show(){const i=days.indexOf(cur);inp.value=cur;$('#prev').disabled=i===0;$('#next').disabled=i===days.length-1;history.replaceState(null,'','?'+new URLSearchParams({...(sel.length?{teams:sel.join(',')}:{}),season,date:cur}));
  digest(fromArchive(A,cur),new Date(cur+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}),'Odds changes are measured from the previous game day. Archive odds use 3,000 simulations, so changes of a point or two are mostly noise.')}
 $('#prev').onclick=()=>{cur=days[days.indexOf(cur)-1];show()};$('#next').onclick=()=>{cur=days[days.length-1];show()};
 inp.onchange=()=>{const f=days.filter(x=>x<=inp.value);cur=f.length?f[f.length-1]:days[0];show()};show()}
async function race(){const A=await loadArchive();if(!A){$('#digest').innerHTML='<p class="note">The archive for this season is not built yet. Run the workflow with build_archive ticked.</p>';return}
 const days=Object.keys(A.days).sort(),last=days[days.length-1],R=fromArchive(A,last),ids=new Map(A.meta.ids.map((id,i)=>[id,i])),dates=sampleDays(days,7),fin=A.days[last];
 $('#asof').textContent=`Season ${season} · through ${last}`;
 $('#pic').innerHTML=`<h2>Playoff picture</h2><div class="two">${['American','National'].map(l=>`<div><p class="note">${l} League</p><table>${picRows(R,l,8)}</table></div>`).join('')}</div>`;
 const T=rows().filter(t=>ids.has(t.team_id)),keys=[...new Set(T.map(t=>t.league+'|'+t.division))].sort(),
  groups=keys.map(g=>[`${g.startsWith('American')?'AL':'NL'} ${g.split('|')[1]}`,T.filter(t=>t.league+'|'+t.division===g).sort((x,y)=>fin.po[ids.get(y.team_id)]-fin.po[ids.get(x.team_id)]||y.wins-x.wins)]);
 let ch=null;function draw(){const m=$('#metric').value,v=$('#view').value;$('#heatBox').hidden=v!=='heat';$('#lineBox').hidden=v!=='lines';
  if(v==='heat'){$('#heatBox').innerHTML=heatTable(A,T,dates,m,{groups,link:true});return}
  if(!window.Chart)return;const val=(t,d)=>{const i=ids.get(t.team_id),x=A.days[d];return m==='dv'?x.dv[i]/1000:m==='wc'?Math.max(0,x.po[i]-x.dv[i])/1000:x.po[i]/1000},
   swing=t=>{const q=days.map(d=>val(t,d));return Math.max(...q)-Math.min(...q)},pick=sel.length?T.filter(t=>sel.includes(t.abbreviation)):[...T].sort((x,y)=>swing(y)-swing(x)).slice(0,6);
  ch&&ch.destroy();$('#lineNote').textContent=sel.length?'Your picked teams.':'The six teams whose odds swung the most. Pick teams on the home page to follow your own.';
  ch=new Chart($('#lineCv'),{type:'line',data:{labels:days,datasets:pick.map((t,i)=>({label:t.abbreviation,data:days.map(d=>val(t,d)),borderColor:sel.length?col(t.abbreviation):PAL[i%PAL.length],pointRadius:0,borderWidth:2,tension:.2}))},options:{maintainAspectRatio:false,interaction:{mode:'index',intersect:false},scales:{y:{min:0,max:1,ticks:{callback:v=>pc(v)}},x:{ticks:{maxTicksLimit:8}}}}})}
 $('#metric').onchange=draw;$('#view').onchange=draw;draw()}
function cat(){const c=CATS[pg],a=D.standings.seasons[season];$('#asof').textContent=`Season ${season} · through ${a.as_of||'n/a'}${a.complete?' (final)':''}`;
 $('#ttl').textContent=c.title;$('#blurb').textContent=c.blurb;$('#note').textContent=c.note+' Shading compares each column across the 30 teams: green is better, red is worse, and blue marks counts where neither is better.';let sk=-1,dir=c.best===-1?1:-1;
 const draw=()=>{const C=c.cols,v=t=>(sk<0?c.f(t):C[sk][1](t))??-1e9;
  const R=[...rows().filter(t=>t.games)].sort((x,y)=>(v(x)-v(y))*dir);
  const Z=C.map(x=>{const q=R.map(t=>x[1](t)).filter(n=>n!=null);return q.length?[Math.min(...q),Math.max(...q)]:[0,0]}),
   shade=(x,i,t)=>{const n=x[1](t),[lo,hi]=Z[i];if(n==null||hi===lo)return '';let k=(n-lo)/(hi-lo);if(x[3]===0)return `background:rgba(31,119,180,${(k*.32).toFixed(2)})`;if(x[3]===-1)k=1-k;
    return k>=.5?`background:rgba(21,115,71,${((k-.5)*.7).toFixed(2)})`:`background:rgba(180,35,24,${((.5-k)*.7).toFixed(2)})`};
  $('#tbl').innerHTML=`<tr><th data-i="-1">Team</th>${C.map((x,i)=>`<th data-i="${i}">${x[0]}${i===sk?(dir>0?' ▲':' ▼'):''}</th>`).join('')}</tr>`+R.map(t=>`<tr class="${sel.includes(t.abbreviation)?'sel':''}"><td>${t.name}</td>${C.map((x,i)=>`<td style="${shade(x,i,t)}">${x[4]?x[4](t):num(x[1](t),x[2])}</td>`).join('')}</tr>`).join('');
  document.querySelectorAll('#tbl th').forEach(h=>h.onclick=()=>{const i=+h.dataset.i;if(i<0){sk=-1;dir=c.best===-1?1:-1;draw();return}dir=i===sk?-dir:(C[i][3]===-1?1:-1);sk=i;draw()})};draw()}

async function boot(){
 if(window.Chart&&Chart.defaults&&Chart.defaults.font)Chart.defaults.font.family="Geist,system-ui,sans-serif";
 try{await document.fonts.load('14px Geist')}catch(e){}
 for(const n of ['standings','scores','odds','recap']){try{const r=await fetch(`data/${n}.json`);D[n]=r.ok?await r.json():null}catch(e){D[n]=null}}
 if(!D.standings){if($('#msg')){$('#msg').style.display='block';$('#msg').textContent='Data files not found. Run the GitHub workflow, then reload.'}return}
 let t=P.get('teams');if(t==null){try{t=localStorage.getItem('pm_teams')||''}catch(e){t=''}}
 const sp=seasonPick(),valid=new Set(Object.values(D.standings.seasons).flatMap(s=>s.teams.map(x=>x.abbreviation)));
 sel=t.split(',').filter(a=>valid.has(a));
 $('#sp').innerHTML=sp.html;
 $('#sn').onchange=e=>{location.search='?'+new URLSearchParams({...(sel.length?{teams:sel.join(',')}:{}),season:e.target.value})};
 head();
 if(pg==='home'){RR=await getRecap();picker();strip();home()}
 else if(pg==='archive'){archive()}
 else if(pg==='race'){race()}
 else{cat()}
 if($('#picked'))$('#picked').textContent=sel.length?`Highlighting: ${sel.join(', ')}. Change your teams on the Strength & luck page.`:'No teams picked yet: choose some on the Strength & luck page and they will be highlighted here.';
}
boot();
})();
