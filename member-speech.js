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
   return { label, n, from, to, partial: !!(period?.from > from || period?.to < to) };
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
async function renderMemberSpeech(host,options={}){
 const m=model(options);let committee='',year='',query='',limit=8;
 const period=m.period?.from&&m.period?.to?`${esc(m.period.from)} – ${esc(m.period.to)}`:'수집본 기준';
 const max=Math.max(1,...m.series.map(x=>x.n));
 const byYear = new Map();
 for (const x of m.series) {
   const year=x.from.slice(0,4);
   if (!byYear.has(year)) byYear.set(year,[]);
   byYear.get(year).push(x);
 }
 const bars = [...byYear].map(([year,quarters])=>`
   <div class="msp-year-group" style="--quarters:${quarters.length}">
     <div class="msp-year-bars">${quarters.map(x=>`
       <div class="msp-column">
         <strong>${nf(x.n)}</strong>
         <div class="msp-track"><i style="height:${x.n/max*100}%"></i></div>
         <span>${esc(x.label.match(/(\d)분기$/)?.[1] || '')}</span>
       </div>`).join('')}</div>
     <b class="msp-year-label">${esc(year)}년</b>
   </div>`).join('');
 const name=esc(options.member?.name||options.slice?.m?.name||'의원');
 const partialNote = m.series.filter(x => x.partial).map(x => `${x.label}는 ${x.from < m.period.from ? m.period.from : x.from}부터 ${x.to > m.period.to ? m.period.to : x.to}까지`).join(' · ');
 host.innerHTML=`<div class="msp">
<section class="msp-overview" aria-label="영상회의록 발언 집계">
<div class="msp-eyebrow">영상회의록 · ${period}</div>
<div class="msp-lead">
<div>
<h3>회의에서 얼마나 발언했을까</h3>
<div class="msp-total">${m.memberCount===null?'—':nf(m.memberCount)}<span>위원으로 발언한 구간</span>
</div>
</div>
<div class="msp-roles">
<span>회의 진행 <b>${m.chair===null?'—':nf(m.chair)}</b>
</span>
<span>장관 등 다른 자리 <b>${m.other===null?'—':nf(m.other)}</b>
</span>
</div>
</div>${m.ambiguous?'<p class="msp-empty">동명이인 기록을 구분할 수 없어 영상회의록 집계를 표시하지 않아요.</p>':m.series.length?`<div class="msp-series" role="img" aria-label="분기별 위원 발언 구간. ${esc(m.series.map(x=>x.label+' '+nf(x.n)+'건').join(', '))}">${bars}</div>
<p class="msp-caption">분기별 위원 발언 구간${partialNote ? ` · ${esc(partialNote)}의 기록이에요.` : ''}</p>`:'<p class="msp-empty">분기별 발언 자료를 아직 확인하지 못했어요.</p>'}<p class="msp-note">한 번의 회의에서도 여러 구간으로 나뉘어요. 발언 시간이나 활동의 질을 뜻하지 않아요.</p>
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
<div class="msp-results">
<span aria-live="polite" class="msp-result-count">
</span>
<button type="button" class="msp-reset">전체 보기</button>
</div>
<div class="msp-list">
</div>
<button type="button" class="msp-more">발언 더 보기</button>`:'<p class="msp-empty">수록된 국정감사 인용이 없어요. 발언이 없었다는 뜻은 아니에요.</p>'}</section>
<details class="msp-videos">
<summary>회의별 발언 영상 <span>${nf(m.recent.length)}건 수록</span>
</summary>${m.recent.length?m.recent.map(s=>url(s.u)?`<a href="${url(s.u)}" target="_blank" rel="noopener noreferrer">
<span>${esc(s.t)}</span>
<small>${esc(s.d)} · 국회 영상 ↗</small>
</a>`:'').join(''):'<p class="msp-empty">연결할 영상 자료가 없어요.</p>'}</details>${m.press.length?`<details class="msp-videos">
<summary>언론에 인용된 발언 <span>${nf(m.press.length)}건 수록</span>
</summary>
<p class="msp-caption">기사에서 발췌한 인용이에요. 위 국정감사 분포에는 포함하지 않았어요.</p>${m.press.map(q=>`<article class="msp-quote">
<div class="msp-quote-meta">
<span>${esc(q.ms||'언론')}</span>
<time>${esc(q.d)}</time>
</div>
<blockquote>${esc(q.s)}</blockquote>${url(q.mu)?`<a href="${url(q.mu)}" target="_blank" rel="noopener noreferrer">${esc(q.mt||'기사 원문')} ↗</a>`:''}</article>`).join('')}</details>`:''}<footer class="msp-source">출처 · 열린국회정보 영상회의록, 국회 국정감사 회의록<br>인용문은 전체 발언 중 수록된 일부예요. 원문에서 앞뒤 맥락을 함께 확인해 주세요.<a href="https://record.assembly.go.kr" target="_blank" rel="noopener noreferrer">국회 회의록 검색 ↗</a>
</footer>
</div>`;
 const list=host.querySelector('.msp-list');
 function update(){if(!list)return;const qs=filterQuotes(m,{committee,year,query});
 host.querySelector('.msp-result-count').textContent=(committee?committee+' · ':'')+nf(qs.length)+'건';
 host.querySelector('.msp-reset').hidden=!committee&&!year&&!query;
 host.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(m.groups[Number(b.dataset.group)][0]===committee)));
 list.innerHTML=qs.slice(0,limit).map(q=>`<article class="msp-quote">
<div class="msp-quote-meta">
<span>${esc(q.m||'위원회 미상')}${q.m&&!q.m.endsWith('위원회')?'위원회':''}</span>
<time>${esc(q.d)}</time>
</div>
<blockquote>${esc(q.s)}</blockquote>
<div class="msp-tags">${(q.t||[]).map(t=>`<span>${esc(t)}</span>`).join('')}</div>
<details>
<summary>앞뒤 맥락과 원문</summary>${Array.isArray(q.x)?q.x.map((x,i)=>`<div class="msp-context">
<b>${i===0?'앞 발언':'뒤 발언'} · ${x[0]===m.cd?name:'다른 발언자'}</b>
<p>${esc(x[1])}</p>
</div>`).join(''):''}${q.rid?`<a href="https://record.assembly.go.kr/assembly/viewer/minutes/xml.do?id=${encodeURIComponent(q.rid)}&amp;type=view" target="_blank" rel="noopener noreferrer">국회 회의록 원문 ↗</a>`:'<p>연결할 원문 주소가 없어요.</p>'}</details>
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
 host.querySelector('.msp-more')?.addEventListener('click',()=>{limit+=8;
 update();});
 update();
}
root.renderMemberSpeech=renderMemberSpeech;root.MemberSpeech={model,filterQuotes};
})(typeof window!=='undefined'?window:globalThis);
