/* 위원회 화면 (2026-12-29). window.DogamCommittee = {render(app, name, query), member(host, context), seat(host, g), seatCard(host, g), href, links, split}
   소속은 조립 때 공식 명단으로 맞춘 local/members.json, 직책과 소위원회는 고정 자료(committees.json), 장관 답변 수는 조립 때 센 local/committee-gov.json을 쓴다. */
(function(){
'use strict';
const BASE = '#/위원회', ROSTER_V = '20261229';   // committees.json을 다시 만들면 올린다
const href = name => BASE+'/'+encodeURIComponent(name);
const split = m => String(m?.cmt||'').split(/,\s*/).filter(Boolean);
const flat = s => s.replace(/\s+/g,'');
const P = () => window.DogamPresident.parts;
const esc = s => UI.e(s), num = n => Number(n).toLocaleString('ko-KR'), dot = d => String(d||'').replaceAll('-','.');
/* 긴 이름은 뜻이 끊기는 곳에서만 줄을 바꾼다 */
const BREAKS = ['농림축산식품','산업통상자원','과학기술정보','기후에너지','행정','성평등','재정경제','중소벤처기업','해양수산','방송통신','환경노동','예산결산','문화체육'];
const wrap = name => BREAKS.reduce((s,w) => s.replace(w,w+'<wbr>'),esc(name)).replace(/(?:특별)?위원회$/,'<wbr>$&');
const josa = (w,a,b) => w+((w.charCodeAt(w.length-1)-0xAC00)%28 ? a : b);
/* 국정조사 특위의 정식 이름은 60자를 넘는다. 그림에서는 줄여 적고 화면 제목에는 정식 이름을 쓴다 */
const short = name => /순직 해병/.test(name) ? '순직 해병 국정조사특별위원회' : /초광역권전략산업특구/.test(name) ? '초광역권 특구 특별위원회' : name;

let cache;
function load(){
  if (cache) return cache;
  const get = async url => { const r = await fetch(url); if (!r.ok) throw new Error(url+' 응답 '+r.status); return r.json(); };
  const pending = Promise.all([get('committees.json?v='+ROSTER_V),get('local/committee-gov.json?v='+LOCAL_V),P().load('gov'),loadMembers()]).then(([C,A,G,M]) => {
    const people = new Map(M.list.map(m => [m.cd,m])), seats = new Map(G.seats.map(s => [s.id,s])), of = new Map(C.list.map(c => [c.n,c])), rosters = new Map();
    for (const m of M.list) for (const n of split(m)) rosters.set(n,[...(rosters.get(n)||[]),m]);
    /* 명단에만 있는 이름은 특별위원회다. 직책 자료가 없으므로 위원만 보여 준다 */
    for (const n of rosters.keys()) if (!of.has(n)) of.set(n,{n,k:'special',seats:[],orgs:[],duties:[],chair:'',sec:[],subs:[]});
    return {at:C.at, law:C.law, to:A.to, by:A.seats, people, seats, of, rosters, gen:M.meta?.gen||''};
  });
  cache = pending;
  pending.catch(() => { if (cache===pending) cache = null; });
  return pending;
}
/* 직책은 지금 명단에 있는 사람에게만 붙인다 */
function roster(D, c){
  const list = D.rosters.get(c.n)||[], here = new Set(list.map(m => m.cd));
  return {list, here, chair:here.has(c.chair) ? D.people.get(c.chair) : null, sec:c.sec.filter(cd => here.has(cd)).map(cd => D.people.get(cd)),
    subs:c.subs.map(s => ({...s, m:s.m.filter(cd => here.has(cd)), head:here.has(s.head) ? s.head : ''}))};
}
const roleOf = (c, cd) => c.chair===cd ? '위원장' : c.sec.includes(cd) ? '간사' : '위원';
/* 장관이 바뀌면 앞사람의 답변 수를 새 사람에게 붙이지 않는다 */
const answers = (D, id) => { const a = D.by[id], s = D.seats.get(id); return a && s && a.name===s.name && a.since===s.since ? a.c : []; };
const answered = (D, id, name) => answers(D,id).find(x => flat(x[0])===flat(name));
const official = s => s.act ? s.office+' 직무대행' : s.office;
/* 가장 굵은 선이 되는 최소 건수. 한두 건뿐인데 굵게 보이지 않게 한다 */
const FULL = 30;
const byAnswers = (a,b) => b.n-a.n;

/* '위원장 이만희' 같은 토막은 한 덩어리로 둔다. 좁은 관계도에서는 토막마다 한 줄이 된다 */
const small = s => s.split(' · ').map(x => '<span class="cm-p">'+['과학기술','농림축산','기후에너지','중소벤처','문화체육'].reduce((v,w) => v.replace(w,w+'<wbr>'),esc(x))+'</span>').join('<i> · </i>');
/* ---- 그림: 칸 하나 ---- */
function node({url, src, photo, t, s, cls='', attrs=''}){
  const pic = photo ? (src ? UI.ph(src,t) : `<span class="ui-ph cm-ini" aria-hidden="true">${esc(t.slice(0,1))}</span>`) : '', tag = url ? 'a' : 'span';
  return `<${tag} class="cm-node ${cls}"${url ? ` href="${esc(url)}"` : ''}${attrs}>${pic}<span class="cm-tx"><b>${photo ? esc(t) : wrap(t)}</b>${s ? `<small>${small(s)}</small>` : ''}</span></${tag}>`;
}
const memberNode = (m, s, cls) => node({url:'#/의원/'+encodeURIComponent(m.cd), src:m.ph && 'local/'+m.ph, photo:true, t:m.name, s, cls});
const seatNode = (s, line, cls='') => node({url:'#/정부/'+encodeURIComponent(s.slug)+'/상임위', src:s.photo, photo:true, t:s.name, s:[official(s),line].filter(Boolean).join(' · '), cls});
const committeeNode = (name, line, cls='') => node({url:href(name), t:short(name), s:line, cls});

/* ---- 관계도: 가운데에서 양쪽으로 뻗는다. 좁은 자리에서는 위에서 아래로 뻗는 가지가 된다 ----
   branches: [{html, w(선 굵기 0에서 1), soft(점선), side('r'나 'l'. 없으면 양쪽을 고르게 나눈다), leaves:[{html, w, soft}]}] */
function mindmap({label, root, branches}){
  const weight = b => Math.max(1,b.leaves.length), total = branches.reduce((n,b) => n+weight(b),0);
  let sum = 0, cut = branches.length;
  if (branches.length>1) { cut = 0; while (cut<branches.length-1 && sum+weight(branches[cut])/2<total/2) sum += weight(branches[cut++]); }
  const given = branches.some(b => b.side), sides = {r:given ? branches.filter(b => b.side!=='l') : branches.slice(0,cut), l:given ? branches.filter(b => b.side==='l') : branches.slice(cut)};
  const line = x => ` data-w="${(x.w||0).toFixed(2)}"${x.soft ? ' data-soft' : ''}`;
  const side = (list, at) => list.length ? `<ul class="mm-side" data-side="${at}">${list.map(b => `<li class="mm-branch"${line(b)}>${b.html}${b.leaves.length ? `<ul class="mm-leaves">${b.leaves.map(l => `<li${line(l)}>${l.html}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>` : '';
  return `<div class="cm-map" role="group" aria-label="${esc(label)}"><svg class="cm-lines" aria-hidden="true"></svg><div class="mm-root">${root}</div>${side(sides.r,'r')}${side(sides.l,'l')}</div>`;
}
function drawMap(map){
  const svg = map.querySelector('.cm-lines'), box = map.getBoundingClientRect();
  if (!box.width) return;
  const wide = getComputedStyle(map).getPropertyValue('--mm').trim()==='wide', at = el => { const r = el.getBoundingClientRect(); return {l:r.left-box.left, r:r.right-box.left, t:r.top-box.top, b:r.bottom-box.top, y:(r.top+r.bottom)/2-box.top}; };
  const paths = [];
  const link = (from, li, left) => {
    const a = at(from), b = at(li.firstElementChild), w = 1.5+Number(li.dataset.w)*4.5;
    let d;
    if (wide){ const x1 = left ? a.l : a.r, x2 = left ? b.r : b.l, mid = (x1+x2)/2; d = `M${x1} ${a.y}C${mid} ${a.y} ${mid} ${b.y} ${x2} ${b.y}`; }
    else { const x = a.l+14, r = Math.min(10,b.l-x); d = `M${x} ${a.b}V${b.y-r}Q${x} ${b.y} ${x+r} ${b.y}H${b.l}`; }
    paths.push(`<path d="${d}" stroke-width="${w.toFixed(1)}"${'soft' in li.dataset ? ' stroke-dasharray="5 5"' : ''}/>`);
  };
  const root = map.querySelector('.mm-root').firstElementChild;
  for (const side of map.querySelectorAll('.mm-side')) for (const li of side.children){
    link(root,li,side.dataset.side==='l');
    for (const leaf of li.querySelectorAll(':scope>.mm-leaves>li')) link(li.firstElementChild,leaf,side.dataset.side==='l');
  }
  svg.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`); svg.innerHTML = paths.join('');
}
/* 폭이나 글자 크기가 바뀌면 선을 다시 긋는다 */
function wire(host){
  for (const map of host.querySelectorAll('.cm-map')){
    const see = new ResizeObserver(() => map.isConnected ? drawMap(map) : see.disconnect());
    see.observe(map); drawMap(map);
  }
}
const legend = items => `<ul class="cm-legend">${items.map(([k,t]) => `<li><svg viewBox="0 0 28 8" width="28" height="8" aria-hidden="true"><path d="M1 4h26" stroke-width="${k==='bold' ? 5 : 2}"${k==='soft' ? ' stroke-dasharray="5 5"' : ''}/></svg>${t}</li>`).join('')}</ul>`;
const note = t => `<p class="cm-note">${t}</p>`;
const sec = (title, body, sub='', id='') => `<section class="cm-sec"${id ? ` id="${id}"` : ''}><div class="cm-sh"><h2 class="ui-h2">${title}</h2>${sub ? `<small>${sub}</small>` : ''}</div>${body}</section>`;
const ANSWER = '국회 답변은 지금 총리나 장관이 자리를 맡은 뒤 국회 영상회의록에 올라온 답변 장면을 센 수예요. 만남이나 협의 횟수가 아니에요.';

/* ---- 위원회 전체 ---- */
function drawAll(root, D){
  const all = [...D.of.values()], standing = all.filter(c => c.k==='standing'), rest = all.filter(c => c.k!=='standing');
  const size = c => (D.rosters.get(c.n)||[]).length, seated = [...D.people.values()].filter(m => split(m).length).length;
  const branches = standing.map(c => { const r = roster(D,c); return {html:committeeNode(c.n,[r.chair && '위원장 '+r.chair.name, r.list.length+'명'].filter(Boolean).join(' · '),'is-branch'),
    leaves:c.seats.length ? c.seats.filter(id => D.seats.has(id)).map(id => ({html:seatNode(D.seats.get(id))})) : [{html:node({t:c.orgs.find(o => /정보원|비서실/.test(o))||c.orgs[0],s:'담당 기관',cls:'is-plain'})}]}; });
  root.innerHTML = `<header class="pg-hd"><h1 class="ui-h1">위원회</h1><p class="cm-lead">국회의원은 상임위원회에 나뉘어 법안을 심사하고, 맡은 부처의 장관에게 질문해요.</p></header>`
    +sec('상임위원회와 부처',mindmap({label:'국회 상임위원회와 맡은 부처의 관계도',root:node({url:'#/의원',t:'국회',s:'의원 '+D.people.size+'명',cls:'is-root'}),branches}),standing.length+'곳','cmMap')
    +sec('특별위원회','<div class="ui-list rowset">'+rest.sort((a,b) => (b.k==='budget')-(a.k==='budget') || a.n.localeCompare(b.n,'ko')).map(c => { const r = roster(D,c); return UI.row({href:href(c.n), t:esc(short(c.n)), s:esc([r.chair && '위원장 '+r.chair.name, size(c)+'명', c.k==='budget' && '모든 부처의 예산과 결산을 심사해요'].filter(Boolean).join(' · ')), variant:'compact'}); }).join('')+'</div>',rest.length+'곳')
    +sources(D,[`위원회에 속한 의원은 ${seated}명이에요. 국회운영위원회, 정보위원회, 성평등가족위원회, 특별위원회는 다른 상임위와 함께 맡는 경우가 많아서 위원 수를 더하면 의원 수보다 많아요.`]);
  wire(root);
}

/* ---- 위원회 하나 ---- */
const LEVEL = (k, t, sub, body) => `<li class="cm-lv" data-lv="${k}"><p class="cm-lt">${t}${sub ? ` <small>${sub}</small>` : ''}</p>${body}</li>`;
function pyramid(D, c){
  const r = roster(D,c), top = new Set([r.chair,...r.sec].filter(Boolean).map(m => m.cd)), others = r.list.filter(m => !top.has(m.cd));
  const parties = [...new Set(r.list.map(m => m.party))].map(p => [p,r.list.filter(m => m.party===p).length,others.filter(m => m.party===p)]).sort((a,b) => b[1]-a[1]);
  const face = m => `<li data-cd="${esc(m.cd)}">${memberNode(m,'','is-face')}</li>`;
  return `<div class="cm-pyr"><ol>`
    +(r.chair ? LEVEL('chair','위원장','',`<ul class="cm-row"><li data-cd="${esc(r.chair.cd)}">${memberNode(r.chair,r.chair.party,'is-chair')}</li></ul>`) : '')
    +(r.sec.length ? LEVEL('sec','간사','교섭단체마다 1명',`<ul class="cm-row">${r.sec.map(m => `<li data-cd="${esc(m.cd)}">${memberNode(m,m.party)}</li>`).join('')}</ul>`) : '')
    +(r.subs.length ? LEVEL('sub','소위원회 '+r.subs.length+'곳','누르면 소속 위원이 표시돼요',`<div class="cm-subs">${r.subs.map(s => `<button type="button" class="cm-sub" data-sub="${esc(s.id)}" aria-pressed="false"><b>${esc(s.n.replace(/소위원회$/,''))}<wbr>소위원회</b><small>${s.head ? '소위원장 '+esc(D.people.get(s.head).name)+' · ' : ''}${s.m.length}명</small></button>`).join('')}</div><p class="cm-picked" role="status"></p>`) : '')
    +LEVEL('all',top.size ? '위원 '+others.length+'명' : '위원 '+r.list.length+'명','',parties.filter(p => p[2].length).map(([p,,list]) => `<div class="cm-party"><h3>${esc(p)} <small>${list.length}명</small></h3><ul class="cm-faces">${list.sort((a,b) => a.name.localeCompare(b.name,'ko')).map(face).join('')}</ul></div>`).join(''))
    +`</ol></div>`;
}
function bindSubs(root, D, c, query){
  const r = roster(D,c), box = root.querySelector('.cm-pyr'), say = root.querySelector('.cm-picked');
  if (!say) return;
  function pick(id, write){
    const s = r.subs.find(x => x.id===id), on = new Set(s?.m);
    box.toggleAttribute('data-picked',!!s);
    box.querySelectorAll('[data-sub]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.sub===s?.id)));
    box.querySelectorAll('[data-cd]').forEach(li => { li.toggleAttribute('data-on',on.has(li.dataset.cd)); li.toggleAttribute('data-head',!!s && s.head===li.dataset.cd); });
    say.textContent = s ? `${s.n} 위원 ${s.m.length}명을 표시했어요.` : '';
    if (write){ s ? query.set('소위',s.id) : query.delete('소위'); P().writeQuery(href(c.n),query); }
  }
  root.addEventListener('click',ev => { const b = ev.target.closest('[data-sub]'); if (b) pick(b.getAttribute('aria-pressed')==='true' ? '' : b.dataset.sub,true); });
  if (query.get('소위')) pick(query.get('소위'),false);
}
const askerNode = (D, [who,n]) => { const m = D.people.get(who); return m ? memberNode(m,'질의 '+num(n)+'건','is-small') : node({t:who,s:'질의 '+num(n)+'건',cls:'is-small is-plain'}); };
function govMap(D, c){
  const own = c.seats.filter(id => D.seats.has(id)).map(id => ({s:D.seats.get(id), x:answered(D,id,c.n), own:true}));
  const guests = [...D.seats.values()].filter(s => !c.seats.includes(s.id)).map(s => ({s, x:answered(D,s.id,c.n)})).filter(g => g.x).map(g => ({...g,n:g.x[1]})).sort(byAnswers);
  const max = Math.max(FULL,...[...own,...guests].map(g => g.x?.[1]||0)), shown = guests.slice(0,own.length ? 3 : 6), rest = guests.slice(shown.length);
  const branch = g => ({html:seatNode(g.s,g.x ? '답변 '+num(g.x[1])+'건' : g.own ? '아직 답변 기록 없음' : '','is-branch'), w:(g.x?.[1]||0)/max, soft:!g.own,
    leaves:g.own && g.x ? g.x[3].filter(q => D.people.has(q[0])).slice(0,own.length>1 ? 3 : 5).map(q => ({html:askerNode(D,q), w:q[1]/max})) : []});
  if (!own.length && !guests.length) return c.orgs.length ? sec('맡은 기관',note('이 위원회가 맡은 부처의 장관은 없어요. '+esc(c.orgs.slice(0,3).join(', '))+' 등을 맡아요.')) : '';
  return sec(own.length ? '이 위원회와 장관' : '답변한 장관',
    mindmap({label:c.n+'와 장관의 관계도',root:node({t:short(c.n),s:(D.rosters.get(c.n)||[]).length+'명',cls:'is-root'}),branches:[...own,...shown].map(branch)})
    +legend([own.length && ['line','법으로 정한 담당 부처'],(shown.length||!own.length) && ['soft','담당은 아니지만 나와서 답변'],['bold','굵을수록 답변이 많아요']].filter(Boolean))
    +(own.some(g => g.x) ? note('장관 옆의 의원은 이 위원회에서 그 장관에게 가장 많이 질의한 사람이에요. 지금은 다른 위원회에 속한 의원도 있어요.') : '')
    +(rest.length ? UI.acc('답변하러 나온 다른 장관',rest.length+'명','<div class="ui-list rowset">'+rest.map(g => UI.row({href:'#/정부/'+encodeURIComponent(g.s.slug)+'/상임위', t:esc(g.s.name), s:esc(official(g.s)), v:num(g.x[1])+'건', variant:'compact'})).join('')+'</div>') : '')
    +note(ANSWER),dot(D.to)+'까지','cmGov');
}
function drawOne(root, D, c, query){
  const r = roster(D,c), names = [...D.of.values()], count = [...new Set(r.list.map(m => m.party))].map(p => [p,r.list.filter(m => m.party===p).length]).sort((a,b) => b[1]-a[1]);
  const pick = `<label class="cm-pick"><span>다른 위원회</span><select class="pr-select" data-go>${names.map(x => `<option value="${esc(x.n)}"${x===c ? ' selected' : ''}>${esc(short(x.n))}</option>`).join('')}</select></label>`;
  const jobs = [...c.seats.map(id => D.seats.get(id)?.org).filter(Boolean).map(o => o==='국무총리' ? '국무조정실·국무총리비서실' : o),...c.orgs,...c.duties];
  root.innerHTML = `<p class="rec-all cm-all"><a href="${BASE}">위원회 모두 보기${UI.CHEV}</a></p><header class="pg-hd cm-hd"><h1 class="ui-h1">${wrap(c.n)}</h1>`
    +`<p class="cm-count"><b>${r.list.length}명</b> ${count.map(([p,n]) => `<span>${esc(p)} ${n}</span>`).join('')}</p>${pick}</header>`
    +sec('구성',pyramid(D,c)+(c.k==='special' ? note('특별위원회의 위원장과 간사는 공개 명단에서 확인하지 못해 위원만 보여 드려요.') : ''),c.k==='special' ? '' : dot(D.at)+' 확인','cmOrg')
    +govMap(D,c)
    +(jobs.length ? sec('맡은 일','<ul class="cm-jobs">'+jobs.map(j => '<li>'+esc(j)+'</li>').join('')+'</ul>',c.k==='standing' ? '국회법 제37조' : '') : '')
    +sources(D,[c.u && `위원장, 간사, 소위원회: <a href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.n)} 누리집</a>, ${dot(D.at)} 확인. 그 뒤에 바뀐 소속과 직책은 아직 반영되지 않았을 수 있어요.`]);
  root.querySelector('[data-go]').addEventListener('change',ev => { location.hash = href(ev.target.value); });
  bindSubs(root,D,c,query); wire(root);
}
function sources(D, extra=[]){
  return P().sourceBox([...extra,
    `소속 의원: <a href="https://open.assembly.go.kr/" target="_blank" rel="noopener">열린국회정보</a> 의원 명단, ${dot(D.at)} 확인.`,
    `상임위와 부처: <a href="https://www.law.go.kr/법령/국회법/제37조" target="_blank" rel="noopener">국회법 제37조</a>(${dot(D.law)} 시행).`,
    `장관 답변: 국회 영상회의록, ${dot(D.to)}까지. ${ANSWER}`].filter(Boolean),D.gen,'출처 · 기준');
}

function render(app, slug, query){
  const root = document.createElement('section'), name = slug||'';
  document.title = (name ? short(name) : '위원회')+' · 정치인 도감';
  root.className = 'pg pres cm'; root.dataset.pg = 'committee'; root.setAttribute('aria-label',name||'위원회');
  root.innerHTML = '<div class="pr-wait" role="status"><span>위원회 자료를 불러오는 중이에요.</span></div>';
  app.replaceChildren(root);
  load().then(D => {
    if (!root.isConnected) return;
    if (!name) return drawAll(root,D);
    const c = D.of.get(name)||[...D.of.values()].find(x => flat(x.n)===flat(name) || flat(x.n)===flat(name)+'위원회');
    if (!c){ root.innerHTML = UI.empty('그 위원회를 찾지 못했어요','지금 소속 의원이 있는 위원회만 보여 드려요.',`<a class="ui-btn sm" href="${BASE}">위원회 모두 보기</a>`); return; }
    drawOne(root,D,c,P().readQuery(query||''));
  }).catch(err => {
    if (!root.isConnected) return;
    console.error(err);
    root.innerHTML = '<div class="ui-empty pr-fail" role="alert"><b>위원회 자료를 불러오지 못했어요.</b><button class="ui-btn sm" type="button">다시 시도</button></div>';
    root.querySelector('button').addEventListener('click',() => render(app,slug,query));
  });
}

/* ---- 의원 상세의 위원회 탭 ---- */
async function member(host, {member:m}){
  const D = await load();
  if (!host.isConnected) return;
  /* 운영위, 정보위, 성평등가족위는 다른 상임위와 함께 맡는 곳이라 주로 맡은 상임위 뒤에 둔다 */
  const rank = c => c.k==='standing' ? (['국회운영위원회','정보위원회','성평등가족위원회'].includes(c.n) ? 1 : 0) : c.k==='budget' ? 2 : 3;
  const mine = split(m).map(n => D.of.get(n)).filter(Boolean).sort((a,b) => rank(a)-rank(b));
  const asked = [...D.seats.values()].flatMap(s => answers(D,s.id).flatMap(([n,,,q]) => q.filter(x => x[0]===m.cd).map(x => ({s,at:n,n:x[1]}))));
  const total = id => asked.filter(a => a.s.id===id).reduce((n,a) => n+a.n,0), max = Math.max(FULL,...asked.map(a => a.n));
  /* 오른쪽은 주로 맡은 상임위, 왼쪽은 함께 맡은 위원회(실선)와 지금 소속은 아니지만 질의한 위원회(점선) */
  const at = name => asked.filter(a => flat(a.at)===flat(name)).sort(byAnswers), sum = list => list.reduce((n,a) => n+a.n,0);
  const minister = (s, n) => ({html:seatNode(s,n ? '질의 '+num(n)+'건' : '','is-small'), w:n/max});
  const branches = mine.map((c,i) => {
    const role = c.k==='special' ? '위원' : roleOf(c,m.cd), here = at(c.n), own = c.seats.filter(id => D.seats.has(id));
    return {side:i ? 'l' : 'r', w:sum(here)/max, html:committeeNode(c.n,[role,here.length && '질의 '+num(sum(here))+'건'].filter(Boolean).join(' · '),'is-branch'), leaves:[
      ...own.map(id => minister(D.seats.get(id),sum(here.filter(a => a.s.id===id)))),
      ...(own.length ? [] : here.slice(0,2).map(a => minister(a.s,a.n))),
      ...c.subs.filter(s => s.m.includes(m.cd)).map(s => ({html:node({url:href(c.n)+'?'+new URLSearchParams({소위:s.id}), t:s.n, s:s.head===m.cd ? '소위원장' : '소위원회 위원', cls:'is-small'})}))]};
  });
  const past = [...new Set(asked.map(a => a.at))].filter(n => !mine.some(c => flat(c.n)===flat(n))).map(n => ({n,list:at(n)})).sort((a,b) => sum(b.list)-sum(a.list)).slice(0,Math.max(1,4-mine.length));   // 왼쪽은 세 갈래 안팎으로 둔다
  for (const p of past){
    const c = [...D.of.values()].find(x => flat(x.n)===flat(p.n)), line = '질의 '+num(sum(p.list))+'건';
    branches.push({side:'l', soft:true, w:sum(p.list)/max, html:c ? committeeNode(c.n,line,'is-branch') : node({t:p.n,s:line,cls:'is-branch is-plain'}), leaves:p.list.slice(0,2).map(a => ({...minister(a.s,a.n),soft:true}))});
  }
  const rows = [...D.seats.values()].map(s => ({s,n:total(s.id)})).filter(x => x.n).sort(byAnswers);
  const twin = [...D.people.values()].filter(x => x.name===m.name).length>1;
  const row = x => UI.row({href:'#/정부/'+encodeURIComponent(x.s.slug)+'/상임위', t:esc(x.s.name), s:esc(official(x.s)+' · '+asked.filter(a => a.s.id===x.s.id).sort(byAnswers).map(a => a.at.replace(/위원회$/,'')+' '+a.n).join(', ')), v:num(x.n)+'건', variant:'compact'});
  host.innerHTML = '<div class="cm cm-tab">'
    +(mine.length ? sec('소속 위원회',mindmap({label:m.name+' 의원의 위원회 관계도',root:node({src:m.ph && 'local/'+m.ph, photo:true, t:m.name, s:m.party, cls:'is-root'}),branches})
        +legend([['line','지금 소속 위원회'],past.length && ['soft','지금 소속은 아니지만 질의한 위원회'],asked.length && ['bold','굵을수록 질의가 많아요']].filter(Boolean)),mine.length+'곳')
      : sec('소속 위원회',note('지금 속한 위원회가 없어요. 국회의장은 상임위원이 될 수 없고, 총리나 장관을 겸한 의원은 상임위원을 사임할 수 있어요.')))
    +(twin ? note('같은 이름의 의원이 있어서 장관에게 질의한 기록은 가리지 못했어요.')
      : rows.length ? sec('질의한 장관','<div class="ui-list rowset">'+rows.slice(0,8).map(row).join('')+'</div>'+(rows.length>8 ? UI.acc('나머지 장관',rows.length-8+'명','<div class="ui-list rowset">'+rows.slice(8).map(row).join('')+'</div>') : '')+note('지금 총리나 장관이 자리를 맡은 뒤 국회 영상회의록에 올라온 질의와 답변 장면만 셌어요. 예전 장관에게 한 질의는 들어 있지 않아요.'),dot(D.to)+'까지') : '')
    +`<p class="rec-all"><a href="${BASE}">위원회 모두 보기${UI.CHEV}</a></p></div>`;
  wire(host);
}

/* ---- 총리·장관의 상임위 탭 ---- */
const duty = (D, id) => [...D.of.values()].filter(c => c.seats.includes(id));
async function seat(host, g){
  const D = await load(), s = D.seats.get(g.id);
  if (!host.isConnected || !s) return;
  const own = duty(D,g.id), got = answers(D,g.id), max = Math.max(FULL,...got.map(x => x[1])), of = name => [...D.of.values()].find(c => flat(c.n)===flat(name));
  const list = [...own.map(c => ({c,name:c.n,x:answered(D,g.id,c.n),own:true})),...got.filter(x => !own.some(c => flat(c.n)===flat(x[0]))).map(x => ({c:of(x[0]),name:x[0],x}))];
  const shown = list.slice(0,6), rest = list.slice(6);
  const line = v => [v.x ? '답변 '+num(v.x[1])+'건' : '아직 답변 기록 없음', v.c && roster(D,v.c).chair && '위원장 '+roster(D,v.c).chair.name].filter(Boolean).join(' · ');
  const box = v => v.c ? committeeNode(v.c.n,line(v),'is-branch') : node({t:v.name,s:line(v)+' · 지금 소속 의원 없음',cls:'is-branch is-plain'});
  const head = own[0] && roster(D,own[0]);
  host.innerHTML = '<div class="cm cm-tab">'
    +`<p class="cm-lead">${own.length ? `국회법은 ${esc(josa(s.org==='국무총리' ? '국무조정실과 국무총리비서실' : s.org,'을','를'))} <a href="${href(own[0].n)}">${esc(own[0].n)}</a> 소관으로 정해요.` : ''}</p>`
    +mindmap({label:g.who.name+' '+josa(official(s),'과','와')+' 상임위원회의 관계도',root:node({src:s.photo, photo:true, t:s.name, s:official(s), cls:'is-root'}),
      branches:shown.map(v => ({html:box(v), w:(v.x?.[1]||0)/max, soft:!v.own, leaves:(v.x ? v.x[3].filter(q => D.people.has(q[0])).slice(0,v.own ? 5 : 2) : []).map(q => ({html:askerNode(D,q), w:q[1]/max, soft:!v.own}))}))})
    +legend([['line','법으로 정한 담당 상임위'],list.some(v => !v.own) && ['soft','담당은 아니지만 나가서 답변'],['bold','굵을수록 답변이 많아요']].filter(Boolean))
    +note(got.length ? '위원회 옆의 의원은 그 자리에서 가장 많이 질의한 사람이에요. '+ANSWER+(D.by[g.id].plenary ? ' 본회의 답변 '+num(D.by[g.id].plenary)+'건은 따로예요.' : '') : '지금 자리를 맡은 뒤의 답변 장면을 국회 영상회의록에서 아직 찾지 못했어요. 임명 전 인사청문회는 세지 않아요.')
    +(rest.length ? UI.acc('다른 위원회',rest.length+'곳',rest.map(v => note(esc(v.name)+' · '+esc(line(v)))).join('')) : '')
    +(head ? sec(esc(own[0].n)+' 이끄는 사람들',`<ul class="cm-row is-start">${[head.chair && [head.chair,'위원장'],...head.sec.map(m => [m,'간사'])].filter(Boolean).map(([m,t]) => `<li>${memberNode(m,t+' · '+m.party)}</li>`).join('')}</ul>`+P().more(href(own[0].n),'조직도와 위원 '+head.list.length+'명 보기')) : '')
    +`<p class="rec-all"><a href="${BASE}">위원회 모두 보기${UI.CHEV}</a></p></div>`;
  wire(host);
}
/* 장관 프로필에 두는 한 줄 */
async function seatCard(host, g){
  const D = await load(), c = duty(D,g.id)[0];
  if (!host.isConnected || !c) return;
  const r = roster(D,c), x = answered(D,g.id,c.n);
  host.innerHTML = '<ul class="cm-row is-start"><li>'+committeeNode(c.n,[r.list.length+'명',x && '답변 '+num(x[1])+'건'].filter(Boolean).join(' · '),'is-branch')+'</li>'+(r.chair ? '<li>'+memberNode(r.chair,'위원장')+'</li>' : '')+'</ul>';
}
/* 글 속의 위원회 이름을 링크로 */
const links = names => names.map(n => `<a class="cm-link" href="${href(n)}">${esc(short(n))}</a>`).join(', ');
window.DogamCommittee = {render, member, seat, seatCard, href, links, split};
})();
