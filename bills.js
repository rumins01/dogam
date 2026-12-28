/* 법안 개요 (2026-12-28). window.DogamBills = {render(app)}
   #/법안 한 화면만 그린다. 숫자는 local/report.json의 billOverview 하나에서 읽고 국회 엔진은 부르지 않는다.
   최근 목록에만 정부가 낸 법안(local/pres-rec.json)을 섞는다. 정부 법안은 2025-06-04 취임 뒤 것만 모아서 건수와 비율에는 더하지 않는다.
   표결 목록과 의안 상세(#/법안/표결, #/법안/의안/…)는 votes.js가 여기 줄과 막대(parts)를 같이 써서 그린다. 고른 탭과 펼친 줄은 history.state에 남긴다. */
(function(){
'use strict';
const VOTES = '#/법안/표결';
const OUTCOME = {'':'심사 중', 대안반영폐기:'대안에 담김', 수정안반영폐기:'수정안에 담김'};
const STEPS = ['제안만 확인','소관위 회부','소관위 상정','소관위 처리','법사위 심사 중','법사위 심사 마침'];
const FRACTIONS = [[1/2,'절반은'],[3/5,'다섯 중 셋은'],[2/3,'셋 중 둘은'],[3/4,'넷 중 셋은'],[4/5,'다섯 중 넷은'],[9/10,'열 중 아홉은']];
const FEEDS = {news:'최근 발의', done:'최근 처리'}, LAWS = {recent:'최근 30일', all:'22대 전체'};

const esc = s => UI.e(s);
const num = n => Number(n).toLocaleString('ko-KR');
const pct = (a,b) => (b ? a/b*100 : 0).toFixed(1).replace(/\.0$/,'')+'%';
const dot = d => String(d||'').replace(/-/g,'.');
const day = (d,since) => { const [y,m,n] = d.split('-').map(Number); return (since && since.slice(0,4)===d.slice(0,4) ? '' : y+'년 ')+m+'월 '+n+'일'; };
const span = (a,b) => day(a)+'부터 '+day(b,a)+'까지';
const month = m => { const [y,n] = m.split('-').map(Number); return y+'년 '+n+'월'; };
const who = p => esc(String(p||'').replace(/^([^\s,]+?)의원(?=\s|$)/,'$1 의원'));
const more = (href,label) => `<a class="ui-tbtn bl-more" href="${esc(href)}">${label}${UI.CHEV}</a>`;
const block = (name,title,body) => `<section class="bl-sec" data-sec="${name}" data-log="bl_${name}"><h2 class="ui-h2">${title}</h2>${body}</section>`;
const toggle = (key,label,items,current) => `<div class="ui-seg bl-seg" role="group" aria-label="${label}">${Object.entries(items).map(([k,t]) =>
  `<button type="button" data-set="${key}" data-value="${k}" aria-pressed="${k===current}">${t}</button>`).join('')}</div>`;
const strip = (cls,label,parts) => `<div class="bl-strip ${cls}" role="img" aria-label="${esc(label)}">${parts.filter(p => p[1]>0).map(([tone,v]) => `<i data-tone="${tone}" style="flex-grow:${v}"></i>`).join('')}</div>`;

/* ---- 정부가 낸 법안 섞기 ---- */
const FEED = 10;
const govRow = x => ({gov:true, id:x.id, no:x.no, t:x.n, d:x.d, c:x.c, r:x.r==='계류' ? '' : x.r, p:x.p, v:x.v, o:x.o});
const whenOf = (b,scope) => scope!=='done' ? b.d : b.gov ? b.p : b.st[6]||b.d;
/* 최신순 n개. 같은 날은 의원 법안과 정부 법안을 번갈아 놓아 한쪽이 다른 쪽을 덮지 않게 한다 */
function merge(members, gov, scope, n = FEED){
  const ids = new Set(members.map(b => b.no)), nth = {};
  const mine = gov.map(govRow).filter(b => whenOf(b,scope) && !ids.has(b.no)).sort((a,b) => whenOf(b,scope).localeCompare(whenOf(a,scope)) || Number(b.no)-Number(a.no));
  return [...members,...mine].map(b => { const d = whenOf(b,scope), k = d+(b.gov ? 1 : 0); nth[k] = (nth[k]||0)+1; return {b,d,n:nth[k]}; })
    .sort((a,b) => b.d.localeCompare(a.d) || a.n-b.n || (a.b.gov ? 1 : 0)-(b.b.gov ? 1 : 0)).slice(0,n).map(x => x.b);
}

/* ---- 화면 상태 ---- */
const saved = () => ({feed:'news', law:'recent', all:false, open:'', topic:'', ...history.state?.bills});
function save(patch){ history.replaceState({...history.state, bills:{...saved(),...patch}}, ''); }

/* ---- 1. 전체 상태 ---- */
function headline(o){
  const rate = o.res.pend/o.n, near = FRACTIONS.find(f => Math.abs(f[0]-rate)<=.01);
  return near ? `의원이 낸 법안 ${num(o.n)}건, <span>${near[1]} 아직 심사 중이에요</span>`
    : `의원이 낸 법안 ${num(o.n)}건 가운데 <span>${Math.round(rate*100)}%가 심사 중이에요</span>`;
}
function summary(o){
  const r = o.res, parts = [['pend',r.pend,'심사 중'],['alt',r.alt+r.altAmd,'대안에 담김'],['pass',r.pass,'가결'],['end',r.wd+r.drop,'철회·폐기·부결']];
  return `<section class="bl-sum" data-sec="sum" data-log="bl_sum"><h2>${headline(o)}</h2>`
    +strip('bl-total','의원이 낸 법안의 지금 상태. '+parts.map(p => p[2]+' '+num(p[1])+'건').join(', '),parts)
    +`<dl class="bl-leg">${parts.map(([tone,v,t]) => `<div><dt><i data-tone="${tone}" aria-hidden="true"></i>${t}</dt><dd>${num(v)}<span>건 (${pct(v,o.n)})</span></dd></div>`).join('')}</dl>`
    +`<p class="bl-fine">${span(o.from,o.last)} 제안 · ${day(o.gen,o.last)} 수집</p></section>`;
}
const search = () => `<form class="bl-search" role="search" data-sec="search"><div class="searchbox"><span class="ico">${UI.SEARCH_ICON}</span>`
  +'<input type="search" placeholder="법안·표결 기록 검색" aria-label="법안·표결 기록 검색" aria-describedby="blHint" autocomplete="off" enterkeyhint="search"><button type="submit">찾기</button></div>'
  +'<p class="bl-fine" id="blHint">본회의 표결과 의원별 최근 발의에서 찾아요</p></form>';

/* ---- 2. 법안 줄: 누르면 핵심 내용과 심사 단계 ---- */
function billRow(b, people, scope, open){
  const m = people[b.m], key = scope+':'+b.id, id = 'bl-'+key.replace(/[^\w-]/g,'-'), when = whenOf(b,scope);
  const face = m ? `<a class="bl-face" href="#/의원/${encodeURIComponent(b.m)}" aria-label="${esc(m.nm)} 의원 보기">${m.ph ? `<img src="local/${esc(m.ph)}" alt="" width="40" height="48" loading="lazy" decoding="async">` : esc(m.nm.slice(0,1))}</a>`
    : `<span class="bl-face" aria-hidden="true">${b.gov ? '정부' : esc(String(b.p||'').slice(0,1))}</span>`;
  const by = b.gov ? '정부 · '+esc(window.DogamPresident.parts.orgName(b)) : who(b.p);
  return `<li class="bl-row">${face}<button type="button" data-bill="${esc(key)}" aria-expanded="${open===key}" aria-controls="${id}"><span class="bl-t">${esc(b.t)}</span>`
    +`<span class="bl-s"><span>${by}</span> <span>${dot(when)} ${b.r && scope==='done' ? '처리' : '제안'}</span> <b>${esc(OUTCOME[b.r||'']||b.r)}</b></span>${UI.CHEV}</button>`
    +`<div class="bl-stage" id="${id}"${open===key ? '' : ' hidden'}>${open===key ? stageOf(b) : ''}</div></li>`;
}
/* 기명표결 기록이 있는 의안(v)만 표결 상세로 잇는다 */
const stageOf = b => window.DogamBriefs.slot(b.id)+(b.gov ? govFacts(b) : window.billStageHtml(b, {vote:b.v ? '#/법안/의안/'+encodeURIComponent(b.id) : null}));

/* 정부 법안은 단계별 날짜를 모으지 않았다. 아는 것만 적고 국회 원문으로 잇는다 */
function govFacts(b){
  const rows = [['제안',dot(b.d)],['위원회',esc(b.c||'아직 정해지지 않았어요')],[b.p ? '처리' : '지금',b.p ? dot(b.p)+' '+esc(OUTCOME[b.r]||b.r) : '심사 중'],...(b.v ? [['본회의',`찬성 ${num(b.v[0])} · 반대 ${num(b.v[1])} · 기권 ${num(b.v[2])}`]] : [])];
  return `<dl class="bl-facts">${rows.map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="bl-fine">정부 법안은 심사 단계별 날짜를 모으지 않았어요.</p>`
    +`<a class="ui-tbtn" href="${esc(window.DogamPresident.parts.URLS.bill(b.id))}" target="_blank" rel="noopener" aria-label="${esc(b.t)} 국회 원문 보기, 새 창">국회 원문 보기</a>`;
}

/* 섞었는데 정부 법안이 한 건도 안 들면 왜 없는지 적는다 */
function mixNote(list, gov, scope){
  const count = '위의 건수와 비율은 의원 법안만 센 거예요.';
  if (list.some(b => b.gov)) return '의원이 낸 법안과 정부가 낸 법안을 함께 보여줘요. '+count;
  const last = gov.map(x => scope==='done' ? x.p : x.d).filter(Boolean).sort().at(-1), act = scope==='done' ? '처리' : '제안';
  return `최근 ${act}된 ${list.length}건은 모두 의원이 낸 법안이에요. `+(last ? `정부 법안은 ${day(last)}에 ${act}된 것이 가장 최근이에요.` : `${act}된 정부 법안은 아직 없어요.`);
}
const listOf = (o, gov, feed) => gov ? merge(o[feed]||[],gov.gov,feed) : (o[feed]||[]).slice(0,FEED);
function feed(o, people, gov, state){
  const s = saved(), list = listOf(o,gov,s.feed), shown = s.all ? list : list.slice(0,3), rest = list.length-3;
  return toggle('feed','법안 목록 고르기',FEEDS,s.feed)
    +`<p class="bl-note">${gov ? mixNote(list,gov.gov,s.feed) : state==='wait' ? '정부가 낸 법안을 더하는 중이에요.' : '정부가 낸 법안은 불러오지 못해서 의원 법안만 보여줘요.'}</p><ul class="bl-list">${shown.map(b => billRow(b,people,s.feed,s.open)).join('')}</ul>`
    +(rest>0 ? `<button type="button" class="ui-tbtn" data-all aria-expanded="${!!s.all}">${s.all ? '접기' : rest+'건 더 보기'}</button>` : '');
}

/* ---- 3. 지금 어디까지 ---- */
function bars(items, label){
  const max = Math.max(1,...items.map(x => x.v));
  return `<ul class="bl-bars" aria-label="${esc(label)}">${items.map(x => {
    const inner = `<span class="bl-k">${esc(x.k)}</span><span class="bl-track" aria-hidden="true"><i style="width:${(x.v/max*100).toFixed(2)}%"></i></span><b>${num(x.v)}건</b>`;
    return '<li>'+(x.body ? `<button type="button" data-topic="${esc(x.k)}" aria-expanded="${!!x.open}">${inner}${UI.CHEV}</button><div class="bl-sub"${x.open ? '' : ' hidden'}>${x.body}</div>` : `<div class="bl-bar">${inner}</div>`)+'</li>';
  }).join('')}</ul>`;
}
function position(o){
  return `<p class="bl-note">마지막으로 날짜가 확인된 단계예요. 단계를 거친 법안 수가 아니에요.</p>`
    +bars(STEPS.map((k,i) => ({k,v:o.pos[i]})),'심사 중인 법안이 마지막으로 확인된 단계')
    +vzTable('심사 중인 '+num(o.res.pend)+'건의 마지막 확인 단계',['단계','법안','비율'],STEPS.map((k,i) => [k,num(o.pos[i])+'건',pct(o.pos[i],o.res.pend)]));
}

/* ---- 4. 많이 제안된 법률 ---- */
function laws(o, people){
  const s = saved(), recent = s.law==='recent', top = recent ? o.laws.top : o.lawsAll, total = recent ? o.laws.n : o.n;
  return toggle('law','기간 고르기',LAWS,s.law)
    +`<p class="bl-note">${recent ? span(o.laws.from,o.laws.to) : span(o.from,o.last)} 제안된 ${num(total)}건을 법률 이름으로 묶었어요.</p>`
    +bars(top.map(x => ({k:x.k, v:x.n, open:recent && s.topic===x.k, body:recent && x.b?.length ? `<p class="bl-fine">가장 최근 ${x.b.length}건</p><ul class="bl-list">${x.b.map(b => billRow(b,people,'law',s.open)).join('')}</ul>` : ''})),'법률별 제안 건수')
    +'<p class="bl-fine">많이 발의됐다는 뜻이고, 통과됐거나 중요하다는 뜻은 아니에요.</p>'
    +vzTable('많이 제안된 법률 5개, '+LAWS[s.law],['법률','제안','비율'],top.map(x => [x.k,num(x.n)+'건',pct(x.n,total)]));
}

/* ---- 5. 본회의 표결 ---- */
/* 표결 한 줄. 표결 목록 화면도 같은 줄을 쓴다. show: 찾은 글자 강조, more: 위원회와 '찬반이 갈린 표결' 표시까지 */
function voteRow(v, {show = esc, more = false} = {}){
  return `<li><a href="#/법안/의안/${encodeURIComponent(v.id)}"><span class="bl-t">${show(v.t)}</span><span class="bl-s"><span>${dot(v.d)}</span> <b>${esc(v.r)}</b>${more && v.c ? ` <span>${show(v.c)}</span>` : ''} <span>재석 ${num(v.tot)}명 / 재적 ${num(v.mem)}명</span>${more && v.hot ? ` ${UI.tag('찬반이 갈린 표결')}` : ''}</span>`
    +strip('bl-vote',`재석 ${v.tot}명 가운데 찬성 ${v.y}명, 반대 ${v.n}명, 기권 ${v.a}명`,[['yes',v.y],['no',v.n],['abs',v.a]])
    +`<span class="bl-tally"><span><i data-tone="yes" aria-hidden="true"></i>찬성 ${num(v.y)}</span><span aria-hidden="true"> · </span><span><i data-tone="no" aria-hidden="true"></i>반대 ${num(v.n)}</span><span aria-hidden="true"> · </span><span><i data-tone="abs" aria-hidden="true"></i>기권 ${num(v.a)}</span></span></a></li>`;
}
function votes(o){
  return `<ul class="bl-votes">${o.votes.map(v => voteRow(v)).join('')}</ul>`
    +more(VOTES,'본회의 표결 모두 보기');
}

/* ---- 6. 달마다 ---- */
function months(o){
  const list = o.months, n = list.length, H = 120, max = Math.max(1,...list.flatMap(m => [m[1],m[2]]));
  const y = v => (H-v/max*H).toFixed(1), label = '월별 제안과 처리 건수', peak = list.reduce((a,b) => b[1]>a[1] ? b : a);
  const svg = `<svg class="vz-svg" viewBox="0 0 ${n*10} ${H}" preserveAspectRatio="none" role="img" aria-label="${label}. 제안이 가장 많은 달은 ${month(peak[0])} ${num(peak[1])}건" focusable="false">`
    +list.map((m,i) => `<rect class="bl-mb" x="${i*10+1.2}" y="${y(m[1])}" width="7.6" height="${(m[1]/max*H).toFixed(1)}"/>`).join('')
    +`<polyline class="bl-ml" points="${list.map((m,i) => (i*10+5)+','+y(m[2])).join(' ')}"/></svg>`;
  const probes = list.map((m,i) => { const t = `${month(m[0])} · 제안 ${num(m[1])}건 · 처리 ${num(m[2])}건`; return `<button type="button" class="vz-hit" data-web-mark="1" data-web-tip="${t}" aria-label="${t}" tabindex="${i ? -1 : 0}"></button>`; }).join('');
  const years = list.map((m,i) => [m[0],i]).filter(([m,i]) => m.endsWith('-01') || !i);
  return `<div class="vz-fig bl-months" style="--vzh:${H}px"><div class="vz-reading"><div class="vz-key"><span><i class="bl-kb" aria-hidden="true"></i>제안</span><span><i class="bl-kl" aria-hidden="true"></i>처리</span><span>가장 많은 달 ${month(peak[0])} ${num(peak[1])}건</span></div><span class="vz-point" hidden></span></div>`
    +`<div class="vz-plot">${svg}<div class="vz-probes" role="group" aria-label="${label}" aria-description="왼쪽과 오른쪽 방향키로 달을 옮길 수 있어요." style="--vz-size:${n}">${probes}</div></div>`
    +`<div class="bl-years" aria-hidden="true">${years.map(([m,i]) => `<span style="left:${(i/n*100).toFixed(2)}%">${i ? m.slice(0,4) : m.slice(0,4)+'.'+Number(m.slice(5))}</span>`).join('')}</div></div>`
    +`<p class="bl-fine">처리는 국회가 결론을 낸 달로 셌어요. 가결뿐 아니라 대안에 담긴 법안과 철회, 폐기도 들어가요. 첫 달은 ${day(o.from)}부터, 마지막 달은 ${day(o.last)}까지 제안된 법안이에요.</p>`
    +vzTable('월별 제안과 처리 건수',['달','제안','처리'],[...list].reverse().map(m => [month(m[0]),num(m[1])+'건',num(m[2])+'건']));
}

/* ---- 7. 자료와 기준 ---- */
function basis(o){
  const f = o.off, r = o.res, ours = r.alt+r.altAmd+r.pass;
  const items = [
    `이 화면은 22대 국회의원이 대표발의한 법률안 ${num(o.n)}건을 세요. 건수, 비율, 단계, 법률 이름, 달별 수에는 위원장이 낸 대안과 정부가 낸 법안이 들어 있지 않아요. 최근 목록에만 2025년 6월 4일 취임 뒤 정부가 낸 법안을 함께 놓았고, 같은 날은 번갈아 보여줘요. 본회의 표결 구역은 위원장 대안과 법률안이 아닌 안건도 함께 보여 줘요.`,
    '대안에 담김은 국회 기록의 대안반영폐기와 수정안반영폐기를 합한 수예요. 대안이 최종 통과됐다는 뜻은 아니에요.',
    `가결된 법안은 제안부터 의결까지 중앙값으로 ${num(o.days.pass)}일 걸렸어요. 가결된 ${num(r.pass)}건만의 값이에요. 심사 중인 법안은 제안된 뒤 중앙값으로 ${num(o.days.pend)}일이 지났어요.`,
    f && `국회 공식 통계(${day(f.d)} 기준)로 22대에 제안된 법률안은 ${num(f.all)}건이에요. 의원 ${num(f.mem)}건, 위원장 ${num(f.chair)}건, 정부 ${num(f.gov)}건이에요.`,
    f && `네 가지 결과를 우리 자료로 더하면 ${num(ours)}건, 국회 공식 반영 건수는 ${num(f.rflMem)}건이에요(${day(f.d)} 기준). 국회는 대안이 부결되면 그 대안에 담긴 원안을 빼고 세요. 차이가 모두 이 때문인지는 확인하지 못했어요.`,
    '정부 이송일과 공포일은 모으는 자료에 없어서 단계에 넣지 않았어요. 국회 원문에서 확인해 주세요.',
    `출처: <a href="https://open.assembly.go.kr/" target="_blank" rel="noopener">열린국회정보</a>${f ? ', <a href="https://likms.assembly.go.kr/bill/" target="_blank" rel="noopener">국회 의안정보시스템</a> 통계' : ''}. ${day(o.gen)}에 수집했어요.`
  ].filter(Boolean);
  return `<div class="bl-src">${UI.acc('자료와 기준','센 범위와 공식 통계와의 차이',`<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`)}</div>`;
}

const shell = body => '<h1 class="rec-title">법안</h1><nav class="rec-shortcuts" aria-label="법안 기록">'+[['본회의 표결',VOTES],['정부 제출 법안','#/대통령/법안'],['정당별 표결','#/홈/votes']].map(([t,href]) => '<a href="'+href+'">'+t+UI.CHEV+'</a>').join('')+'</nav>'+body;

function usable(o){
  return !!o && Number.isFinite(o.n) && o.n>0 && !!o.res && Array.isArray(o.pos) && o.pos.length===6 && Array.isArray(o.news) && Array.isArray(o.months);
}
function mount(root, o, people){
  const has = {votes:o.votes?.length, laws:o.laws?.top?.length && o.lawsAll?.length};
  root.innerHTML = shell('<div class="bl-grid">'+summary(o)+search()
    +block('feed','최근에 어떤 법안이 나왔나요?',`<div data-part="feed">${feed(o,people,null,'wait')}</div>`)
    +block('pos',`심사 중인 ${num(o.res.pend)}건은 어디까지 갔나요?`,position(o))
    +(has.laws ? block('laws','어떤 법을 바꾸자는 제안이 많았나요?',`<div data-part="laws">${laws(o,people)}</div>`) : '')
    +(has.votes ? block('votes','본회의에서는 어떻게 표결했나요?',votes(o)) : '')
    +block('months','달마다 몇 건이 나왔나요?',months(o))+basis(o)+'</div>');
  let gov = null, state = 'wait';
  const find = key => [...(gov ? listOf(o,gov,'news').concat(listOf(o,gov,'done')) : []),...(o.news||[]),...(o.done||[]),...(o.laws?.top||[]).flatMap(x => x.b||[])].find(b => key.endsWith(':'+b.id));
  const paint = (part, html, focus) => { const box = root.querySelector(`[data-part="${part}"]`); box.innerHTML = html; focus && box.querySelector(focus)?.focus({preventScroll:true}); };
  const paintFeed = focus => paint('feed',feed(o,people,gov,state),focus), paintLaws = focus => paint('laws',laws(o,people),focus);
  /* 정부 목록은 따로 받는다. 못 받아도 의원 목록은 남는다. 이미 누르고 있던 곳은 그대로 둔다 */
  Promise.resolve().then(() => window.DogamPresident.parts.load('pres-rec')).then(j => { if (!Array.isArray(j?.gov)) throw new Error('정부 법안 형식'); gov = j; state = 'on'; }).catch(err => { console.error(err); state = 'off'; }).then(() => {
    if (!root.isConnected) return;
    const at = document.activeElement, box = root.querySelector('[data-part="feed"]'), d = box.contains(at) ? at.dataset : null;
    paintFeed(!d ? '' : d.bill ? `[data-bill="${d.bill}"]` : d.value ? `[data-value="${d.value}"]` : 'all' in d ? '[data-all]' : '');
  });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.set){
      save({[d.set]:d.value, open:'', ...(d.set==='law' ? {topic:''} : {})});
      const focus = `[data-value="${d.value}"]`; d.set==='law' ? paintLaws(focus) : paintFeed(focus);
    } else if ('all' in d){ save({all:!saved().all}); paintFeed('[data-all]'); }
    else if (d.bill || d.topic){
      const open = b.getAttribute('aria-expanded')!=='true', panel = b.nextElementSibling;
      /* 한 번에 하나만 펼친다 */
      const kind = d.bill ? 'bill' : 'topic';
      root.querySelectorAll(`[data-${kind}][aria-expanded="true"]`).forEach(x => { x.setAttribute('aria-expanded','false'); x.nextElementSibling.hidden = true; });
      if (open && d.bill) panel.innerHTML = stageOf(find(d.bill));
      b.setAttribute('aria-expanded',open); panel.hidden = !open;
      save(d.bill ? {open:open ? d.bill : ''} : {topic:open ? d.topic : ''});
    }
  });
}
/* 찾는 말은 표결 목록 주소(#)에만 남긴다. 분석에는 보내지 않는다 */
function bindSearch(root){
  root.addEventListener('submit', ev => { ev.preventDefault(); const q = root.querySelector('.bl-search input').value.trim(); if (q) location.hash = VOTES+'?'+new URLSearchParams({q}); });
}
function render(app){
  document.title = '법안 · 정치인 도감';
  const root = document.createElement('section');
  root.className = 'pg bills'; root.dataset.pg = 'bills'; root.setAttribute('aria-label','법안');
  root.innerHTML = shell('<p class="bl-wait" role="status">법안 기록을 불러오는 중이에요.</p>');
  app.replaceChildren(root); bindSearch(root);
  loadReportJ().then(j => {
    /* 떠난 화면에 늦게 온 응답은 버린다 */
    if (!root.isConnected) return;
    if (usable(j.billOverview)) return mount(root,j.billOverview,j.by);
    fallback(root,'법안 전체 통계를 준비하고 있어요','본회의 표결과 의원별 최근 발의는 지금 볼 수 있어요.');
  }).catch(err => { if (!root.isConnected) return; console.error(err); fallback(root,'법안 통계를 불러오지 못했어요','연결을 확인하고 다시 열어 주세요. 본회의 표결은 따로 볼 수 있어요.'); });
}
function fallback(root, title, text){ root.innerHTML = shell(search()+UI.empty(title,text,`<a class="ui-btn sm" href="${VOTES}">본회의 표결 보기</a>`)); }
window.DogamBills = {render, merge, parts:{voteRow, billRow, stageOf, strip, pct}};
})();
