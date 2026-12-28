/* 대통령 화면 (2026-12-28). window.DogamPresident = {render(app, sec, query), parts}. parts는 정부 화면(gov.js)이 같은 부품을 쓰도록 연 것
   요약은 local/pres.json 하나로 그리고, 발언·법안 전체 목록에서만 local/pres-rec.json을 받는다.
   검색·필터는 주소 쿼리에, 더 보기로 펼친 개수는 history.state에 남긴다(뒤로 가기 복원). */
(function(){
'use strict';
const BASE = '#/대통령';
const SECS = [['','프로필'],['발언','발언'],['법안','법안'],['공약','공약'],['재산','재산'],['의원시절','의원 시절']];
const TITLES = {'':'대통령', 발언:'대통령 발언', 법안:'정부 제출 법안', 공약:'대통령 공약', 재산:'대통령 재산', 의원시절:'대통령 의원 시절'};
const STATUS = ['계류','대안반영폐기','원안가결','수정가결'];
const VOTES = ['찬성','반대','기권','불참'];
const URLS = {
  speech: id => 'https://www.president.go.kr/speeches/'+encodeURIComponent(id),
  told: id => 'https://www.korea.kr/briefing/presidentView.do?newsId='+encodeURIComponent(id),
  meet: id => 'https://www.korea.kr/briefing/stateCouncilView.do?newsId='+encodeURIComponent(id),
  bill: id => 'https://likms.assembly.go.kr/bill/billDetail.do?billId='+encodeURIComponent(id),
  votes: id => '#/법안/의안/'+encodeURIComponent(id),
};
const PAGE = 20, MEET_PAGE = 10;
/* 발언 갈래. 이름은 주소의 s 값과 같다 */
const KINDS = {news:'뉴스 속 발언', told:'브리핑 전언', speech:'연설'};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => Number(n).toLocaleString('ko-KR');
const day = d => String(d||'').replace(/-/g,'.');
const count = (rows, key) => rows.reduce((m,r) => m.set(r[key], (m.get(r[key])||0)+1), new Map());
const taskCount = g => g.s.reduce((n,s) => n+s.k.length, 0);
/* 천 원 단위 → 'n억 n만 원'. 만 원 아래는 버린다 */
function won(thousand){
  const man = Math.floor(Math.abs(thousand)/10), eok = Math.floor(man/10000), rest = man%10000;
  return [eok ? num(eok)+'억' : '', rest || !eok ? num(rest)+'만' : ''].filter(Boolean).join(' ')+' 원';
}
const signed = v => (v>0 ? '+' : v<0 ? '-' : '')+won(v);

/* ---- 자료 ---- */
const cache = {};
function load(name){
  const version = typeof LOCAL_V==='undefined' ? '' : '?v='+LOCAL_V;
  return cache[name] ||= fetch('local/'+name+'.json'+version)
    .then(r => { if (!r.ok) throw new Error(name+' '+r.status); return r.json(); })
    .catch(err => { delete cache[name]; throw err; });
}

/* ---- 주소 ---- */
/* 라우터는 주소를 한 번 풀어서 넘기므로 검색어의 &·%가 깨질 수 있다. 원래 주소에서 직접 읽는다 */
function readQuery(fallback){
  const at = location.hash.indexOf('?');
  return new URLSearchParams(at<0 ? (fallback||'') : location.hash.slice(at+1));
}
function writeQuery(path, query){
  const text = query.toString();
  history.replaceState(history.state, '', path+(text ? '?'+text : ''));
}
const shown = (key, size) => history.state?.presShown?.[key] || size;
function setShown(key, n){
  history.replaceState({...history.state, presShown:{...history.state?.presShown, [key]:n}}, '');
}

/* ---- 검색 ---- */
const words = q => q.trim().toLowerCase().split(/\s+/).filter(Boolean);
const matches = (text, terms) => { const t = text.toLowerCase(); return terms.every(w => t.includes(w)); };
function mark(text, terms){
  if (!terms.length) return esc(text);
  const re = new RegExp('('+terms.map(w => w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).sort((a,b) => b.length-a.length).join('|')+')','gi');
  return String(text).split(re).map((part,i) => i%2 ? '<mark class="pr-mark">'+esc(part)+'</mark>' : esc(part)).join('');
}

/* ---- 작은 부품 ---- */
/* read: 오른쪽 원문 창에 여는 링크면 UI.read가 만든 표시. 없으면 새 창으로 연다 */
const out = (href, label, name, read='') => `<a class="ui-tbtn" href="${esc(href)}" target="_blank" rel="noopener"${read} aria-label="${esc((name?name+' ':'')+label)}${read ? '' : ' (새 창)'}">${label}</a>`;
const more = (href, label) => `<a class="ui-tbtn pr-all" href="${esc(href)}">${label}${UI.CHEV}</a>`;
const secLog = [['발언','speech'],['정부 제출 법안','bills'],['정부 법안','bills'],['대표발의','bills'],['국무회의','meetings'],['주재한','meetings'],['공약','pledges'],['대선','pledges'],['국정과제','tasks'],['재산','assets'],['의원','mp'],['찬반','mp'],['없는','none']];
/* 구역마다 로그 이름을 단다(track-schema.js의 planted) */
const logOf = title => {const x=secLog.find(([k]) => title.startsWith(k))||(/국정과제$/.test(title)?['','tasks']:null);return x?` data-log="sec_${x[1]}"`:'';};
const block = (title, body, attrs='') => `<section class="pr-sec"${logOf(title)}${attrs}><h2 class="ui-h2">${title}</h2>${body}</section>`;
const sub = text => `<h3 class="pr-h3">${text}</h3>`;
const rows = html => `<div class="ui-list rowset">${html}</div>`;
const switcher = kind => UI.recordSwitch ? UI.recordSwitch(kind,'pres') : '';
const facts = list => `<dl class="pr-dl">${list.filter(x => x[1]).map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>`;
const searchBox = (value, label) => `<div class="searchbox pr-search"><span class="ico">${UI.SEARCH_ICON||''}</span><input type="search" id="prQ" value="${esc(value)}" placeholder="${label}" aria-label="${label}" autocomplete="off" enterkeyhint="search"></div>`;
const chips = (attr, label, items, current) => `<div class="ui-fchips pr-chips" role="group" aria-label="${label}">${items.map(([k,n]) =>
  `<button class="ui-fchip${k===current?' on':''}" type="button" data-${attr}="${esc(k)}" aria-pressed="${k===current}">${esc(k)} <span>${num(n)}</span></button>`).join('')}</div>`;
/* 고를 것이 많은 갈래는 한 줄 선택 상자로 둔다 */
const pickOne = (id, key, label, items, current) => `<select class="pr-select" id="${id}" data-q="${key}" aria-label="${label}"><option value="">${label} 모두</option>${items.map(([k,n]) => `<option value="${esc(k)}"${k===current?' selected':''}>${esc(k)} ${num(n)}</option>`).join('')}</select>`;
const empty = '<div class="ui-empty"><b>조건에 맞는 기록이 없어요.</b><button class="ui-btn sm" type="button" data-clear>조건 지우기</button></div>';
const moreButton = (key, left, size) => left>0 ? `<button class="ui-btn full sm" type="button" data-more="${key}">${num(Math.min(left,size))}건 더 보기</button>` : '';
function countLine(text, filtered){
  return `<div class="pr-cnt"><p class="ui-cnt" role="status">${text}</p>${filtered ? '<button class="ui-tbtn" type="button" data-clear>조건 지우기</button>' : ''}</div>`;
}
/* 구성 막대 한 줄. 건수만 적고 비율은 적지 않는다 */
function bar(label, parts){
  const total = parts.reduce((n,p) => n+p[1], 0);
  if (!total) return '';
  return `<div class="pr-bar" role="img" aria-label="${esc(label+' '+parts.map(p => p[0]+' '+num(p[1])+'건').join(', '))}"><div class="pr-track">${parts.map((p,i) =>
    p[1] ? `<i data-tone="${i}" style="flex-grow:${p[1]}"></i>` : '').join('')}</div><div class="pr-leg">${parts.map((p,i) => `<span><i data-tone="${i}"></i>${esc(p[0])} <b>${num(p[1])}</b></span>`).join('')}</div></div>`;
}

/* ---- 발언 ---- */
/* minutes: 국회 회의록에서 뽑은 말. 회의록 발언은 굵게 하지 않고 원래 모양을 지킨다(2026-12-28 요청) */
const quote = (text, terms=[], minutes=false) => `<div class="pr-qw"><blockquote class="pr-q${minutes?' minutes':''}">“${mark(text,terms)}”</blockquote><button class="ui-tbtn" type="button" data-fold aria-expanded="false" hidden>펼치기</button></div>`;
/* 브리핑 제목에 적힌 직함을 그대로 쓴다(대부분 대변인, 일부는 수석·실장) */
function teller(title){
  return /대변인/.test(title) ? '대변인 전언' : /수석/.test(title) ? '수석 전언' : /실장/.test(title) ? '실장 전언' : '브리핑 전언';
}
/* 요약: 누구의 말인지(head) + 문장 하나 + 날짜·행사명 + 꼬리표 + 원문 */
const outlets = n => num(n)+'개 매체 보도';
function quoteCard({text,date,title,tag,href,head,n=0}, terms=[]){
  return `<article class="pr-card">${head}${text ? quote(text,terms) : ''}<p class="pr-meta">${day(date)} · ${mark(title,terms)}</p><div class="pr-ft">${UI.tag(esc(tag))}${n>1 ? UI.tag(outlets(n)) : ''}${out(href,'원문 보기',title,UI.read(title,tag+' · '+day(date)))}</div></article>`;
}
const speaker = P => UI.speaker({name:P.who.name, line:P.who.office, photo:P.who.photo?.src});
const speechCard = (x, head, terms) => quoteCard({text:x.q[0], date:x.d, title:x.t, tag:'연설문', href:URLS.speech(x.id), head}, terms);
const toldCard = (x, head, terms) => quoteCard({text:x.s, date:x.d, title:x.t, tag:teller(x.t), href:URLS.told(x.id), head}, terms);
const newsCard = (x, head, terms) => quoteCard({text:x.s, date:x.d, title:x.t, tag:'기사 · '+x.m, n:x.n, href:x.u, head}, terms);
const newsRows = N => N ? N.rows ||= N.q.map(([s,d,m,t,u,n,f]) => ({s, d, m:N.m[m], t, u, n, f:N.f[f]})) : [];
/* 전체 목록: 연설은 행사 하나가 한 묶음 */
function speechGroup(x, head, terms, url=URLS.speech){
  return `<article class="pr-card">${head}<h2 class="pr-ct pr-ev">${mark(x.t,terms)}</h2><p class="pr-meta">${day(x.d)} · ${esc(x.f)}</p>${x.q.map(q => quote(q,terms)).join('')}<div class="pr-ft">${UI.tag('연설문')}${out(url(x.id),'원문 보기',x.t,UI.read(x.t,'연설문 · '+day(x.d)))}</div></article>`;
}

/* ---- 법안·국무회의 ---- */
const committee = x => x.c || '소관위 배정 전';
const govLine = x => [day(x.d), esc(committee(x)), esc(x.r)].join(' · ');
/* 낸 부처(o): 20개 부처는 정부조직법 순서, 그 밖의 기관·법제처 일괄·미확인은 뒤에. o가 없는 옛 자료면 고르는 칸을 그리지 않는다 */
const orgName = x => x.o==='moleg' ? '법제처(여러 법 한꺼번에)' : /^etc:/.test(x.o||'') ? x.o.slice(4) : x.o ? window.DogamGov.seat(x.o)?.slug||x.o : '부처 미확인';
function billOrgs(list){
  if (!list.some(x => x.o)) return [];
  const names = count(list.map(x => ({o:orgName(x)})),'o'), order = window.DogamGov.SEATS.map(s => s.slug);
  const last = ['법제처(여러 법 한꺼번에)','부처 미확인'], rank = k => order.includes(k) ? order.indexOf(k) : 100+last.indexOf(k)+1;
  return [...names].sort((a,b) => rank(a[0])-rank(b[0]) || a[0].localeCompare(b[0],'ko'));
}
const govRow = x => UI.row({href:URLS.bill(x.id), t:esc(x.n), s:govLine(x), variant:'compact', attrs:` target="_blank" rel="noopener" aria-label="${esc(x.n+' · '+x.r)} · 국회 원문 (새 창)"`});
function govDetail(x, terms, extra=[]){
  const vote = x.v && VOTES.slice(0,3).map((k,i) => k+' '+num(x.v[i])).join(' · ');
  const body = window.DogamBriefs.slot(x.id)+facts([['제안일',day(x.d)],['처리일',day(x.p)],['처리 결과',esc(x.r)],['본회의 표결',vote],['의안번호',esc(x.no)],...extra])
    +`<div class="pr-ft">${x.v ? `<a class="ui-tbtn" href="${esc(URLS.votes(x.id))}">의원별 표결 보기</a>` : ''}${out(URLS.bill(x.id),'국회 원문',x.n)}</div>`;
  return UI.acc(mark(x.n,terms), govLine(x), body);
}
function meetRow(x, full){
  const items = [['법률안',x.law],['법률공포안',x.pub],['대통령령안',x.dec],['일반안건',x.gen]].concat(full ? [['보고',x.rep]] : [])
    .filter(i => i[1]).map(i => i[0]+' '+num(i[1])).join(' · ');
  const tags = [x.x ? '임시' : '', x.by==='국무총리' ? '국무총리 주재' : ''].filter(Boolean);
  const label = '제'+x.no+'회 · '+(full ? day(x.d) : day(x.d).slice(5));
  return UI.row({href:URLS.meet(x.id), t:label+tags.map(t => ' '+UI.tag(t)).join(''), s:items, variant:'compact',
    attrs:` target="_blank" rel="noopener"${UI.read('제'+x.no+'회 국무회의','정책브리핑 · '+day(x.d))} aria-label="${esc(['국무회의 '+label,...tags,items].filter(Boolean).join(' · '))} · 브리핑 원문"`});
}

/* ---- 공약·재산·의원 시절 ---- */
/* 책자에 적힌 소관 줄임말. 20개 부처면 그 직위 화면으로 잇는다 */
const taskOrgs = (text, terms) => text.split('·').map(name => {
  const seat = window.DogamGov.seatByName(name);
  return seat && seat.id!=='pm' ? `<a href="${esc(seat.href)}" aria-label="${esc(name===seat.slug ? name : name+', '+seat.slug)} 화면">${mark(name,terms)}</a>` : mark(name,terms);
}).join('·');
const pledgeList = list => `<ol class="pr-pl">${list.map(p => `<li value="${p.n}"><b aria-hidden="true">${p.n}</b><p>${esc(p.t)}</p><small>${esc(p.k.replace(/\s*·\s*/g,' · '))}</small></li>`).join('')}</ol>`;
function assetBody(P){
  const a = P.asset;
  return `<p class="pr-big">${won(a.total)}</p><p class="pr-diff">1년 새 <b>${signed(a.diff)}</b></p><p class="pr-meta">${day(a.at)} 기준 · ${day(a.pub)} 공개</p>`;
}
function voteBar(P){
  const v = P.mp.vote;
  return bar('본회의 표결', [['찬성',v.y],['반대',v.no],['기권',v.ab],['불참',v.x]]);
}
function mpHead(P){
  const m = P.mp;
  return `<p class="pr-meta">제22대 국회의원 · ${esc(m.dist)} · ${day(m.from)}부터 ${m.to ? day(m.to)+'까지' : '(사직일 미확인)'}</p>`
    +UI.three([['대표발의',num(m.lead.length)+'건'],['공동발의',num(m.co)+'건'],['표결',num(m.vote.n)+'건']])+voteBar(P);
}

/* ---- 자료와 기준 ---- */
const sourceBox = (list, gen, sub) => '<div class="pr-src">'+UI.src('<ul class="pr-srcl">'+list.map(x => '<li>'+x+'</li>').join('')+`</ul><p class="ui-fine">자료 갱신 ${day(gen)}</p>`, sub)+'</div>';
function sources(P){
  const w = P.who, p = w.photo, a = (u,t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  const list = [
    P.num.news ? `뉴스 속 발언: 언론 기사 본문에서 ‘이 대통령은’으로 시작해 따옴표로 옮긴 말 ${num(P.num.news)}건, 매체 ${num(P.num.press)}곳이에요. 이름 없이 이어 쓴 문장과 예전 발언을 다시 실은 기사는 뺐어요. 날짜는 보도일이고, 모든 기사를 모은 것은 아니에요.` : '',
    P.num.news ? '매체 수는 모은 기사 안에서 같은 말을 실은 매체만 셌어요. 표현이 다르면 따로 보여줘요.' : '',
    `연설: ${a('https://www.president.go.kr/speeches','청와대 연설문')} ${num(P.num.speech)}건. 행사마다 짧은 문장을 최대 3개까지 옮겼어요.`,
    `브리핑 전언: ${a('https://www.korea.kr/briefing/presidentList.do','정책브리핑 청와대 브리핑')} ${num(P.num.told)}건. 대변인과 수석 등이 전한 말이라 대통령이 직접 쓴 글이 아니에요.`,
    '연설문과 브리핑은 공공누리 4유형이에요. 짧은 문장만 싣고 전문은 원문으로 이어요.',
    `정부 제출 법안: ${a('https://likms.assembly.go.kr/bill/','국회 의안정보시스템')}. ${day(w.start)} 취임 뒤 정부가 국회에 낸 법안이고, 대통령 개인이 발의한 법안이 아니에요.`,
    '대안반영폐기는 위원회가 만든 대안에 내용을 담고 원래 법안을 마무리한 경우예요.',
    `공약: ${a(P.pledgeSrc.u,P.pledgeSrc.t)}. 국정과제: ${a(P.taskSrc.u,P.taskSrc.t)}.`,
    `재산: ${a(P.asset.src.u,P.asset.src.t)}. 신고 대상은 ${esc(P.asset.who)}이고, 만 원 아래는 버렸어요.`,
    `의원 시절 표결: ${day(P.mp.vote.from)}부터 ${day(P.mp.vote.to)}까지 국회 본회의 기록이에요.`,
    `취임일과 득표: ${a(w.electSrc.u,w.electSrc.t)}. ${day(w.elect)} 선거, ${num(w.votes)}표, 득표율 ${w.rate}%.`,
    `사진: ${a(p.u,p.credit)}, ${a(p.licU,p.lic)}. ${esc(p.note)}.`,
  ].filter(Boolean);
  return sourceBox(list, P.gen, '출처 · 수집 범위 · 사진');
}

/* ---- 구역별 화면: html(P,R,query)와 목록 갱신 update ---- */
function summaryPage(P){
  const L = P.latest, n = P.num, by = speaker(P);
  return block('발언', (L.news?.length ? sub('뉴스 속 발언')+L.news.map(x => newsCard(x,by)).join('')+sub('브리핑 전언')+toldCard(L.told[0],by)+sub('최근 연설')+speechCard(L.speech[0],by)
    : sub('최근 연설')+L.speech.slice(0,2).map(x => speechCard(x,by)).join('')+sub('브리핑 전언')+L.told.slice(0,2).map(x => toldCard(x,by)).join(''))+more(BASE+'/발언','발언 모두 보기'))
    +block('정부 제출 법안', bar('정부 제출 법안 처리 상태', STATUS.map(k => [k,n.st[k]||0]).concat(Object.entries(n.st).filter(([k]) => !STATUS.includes(k))))+rows(L.gov.map(govRow).join(''))+more(BASE+'/법안','정부 제출 법안 모두 보기'))
    +block('국무회의', rows(L.meet.map(x => meetRow(x,false)).join(''))+more(BASE+'/법안?at=meet','국무회의 모두 보기'))
    +block('공약', sub('대선 10대 공약')+pledgeList(P.pledges.slice(0,3))+more(BASE+'/공약','10대 공약 모두 보기')+sub(num(P.tasks.reduce((s,g) => s+taskCount(g),0))+'대 국정과제')
      +rows(P.tasks.map((g,i) => UI.row({href:BASE+'/공약?g='+(i+1), t:esc(g.g), v:num(taskCount(g))+'개', variant:'compact'})).join('')))
    +block('재산', assetBody(P)+more(BASE+'/재산','재산 자료 보기'))
    +block('의원 시절', mpHead(P)+more(BASE+'/의원시절','의원 시절 기록 보기'));
}

const PAGES = {
  발언:{needsRecords:true, extra:['pres-news'],
    /* 뉴스 자료가 없거나 오래됐으면 연설이 첫 갈래다 */
    first:N => N?.on ? 'news' : 'speech',
    html:(P,R,q) => `<h1 class="ui-h1">대통령 발언</h1>`+switcher('speech')+searchBox(q.get('q')||'','발언, 행사명 검색')+'<div data-part="filters"></div><div data-part="list"></div>',
    update(P,R,q,put,N){
      const first = this.first(N), kinds = (first==='news' ? ['news','told','speech'] : ['speech','told',...(N ? ['news'] : [])]).map(k => [k,{news:newsRows(N), told:R.told, speech:R.speech}[k]]);
      const [kind, all] = kinds.find(k => k[0]===q.get('s')) || kinds[0], terms = words(q.get('q')||''), field = q.get('f')||'';
      const found = all.filter(x => matches(x.t+' '+(x.q ? x.q.join(' ') : x.s)+' '+(x.m||''), terms));
      const card = x => kind==='news' ? newsCard(x,by,terms) : kind==='told' ? toldCard(x,by,terms) : speechGroup(x,by,terms);
      const byField = [...count(all,'f').keys()].sort((a,b) => (a==='기타')-(b==='기타'));
      const now = count(found,'f'), list = field ? found.filter(x => x.f===field) : found, n = shown('list',PAGE), by = speaker(P);
      put('filters', UI.seg(kinds.map(([k,list]) => [k,KINDS[k]+' '+num(list.length)]), kind, 'data-kind')
        +pickOne('prField','f','분야',byField.map(k => [k,now.get(k)||0]),field));
      put('list', countLine(KINDS[kind]+' '+num(list.length)+'건', terms.length||field)
        +(list.length ? '<div class="pr-cards">'+list.slice(0,n).map(card).join('')+'</div>'+moreButton('list',list.length-n,PAGE) : empty));
    }},
  법안:{needsRecords:true,
    html:(P,R,q) => `<h1 class="ui-h1">정부 제출 법안 ${num(R.gov.length)}건</h1>`+switcher('bills')+searchBox(q.get('q')||'','법안명 검색')+'<div data-part="filters"></div><div data-part="list"></div>'
      +block('국무회의 '+num(R.meet.length)+'회','<div data-part="meet"></div>',' id="prMeet"'),
    update(P,R,q,put){
      const terms = words(q.get('q')||''), status = q.get('st')||'', com = q.get('c')||'', org = q.get('부처')||'', n = shown('list',PAGE), m = shown('meet',MEET_PAGE);
      const orgs = billOrgs(R.gov), found = R.gov.filter(x => matches(x.n,terms) && (!org || orgName(x)===org)), inCom = com ? found.filter(x => committee(x)===com) : found;
      const list = status ? inCom.filter(x => x.r===status) : inCom, now = count(inCom,'r');
      const states = [...new Set([...STATUS,...R.gov.map(x => x.r)])];
      const coms = [...R.gov.reduce((s,x) => s.set(committee(x),(s.get(committee(x))||0)+1), new Map())].sort((a,b) => a[0].localeCompare(b[0],'ko'));
      put('filters', chips('status','처리 상태',states.map(k => [k,now.get(k)||0]),status)
        +(orgs.length ? pickOne('prOrg','부처','부처',orgs,org) : '')+pickOne('prCom','c','소관위',coms,com));
      put('list', countLine('법안 '+num(list.length)+'건', terms.length||status||com||org)
        +(list.length ? '<div class="pr-accs">'+list.slice(0,n).map(x => govDetail(x,terms)).join('')+'</div>'+moreButton('list',list.length-n,PAGE) : empty));
      put('meet', rows(R.meet.slice(0,m).map(x => meetRow(x,true)).join(''))+moreButton('meet',R.meet.length-m,MEET_PAGE).replace('건 더','회 더'));
    }},
  공약:{
    html:(P,R,q) => '<h1 class="ui-h1">대통령 공약</h1>'+switcher('pledges')+block('대선 10대 공약',pledgeList(P.pledges))
      +block(num(P.tasks.reduce((s,g) => s+taskCount(g),0))+'대 국정과제', searchBox(q.get('q')||'','국정과제, 부처 검색')+'<div data-part="list"></div>',' id="prTasks"'),
    update(P,R,q,put){
      const terms = words(q.get('q')||''), open = Number(q.get('g'))||0; let total = 0;
      const body = P.tasks.map((g,i) => {
        const parts = g.s.map(s => ({t:s.t, k:s.k.filter(k => matches([g.g,s.t,...k].join(' '),terms))})).filter(s => s.k.length);
        const n = parts.reduce((sum,s) => sum+s.k.length,0); total += n;
        return n ? UI.acc(mark(g.g,terms), num(n)+'개', parts.map(s => sub(mark(s.t,terms))+'<ul class="pr-tasks">'+s.k.map(k => `<li><span>${mark(k[0],terms)}</span><small>${taskOrgs(k[1],terms)}</small></li>`).join('')+'</ul>').join(''), !!terms.length||open===i+1, ` data-goal="${i+1}"`) : '';
      }).join('');
      put('list', (terms.length ? countLine('국정과제 '+num(total)+'개',true) : '')+(body ? `<div class="pr-accs">${body}</div>` : empty));
    }},
  재산:{
    html:P => '<h1 class="ui-h1">대통령 재산</h1>'+assetBody(P)+facts([['신고 대상',esc(P.asset.who)],['기준일',day(P.asset.at)],['공개일',day(P.asset.pub)]])+out(P.asset.src.u,'공개 원문 보기','재산'),
  },
  의원시절:{
    html:P => '<h1 class="ui-h1">의원 시절</h1>'+mpHead(P)+block('대표발의 법안 '+P.mp.lead.length+'건', rows(P.mp.lead.map(x => UI.row({href:URLS.bill(x.id), t:esc(x.n), s:day(x.d)+' · '+esc(x.r), variant:'compact', attrs:` target="_blank" rel="noopener" aria-label="${esc(x.n+' · '+x.r)} · 국회 원문 (새 창)"`})).join('')))
      +block('찬반이 갈린 표결 '+P.mp.con.length+'건','<div data-part="filters"></div><div data-part="list"></div>'),
    update(P,R,q,put){
      const vote = q.get('v')||'', now = count(P.mp.con,'v'), list = vote ? P.mp.con.filter(x => x.v===vote) : P.mp.con, n = shown('list',PAGE);
      put('filters', chips('vote','선택',VOTES.map(k => [k,now.get(k)||0]),vote));
      put('list', countLine('표결 '+num(list.length)+'건',vote)+(list.length ? rows(list.slice(0,n).map(x => UI.row({href:URLS.votes(x.id), t:esc(x.n), s:day(x.d), v:esc(x.v), variant:'compact'})).join(''))+moreButton('list',list.length-n,PAGE) : empty));
    }},
};

/* ---- 틀: 왼쪽 인물 칸(앱 하위 화면에서는 구역 칩만) + 본문 ---- */
function rail(P, sec){
  const w = P.who, n = P.num, cell = (label,value,href) => `<div><a href="${esc(href)}"><em>${label}</em><b>${value}</b></a></div>`, tag = sec ? 'p' : 'h1';
  return `<div class="pr-rail"><header class="pg-hd pr-who"><div class="fact-head"><div class="ui-phd">${UI.ph(w.photo.src,w.name,'',true)}<div class="ui-tx"><${tag} class="ui-q">${esc(w.name)}</${tag}><span class="ui-s">${esc(w.office)} · ${day(w.start)} 취임</span></div></div></div></header>`
    +`<nav class="pr-nav" aria-label="대통령 기록">${SECS.map(([k,t]) => `<a class="ps-chip" href="${BASE}${k?'/'+k:''}"${k===sec?' aria-current="page"':''}>${t}</a>`).join('')}</nav>`
    +`<div class="ui-3 pr-num">${P.latest.news ? cell('뉴스 속 발언',num(n.news)+'건',BASE+'/발언') : cell('연설',num(n.speech)+'건',BASE+'/발언')}${cell('정부 제출 법안',num(n.gov)+'건',BASE+'/법안')}${cell('국무회의',num(n.meet)+'회',BASE+'/법안?at=meet')}</div></div>`;
}
/* 넘치는 문장에만 펼치기 단추를 보인다 */
function measure(root){
  root.querySelectorAll('.pr-qw').forEach(w => {
    const q = w.firstElementChild, b = w.lastElementChild;
    if (b.getAttribute('aria-expanded')!=='true') b.hidden = q.scrollHeight<=q.clientHeight+1;
  });
}
function showCurrentChip(root){
  const nav = root.querySelector('.pr-nav'), on = nav.querySelector('[aria-current]');
  if (nav.scrollWidth>nav.clientWidth) nav.scrollLeft = on.offsetLeft-(nav.clientWidth-on.offsetWidth)/2;
}

function render(app, sec, query){
  sec = SECS.some(s => s[0]===sec) ? sec : '';
  document.title = TITLES[sec]+' · 정치인 도감';
  const page = PAGES[sec];
  stage(app, {kind:'pres', sec, label:TITLES[sec], what:'대통령 기록', files:['pres', ...(page?.needsRecords ? ['pres-rec'] : []), ...(page?.extra||[]).map(f => f+'?')],
    draw:(root,P,R,N) => mount(root, sec, page, P, R, readQuery(query), N), retry:() => render(app,sec,query)});
}
/* 기다림 → 자료 → 그리기. 정부 화면도 같은 틀을 쓴다 */
function stage(app, {kind, sec, label, what, cls='pg pres', pg='person', files, draw, retry}){
  const root = document.createElement('section');
  root.className = cls; root.dataset.pg = pg; root.dataset.kind = kind; root.dataset.sec = sec;
  root.setAttribute('aria-label', label);
  root.innerHTML = `<div class="pr-wait" role="status"><span>${what}을 불러오는 중이에요.</span></div>`;
  app.replaceChildren(root);
  /* 이름 끝의 ?는 없어도 되는 자료다 */
  Promise.all(files.map(f => f.endsWith('?') ? load(f.slice(0,-1)).catch(() => null) : load(f))).then(data => {
    /* 떠난 화면에 늦게 온 응답은 버린다 */
    if (root.isConnected) draw(root, ...data);
  }).catch(err => {
    if (!root.isConnected) return;
    console.error(err);
    root.innerHTML = `<div class="ui-empty pr-fail" role="alert"><b>${what}을 불러오지 못했어요.</b><button class="ui-btn sm" type="button">다시 시도</button></div>`;
    root.querySelector('button').addEventListener('click', retry);
  });
}

function mount(root, sec, page, P, R, query, N){
  root.innerHTML = rail(P,sec)+'<div class="pr-main">'+(page ? page.html(P,R,query) : summaryPage(P))+sources(P)+'</div>';
  wire(root, {path:BASE+(sec ? '/'+sec : ''), query, update:put => page?.update?.(P,R,query,put,N), kind0:page?.first?.(N)});
  showCurrentChip(root);
  /* 요약에서 국무회의·국정과제를 눌러 들어온 첫 번만 그 자리로 내린다. 뒤로 가기는 앱의 위치 복원에 맡긴다 */
  const at = {meet:'#prMeet', task:'#prTasks'}[query.get('at')];
  jump(root, at || (query.get('g') ? `[data-goal="${CSS.escape(query.get('g'))}"]` : ''));
}
function jump(root, target){
  if (!target || history.state?.presAt) return;
  history.replaceState({...history.state, presAt:true}, '');
  requestAnimationFrame(() => root.querySelector(target)?.scrollIntoView({block:'start', behavior:'instant'}));
}
/* 검색·칩·고르는 칸·더 보기·펼치기. update(put)가 data-part 자리를 다시 그린다. kind0은 첫 갈래라 주소에 적지 않는다 */
function wire(root, {path, query, update:paint, kind0='speech'}){
  const put = (name, html) => { root.querySelector(`[data-part="${name}"]`).innerHTML = html; };
  const update = () => { paint(put); measure(root); };
  const focus = selector => root.querySelector(selector)?.focus({preventScroll:true});
  function change(patch){
    for (const [k,v] of Object.entries(patch)) v ? query.set(k,v) : query.delete(k);
    query.delete('at'); writeQuery(path,query); setShown('list',0); update();
  }
  update();
  new ResizeObserver(() => measure(root)).observe(root);

  root.addEventListener('input', ev => { if (ev.target.id==='prQ') change({q:ev.target.value.trim()}); });
  root.addEventListener('change', ev => { const key = ev.target.dataset.q; if (key){ change({[key]:ev.target.value}); focus('#'+ev.target.id); } });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if ('fold' in d){
      const open = b.getAttribute('aria-expanded')!=='true';
      b.setAttribute('aria-expanded',open); b.textContent = open ? '접기' : '펼치기'; b.previousElementSibling.classList.toggle('open',open);
    } else if ('clear' in d){
      const input = root.querySelector('#prQ'); if (input) input.value = '';
      change({q:'',f:'',st:'',c:'',v:'',g:'',부처:''}); (input || root.querySelector('.pr-chips button'))?.focus({preventScroll:true});
    } else if (d.more){
      const box = root.querySelector(`[data-part="${d.more}"]`), items = '.pr-card,.ui-acc,.ui-row', before = box.querySelectorAll(items).length;
      setShown(d.more, before+(d.more==='meet' ? MEET_PAGE : PAGE)); update();
      const next = box.querySelectorAll(items)[before];
      (next?.matches('a') ? next : next?.querySelector('summary,a,button:not([hidden])'))?.focus({preventScroll:true});
    } else {
      for (const [attr,key] of [['kind','s'],['field','f'],['status','st'],['vote','v']]) if (d[attr]){
        const value = attr==='kind' ? (d.kind===kind0 ? '' : d.kind) : query.get(key)===d[attr] ? '' : d[attr];
        change(attr==='kind' ? {s:value,f:''} : {[key]:value}); focus(`[data-${attr}="${CSS.escape(d[attr])}"]`);
      }
    }
  });
}
window.DogamPresident = {render, parts:{URLS, orgName, PAGE, MEET_PAGE, load, setShown, writeQuery, measure, quote, esc, num, day, count, won, signed, words, matches, mark, out, more, block, sub, rows, facts, searchBox, chips, empty, moreButton, countLine,
  quoteCard, speechGroup, govRow, govDetail, meetRow, mpHead, mpPage:PAGES.의원시절, sourceBox, outlets, shown, readQuery, stage, wire, jump, showCurrentChip}};
})();
