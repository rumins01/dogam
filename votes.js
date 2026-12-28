/* 본회의 표결 (2026-12-28). window.DogamVotes = {render(app), target(hash), part(key)}
   #/법안/표결 목록과 #/법안/의안/{의안 ID} 상세를 법안·정부 제출 법안 화면과 같은 부품으로 그린다. 국회 엔진은 부르지 않는다.
   목록은 local/votes/list.json, 의안 하나는 local/votes/b??.json 조각만 받는다(scripts/build_votes.mjs).
   고른 조건은 주소에, 펼친 개수는 history.state에 남긴다. 예전 주소(회기·주제·쟁점·의안)는 target()이 지금 주소로 바꾼다. */
(function(){
'use strict';
const PATH = '#/법안/표결', BILL = '#/법안/의안/', PAGE = 20, FOUND = 10, FEW = 12, MANY = 60, PARTS = 64;
/* 찬반은 색만으로 가르지 않고 늘 글자와 숫자를 함께 적는다 */
const CHOICES = [['1','찬성','yes'],['2','반대','no'],['3','기권','abs'],['0','불참','miss'],['-','기록 없음','out']];
const TIGHT = '팽팽';

const P = () => window.DogamPresident.parts, B = () => window.DogamBills.parts;
const esc = s => P().esc(s), num = n => P().num(n), dot = d => P().day(d);
const soft = p => Promise.resolve(p).catch(err => { console.error(err); return null; });
/* 조각 번호는 scripts/build_votes.mjs의 part와 같아야 한다 */
function part(key){ let h = 2166136261; for (const c of String(key)) h = Math.imul(h^c.codePointAt(0),16777619)>>>0; return String(h%PARTS).padStart(2,'0'); }

/* ---- 주소 ---- */
const safe = s => { try { return decodeURIComponent(s); } catch(e){ return s; } };   /* 깨진 주소도 화면은 뜨게 */
/* 예전 주소 → 지금 주소. 이미 지금 주소면 빈칸 */
function target(hash){
  const raw = String(hash||''), at = raw.indexOf('?'), path = at<0 ? raw : raw.slice(0,at), rest = at<0 ? '' : raw.slice(at+1);
  const seg = path.split('/').slice(2).filter(Boolean).map(safe);
  /* 뒤에 붙어 온 조건은 그대로 이어 붙인다 */
  const after = k => { const i = seg.indexOf(k); return i>=0 ? seg[i+1]||'' : ''; }, tail = rest ? '?'+rest : '';
  const put = o => { const q = new URLSearchParams(rest); for (const [k,v] of Object.entries(o)) q.set(k,v); return PATH+'?'+q; };
  const bill = after('의안'), member = after('의원');
  if (member) return '#/의원/'+seg.slice(seg.indexOf('의원')+1).map(encodeURIComponent).join('/')+tail;
  if (bill) return seg[0]==='의안' && seg.length===2 ? '' : BILL+encodeURIComponent(bill)+tail;
  if (after('회기')) return put({회기:after('회기')});
  if (after('주제')) return put({주제:after('주제')});
  if (seg[0]==='쟁점') return put({쟁점:'1',정렬:TIGHT});
  return seg.length===1 && seg[0]==='표결' ? '' : PATH+tail;
}

/* ---- 자료 ---- */
const file = name => P().load('votes/'+name);
let LIST = null, FOUNDP = null;
function loadList(){
  return LIST ||= file('list').then(j => {
    const rows = j.b.map(([id,no,t,d,c,k,r,s,y,n,a,mem,g,x]) => ({id, no, t, d, c:j.c[c], k:j.k[k], r:j.r[r], s:j.s[s][0], y, n, a, tot:y+n+a, mem, g, x, hot:n>=10, h:(t+' '+j.c[c]+' '+no).toLowerCase()}));
    return {...j, rows};
  }).catch(err => { LIST = null; throw err; });
}
/* 의원별 최근 발의. 찾거나 주제를 고를 때만 받는다 */
function loadFound(){
  return FOUNDP ||= Promise.all([file('props'), loadMembers()]).then(([j,M]) => {
    const by = new Map(M.list.map(m => [m.cd,m])), who = j.m.map(cd => { const m = by.get(cd); return {cd, nm:m?.name||'이름 미확인', ph:m?.ph||'', party:m?.party||''}; });
    const rows = j.b.map(([no,t,d,c,r,m,g]) => ({id:no, no, t, d, c:j.c[c], r:j.r[r], m:who[m].cd, p:who[m].nm+'의원', g, h:(t+' '+j.c[c]+' '+no+' '+who[m].nm).toLowerCase()}));
    return {rows, per:j.per, people:Object.fromEntries(who.map(w => [w.cd,w])), lead:j.t.map(l => l.map(([m,n,q]) => ({...who[m],n,q})))};
  }).catch(err => { FOUNDP = null; throw err; });
}
/* 의안 조각은 매일 바뀔 수 있어 늘 새것인지 묻고 받는다 */
const PIECE = new Map();
function loadPiece(kind, key){
  const name = kind+part(key);
  if (!PIECE.has(name)) PIECE.set(name, fetch('local/votes/'+name+'.json',{cache:'no-cache'}).then(r => { if (r.status===404) return {b:{}}; if (!r.ok) throw new Error(name+' '+r.status); return r.json(); }).catch(err => { PIECE.delete(name); throw err; }));
  return PIECE.get(name);
}

/* ---- 작은 부품 ---- */
const choose = (id, key, label, first, options) => `<select class="pr-select" id="${id}" data-q="${key}" aria-label="${label}"><option value="">${first}</option>${options}</select>`;
const option = (value, text, current) => `<option value="${esc(value)}"${value===current ? ' selected' : ''}>${esc(text)}</option>`;
const press = (attr, value, text, n, on) => `<button class="ui-fchip${on ? ' on' : ''}" type="button" data-${attr}="${esc(value)}" aria-pressed="${on}">${esc(text)} <span>${num(n)}</span></button>`;
const swatch = tone => `<i data-tone="${tone}" aria-hidden="true"></i>`;
const near = b => Math.min(b.y,b.n)/(b.tot||1);
const link = (href, label, name) => P().out(href,label,name);
const all = () => '<p class="rec-all"><a href="'+PATH+'">본회의 표결 모두 보기'+UI.CHEV+'</a></p>';

/* ---- 1. 목록 ---- */
function basis(D){
  return `<div class="bl-src">${UI.acc('자료와 기준','모은 범위와 찬반이 갈린 표결의 기준','<ul>'+[
    `22대 국회 본회의에서 의원마다 찬반이 기록된 표결 ${num(D.n)}건이에요. ${dot(D.gen)}에 모았어요.`,
    `찬반이 갈린 표결은 반대가 10표 이상 나온 표결이에요. ${num(D.con)}건이에요.`,
    '반대한 정당은 지금 그 정당인 의원 가운데 반대표를 던진 사람이 있는 표결을 모아요. 당론과는 달라요.',
    '주제는 법안 이름과 내용의 낱말로 자동으로 나눠서, 맞지 않거나 빠진 법안이 있을 수 있어요.',
    '재석은 표결에 참여한 의원 수, 재적은 그날 의원 수예요.',
    '출처: <a href="https://open.assembly.go.kr/" target="_blank" rel="noopener">열린국회정보</a>'].map(x => '<li>'+x+'</li>').join('')+'</ul>')}</div>`;
}
function leaders(list){
  return UI.acc('이 주제를 많이 다룬 의원 '+list.length+'명','대표발의와 국정감사·언론 발언 기준', '<ul class="vt-people">'+list.map(m => `<li><a href="#/의원/${encodeURIComponent(m.cd)}"><b>${esc(m.nm)}</b><small>${esc(m.party)}</small><span>발의 ${num(m.n)} · 발언 ${num(m.q)}</span></a></li>`).join('')
    +'</ul><p class="bl-fine">대표발의 1건을 발언 2건과 같게 세어 줄을 세웠어요. 모아 둔 최근 자료만 센 값이라 전체 활동 순위는 아니에요.</p>');
}

function mountList(root, D, query){
  const {words, matches, mark, chips, empty, moreButton, countLine, searchBox, shown, setShown, writeQuery} = P(), {voteRow, billRow, stageOf} = B();
  root.innerHTML = '<h1 class="rec-title">본회의 표결</h1>'+UI.recordSwitch('bills')+searchBox(query.get('q')||'','법안 이름, 위원회 검색')
    +'<div data-part="filters"></div><div data-part="list" data-log="bl_votes"></div><div data-part="found" data-log="bl_feed"></div>'+basis(D);
  const input = root.querySelector('#prQ'), box = name => root.querySelector(`[data-part="${name}"]`), focus = s => root.querySelector(s)?.focus({preventScroll:true});
  let F = null, state = '';   /* 발의 자료: '' 아직, wait 받는 중, off 실패 */

  const pick = () => {
    const topic = D.t.indexOf(query.get('주제')), session = D.s.find(s => s[0]===query.get('회기')), party = D.p.indexOf(query.get('정당'));
    return {terms:words(query.get('q')||''), topic, session, party, kind:D.k.includes(query.get('종류')) ? query.get('종류') : '', hot:query.get('쟁점')==='1', tight:query.get('정렬')===TIGHT};
  };
  const tests = c => ({terms:b => matches(b.h,c.terms), topic:b => c.topic<0 || b.g.includes(c.topic), session:b => !c.session || b.s===c.session[0], party:b => c.party<0 || b.x>>c.party&1, kind:b => !c.kind || b.k===c.kind, hot:b => !c.hot || b.hot});
  /* 고르는 칸의 숫자는 그 칸만 뺀 나머지 조건으로 센다 */
  const others = (t, skip) => D.rows.filter(b => Object.entries(t).every(([k,f]) => k===skip || f(b)));

  function filters(c, t){
    const kinds = others(t,'kind'), bySession = others(t,'session'), byTopic = others(t,'topic'), byParty = others(t,'party');
    const n = (rows,f) => rows.reduce((s,b) => s+(f(b) ? 1 : 0),0), keep = (list, current) => list.filter(x => x[1] || x[0]===current);
    const kindList = keep(D.k.map(k => [k,n(kinds,b => b.k===k)]),c.kind).sort((a,b) => b[1]-a[1]);
    const split = n(others(t,'hot'),b => b.hot);
    const chipRow = `<div class="ui-fchips pr-chips" role="group" aria-label="표결 고르기">${split||c.hot ? press('hot','1','찬반이 갈린 표결',split,c.hot) : ''}${kindList.map(([k,v]) => press('kind',k,k,v,k===c.kind)).join('')}</div>`;
    const sessions = [...D.s].reverse().map(s => [s[0],n(bySession,b => b.s===s[0]),s[1]]).filter(s => s[1] || s[0]===c.session?.[0]);
    const topics = D.g.map(([g,list]) => [g,keep(list.map(i => [D.t[i],n(byTopic,b => b.g.includes(i))]),D.t[c.topic])]).filter(g => g[1].length);
    const parties = keep(D.p.map((p,i) => [p,n(byParty,b => b.x>>i&1)]),D.p[c.party]);
    return chipRow+'<div class="vt-picks">'
      +choose('vtSession','회기','회기','모든 회기',sessions.map(([s,v,type]) => option(s,`${s} ${type} ${num(v)}`,c.session?.[0])).join(''))
      +choose('vtTopic','주제','주제','모든 주제',topics.map(([g,list]) => `<optgroup label="${esc(g)}">${list.map(([k,v]) => option(k,k+' '+num(v),D.t[c.topic])).join('')}</optgroup>`).join(''))
      +choose('vtParty','정당','반대표를 던진 의원이 있는 정당','반대한 정당',parties.map(([p,v]) => option(p,p+' '+num(v),D.p[c.party])).join(''))
      +choose('vtSort','정렬','순서','최신순',option(TIGHT,'찬반이 팽팽한 순',c.tight ? TIGHT : ''))+'</div>';
  }
  function notes(c){
    const s = c.session, out = [];
    if (s) out.push(`${esc(s[0])} ${esc(s[1])}는 ${dot(s[2])}부터 ${dot(s[3])}까지 ${num(s[4])}일이에요. 표결 ${num(s[5])}건 가운데 찬반이 갈린 표결은 ${num(s[6])}건이에요.`);
    if (c.hot) out.push(`반대가 10표 이상 나온 표결이에요. 전체 ${num(D.n)}건 가운데 ${num(D.con)}건(${B().pct(D.con,D.n)})이에요.`);
    if (c.party>=0) out.push(`지금 ${esc(D.p[c.party])} 의원 가운데 반대표를 던진 사람이 있는 표결이에요.`);
    return out.map(x => `<p class="bl-note">${x}</p>`).join('');
  }
  /* 표결 기록이 없는 법안도 이름으로 찾거나 주제로 모을 때는 함께 보여 준다 */
  const wants = c => (c.terms.length>0 || c.topic>=0) && !c.session && !c.hot && c.party<0 && (!c.kind || c.kind==='법률안');
  function found(c, votes){
    if (!wants(c)) return '';
    const head = '<section class="bl-sec"><h2 class="ui-h2">표결 기록이 없는 법안';
    if (!F){
      if (!state){ state = 'wait'; loadFound().then(j => { F = j; }, err => { console.error(err); state = 'off'; }).then(() => root.isConnected && paintFound()); }
      return state==='off' ? head+'</h2><div class="sp-lost" role="alert"><p>의원이 낸 법안을 불러오지 못했어요.</p><button class="ui-btn sm" type="button" data-again>다시 시도</button></div></section>'
        : head+'</h2><p class="sp-wait" role="status">의원이 낸 법안에서도 찾는 중이에요.</p></section>';
    }
    const list = F.rows.filter(b => matches(b.h,c.terms) && (c.topic<0 || b.g.includes(c.topic))), n = shown('found',FOUND), lead = c.topic>=0 && !c.terms.length ? F.lead[c.topic] : [];
    if (!list.length) return votes ? '' : lead.length ? leaders(lead) : '';
    return (lead.length ? '<div class="pr-accs vt-lead">'+leaders(lead)+'</div>' : '')+head+` ${num(list.length)}건</h2><p class="bl-note">아직 심사 중이거나, 대안에 담기거나 철회돼서 의원별 찬반이 없는 법안이에요. 의원마다 최근에 낸 ${num(F.per)}건까지만 모았어요.</p>`
      +`<ul class="bl-list">${list.slice(0,n).map(b => billRow(b,F.people,'found','')).join('')}</ul>${moreButton('found',list.length-n,FOUND)}</section>`;
  }
  let now = null, count = 0;
  function paintFound(){ box('found').innerHTML = found(now,count); if (!count && !box('found').firstElementChild) box('list').lastElementChild.outerHTML = empty; }
  function paint(){
    const c = now = pick(), t = tests(c), rows = others(t,''), n = shown('votes',PAGE), slid = box('filters').firstElementChild?.scrollLeft||0;
    if (c.tight) rows.sort((a,b) => near(b)-near(a) || b.n-a.n);
    count = rows.length;
    box('filters').innerHTML = filters(c,t); box('filters').firstElementChild.scrollLeft = slid;
    const on = c.terms.length || c.topic>=0 || c.session || c.party>=0 || c.kind || c.hot || c.tight, later = !count && wants(c) && (!F || F.rows.some(b => matches(b.h,c.terms) && (c.topic<0 || b.g.includes(c.topic))));
    box('list').innerHTML = countLine('표결 '+num(count)+'건',on)+notes(c)
      +(count ? `<ul class="bl-votes">${rows.slice(0,n).map(b => voteRow(b,{show:x => mark(x,c.terms), more:true})).join('')}</ul>${moreButton('votes',count-n,PAGE)}` : later ? '<p class="bl-note">본회의 표결 기록에는 없어요.</p>' : empty);
    box('found').innerHTML = found(c,count);
  }
  function change(patch){
    for (const [k,v] of Object.entries(patch)) v ? query.set(k,v) : query.delete(k);
    writeQuery(PATH,query); setShown('votes',0); setShown('found',0); paint();
  }
  let typing = 0;
  root.addEventListener('input', ev => { if (ev.target===input){ clearTimeout(typing); typing = setTimeout(() => root.isConnected && change({q:input.value.trim()}),140); } });
  root.addEventListener('focusin', ev => { if (ev.target===input) soft(loadFound()); });
  root.addEventListener('change', ev => { const key = ev.target.dataset.q; if (key){ change({[key]:ev.target.value}); focus('#'+ev.target.id); } });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.hot){ change({쟁점:query.get('쟁점')==='1' ? '' : '1'}); focus('[data-hot]'); }
    else if (d.kind){ change({종류:query.get('종류')===d.kind ? '' : d.kind}); focus(`[data-kind="${CSS.escape(d.kind)}"]`); }
    else if ('clear' in d){ clearTimeout(typing); input.value = ''; change({q:'',회기:'',주제:'',정당:'',종류:'',쟁점:'',정렬:''}); input.focus({preventScroll:true}); }
    else if ('again' in d){ state = ''; paintFound(); }
    else if (d.more){
      const part = d.more==='votes' ? 'list' : 'found', at = part==='list' ? '.bl-votes a' : '.bl-list>.bl-row>button', before = box(part).querySelectorAll(at).length;
      setShown(d.more,before+(part==='list' ? PAGE : FOUND)); part==='list' ? paint() : paintFound(); box(part).querySelectorAll(at)[before]?.focus({preventScroll:true});
    }
    else if (d.bill) toggle(b,d.bill.slice(6));
  });
  /* 법안 화면의 줄과 같이 누르면 심사 단계가 열린다. 한 번에 하나만 연다 */
  function toggle(b, no){
    const open = b.getAttribute('aria-expanded')!=='true', panel = b.nextElementSibling;
    box('found').querySelectorAll('[data-bill][aria-expanded="true"]').forEach(x => { x.setAttribute('aria-expanded','false'); x.nextElementSibling.hidden = true; });
    b.setAttribute('aria-expanded',open); panel.hidden = !open;
    if (!open || panel.dataset.done) return;
    panel.innerHTML = '<p class="bl-fine" role="status">심사 단계를 불러오는 중이에요.</p>';
    loadPiece('p',no).then(j => {
      const x = j.b[no], row = F.rows.find(r => r.no===no); if (!x) throw new Error('발의 법안 없음 '+no);
      panel.dataset.done = '1'; panel.innerHTML = (x.e?.length ? lines(x.e)+'<p class="bl-fine vt-auto">제안이유를 자동으로 줄인 글이에요.</p>' : '')+stageOf({...row,id:x.id,st:x.st});
    }).catch(err => { console.error(err); panel.innerHTML = '<p class="bl-fine" role="alert">심사 단계를 불러오지 못했어요. 접었다가 다시 열어 주세요.</p>'; });
  }
  paint();
}

/* ---- 2. 의안 하나 ---- */
const lines = list => `<ul class="vt-lines">${list.map(x => '<li>'+esc(x)+'</li>').join('')}</ul>`;
const lawName = t => t.replace(/\s*\((?:[^()]|\([^()]*\))*\)\s*$/,'').replace(/\s*\((?:대안|위원회안|수정안)\)\s*$/,'');
function result(x){
  const [y,n,a,mem] = x.v, tot = y+n+a, {strip, pct} = B();
  const cell = (tone,label,v,rate) => `<div><dt>${tone ? swatch(tone) : ''}${label}</dt><dd>${num(v)}<span>명${rate ? ' ('+rate+')' : ''}</span></dd></div>`;
  return `<section class="vt-sum" data-log="bl_votes"><p class="vt-res"><b>${esc(x.r)}</b><span>재석 ${num(tot)}명 / 재적 ${num(mem)}명</span>${n>=10 ? UI.tag('찬반이 갈린 표결') : ''}</p>`
    +strip('bl-total',`재석 ${tot}명 가운데 찬성 ${y}명, 반대 ${n}명, 기권 ${a}명`,[['yes',y],['no',n],['abs',a]])
    +`<dl class="bl-leg">${cell('yes','찬성',y,pct(y,tot))}${cell('no','반대',n,pct(n,tot))}${cell('abs','기권',a,pct(a,tot))}${cell('','불참',mem-tot,'')}</dl><p class="bl-fine">비율은 재석 의원 기준이에요.</p></section>`;
}
function about(x, id){
  const topics = x.g.map(t => `<a class="ui-fchip" href="${PATH}?${new URLSearchParams({주제:t})}">${esc(t)}</a>`).join('');
  return `<section class="bl-sec"><h2 class="ui-h2">어떤 의안인가요?</h2>${lines(x.e)}<p class="bl-fine">${x.w ? '제안이유를 자동으로 줄인 글이에요. 정확한 내용은 국회 원문에서 확인해 주세요.' : '제안이유가 모은 자료에 없어서 의안 이름과 위원회로 정리했어요.'}</p>`
    +(topics ? `<div class="ui-fchips pr-chips" role="group" aria-label="같은 주제의 표결">${topics}</div>` : '')+`<div class="pr-ft">${link(P().URLS.bill(id),'국회 원문',lawName(x.t))}</div></section>`;
}
/* 심사 단계. 위원장이 낸 대안은 앞 단계 날짜를 모으지 않아 처리 결과만 적는다 */
function steps(x, id){
  let body = '';
  if (x.h) body = window.billStageHtml({id, t:x.t, d:x.h[0], c:x.hc ?? x.c, r:x.r, st:x.h.slice(1)},{vote:null});
  else if (/\(대안\)\s*\([^)]*위원장\)$/.test(x.t)) body = `<div class="bst"><ol class="bst-l" aria-label="심사 단계"><li class="bst-i" data-state="done"><b class="bst-t">처리 결과</b><span class="bst-b">${esc(x.r)} · <time datetime="${x.d}">${x.d}</time></span></li></ol><p class="bst-n">위원회가 여러 법안을 합쳐 낸 대안이에요. 앞 단계 날짜는 모으지 않아요.</p></div>`;
  return body && `<section class="bl-sec"><h2 class="ui-h2">어떤 단계를 거쳤나요?</h2>${body}</section>`;
}
function mountBill(root, id, x, order, members, query){
  const {words, matches, mark, searchBox, countLine, moreButton, shown, setShown, writeQuery} = P(), {strip} = B(), path = BILL+encodeURIComponent(id);
  const by = new Map(members.map(m => [m.cd,m])), people = order.map((cd,i) => { const m = by.get(cd); return {cd, name:m?.name||'이름 미확인', party:m?.party||'정당 미확인', dist:m?.dist||'지역구 미확인', v:x.q[i]}; }).sort((a,b) => a.name.localeCompare(b.name,'ko') || a.cd.localeCompare(b.cd));
  const tally = rows => rows.reduce((o,p) => { o[p.v]++; return o; },{'1':0,'2':0,'3':0,'0':0,'-':0});
  const parties = [...people.reduce((m,p) => m.set(p.party,[...(m.get(p.party)||[]),p]),new Map())].map(([name,rows]) => ({name, n:tally(rows), size:rows.filter(p => p.v!=='-').length, all:rows.length})).sort((a,b) => b.all-a.all || a.name.localeCompare(b.name,'ko'));
  const sum = tally(people), gone = x.v[0]+x.v[1]+x.v[2]-sum[1]-sum[2]-sum[3], off = !gone && [1,2,3].some(k => x.v[k-1]!==sum[k]);
  const words1 = CHOICES.slice(0,4), said = n => words1.map(([k,t,tone]) => `<span>${swatch(tone)}${t} ${num(n[k])}</span>`).join('<span aria-hidden="true"> · </span>');
  root.innerHTML = all()+`<h1 class="vt-name">${esc(x.t)}</h1><p class="pr-meta">${dot(x.d)} · ${esc(x.c||'위원회 없음')} · <a href="${PATH}?${new URLSearchParams({회기:x.s})}">${esc(x.s)} ${esc(x.st)}</a></p><div class="vt-grid"><div>`
    +result(x)+about(x,id)+steps(x,id)+'</div><div>'
    +`<section class="bl-sec vt-side"><h2 class="ui-h2">정당마다 어떻게 표결했나요?</h2><p class="bl-note">지금 소속 정당으로 나눴어요. 정당을 누르면 아래에 그 의원만 보여요.</p><ul class="vt-parties">${parties.filter(p => p.size).map(p =>
      `<li><button type="button" data-party="${esc(p.name)}" aria-pressed="false"><span class="vt-p"><b>${esc(p.name)}</b> ${num(p.size)}명</span>${strip('bl-vote',p.name+' '+words1.map(([k,t]) => t+' '+p.n[k]+'명').join(', '),words1.map(([k,,tone]) => [tone,p.n[k]]))}<span class="bl-tally">${said(p.n)}</span></button></li>`).join('')}</ul></section></div></div>`
    +`<section class="bl-sec vt-who"><h2 class="ui-h2">의원은 어떻게 표결했나요?</h2><p class="bl-note">지금 의원 ${num(people.length)}명의 기록이에요.${gone>0 ? ` 표결한 뒤 의원을 그만둔 ${num(gone)}명의 표는 위 공식 집계에만 있어요.` : off ? ' 국회가 공개한 공식 집계와 의원별 기록이 조금 달라요.' : ''}${sum['-'] ? ' 기록 없음은 이 표결 뒤에 의원이 된 사람이에요.' : ''}</p>`
    +searchBox(query.get('이름')||'','의원 이름, 지역구 검색')+'<div data-part="choice"></div><div data-part="people"></div>'
    +'<div class="pr-ft"><button class="ui-tbtn" type="button" data-copy>명단 복사</button><button class="ui-tbtn" type="button" data-csv>표로 저장(CSV)</button></div></section>';
  const input = root.querySelector('#prQ'), box = name => root.querySelector(`[data-part="${name}"]`), focus = s => root.querySelector(s)?.focus({preventScroll:true});
  const pick = () => ({terms:words(query.get('이름')||''), party:parties.some(p => p.name===query.get('정당')) ? query.get('정당') : '', choice:CHOICES.find(c => c[1]===query.get('선택'))||null});
  const listed = c => people.filter(p => (!c.party || p.party===c.party) && matches(p.name+' '+p.dist,c.terms));
  function paint(){
    const c = pick(), rows = listed(c), n = tally(rows), on = !!(c.terms.length || c.party || c.choice), slid = box('choice').firstElementChild?.scrollLeft||0;
    root.querySelectorAll('[data-party]').forEach(b => b.setAttribute('aria-pressed',b.dataset.party===c.party));
    box('choice').innerHTML = `<div class="ui-fchips pr-chips" role="group" aria-label="표결 선택">${CHOICES.filter(([k]) => sum[k]).map(([k,t]) => press('choice',t,t,n[k],c.choice?.[0]===k)).join('')}</div>`
      +'<div class="vt-picks one">'+choose('vtOf','정당','정당','모든 정당',parties.map(p => option(p.name,p.name+' '+num(p.all),c.party)).join(''))+'</div>';
    box('choice').firstElementChild.scrollLeft = slid;
    const seen = c.choice ? rows.filter(p => p.v===c.choice[0]) : rows;
    box('people').innerHTML = countLine('의원 '+num(seen.length)+'명',on)+(seen.length ? CHOICES.map(([k,t,tone]) => {
      const list = seen.filter(p => p.v===k), key = 'who'+k, size = shown(key,on ? MANY : FEW); if (!list.length) return '';
      return `<h3 class="pr-h3 vt-h3">${swatch(tone)}${t} ${num(list.length)}명</h3><ul class="vt-people" data-choice-list="${k}">${list.slice(0,size).map(p => `<li><a href="#/의원/${encodeURIComponent(p.cd)}" aria-label="${esc(p.name+', '+p.party+', '+t)}"><b>${mark(p.name,c.terms)}</b><small>${esc(p.party)}</small></a></li>`).join('')}</ul>`+moreButton(key,list.length-size,MANY).replace('건 더 보기','명 더 보기');
    }).join('') : '<div class="ui-empty"><b>조건에 맞는 의원이 없어요.</b><button class="ui-btn sm" type="button" data-clear>조건 지우기</button></div>');
  }
  function change(patch){
    for (const [k,v] of Object.entries(patch)) v ? query.set(k,v) : query.delete(k);
    writeQuery(path,query); CHOICES.forEach(([k]) => setShown('who'+k,0)); paint();
  }
  let typing = 0;
  root.addEventListener('input', ev => { if (ev.target===input){ clearTimeout(typing); typing = setTimeout(() => root.isConnected && change({이름:input.value.trim()}),140); } });
  root.addEventListener('change', ev => { if (ev.target.id==='vtOf'){ change({정당:ev.target.value}); focus('#vtOf'); } });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.party){
      const on = query.get('정당')!==d.party; change({정당:on ? d.party : '',선택:''});
      if (on) window.scrollTo({top:Math.max(0,scrollY+root.querySelector('.vt-who').getBoundingClientRect().top-(document.querySelector('header.top')?.getBoundingClientRect().bottom||0)-12),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
    }
    else if (d.choice){ change({선택:query.get('선택')===d.choice ? '' : d.choice}); focus(`[data-choice="${CSS.escape(d.choice)}"]`); }
    else if ('clear' in d){ clearTimeout(typing); input.value = ''; change({이름:'',정당:'',선택:''}); input.focus({preventScroll:true}); }
    else if (d.more){
      const at = `[data-choice-list="${d.more.slice(3)}"] a`, before = root.querySelectorAll(at).length;
      setShown(d.more,before+MANY); paint(); root.querySelectorAll(at)[before]?.focus({preventScroll:true});
    }
    else if ('copy' in d) copy(b);
    else if ('csv' in d) save();
  });
  async function copy(b){
    const text = [x.t,'',...CHOICES.slice(0,3).flatMap(([k,t]) => { const l = people.filter(p => p.v===k); return [t+' '+l.length+'명',l.map(p => p.name+'('+p.party+')').join(', '),'']; })].join('\n').trim();
    try { await navigator.clipboard.writeText(text); b.textContent = '복사했어요'; } catch(e){ b.textContent = '복사하지 못했어요'; }
    setTimeout(() => { b.textContent = '명단 복사'; },1800);
  }
  function save(){
    const q = s => '"'+String(s).replace(/"/g,'""')+'"', name = Object.fromEntries(CHOICES.map(c => [c[0],c[1]]));
    const csv = '\ufeff'+[['의안명','의원','정당','지역구','표결'],...people.map(p => [x.t,p.name,p.party,p.dist,name[p.v]])].map(r => r.map(q).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download = '표결_'+lawName(x.t).slice(0,30)+'.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href),1000);
  }
  paint();
}

/* ---- 틀 ---- */
function render(app){
  const to = target(location.hash);
  if (to){ location.replace(to); return; }
  const raw = location.hash.split('?')[0].split('/')[3], id = raw ? safe(raw) : '', query = P().readQuery('');
  document.title = '본회의 표결 · 정치인 도감';
  const root = document.createElement('section');
  root.className = 'pg pres bills votes'; root.dataset.pg = 'votes'; root.setAttribute('aria-label',id ? '의안 표결 결과' : '본회의 표결');
  root.innerHTML = (id ? all() : '<h1 class="rec-title">본회의 표결</h1>'+UI.recordSwitch('bills'))+'<p class="bl-wait" role="status">본회의 표결을 불러오는 중이에요.</p>';
  app.replaceChildren(root);
  const job = id ? Promise.all([loadPiece('b',id),loadMembers()]).then(([j,M]) => () => {
    const x = j.b[id];
    if (!x){ root.innerHTML = all()+'<h1 class="rec-title">본회의 표결</h1>'+UI.empty('이 의안의 표결 기록이 없어요','본회의에서 표결하지 않았거나 아직 모으지 않은 의안이에요.',/^[\w-]+$/.test(id) ? link(P().URLS.bill(id),'국회 원문','의안') : ''); return; }
    document.title = lawName(x.t)+' 표결 · 정치인 도감';
    mountBill(root,id,x,j.m,M.list,query);
  }) : loadList().then(D => () => mountList(root,D,query));
  job.then(draw => { if (root.isConnected) draw(); }).catch(err => {
    if (!root.isConnected) return;
    console.error(err);
    root.innerHTML = '<h1 class="rec-title">본회의 표결</h1><div class="ui-empty pr-fail" role="alert"><b>본회의 표결을 불러오지 못했어요.</b><button class="ui-btn sm" type="button">다시 시도</button></div>';
    root.querySelector('button').addEventListener('click',() => render(app));
  });
}
window.DogamVotes = {render, target, part};
})();
