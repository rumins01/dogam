/* 의원 발언: 영상회의록 집계와 수록 인용은 서로 다른 모집단이다. */
(function(root){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=v=>Number(v).toLocaleString('ko-KR');
const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const url=v=>/^https?:\/\//i.test(v||'')?esc(v):'';
function model({member={},slice={},report,reportMeta={}}){
 const m=slice.m||member, cd=member.cd||m.cd;
 const ambiguous = report ? report.sp === null :
  !!(m.spNA || member.spNA || m.same === true || member.same === true || m.same > 1 || member.same > 1);
 const period = reportMeta.per?.sp;
 const quotes=(slice.set?.quotes||[]).filter(q=>q.c===cd&&q.src==='감사'&&typeof q.s==='string').sort((a,b)=>String(b.d).localeCompare(String(a.d)));
 const groups=Object.entries(quotes.reduce((a,q)=>{const k=q.m||'위원회 미상';a[k]=(a[k]||0)+1;return a;},{})).sort((a,b)=>b[1]-a[1]);
 const years=[...new Set(quotes.map(q=>String(q.d||'').slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort();
 // 분기 시작/끝이 실제 수집 기간과 겹치는 구간만 그린다.
 const series = report && Array.isArray(report.sq) && Array.isArray(reportMeta.q)
  ? report.sq.map((n, i) => {
   const label = reportMeta.q[i];
   const match = /^(\d{2,4})년 ([1-4])분기$/.exec(label || '');
   if (!match || !valid(n)) return null;
   const year = Number(match[1]) + (match[1].length === 2 ? 2000 : 0);
   const quarter = Number(match[2]);
   const from = new Date(Date.UTC(year, (quarter - 1) * 3, 1)).toISOString().slice(0, 10);
   const to = new Date(Date.UTC(year, quarter * 3, 0)).toISOString().slice(0, 10);
   if ((period?.from && to < period.from) || (period?.to && from > period.to)) return null;
   const coveredFrom = period?.from > from ? period.from : from;
   const coveredTo = period?.to < to ? period.to : to;
   return { label, n, year, quarter, from, to, coveredFrom, coveredTo, partial: coveredFrom !== from || coveredTo !== to };
  }).filter(Boolean)
  : [];
 return {
  cd, ambiguous, quotes,
  press:(slice.set?.quotes||[]).filter(q=>q.c===cd&&q.src==='언론'&&typeof q.s==='string'),
  groups, years,
  series:ambiguous?[]:series,
  memberCount:report&&valid(report.sp)?report.sp:null,
  chair:report&&valid(report.spc)?report.spc:null,
  other:report&&valid(report.spo)?report.spo:null,
  total:valid(m.speech?.n)?m.speech.n:null,
  recent:ambiguous?[]:(m.speech?.recent||[]),
  period
 };
}
function filterQuotes(m,{committee='',year='',query=''}={}){return m.quotes.filter(q=>(!committee||(q.m||'위원회 미상')===committee)&&(!year||String(q.d).startsWith(year))&&(!query||[q.s,...(q.t||[])].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase())));}

function dgRepOrder(kind) {
  const modes=['recommended','latest','oldest',kind==='b'?'result':'news'];
  try { const val=localStorage.getItem('dogam.rep.sort.'+kind); if(modes.includes(val)) return val; } catch {}
  return modes[0];
}
function dgRepRemember(kind,value) { try { localStorage.setItem('dogam.rep.sort.'+kind,value); } catch {} }
function dgRepSort(kind) {
  const current=dgRepOrder(kind), opts=[['recommended','추천순'],['latest','최신순'],['oldest','오래된순'],kind==='b'?['result','처리 결과순']:['news','보도 많은 순']];
  return '<label class="dg-rep-order"><span>정렬</span><select data-dg-rep-sort="'+kind+'" aria-label="'+(kind==='b'?'법안':'발언')+' 정렬">'+opts.map(([k,n])=>'<option value="'+k+'"'+(current===k?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
}
function dgRepCompare(mode,a,b) {
  if(mode==='recommended') return a.rank-b.rank;
  const ad=a.date||'',bd=b.date||'';
  const chron=(!ad?-1:0)-(!bd?-1:0);
  return (mode==='result'||mode==='news'?b.value-a.value:0) || -chron || (mode==='oldest'?ad.localeCompare(bd):bd.localeCompare(ad)) || a.rank-b.rank;
}
function dgRepBlock(kind, rows, point, override) {
  if(!rows.length)return '';
  const label=kind==='b'?'대표 법안':'대표 발언';
  const why=kind==='b'?'이 의원이 다른 의원보다 자주 다룬 분야를 먼저 살피고, 처리 결과·관련 보도·제안 이유도 함께 봐요. 같은 법률은 한 번만 골라요.':'이 의원이 다른 의원보다 자주 다룬 분야와 키워드, 관련 보도 수, 문장의 완결성을 함께 봐요. 같은 회의는 한 번만 골라요.';
  return '<div class="dg-reps"'+(point?' style="--dg-rep-point:'+esc(point)+'"':'')+'><div class="dg-rep-head"><h3>'+label+'</h3><details class="dg-rep-info"><summary aria-label="왜 이 순서인가요">ⓘ</summary><p>'+esc(override||why)+'</p></details></div><div class="dg-rep-cards">'+rows.join('')+'</div></div>';
}
function dgRepBody(title,sub,labels) {
  return '<span class="dg-rep-title">'+esc(title)+'</span><span class="dg-rep-sub">'+esc(sub)+'</span>'+(labels?.length?'<span class="dg-rep-labels">'+labels.map(l=>'<span>'+esc(l)+'</span>').join('')+'</span>':'');
}
function dgRepMeeting(q) {
  const m=q.m || (q.src==='언론'?'언론':'회의명 미상');
  return m+(q.m&&!/(위원회|회의|본회의)$/u.test(m)?'위원회':'')+(q.d?' · '+q.d:'');
}
function dgRepQuoteItems(m, quotes) {
  if(!m.rep?.q) return [];
  return m.rep.q.map((r,rank)=>({...r,rank,value:r.n,q:quotes[r.i],date:quotes[r.i]?.d})).filter(r=>r.q);
}

function dgPressLink(q, compactLink=false) {
  const title=q.mt||'기사 원문', outlet=q.ms||'언론';
  const text=compactLink?outlet:title;
  return /^https?:\/\//iu.test(q.mu||'')?'<a class="dg-press-link" href="'+esc(q.mu)+'" target="_blank" rel="noopener noreferrer" title="'+esc(title)+'" aria-label="'+esc(outlet+' · '+title)+'">'+esc(text)+'</a>':'<span class="dg-press-link" title="'+esc(title)+'">'+esc(text)+'</span>';
}
function dgPressData(member,quotes) {
  const press=member.rep?.press, rows=(press?.rows||[]).map((r,rank)=>({...r,rank,q:quotes[r.i]})).filter(r=>r.q?.src==='언론');
  const items=new Map(rows.map(r=>[r.i,r])), groupBy=new Map();
  for(const group of press?.groups||[])for(const i of group)groupBy.set(i,group);
  const groups=[];
  for(const r of rows){
    const group=groupBy.get(r.i);
    if(r.why||(group&&group[0]!==r.i))continue;
    const members=group?group.map(i=>items.get(i)).filter(x=>x&&!x.why):[r];
    groups.push(dgPressEntry(members));
  }
  return {groups,unsure:rows.filter(r=>r.why).map(r=>dgPressEntry([r]))};
}
function dgPressEntry(rows) {
  const [lead]=rows;
  const ordered=rows.slice().sort((a,b)=>String(a.q.d||'').localeCompare(String(b.q.d||''))||a.i-b.i), distinct=new Map();
  for(const r of ordered)if(/^https?:\/\//iu.test(r.q.mu||'')&&!distinct.has(r.g))distinct.set(r.g,r.q);
  const primary=[], rest=[], outlets=new Set();
  for(const q of distinct.values()){
    const outlet=q.ms||'언론';
    if(primary.length<3&&!outlets.has(outlet)){primary.push(q);outlets.add(outlet);}else rest.push(q);
  }
  const articles=primary.concat(rest);
  return {lead,date:ordered.find(r=>r.q.d)?.q.d||'',keys:[...distinct.keys()],articles,search:rows.map(({q,tag})=>[q.s,q.ms,q.mt,tag].join(' ')).join(' ').toLocaleLowerCase('ko-KR')};
}
/* 말한 사람. 본인 말인지 확실하지 않은 인용에는 member를 넘기지 않아 이름을 달지 않는다 */
function dgPressWho(m) {
  return '<div class="dg-press-by"><img src="'+esc(m.photo)+'" alt="" width="40" height="48" loading="lazy" decoding="async"><span><b>'+esc(m.name)+'</b><small>'+esc(['국회의원',m.dist,m.party].filter(Boolean).join(' · '))+'</small></span></div>';
}
function dgPressCard({lead,date,articles},member) {
  const {q,tag,i}=lead, count=articles.length;
  const linkLine=qs=>qs.map(q=>dgPressLink(q,true)).join('<span class="dg-press-dot" aria-hidden="true">·</span>');
  const extra=count>3?'<details class="dg-press-extra"><summary>외 '+(count-3)+'곳</summary><div class="dg-press-extra-links">'+linkLine(articles.slice(3))+'</div></details>':'';
  const links=count>1?'<div class="dg-press-links">'+linkLine(articles.slice(0,3))+extra+'</div>':dgPressLink(articles[0]||q);
  return '<article class="dg-rep-card dg-press-card" data-press-id="'+i+'" data-press-articles="'+count+'" data-press-day="'+esc(date)+'">'+(member?dgPressWho(member):'')+'<span class="dg-rep-title">'+esc(q.s)+'</span>'+(tag?'<span class="dg-rep-labels">'+esc(tag)+'</span>':'')+'<span class="dg-rep-sub">'+esc([count<2?(articles[0]||q).ms||'언론':'',date].filter(Boolean).join(' · '))+'</span>'+links+'</article>';
}
function dgPressSection(member,quotes,point='') {
  const {groups,unsure}=dgPressData(member,quotes);
  const selected=new Set(member.rep?.press?.top||[]), reps=groups.filter(g=>selected.has(g.lead.i));
  const years=[...new Set(groups.map(g=>g.date.slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort().reverse();
  return '<section class="dg-press"'+(point?' style="--dg-rep-point:'+esc(point)+'"':'')+'><header class="dg-press-head"><h3>언론 발언</h3><p>같은 발언을 전한 기사를 한곳에 모았어요.</p></header>'
    +dgRepBlock('q',reps.map(g=>dgPressCard(g,member)),point,'이 의원이 자주 다룬 주제, 인용문의 길이, 보도한 기사 수를 함께 봤어요.')
    +(groups.length?'<div class="msp-filters dg-press-filters"><label>발언 연도<select data-press-year><option value="">전체 연도</option>'+years.map(y=>'<option value="'+y+'">'+y+'년</option>').join('')+'</select></label><label>내용 찾기<input type="search" data-press-search placeholder="발언·기사 검색" autocomplete="off"></label><label>정렬<select data-press-sort><option value="recommended">추천순</option><option value="latest">최신순</option><option value="oldest">오래된순</option><option value="coverage">보도 많은 순</option></select></label></div><p class="dg-press-count" aria-live="polite"></p><div class="dg-rep-cards dg-press-list"></div><button class="msp-more dg-press-more" type="button">발언 더 보기</button>':'<p class="msp-empty">'+(unsure.length?'본인 발언으로 바로 보여 줄 수 있는 인용이 없어요.':'수록된 언론 발언이 없어요.')+'</p>')
    +(unsure.length?'<details class="dg-press-uncertain"><summary>본인 발언인지 확실하지 않은 인용 '+unsure.length.toLocaleString('ko-KR')+'건 보기</summary><p>다른 사람이 한 말이나 전달 문장일 수 있어요.</p><div class="dg-rep-cards">'+unsure.map(g=>dgPressCard(g)).join('')+'</div></details>':'')+'</section>';
}
function dgPressMount(host,member,quotes) {
  const root=host.querySelector('.dg-press'), list=root?.querySelector('.dg-press-list'); if(!list)return;
  const {groups}=dgPressData(member,quotes);
  const year=root.querySelector('[data-press-year]'), query=root.querySelector('[data-press-search]'), sort=root.querySelector('[data-press-sort]');
  const more=root.querySelector('.dg-press-more'), count=root.querySelector('.dg-press-count');
  let limit=8;
  try { const saved=localStorage.getItem('dogam.press.sort');if(['recommended','latest','oldest','coverage'].includes(saved))sort.value=saved; } catch {}
  function draw(){
    const s=query.value.trim().toLocaleLowerCase('ko-KR'), mode=sort.value;
    const filtered=groups.filter(g=>(!year.value||g.date.startsWith(year.value))&&(!s||g.search.includes(s)));
    if(mode==='coverage')filtered.sort((a,b)=>b.articles.length-a.articles.length||a.lead.rank-b.lead.rank);
    else if(mode!=='recommended')filtered.sort((a,b)=>dgRepCompare(mode,{rank:a.lead.rank,date:a.date},{rank:b.lead.rank,date:b.date}));
    list.innerHTML=filtered.slice(0,limit).map(g=>dgPressCard(g,member)).join('')||'<p class="msp-empty">조건에 맞는 언론 발언이 없어요.</p>';
    count.textContent='발언 '+filtered.length.toLocaleString('ko-KR')+'건 · 기사 '+new Set(filtered.flatMap(g=>g.keys)).size.toLocaleString('ko-KR')+'건';
    more.hidden=filtered.length<=limit; more.textContent='발언 더 보기 · '+Math.min(limit,filtered.length)+' / '+filtered.length+'건';
  }
  const reset=()=>{limit=8;draw();};
  year.addEventListener('change',reset);query.addEventListener('input',reset);
  sort.addEventListener('change',()=>{try{localStorage.setItem('dogam.press.sort',sort.value);}catch{}reset();});
  more.addEventListener('click',()=>{limit+=8;draw();});
  draw();
}

function dgRepNative(m, slice, name) {
  const items=dgRepQuoteItems(slice.m||{},slice.set?.quotes||[]);
  if(!items.length)return '';
  return dgRepBlock('q',items.slice(0,slice.m?.rep?.qTop||0).map(({q,labels})=>'<details class="dg-rep-card"><summary>'+dgRepBody(q.s,dgRepMeeting(q),labels)+'</summary><div class="dg-rep-context">'+(q.x||[]).filter(Boolean).map((x,i)=>'<div class="msp-context"><b>'+(i===0?'앞 발언':'뒤 발언')+' · '+(x[0]===m.cd?name:'다른 발언자')+'</b><p>'+esc(x[1])+'</p></div>').join('')+(q.rid?'<a href="https://record.assembly.go.kr/assembly/viewer/minutes/xml.do?id='+encodeURIComponent(q.rid)+'&amp;type=view" target="_blank" rel="noopener noreferrer">국회 회의록 원문 ↗</a>':'<p>연결할 원문 주소가 없어요.</p>')+'</div></details>'));
}

function quarterChart(series) {
 const peak = Math.max(...series.map(row => row.n), 0);
 const years = new Map();
 series.forEach((row, index) => {
  if (!years.has(row.year)) years.set(row.year, new Map());
  years.get(row.year).set(row.quarter, {row, index});
 });
 const peaks = series.filter(row => row.n > 0 && row.n === peak);
 const missing = [...years.values()].some(quarters => quarters.size < 4);
 const peakText = peaks.length === 1 ? `${peaks[0].year}년 ${peaks[0].quarter}분기` : `공동 최다 ${nf(peaks.length)}개 분기`;
 return `
 <div class="msp-chart-head">
  <h4 id="msp-quarter-title">분기별 위원 발언</h4>
  ${peaks.length ? `<span class="msp-peak-text"><b>${peakText}</b> · ${nf(peak)}구간${peaks.length === 1 ? ' 최다' : ''}</span>` : ''}
 </div>
 <table class="msp-heatmap" aria-labelledby="msp-quarter-title">
  <colgroup><col class="msp-year-col"><col span="4"></colgroup>
  <thead><tr><td></td>${[1, 2, 3, 4].map(quarter => `<th scope="col">${quarter}분기</th>`).join('')}</tr></thead>
  <tbody>${[...years].sort((a, b) => a[0] - b[0]).map(([year, quarters]) => `<tr>
   <th scope="row">${year}</th>
   ${[1, 2, 3, 4].map(quarter => {
    const cell = quarters.get(quarter);
    if (!cell) return '<td><span class="msp-heat-empty" role="img" aria-label="집계 자료 없음">—</span></td>';
    const {row, index} = cell;
    const level = row.n ? Math.ceil(row.n / peak * 5) : 0;
    const high = row.n > 0 && row.n === peak;
    const label = `${year}년 ${quarter}분기, ${nf(row.n)}구간${high ? ', 가장 많음' : ''}${row.partial ? ', 분기 일부만 집계' : ''}`;
    return `<td><button type="button" class="msp-heat-cell" data-quarter="${index}" data-level="${level}"${high ? ' data-peak' : ''}${row.partial ? ' data-partial' : ''} aria-label="${label}" aria-pressed="false">${nf(row.n)}</button></td>`;
   }).join('')}
  </tr>`).join('')}</tbody>
 </table>
 <div class="msp-heat-keys">${peak ? `<span class="msp-heat-scale">적음 <span aria-hidden="true">${[1, 2, 3, 4, 5].map(level => `<i data-level="${level}"></i>`).join('')}</span> 많음</span>` : ''}${missing ? '<span>— 집계 자료 없음</span>' : ''}${series.some(row => row.partial) ? '<span class="msp-partial-key">분기 일부만 집계</span>' : ''}</div>
 <p class="msp-quarter-detail" aria-live="polite">분기를 누르면 집계 기간을 볼 수 있어요.</p>`;
}
async function renderMemberSpeech(host,options={}){
 const m=model(options);let committee='',year='',query='',limit=8;
 const period=m.period?.from&&m.period?.to?`${esc(m.period.from)} ~ ${esc(m.period.to)}`:'수록 자료 기준';
 const name=esc(options.member?.name||options.slice?.m?.name||'의원');
 const partialNote = m.series.filter(x => x.partial).map(x => `${x.year}년 ${x.quarter}분기는 ${x.coveredFrom}부터 ${x.coveredTo}까지`).join(', ');
 const realSlice=options.slice||{}, items=dgRepQuoteItems(realSlice.m||{},realSlice.set?.quotes||[]), ranks=new Map(items.map(r=>[r.q,r]));
 host.innerHTML=`<div class="msp">${dgPressSection(realSlice.m||{},realSlice.set?.quotes||[])}${realSlice.m?.rep?.press?.top.length?'':dgRepNative(m,realSlice,name)}
<section class="msp-overview" aria-label="영상회의록 발언 집계">
 <header class="msp-viz-head">
  <div><h3>회의 발언 기록</h3><p>영상회의록 <span>${period}</span></p></div>
  ${!m.ambiguous && m.memberCount !== null ? `<div class="msp-total"><strong>${nf(m.memberCount)}</strong><span>위원 발언 구간</span></div>` : ''}
 </header>
 <div class="msp-viz-body">
  ${m.ambiguous ? '<p class="msp-empty">동명이인 기록을 구분할 수 없어 영상회의록 집계를 표시하지 않아요.</p>' : m.series.length ? quarterChart(m.series) : '<p class="msp-empty">분기별 발언 집계 자료가 아직 없어요.</p>'}
  ${partialNote ? `<p class="msp-caption">${esc(partialNote)} 집계했어요.</p>` : ''}
  ${!m.ambiguous && (m.chair !== null || m.other !== null) ? `<p class="msp-roles">${m.chair !== null ? `<span>회의 진행 <b>${nf(m.chair)}구간</b></span>` : ''}${m.other !== null ? `<span>장관 등 다른 자격 <b>${nf(m.other)}구간</b></span>` : ''}</p>` : ''}
  ${m.series.length ? '<p class="msp-note">한 회의에서도 여러 발언 구간을 집계해요.</p>' : ''}
 </div>
</section>
<section class="msp-quotes">
<div class="msp-section-head">
<div class="msp-eyebrow">국정감사 회의록</div>
<h3>어디서, 무슨 말을 했을까</h3>
<p>수록 발언 <b>${nf(m.quotes.length)}건</b> · 아래 분포와 원문은 이 수록본만 집계했어요.</p>
</div>${m.quotes.length?`<div class="msp-groups" aria-label="위원회별 수록 발언">${m.groups.map(([g,n],i)=>`<button type="button" class="msp-group" data-group="${i}" aria-pressed="false">
<span class="msp-group-name">${esc(g)}${g==='위원회 미상'||g.endsWith('위원회')?'':'위원회'}</span>
<span class="msp-group-track">
<i style="width:${n/m.quotes.length*100}%">
</i>
</span>
<b>${nf(n)}<small>${Math.round(n/m.quotes.length*100)}%</small>
</b>
</button>`).join('')}</div>
<div class="msp-filters">
<label>발언 연도<select class="msp-year">
<option value="">전체 연도</option>${m.years.map(y=>`<option value="${y}">${y}년</option>`).join('')}</select>
</label>
<label>내용 찾기<input class="msp-search" type="search" placeholder="발언·주제 검색" autocomplete="off">
</label>
</div>
${dgRepSort('q')}<div class="msp-results">
<span aria-live="polite" class="msp-result-count">
</span>
<button type="button" class="msp-reset">전체 보기</button>
</div>
<div class="msp-list">
</div>
<button type="button" class="msp-more">발언 더 보기</button>`:'<p class="msp-empty">수록된 국정감사 인용이 없어요. 발언이 없었다는 뜻은 아니에요.</p>'}</section>
<details class="msp-videos">
<summary>회의별 발언 영상 <span>${nf(m.recent.length)}건 수록</span>
</summary>${m.recent.length?m.recent.map(s=>url(s.u)?`<a href="${url(s.u)}" target="_blank" rel="noopener noreferrer" data-rd data-rd-t="${esc(s.t)}" data-rd-m="국회 영상회의록 · ${esc(s.d)}">
<span>${esc(s.t)}</span>
<small>${esc(s.d)} · 국회 영상</small>
</a>`:'').join(''):'<p class="msp-empty">연결할 영상 자료가 없어요.</p>'}</details><footer class="msp-source">출처 · 열린국회정보 영상회의록, 국회 국정감사 회의록<br>인용문은 전체 발언 중 수록된 일부예요. 원문에서 앞뒤 맥락을 함께 확인해 주세요.<a href="https://record.assembly.go.kr" target="_blank" rel="noopener noreferrer">국회 회의록 검색 ↗</a>
</footer>
</div>`;
 const overview=host.querySelector('.msp-overview');
 const audit=host.querySelector('.msp-quotes');
 if(overview&&audit)audit.after(overview);
 dgPressMount(host,realSlice.m||{},realSlice.set?.quotes||[]);
 const cells=host.querySelectorAll('[data-quarter]');
 const quarterDetail=host.querySelector('.msp-quarter-detail');
 cells.forEach(cell=>cell.addEventListener('click',()=>{
  const active=cell.getAttribute('aria-pressed') !== 'true';
  cells.forEach(button=>button.setAttribute('aria-pressed',String(active && button === cell)));
  const row=m.series[Number(cell.dataset.quarter)];
  quarterDetail.textContent=active ? `${row.year}년 ${row.quarter}분기 · ${nf(row.n)}구간 · ${row.coveredFrom} ~ ${row.coveredTo}` : '분기를 누르면 집계 기간을 볼 수 있어요.';
 }));
 const list=host.querySelector('.msp-list');
 function update(){if(!list)return;const mode=dgRepOrder('q');const qs=filterQuotes(m,{committee,year,query}).sort((a,b)=>dgRepCompare(mode,{rank:1e6,value:0,...ranks.get(a),date:a.d},{rank:1e6,value:0,...ranks.get(b),date:b.d}));
 host.querySelector('.msp-result-count').textContent=(committee?committee+' · ':'')+nf(qs.length)+'건';
 host.querySelector('.msp-reset').hidden=!committee&&!year&&!query;
 host.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(m.groups[Number(b.dataset.group)][0]===committee)));
 list.innerHTML=qs.slice(0,limit).map(q=>`<article class="msp-quote" data-dg-rep-day="${esc(q.d)}">
<div class="msp-quote-meta">
<span>${esc(q.m||'위원회 미상')}${q.m&&!q.m.endsWith('위원회')?'위원회':''}</span>
<time>${esc(q.d)}</time>
</div>
<blockquote>${esc(q.s)}</blockquote>
<div class="msp-tags">${(q.t||[]).map(t=>`<span>${esc(t)}</span>`).join('')}</div>
${Array.isArray(q.x)&&q.x.length?`<details>
<summary>앞뒤 맥락</summary>${q.x.map((x,i)=>`<div class="msp-context">
<b>${i===0?'앞 발언':'뒤 발언'} · ${x[0]===m.cd?name:'다른 발언자'}</b>
<p>${esc(x[1])}</p>
</div>`).join('')}</details>`:''}
<div class="msp-open">${q.rid?`<a href="https://record.assembly.go.kr/assembly/viewer/minutes/xml.do?id=${encodeURIComponent(q.rid)}&amp;type=view" target="_blank" rel="noopener noreferrer" data-rd data-rd-t="${esc((q.m||'위원회 미상')+(q.m&&!q.m.endsWith('위원회')?'위원회':'')+' 국정감사 회의록')}" data-rd-m="국회 회의록 · ${esc(q.d)}">국회 회의록 원문</a>`:'<p>연결할 원문 주소가 없어요.</p>'}</div>
</article>`).join('')||'<p class="msp-empty">조건에 맞는 수록 발언이 없어요. 다른 단어로 찾아보거나 전체 보기를 눌러 주세요.</p>';
 host.querySelector('.msp-more').hidden=qs.length<=limit;
 host.querySelector('.msp-more').textContent=`발언 더 보기 · ${nf(Math.min(limit,qs.length))} / ${nf(qs.length)}`;}
 host.querySelectorAll('[data-group]').forEach(b=>b.addEventListener('click',()=>{const g=m.groups[Number(b.dataset.group)][0];committee=committee===g?'':g;limit=8;
 update();}));
 host.querySelector('.msp-year')?.addEventListener('change',e=>{year=e.target.value;limit=8;
 update();});
 host.querySelector('.msp-search')?.addEventListener('input',e=>{query=e.target.value.trim();limit=8;
 update();});
 host.querySelector('.msp-reset')?.addEventListener('click',()=>{committee=year=query='';limit=8;
 host.querySelector('.msp-year').value='';
 host.querySelector('.msp-search').value='';
 update();});
 host.querySelector('[data-dg-rep-sort]')?.addEventListener('change',e=>{dgRepRemember('q',e.target.value);limit=8;update();});
 host.querySelector('.msp-more')?.addEventListener('click',()=>{limit+=8;
 update();});
 update();
}
root.renderMemberSpeech=renderMemberSpeech;root.MemberSpeech={model,filterQuotes};
})(typeof window!=='undefined'?window:globalThis);
