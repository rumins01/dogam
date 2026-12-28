/* 발언 모아 보기 (2026-12-28). window.DogamSpeech = {render(app, query)}
   #/발언 한 화면에서 대통령·국회의원·총리·장관·단체장의 말을 함께 보여 준다. 직책과 분야는 필터다.
   첫 화면은 최신순으로 섞지 않는다. 단체장 기사가 하루 수백 건이라 대통령과 장관이 묻힌다. 직책을 번갈아 놓는다.
   해시태그는 site/hashtag.js의 규칙으로 실제 말과 기사·행사 제목에서 찾는다. 요즘 화제는 local/said/tags.json(하루 한 번 조립)에서 읽는다.
   국회의원 전체(local/said/asm.json)는 찾거나 고를 때만 받는다. 고른 조건은 주소에, 펼친 개수는 history.state에 남긴다. */
(function(){
'use strict';
const WARM = 400;   /* 화제인지 볼 최근 발언 수 */
const PATH = '#/발언', PAGE = 24, LIGHT = 150, AHEAD = 40;
const ROLES = [
  {name:'대통령', href:'#/대통령/발언', more:'뉴스, 브리핑, 연설 나눠 보기'},
  {name:'국회의원', href:'#/국회의원발언', more:'국정감사와 언론, 주제로 나눠 보기'},
  {name:'총리·장관', href:'#/정부/발언', more:'부처별로 보기'},
  {name:'단체장', href:'#/단체장발언', more:'시·도와 우리 동네로 나눠 보기'}
];
/* 사이트 어디서나 대통령, 국회의원, 총리·장관, 단체장 순서다 */
const [PRESIDENT, MEMBER, CABINET, LEADER] = [0,1,2,3];
/* 여덟 장마다 대통령 하나, 국회의원 셋, 총리·장관 둘, 단체장 둘 */
const TURN = [PRESIDENT,MEMBER,CABINET,LEADER,MEMBER,CABINET,LEADER,MEMBER];
const MINUTES = '국정감사 회의록';
/* 분야 비트 순서는 국회 기록의 여섯 묶음과 같다(scripts/build_said.mjs GROUPS) */
const FIELDS = ['경제·주거','복지·노동','교육·과학·문화','교통·환경·농업','외교·안보','정치·사법·안전'];
const PRESIDENT_FIELD = {'경제':1,'노동·복지':2,'교육·미디어':4,'산업·인프라':8,'외교·안보':16,'정치·사법':32};
const LEADER_FIELD = {'주거·도시':1,'복지·돌봄':2,'교육':4,'교통·인프라':8,'안전·행정':32};
const FARM = /농업|농촌|농가|농민|농산|어업|어촌|수산|축산|스마트팜/, NATURE = /환경|생태|탄소|녹색|기후|하천|숲|정원/;
const ENGINE_KEYS = ['src','grp','tag','kw','sort','party'];

const P = () => window.DogamPresident.parts, H = () => window.DogamHashtag;
const esc = s => P().esc(s), num = n => P().num(n);
const leaderField = q => q.cat==='경제·일자리' ? (FARM.test(q.s) ? 8 : 1) : q.cat==='환경·문화' ? (NATURE.test(q.s) ? 8 : 4) : LEADER_FIELD[q.cat]||0;
const tellerTag = title => /대변인/.test(title) ? '대변인 전언' : /수석/.test(title) ? '수석 전언' : /실장/.test(title) ? '실장 전언' : '브리핑 전언';

/* ---- 자료: 직책이 달라도 한 모양으로 ----
   {r 직책, w 말한 사람, d 날짜, f 분야 비트, s 말(연설은 여러 문장), t 제목, tag 출처, u 원문, h 찾을 글자} */
/* b 태그를 찾을 말, a 그 말이 실린 기사나 행사의 제목(국회의원 기사는 제목에서 미리 찾아 둔 태그 이름들) */
const item = x => ({...x, b:x.s.join(' '), a:x.a||x.t, h:(x.s.join(' ')+' '+x.t+' '+x.w.name+' '+x.w.line+' '+x.w.party+' '+x.tag).toLowerCase()});
/* 기사 제목에서 찾은 태그는 발언 순서대로 적혀 있다. 받은 발언 목록과 짝이 맞을 때만 쓴다 */
const sideOf = (T, file, total) => { const a = Array.isArray(T?.a) && T.n===total && T.r===file.q[0]?.[6] ? T.a : []; return i => (a[i]||[]).map(n => T.g[n-1]); };
function memberItems(file, people, T){
  const who = file.m.map(cd => {
    const m = people.get(cd)||{name:'이름 미확인',party:''};
    return {id:cd, name:m.name, party:m.party||'', line:'국회의원 · '+(m.dist||'지역구 미확인'), photo:m.ph ? 'local/'+m.ph : '', href:'#/의원/'+encodeURIComponent(cd)};
  });
  const side = sideOf(T,file,file.n||file.q.length);
  return file.q.map(([w,s,d,press,f,x,ref],i) => item({r:MEMBER, a:side(i), w:who[w], d, f, s:[s], t:press ? '' : file.x[x]+' 국정감사',
    tag:press ? '기사 · '+(file.x[x]||'언론') : MINUTES, u:press ? ref : 'https://record.assembly.go.kr/assembly/viewer/minutes/xml.do?id='+encodeURIComponent(ref)+'&type=view'}));
}
function leaderItems(H){
  const seen = new Map();
  const who = q => { if (!seen.has(q.k)) seen.set(q.k,{id:q.k, name:q.w.name, party:q.w.party||'무소속', line:q.w.role, photo:q.w.photo||'', href:q.w.href, jump:q.w.jump}); return seen.get(q.k); };
  return [...H.Q].sort((a,b) => b.d.localeCompare(a.d) || a.i-b.i).map(q => item({r:LEADER, w:who(q), d:q.d, f:leaderField(q), s:[q.s], t:q.mt||'', tag:'기사 · '+(q.ms||'언론'), era:q.d<'2026-06-04' ? '후보 때' : q.d<'2026-07-01' ? '당선인 때' : '', u:q.mu}));
}
/* 뉴스에 실린 말이 먼저다. 뉴스 자료가 없거나 오래됐으면(N.on이 0) 예전처럼 연설이 앞에 온다 */
function presidentItems(R, G, N){
  const {URLS} = P(), who = {id:'president', name:G?.pres?.name||'대통령', party:'', line:'대통령', photo:G?.pres?.photo||'', href:'#/대통령/발언'};
  const news = (N?.q||[]).map(([s,d,m,t,u,n,f]) => item({r:PRESIDENT, w:who, key:u, press:true, lead:!!N.on, n, d, f:PRESIDENT_FIELD[N.f[f]]||0, s:[s], t, tag:'기사 · '+N.m[m], u}));
  return [...news, ...R.speech.filter(x => x.q.length).map(x => item({r:PRESIDENT, w:who, key:x.id, d:x.d, f:PRESIDENT_FIELD[x.f]||0, s:x.q, t:x.t, tag:'연설문', u:URLS.speech(x.id)})),
    ...R.told.filter(x => !(N && x.nw)).map(x => item({r:PRESIDENT, w:who, key:x.id, told:true, d:x.d, f:PRESIDENT_FIELD[x.f]||0, s:[x.s], t:x.t, tag:tellerTag(x.t), u:URLS.told(x.id)}))].sort((a,b) => b.d.localeCompare(a.d));
}
function cabinetItems(S, G){
  const seats = new Map(G.seats.map(s => [s.id,s])), who = S.s.map(id => { const s = seats.get(id); return {id, name:s.name, party:'', line:s.act ? s.act+' (장관 직무대행)' : s.office, photo:s.photo||'', href:window.DogamGov.seat(id).href+'/발언'}; });
  const page = kind => 'https://www.korea.kr/briefing/'+(kind ? 'pressReleaseView' : 'speechView')+'.do?newsId=';
  return S.q.map(([w,kind,d,t,id,s,f]) => item({r:CABINET, w:who[w], d, f, s:kind ? [s] : s, t, tag:kind ? '보도자료' : '연설문', u:page(kind)+encodeURIComponent(id)}));
}

const file = name => P().load(name);
const soft = p => Promise.resolve(p).catch(err => { console.error(err); return null; });
let CORE = null, FULL = null, PEOPLE = null;
function loadCore(){
  return CORE ||= Promise.all([soft(file('said/top')), soft(loadMembers()), soft(loadHQ()), soft(file('pres-rec')), soft(file('said/gov')), soft(file('gov')), soft(file('said/tags')), file('pres-news').catch(() => null)]).then(([file,members,H,R,S,G,T,N]) => {
    const top = members && file;   /* 이름을 모르면 국회의원 말도 싣지 않는다 */
    PEOPLE = new Map((members?.list||[]).map(m => [m.cd,m]));
    const rows = [R && presidentItems(R,G,N), top && memberItems(top,PEOPLE,T), S && G && cabinetItems(S,G), H?.available ? leaderItems(H) : null];
    if (rows.some(x => !x)) CORE = null;   /* 못 받은 것이 있으면 다음에 다시 받는다 */
    if (!rows.some(Boolean)) throw new Error('발언 자료 없음');
    return {rows, top, hot:T?.t||[], span:T, dates:{leader:H?.meta?.gen, president:[R?.gen,N?.gen].filter(Boolean).sort().at(-1), cabinet:G?.gen}};
  }).catch(err => { CORE = null; throw err; });
}
/* 국회의원 전체. 검색칸에 손이 가면 미리 받는다 */
function loadFull(){
  return FULL ||= Promise.all([file('said/asm'), loadCore()]).then(([asm,D]) => { FULL.rows = memberItems(asm,PEOPLE,D.span); return FULL.rows; }).catch(err => { FULL = null; throw err; });
}

/* ---- 순서 ---- */
/* 같은 사람이 이어지지 않게, 바로 앞 여덟 사람을 피해 가장 최근 말부터 n개 */
function spread(rows, n){
  const out = [], last = [], pool = []; let at = 0;
  while (out.length<n){
    while (pool.length<AHEAD && at<rows.length) pool.push(rows[at++]);
    if (!pool.length) break;
    const free = pool.findIndex(x => !last.includes(x.key||x.w.id)), x = pool.splice(Math.max(0,free),1)[0];
    out.push(x); last.push(x.key||x.w.id); if (last.length>8) last.shift();
  }
  return out;
}
function inTurn(rows, n){
  const direct = rows.map((list,r) => !list ? [] : r===PRESIDENT ? (list.some(x => x.lead) ? list.filter(x => x.lead) : list.filter(x => !x.told && !x.press)) : list);
  const queue = direct.map(list => spread(list,n)), out = [], at = [0,0,0,0];
  for (let i=0, idle=0; out.length<n && idle<TURN.length; i++){
    const r = TURN[i%TURN.length], x = queue[r][at[r]];
    if (x){ out.push(x); at[r]++; idle = 0; } else idle++;
  }
  return out;
}
/* 최신순. 같은 날은 직책을 번갈아 놓는다 */
function newest(list){
  const nth = new Map(), rank = list.map(x => { const k = x.r+x.d, n = nth.get(k)||0; nth.set(k,n+1); return {x,n}; });
  return rank.sort((a,b) => a.x.d<b.x.d ? 1 : a.x.d>b.x.d ? -1 : a.n-b.n || a.x.r-b.x.r).map(v => v.x);
}

/* ---- 그리기 ---- */
/* 화제 태그는 그 화제가 뜬 기간의 발언에서만 도드라지게 한다. 예전 발언에도 같은 말이 있을 수 있다 */
function tags(x, D, current){
  const list = H().tagsOf(x.b,x.a,D.hot,current), press = x.r===MEMBER && x.tag!==MINUTES;
  return list.length ? `<p class="sp-tags">${list.map(t => (press && !H().has(x.b,t.m) ? '<span class="sp-side">기사 제목</span>' : '')+
    `<button type="button" class="sp-tag${D.hot.includes(t) && x.d>=D.span.from ? ' hot' : ''}" data-tag="${esc(t.n)}" aria-pressed="${t===current}">${esc(H().label(t))}</button>`).join('')}</p>` : '';
}
/* 발언마다 태그가 맞는지 한 번만 본다 */
const tagged = (x, tag) => { const z = x.z ||= new Map(); if (!z.has(tag)) z.set(tag,H().fits(x.b,x.a,tag)); return z.get(tag); };
/* 지금 화제 패널. 숫자는 눌렀을 때 나오는 건수, 막대는 화제가 뜬 기간에 말한 사람 수다. 화제가 아닌 태그를 골랐으면 머리글 옆에 따로 보여 준다 */
const RISE = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M2.5 14.5 7.5 9.5l3.5 3.5 6-6.5M12.5 6.5H17V11"/></svg>';
function topicPanel(D, tag, count){
  const own = tag && !D.hot.includes(tag); if (!own && !D.hot.length) return '';
  const days = D.hot.length ? Math.round((Date.parse(D.span.to)-Date.parse(D.span.from))/864e5)+1 : 0, most = Math.max(1,...D.hot.map(t => t.w||0));
  const press = t => `type="button" data-tag="${esc(t.n)}" aria-pressed="${t===tag}"`, name = t => esc(H().label(t).slice(1));
  const tile = t => `<button class="sp-topic" ${press(t)}><span class="sp-topic-name"><i aria-hidden="true">#</i>${name(t)}</span><span class="sp-topic-n">${num(count(t))}건</span>${t.w ? `<span class="sp-topic-bar" aria-hidden="true"><i style="width:${Math.round(t.w/most*100)}%"></i></span><span class="sp-topic-w"><span class="sr">최근 ${days}일에 </span>${num(t.w)}명</span>` : ''}</button>`;
  return `<section class="sp-hot" aria-label="${days ? '지금 화제' : '해시태그'}"><header>${days ? RISE+`<h2>지금 화제</h2><p>부쩍 늘어난 말 · 막대는 최근 ${days}일에 말한 사람</p>` : '<h2>해시태그</h2>'}`
    +(own ? `<button class="ui-fchip on sp-own" ${press(tag)}>${esc(H().label(tag))} <span>${num(count(tag))}</span></button>` : '')
    +`</header>${days ? `<div class="sp-topics" role="group" aria-label="지금 화제">${D.hot.map(tile).join('')}</div>` : ''}</section>`;
}
function card(x, terms, D, current){
  const {mark, quote, day, out} = P(), w = x.w, hit = terms.length || current ? x.s.filter(s => P().matches(s,terms) && (!current || H().has(s,current.m))) : [], said = hit.length ? hit : x.s.slice(0,1);
  if (current) terms = terms.concat(current.m.flat());
  return `<article class="pr-card sp-card">${UI.speaker(w, t => mark(t,terms))}`
    +said.map(s => quote(s,terms,x.r===MEMBER && x.tag===MINUTES)).join('')+tags(x,D,current)
    +`<p class="pr-meta">${day(x.d)}${x.t ? ' · <span class="sp-t">'+mark(x.t,terms)+'</span>' : ''}</p><div class="pr-ft">${UI.tag(esc(x.tag))}${x.n>1 ? UI.tag(P().outlets(x.n)) : ''}${UI.tag(x.era||'')}${out(x.u,'원문 보기',w.name+' '+x.tag,UI.read(x.t||w.name+' 발언',x.tag+' · '+day(x.d)))}</div></article>`;
}
/* 한 줄로 밀어 고르는 분야 줄: 보던 자리를 지키고, 고른 분야가 가려졌으면 보이게 한다 */
function showField(row, slid){
  row.scrollLeft = slid;
  const on = row.querySelector('.on,[aria-pressed=true]'); if (!on) return;
  const a = on.getBoundingClientRect(), b = row.getBoundingClientRect();
  if (a.left<b.left+16 || a.right>b.right-16) row.scrollLeft += a.left-b.left-(b.width-a.width)/2;
}
const bits = (rows,i) => rows.reduce((n,x) => n+(x.f>>i&1), 0);
const tabs = role => `<nav class="rec-switch" aria-label="누구의 발언">${[['전체',-1],...ROLES.map((r,i) => [r.name,i])].map(([t,i]) =>
  `<a href="${PATH}${i<0 ? '' : '?직책='+encodeURIComponent(t)}" data-role="${i<0 ? '' : t}"${i===role ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

function sources(D){
  const {day} = P(), a = (u,t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, none = D.top?.f[FIELDS.length];
  return P().sourceBox([
    `대통령: 언론 기사 본문에서 ‘이 대통령은’으로 시작해 따옴표로 옮긴 말을 먼저 보여줘요. 매체 수는 모은 기사 안에서 같은 말을 실은 매체만 셌어요. ${a('https://www.president.go.kr/speeches','청와대 연설문')}과 ${a('https://www.korea.kr/briefing/presidentList.do','정책브리핑 청와대 브리핑')}. 브리핑 전언은 대변인이나 수석이 전한 말이고, 뉴스에 실린 것과 같은 말은 한 번만 보여줘요.`,
    '국회의원: 국정감사 회의록과 언론 기사 본문의 따옴표 안 말이에요. 국정감사 발언은 의원마다 최대 40건을 모았어요. 본인 말인지 확실하지 않은 기사 인용은 뺐고, 그 의원 화면에서 따로 볼 수 있어요.',
    `총리·장관: ${a('https://www.korea.kr/','대한민국 정책브리핑')}의 연설문과 보도자료. 지금 자리를 맡은 뒤의 말이에요. 국회 답변은 각 직위 화면에 있어요.`,
    '단체장: 언론 기사 본문의 따옴표 안 말이에요. 사람마다 최근 기사에서 최대 40건을 모았어요. 날짜는 보도일이에요.',
    '검색: 실제 말과 제목, 이름, 지역, 출처에서 찾아요. 국회의원 화면은 주제 분류까지 찾아서 같은 말로 찾아도 건수가 더 많을 수 있어요.',
    D.hot.length ? `지금 화제: ${day(D.span.from)}부터 ${day(D.span.to)}까지의 발언에서, 그 전 8주보다 3배 이상 늘고, 두 정당 이상의 의원을 포함해 6명 이상이 말했고, 매체 5곳 이상에 실린 말을 뽑았어요. 낱말로 자동으로 골라서 찬반이나 중요도를 뜻하지 않아요. 사람과 정당 이름은 빼요.` : '',
    '해시태그: 실제 말이나 그 말이 실린 기사·행사의 제목에 그 낱말이 있을 때 붙여요. 지금 화제에 든 말을 먼저 붙이고, 나머지는 정책 주제예요. 제목에만 있으면 ‘기사 제목’이라고 적거나 제목을 함께 보여줘요. 맞는 낱말이 없는 발언에는 붙지 않아요.',
    '연설문은 행사 하나를 1건으로 셌어요. 직책마다 모으는 곳과 방법이 달라서, 건수로 누가 더 많이 말했는지는 견줄 수 없어요.',
    '분야: 국회의원은 국회 기록의 주제, 장관은 맡은 부처, 단체장·대통령·총리는 말에 나온 낱말로 나눴어요. '+(none ? `나누지 못한 말(국회의원 ${num(none)}건 등)은 분야를 고르면 빠져요.` : '나누지 못한 말은 분야를 고르면 빠져요.'),
    '연설문·브리핑·보도자료에는 공공누리 1유형과 4유형이 섞여 있어요. 짧은 문장만 싣고 전문은 원문으로 이어요.',
    ['대통령',D.dates.president,'국회의원',D.top?.last,'총리·장관',D.dates.cabinet,'단체장',D.dates.leader].reduce((s,v,i,all) => i%2 && v ? s+(s ? ', ' : '')+all[i-1]+' '+day(v) : s, '')+'까지 모았어요.'
  ].filter(Boolean), [D.top?.last,...Object.values(D.dates)].filter(Boolean).sort().at(-1), '출처 · 수집 범위 · 분야 기준');
}

function mount(root, D, query){
  const {words, matches, chips, empty, moreButton, countLine, searchBox, shown, setShown, writeQuery, measure} = P();
  root.innerHTML = '<h1 class="rec-title">발언</h1><div data-part="tabs"></div>'+searchBox(query.get('q')||'','말, 이름, 지역 검색')
    +'<div data-part="hot"></div><div data-part="fields"></div><div data-part="list"></div>'+sources(D);
  const input = root.querySelector('#prQ'), part = name => root.querySelector(`[data-part="${name}"]`);
  let failed = false;
  /* 같은 이름이면 늘 같은 태그를 돌려준다. 발언마다 적어 둔 결과를 다시 쓴다 */
  let kept = null; const tagNow = () => { const n = (query.get('태그')||'').trim(); return !n ? null : kept?.n===n ? kept : kept = H().named(n,D.hot); };
  const pick = () => ({role:ROLES.findIndex(r => r.name===query.get('직책')), field:FIELDS.indexOf(query.get('분야')), tag:tagNow(), terms:words((query.get('q')||'').replace(/#([^\s#]*)/g,(_,w) => ' '+(D.hot.find(t => H().label(t)==='#'+w)?.n||w)+' '))});

  /* 다시 그려도 누른 단추에 포커스를 남긴다. 국회의원 전체를 다 받은 뒤에도 한 번 더 그린다 */
  function paint(){
    const a = document.activeElement, d = root.contains(a) ? a.dataset : {}, at = d.tag ? `.sp-hot [data-tag="${CSS.escape(d.tag)}"]` : d.field ? `[data-field="${CSS.escape(d.field)}"]` : d.role ? `[data-role="${CSS.escape(d.role)}"]` : '';
    draw(); if (at && !root.contains(document.activeElement)) focus(at);
  }
  /* 첫 화면: 같은 날이면 지금 화제인 말을 먼저 놓는다 */
  const warm = list => { if (!list || !D.hot.length) return list; const top = list.slice(0,WARM), hot = x => x.d>=D.span.from && D.hot.some(t => H().has(x.b,t.m)) ? 0 : 1; return top.map(x => [x,hot(x)]).sort((a,b) => b[0].d.localeCompare(a[0].d) || a[1]-b[1]).map(x => x[0]).concat(list.slice(WARM)); };
  function draw(){
    const {role, field, tag, terms} = pick(), n = shown('speech',PAGE), free = !terms.length && field<0 && !tag;
    part('tabs').innerHTML = tabs(role);
    /* 국회의원 전체가 필요한 조건인가 */
    const wants = D.top && !FULL?.rows && !failed && ((!free || n>LIGHT) && (role<0 || role===MEMBER) || !!terms.length || !!tag);
    if (wants) loadFull().then(() => root.isConnected && paint(), err => { console.error(err); failed = true; root.isConnected && paint(); });
    const rows = D.rows.map((list,r) => r===MEMBER && FULL?.rows || list), partial = !FULL?.rows;
    const said = rows.map(list => !list ? [] : terms.length ? list.filter(x => matches(x.h,terms)) : list);
    /* 같은 날이면 실제 말에 그 낱말이 있는 발언을 먼저 놓는다 */
    const own = x => H().has(x.b,tag.m) ? 0 : 1, found = tag ? said.map(list => list.filter(x => tagged(x,tag)).map(x => [x,own(x)]).sort((a,b) => b[0].d.localeCompare(a[0].d) || a[1]-b[1]).map(x => x[0])) : said;
    /* 다 받기 전에는 국회의원 건수를 첫 화면 자료에 적힌 값으로 센다 */
    const known = !terms.length && !tag && partial && D.top;
    const total = (r,f) => r===MEMBER && known ? (f<0 ? D.top.n : D.top.f[f]) : f<0 ? found[r].length : bits(found[r],f);
    const inRole = role<0 ? [0,1,2,3] : [role];
    const count = FIELDS.map((k,i) => [k, inRole.reduce((s,r) => s+total(r,i), 0)]);
    const inField = x => field<0 || x.f>>field&1, slidHot = part('hot').querySelector('.sp-topics')?.scrollLeft||0;
    part('hot').innerHTML = topicPanel(D, tag, t => inRole.reduce((s,r) => s+(r===MEMBER && partial && !terms.length && field<0 && 'c' in t ? t.c : said[r].filter(x => inField(x) && tagged(x,t)).length), 0));
    const topics = part('hot').querySelector('.sp-topics'); if (topics) showField(topics, slidHot);
    const slid = part('fields').querySelector('.pr-chips')?.scrollLeft||0;
    part('fields').innerHTML = '<div class="sp-fields"><b aria-hidden="true">분야</b>'+chips('field','분야',count,FIELDS[field]||'')+'</div>';
    showField(part('fields').querySelector('.pr-chips'), slid);
    const each = ROLES.map((x,r) => [x.name,total(r,field),D.rows[r]]), sum = inRole.reduce((s,r) => s+each[r][1], 0);
    if (wants){
      /* 더 보기로 늘릴 때는 보던 목록을 그대로 둔다 */
      const grow = n>PAGE && part('list').querySelector('[data-more]');
      if (grow){ grow.disabled = true; grow.textContent = '불러오는 중이에요'; }
      else part('list').innerHTML = '<p class="sp-wait" role="status">국회의원 발언까지 찾는 중이에요.</p>';
      return;
    }

    const all = free && role<0 ? inTurn(rows.map(warm),n) : newest(inRole.flatMap(r => field<0 ? found[r] : found[r].filter(x => x.f>>field&1)));
    const list = tag ? spread(all,n) : all;   /* 한 사람의 비슷한 말이 이어지지 않게 한다 */
    const lost = each.filter(x => !x[2]).map(x => x[0]).concat(failed && partial && !free ? ['국회의원 전체'] : []);
    const unsorted = field===4 && (role<0 || role===LEADER);   /* 단체장 기록에는 외교·안보 분류가 없다 */
    const line = role<0 ? `<p class="sp-each">${each.filter((x,r) => x[2] && !(unsorted && r===LEADER)).map(x => `<span>${x[0]} ${num(x[1])}</span>`).join(' · ')}</p>` : '';
    const order = tag?.w ? `<p class="sp-order">최근 ${Math.round((Date.parse(D.span.to)-Date.parse(D.span.from))/864e5)+1}일에 ${num(tag.w)}명이 말했고 ${num(tag.o)}개 매체에 실렸어요. 여러 사람의 말을 번갈아 보여줘요.</p>` : free && role<0 ? `<p class="sp-order">직책마다 최근 발언을 번갈아 보여줘요.${D.hot.length ? ' 같은 날이면 화제인 말이 먼저예요.' : ''}</p>` : unsorted ? '<p class="sp-order">단체장 발언에는 외교·안보 분류가 없어서 이 분야에서는 빠져요.</p>' : '';
    const q = query.get('q'), deep = role<0 ? '' : `<a class="ui-tbtn sp-deep" href="${ROLES[role].href}${q && role!==CABINET && role!==LEADER ? '?q='+encodeURIComponent(q) : ''}" data-deep="${role}">${ROLES[role].more}${UI.CHEV}</a>`;
    part('list').innerHTML = countLine((tag ? esc(H().label(tag))+' ' : '')+num(sum)+'건', terms.length || field>=0 || role>=0 || tag)+line+order+deep
      +(lost.length ? `<div class="sp-lost" role="alert"><p>${esc(lost.join(', '))} 발언을 불러오지 못했어요.</p><button class="ui-btn sm" type="button" data-retry>다시 시도</button></div>` : '')
      +(list.length ? '<div class="pr-cards sp-cards">'+list.slice(0,n).map(x => card(x,terms,D,tag)).join('')+'</div>'+moreButton('speech',free && role<0 && list.length<n ? 0 : sum-Math.min(n,list.length),PAGE) : empty);
    hqBindJump(root); measure(root);
  }
  function change(patch){
    for (const [k,v] of Object.entries(patch)) v ? query.set(k,v) : query.delete(k);
    writeQuery(PATH,query); setShown('speech',0); paint();
  }
  const focus = s => root.querySelector(s)?.focus({preventScroll:true});
  let typing = 0;
  root.addEventListener('input', ev => { if (ev.target===input){ clearTimeout(typing); typing = setTimeout(() => root.isConnected && change({q:input.value.trim()}), 140); } });
  root.addEventListener('focusin', ev => { if (ev.target===input && D.top) soft(loadFull()); });
  root.addEventListener('click', ev => {
    const tab = ev.target.closest('a[data-role]'), deep = ev.target.closest('a[data-deep]'), b = ev.target.closest('button');
    if (tab && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey && !ev.button){
      ev.preventDefault(); change({직책:tab.dataset.role}); focus(`[data-role="${tab.dataset.role}"]`); return;
    }
    /* 단체장 화면은 검색어를 주소로 받지 않아 화면 상태로 넘긴다 */
    if (deep && Number(deep.dataset.deep)===LEADER) Object.assign(HQS,{q:query.get('q')||'',sido:'',lvl:'',cat:'',mine:0,more:0});
    if (!b) return;
    const d = b.dataset;
    if ('fold' in d){ const open = b.getAttribute('aria-expanded')!=='true'; b.setAttribute('aria-expanded',open); b.textContent = open ? '접기' : '펼치기'; b.previousElementSibling.classList.toggle('open',open); }
    else if ('clear' in d){ clearTimeout(typing); input.value = ''; change({q:'',태그:'',분야:'',직책:''}); input.focus({preventScroll:true}); }
    else if ('retry' in d) render(root.parentNode, query.toString());
    else if (d.tag){
      const card = b.closest('.sp-card'), on = query.get('태그')===d.tag; if (card && on) return;
      change({태그:on ? '' : d.tag}); focus(`.sp-hot [data-tag="${CSS.escape(d.tag)}"]`);
      if (card) window.scrollTo({top:Math.max(0,scrollY+part('hot').getBoundingClientRect().top-(document.querySelector('header.top')?.getBoundingClientRect().bottom||0)-12),behavior:'instant'});
    }
    else if (d.field){ change({분야:query.get('분야')===d.field ? '' : d.field}); focus(`[data-field="${CSS.escape(d.field)}"]`); }
    else if (d.more){
      const before = root.querySelectorAll('.sp-card').length; setShown('speech',before+PAGE);
      const next = () => root.querySelectorAll('.sp-card')[before]?.querySelector('a')?.focus({preventScroll:true});
      paint(); b.isConnected || root.querySelector('.sp-wait') ? soft(loadFull()).then(next) : next();
    }
  });
  new ResizeObserver(() => measure(root)).observe(root);
  paint();
}

function render(app, fallback){
  const query = P().readQuery(fallback);
  /* 예전 국회의원 발언 주소의 조건(출처·주제·정당)은 국회의원 화면이 받는다 */
  if (ENGINE_KEYS.some(k => query.has(k))){ location.replace('#/국회의원발언?'+query); return; }
  document.title = '발언 · 정치인 도감';
  const root = document.createElement('section');
  root.className = 'pg pres speech'; root.dataset.pg = 'speech'; root.setAttribute('aria-label','발언');
  root.innerHTML = '<h1 class="rec-title">발언</h1>'+tabs(ROLES.findIndex(r => r.name===query.get('직책')))+'<p class="sp-wait" role="status">발언을 불러오는 중이에요.</p>';
  app.replaceChildren(root);
  loadCore().then(D => { if (root.isConnected) mount(root,D,query); }).catch(err => {
    if (!root.isConnected) return;
    console.error(err);
    root.innerHTML = '<h1 class="rec-title">발언</h1><div class="ui-empty pr-fail" role="alert"><b>발언을 불러오지 못했어요.</b><button class="ui-btn sm" type="button">다시 시도</button></div>';
    root.querySelector('button').addEventListener('click', () => render(app,fallback));
  });
}
window.DogamSpeech = {render, topicPanel, order:{spread,inTurn,newest}};
})();
