/* 정부 화면 (2026-12-28). window.DogamGov = {render(app, slug, sec, query), SEATS, seat, seatByName}
   명부는 local/gov.json 하나, 상세는 그 직위의 local/gov/{id}.json 하나만 받는다. 카드·행·법안·의원 시절은 대통령 화면(president.js)의 부품을 그대로 쓴다. */
(function(){
'use strict';
const BASE = '#/정부', SPEECH = 'https://www.korea.kr/briefing/speechView.do?newsId=', PRESS = 'https://www.korea.kr/briefing/pressReleaseView.do?newsId=';
/* 정부조직법 순서. [직위 id, 주소에 쓰는 정식 이름, 국정과제 책자의 줄임말] */
const SEATS = [['pm','국무총리','국조실'],['moef','재정경제부','재경부'],['msit','과학기술정보통신부','과기정통부'],['moe','교육부'],['mofa','외교부'],['unikorea','통일부'],['moj','법무부'],['mnd','국방부'],
  ['mois','행정안전부','행안부'],['mpva','국가보훈부','보훈부'],['mcst','문화체육관광부','문체부'],['mafra','농림축산식품부','농식품부'],['motir','산업통상부','산업부'],['mohw','보건복지부','복지부'],
  ['mcee','기후에너지환경부','기후부'],['moel','고용노동부','노동부'],['mogef','성평등가족부','성평등부'],['molit','국토교통부','국토부'],['mof','해양수산부','해수부'],['mss','중소벤처기업부','중기부'],['mpb','기획예산처','기획처']]
  .map(([id,slug,short]) => Object.freeze({id, slug, short:short||slug, href:BASE+'/'+slug}));
const seat = id => SEATS.find(s => s.id===id);
const seatByName = name => SEATS.find(s => s.slug===name || s.short===name);
/* 발언 네 갈래. 말의 성격이 달라 섞지 않는다 */
const KINDS = [['speech','연설'],['told','보도자료 속 말'],['qa','국회 답변'],['hear','인사청문회']];
const NOTES = {
  told:'소속 기관이 보도자료에서 따옴표로 전한 말이에요. 본인이 직접 쓴 글이 아니에요.',
  qa:'국회 회의에서 답변한 장면이에요. 말의 내용은 모으지 않았고 영상으로 이어져요.',
  bill:'정부 법안은 부처가 준비해 정부 이름으로 낸 법안이에요. 장관 개인이 발의한 것이 아니에요.',
  task:'국정과제는 정부가 정한 과제이고 장관 개인의 공약이 아니에요.',
};
const STALE_DAYS = 30;
const P = () => window.DogamPresident.parts;
const {esc, num, day, words, matches, mark, block, sub, rows, more, out} = P();

const portrait = (src, name, big) => src ? UI.ph(src,name,'',big) : `<span class="ui-ph${big?' big':''} gv-ini" aria-hidden="true">${esc(name.slice(0,1))}</span>`;
const note = text => `<p class="gv-note">${text}</p>`;
const setTitle = text => { document.title = text+' · 정치인 도감'; };
/* 직무대행을 장관으로 적지 않는다 */
const officeOf = x => x.office+(x.act ? ' 직무대행' : '');
const roleOf = w => w.act ? '직무대행' : w.office==='국무총리' ? '총리' : '장관';
const startWord = w => w.act ? '직무대행' : '임명';

/* ---- 명부 ---- */
function seatRow({href, photo, name, tags=[], line, line2, find=''}){
  return UI.row({href, ph:portrait(photo,name), cls:'gv-row', t:esc(name)+tags.map(t => ' '+UI.tag(esc(t))).join(''), s:line.split(' · ').map((t,i,all) => '<span>'+esc(t)+(i<all.length-1 ? ' ·' : '')+'</span>').join(' '), s2:esc(line2||''), attrs:` data-find="${esc(find)}" data-name="${esc(name)}"`});
}
const ministerRow = s => seatRow({href:BASE+'/'+s.slug, photo:s.photo, name:s.name,
  tags:[s.act && '직무대행', s.dpm && '부총리', s.mp && '의원 겸직'].filter(Boolean),
  line:s.act ? s.act+' · 장관 공석' : s.office+' · '+day(s.since)+' 임명', line2:s.kept ? '전 정부 임명, 유임' : '',
  find:[s.name,s.office,s.org,s.slug,s.act,s.dpm,...(s.alias||[])].filter(Boolean).join(' ')});
function recordCard(id, title, parts){
  return UI.recordCard({id, title}).replace('<small data-rec-value></small>', '<small>'+parts.map(t => '<span class="rec-value-part">'+esc(t)+'</span>').join(' ')+'</small>');
}
const short = d => d ? '최신 '+Number(d.slice(5,7))+'.'+Number(d.slice(8)) : '';
function drawList(root, G){
  const [pm, ...ministers] = G.seats, stale = (Date.now()-Date.parse(G.checked))/864e5>STALE_DAYS;
  root.innerHTML = '<div class="gv-top"><header class="pg-hd"><h1 class="ui-h1">총리·장관</h1>'
    +`<p class="gv-check">국무총리와 20개 부처 · ${day(G.checked)} 확인</p>`
    +(stale ? '<p class="gv-stale" role="note">현직 확인이 오래됐어요. 최신 명단은 각 부처 누리집에서 확인해 주세요.</p>' : '')
    +P().searchBox(history.state?.govFind||'','이름, 부처 검색')
    +'<div class="rec-grid" role="group" aria-label="기록 찾기">'+recordCard('govSpeech','발언',['총리·장관이 한 말',short(G.latest)].filter(Boolean))+recordCard('presBills','법안',['정부 제출'])+recordCard('committees','상임위',['부처를 맡은 위원회'])+'</div></header>'
    +'<div class="ui-list rowset gv-heads">'+ministerRow(pm)+'</div><p class="rec-all"><a href="#/대통령">대통령 '+esc(G.pres.name)+' 보기'+UI.CHEV+'</a></p></div>'
    +`<section class="gv-depts" aria-labelledby="gvDepts"><div class="gv-dh"><h2 class="ui-h2" id="gvDepts">부처 ${ministers.length}곳</h2><small>정부조직법 순서</small></div><div class="ui-list rowset">${ministers.map(ministerRow).join('')}</div></section>`
    +'<p class="ui-cnt gv-count" role="status"></p>';
  const input = root.querySelector('#prQ'), list = [...root.querySelectorAll('.gv-row')], depts = root.querySelector('.gv-depts'), heads = root.querySelector('.gv-heads'), status = root.querySelector('.gv-count');
  const cho = s => typeof choStr==='function' ? choStr(s) : '';
  function filter(){
    const terms = words(input.value.normalize('NFC')); let n = 0;
    for (const a of list){
      const {find,name} = a.dataset, text = find.toLowerCase();
      a.hidden = !terms.every(t => text.includes(t) || /^[ㄱ-ㅎ]+$/.test(t) && find.split(' ').concat(name).some(w => cho(w).startsWith(t)));
      n += !a.hidden;
    }
    for (const box of [depts,heads]) box.hidden = ![...box.querySelectorAll('.gv-row')].some(a => !a.hidden);
    root.toggleAttribute('data-finding', !!terms.length);
    status.textContent = !terms.length ? '' : n ? '자리 '+n+'곳' : '찾는 사람이나 부처가 없어요. 이름이나 부처 이름을 확인해 주세요.';
  }
  input.addEventListener('input', () => { history.replaceState({...history.state, govFind:input.value}, ''); filter(); });
  filter();
}

/* ---- 직위 상세: 구역 ---- */
const has = {
  '':() => true,
  상임위:() => true,
  발언:g => KINDS.some(([k]) => g[k].length),
  법안:g => g.bills.length,
  국정과제:g => g.tasks.length,
  재산:g => g.asset,
  의원시절:g => g.mp?.st==='was',
};
const SECS = [['','프로필'],['상임위','상임위'],['발언','발언'],['법안','법안'],['국정과제','국정과제'],['재산','재산'],['의원시절','의원 시절']];
const speechUrl = id => SPEECH+encodeURIComponent(id), pressUrl = id => PRESS+encodeURIComponent(id);
const speaker = w => UI.speaker({name:w.name, line:officeOf(w), photo:w.photo?.src});
const toldCard = (x, head, terms) => P().quoteCard({text:x.s, date:x.d, title:x.t, tag:x.k==='speech' ? '연설문' : '보도자료', href:(x.k==='speech' ? speechUrl : pressUrl)(x.id), head}, terms);
function sceneRow(g, kind, x, terms=[]){
  const who = x.q ? `질의 ${mark(x.q,terms)} 의원${x.p ? '('+esc(x.p)+')' : ''}` : (kind==='hear' ? '후보자' : roleOf(g.who))+' 발언';
  const meeting = x.m.replace(/^제0*(\d+)차/,'제$1차'), before = kind==='hear';
  return UI.row({href:g.vod+x.u, t:who+(before ? ' '+UI.tag('임명 전') : ''), s:day(x.d)+' · '+mark(meeting,terms), variant:'compact',
    attrs:` target="_blank" rel="noopener"${UI.read(meeting,'국회 영상회의록 · '+day(x.d))} aria-label="${esc([x.q ? '질의 '+x.q+' 의원'+(x.p ? '('+x.p+')' : '') : who, before&&'임명 전', day(x.d), meeting].filter(Boolean).join(' · '))} · 국회 영상"`});
}
function taskRow(id, x){
  const others = x.co.filter(name => seatByName(name.replace(/ 등$/,''))?.id!==id);
  return UI.row({href:'#/대통령/공약?'+new URLSearchParams({q:x.t, at:'task'}), t:esc(x.t), s:esc([x.g, others.length && '함께 맡는 곳 '+others.join(', ')].filter(Boolean).join(' · ')), variant:'compact'});
}
const allBills = s => more('#/대통령/법안?'+new URLSearchParams({부처:s.slug}),'정부 제출 법안 전체 보기');
/* 재산은 국회의원 재산 화면(member-assets.js)의 부품으로 그린다. 여기서는 언제, 어느 직위로 낸 신고인지만 덧붙인다 */
function assetFacts({asset:a, who:w}){
  return `<p class="pr-meta gv-asof">${a.at ? day(a.at)+' 기준 · ' : ''}${day(a.pub)} ${esc(a.kind)} 공개</p>`
    +(a.same || a.as===w.act ? '' : '<p class="gv-as">'+UI.tag('신고 당시 '+esc(a.as))+'</p>'+note('지금 직위로 신고한 재산은 아직 관보에 없어요.'));
}
/* 수시 공개에는 1년 전과 견준 값이 없다. 0이나 '변동 없음'으로 적지 않는다 */
const assetChange = ({diff}) => diff==null ? '1년 새 증감 자료 없음' : diff===0 ? '1년 전 신고와 같음' : '1년 새 '+MemberAssets.money(Math.abs(diff))+(diff>0 ? ' 증가' : ' 감소');
const assetHero = a => '<div class="member-assets gv-hero">'+MemberAssets.hero(MemberAssets.official(a),{change:assetChange(a), filter:false})+'</div>';
function drawAssets(host, a){
  const before = a.items?.some(x => x[5]!=null);
  MemberAssets.render(host, MemberAssets.official(a), {listed:!!a.items?.length, change:assetChange(a), reasonLabel:before ? '변동 사유' : '비고',
    recordNote:before ? '항목을 펼치면 종전 금액과 변동 사유를 볼 수 있어요.' : '항목을 펼치면 자세한 신고 내용을 볼 수 있어요.', source:esc(a.src.t)});
}
function mpBlock(g){
  const m = g.mp, w = g.who;
  if (m?.st==='now') return block('의원 기록', '<p class="gv-p">지금도 국회의원이에요 · '+esc(m.dist)+'</p>'
    +UI.three([['대표발의',num(m.lead.length??m.lead)+'건'],['공동발의',num(m.co)+'건'],['표결',num(m.vote.n)+'건']])+more('#/의원/'+encodeURIComponent(m.cd),'의원 기록 보기'));
  if (m?.st==='was') return block('의원 시절', P().mpHead(g)+more(seat(g.id).href+'/의원시절','의원 시절 기록 보기'));
  return w.career ? block('의원 경력','<p class="gv-p">'+esc(w.career)+' · 도감에는 22대 기록만 있어요</p>') : '';
}
function sources(g){
  const w = g.who, p = w.photo, a = (u,t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  const types = [...new Set([...g.speech,...g.told].map(x => x.l).filter(Boolean))].sort(), licence = types.length ? '공공누리 '+types[0]+'유형'+types.slice(1).map(t => ', 일부 '+t+'유형').join('') : '';
  const unmarked = [...g.speech,...g.told].some(x => !x.l);
  const list = [
    `${startWord(w)}일: ${a(w.sinceSrc.u,w.sinceSrc.t)}. 지금 자리를 맡은 ${day(w.since)}부터의 기록만 모았어요. 앞사람의 기록은 넣지 않아요.`,
    (g.speech.length||g.told.length) && `연설문·보도자료: ${a('https://www.korea.kr/','대한민국 정책브리핑')}${licence ? '('+licence+')' : ''}. 짧은 문장만 싣고 전문은 원문으로 이어요.${unmarked ? ' 이용 조건이 적혀 있지 않은 자료도 있어요.' : ''}`,
    g.told.length && NOTES.told,
    (g.qa.length||g.hear.length) && `국회 답변과 인사청문회: 국회 영상회의록, ${day(g.qaTo)}까지. ${NOTES.qa}`,
    g.bills.length && `정부 법안: ${a('https://www.lawmaking.go.kr/','법제처 정부입법현황')}, ${a('https://open.assembly.go.kr/','열린국회정보')}. ${NOTES.bill}`,
    g.tasks.length && `국정과제: ${a('https://www.korea.kr/govVision/index.html','국정과제 책자')}. ${NOTES.task}`,
    g.asset && `재산: ${a(g.asset.src.u,g.asset.src.t)}. 본인과 신고 대상 가족의 합계예요.`,
    g.mp?.st==='was' && `의원 시절 표결: ${day(g.mp.vote.from)}부터 ${day(g.mp.vote.to)}까지 국회 본회의 기록이에요.`,
    p ? `사진: ${a(p.u,p.credit)}${p.lic ? ', '+(p.licU ? a(p.licU,p.lic) : esc(p.lic)) : ''}.` : '사진: 이용 조건을 확인한 사진이 없어 비워 두었어요.',
  ];
  return P().sourceBox(list.filter(Boolean), g.gen, '출처 · 수집 범위 · 사진');
}
function meetBlock(g){
  return g.meet.length ? block('주재한 국무회의 '+num(g.meet.length)+'회','<div data-part="meet"></div>',' id="gvMeet"') : '';
}
/* 상임위 자료는 의원 화면과 같은 부품(committee.js)이 그린다. 못 받으면 이 칸만 다시 시도한다 */
const wait = '<p class="gv-note" role="status">상임위 자료를 불러오는 중이에요.</p>';
function committee(host, g, kind){
  window.DogamCommittee[kind](host,g).catch(err => {
    if (!host.isConnected) return;
    console.error(err);
    host.innerHTML = '<p class="gv-note" role="alert">상임위 자료를 불러오지 못했어요.</p><button class="ui-btn sm" type="button">다시 시도</button>';
    host.querySelector('button').onclick = () => { host.innerHTML = wait; committee(host,g,kind); };
  });
}
function profile(g){
  const s = seat(g.id), w = g.who, n = g.num, base = s.href;
  const said = [...g.speech.map(x => ({k:'speech', s:x.q[0], d:x.d, t:x.t, id:x.id})), ...g.told].sort((a,b) => b.d.localeCompare(a.d)).slice(0,3);
  const scene = g.qa.length ? 'qa' : 'hear';
  const after = g.bills.filter(b => !b.pre);
  return block('담당 상임위','<div data-committee>'+wait+'</div>'+more(base+'/상임위','질의한 의원과 다른 상임위 보기'))
    +(has.발언(g) ? block('발언', (said.length ? said.map(x => toldCard(x,speaker(w))).join('') : sub(KINDS.find(k => k[0]===scene)[1])+rows(g[scene].slice(0,3).map(x => sceneRow(g,scene,x)).join('')))+more(base+'/발언','발언 모두 보기')) : '')
    +meetBlock(g)
    +(g.bills.length ? block('정부 법안', (after.length ? '' : note(startWord(w)+' 뒤에 낸 법안은 아직 없어요.')+sub(startWord(w)+' 전에 낸 법안'))+rows((after.length ? after : g.bills).slice(0,3).map(x => P().govRow(x)).join(''))+more(base+'/법안','법안 모두 보기')) : '')
    +(g.tasks.length ? block('국정과제', rows(g.tasks.slice(0,3).map(x => taskRow(g.id,x)).join(''))+more(base+'/국정과제','국정과제 모두 보기')) : '')
    +(g.asset ? block('재산', assetFacts(g)+assetHero(g.asset)+more(base+'/재산','재산 모두 보기')) : '')
    +mpBlock(g)
    +(g.none.length ? block('없는 기록','<dl class="gv-none">'+g.none.map(([k,why]) => `<div><dt>${esc(k)}</dt><dd>${esc(why)}</dd></div>`).join('')+'</dl>') : '');
}
const PAGES = {
  상임위:{title:g => g.who.name+' '+roleOf(g.who)+(roleOf(g.who)==='총리' ? '와' : '과')+' 국회 상임위',
    html:() => '<div data-committee>'+wait+'</div>', after:(root,g) => committee(root.querySelector('[data-committee]'),g,'seat')},
  발언:{title:g => g.who.name+' '+roleOf(g.who)+' 발언',
    html:(g,q) => P().searchBox(q.get('q')||'','발언, 행사, 질의자 검색')+'<div data-part="filters"></div><div data-part="list"></div>',
    update(g,q,put){
      const {count, chips, shown, countLine, moreButton, empty, PAGE} = P();
      const kinds = KINDS.filter(([k]) => g[k].length), kind = (kinds.find(([k]) => k===q.get('s'))||kinds[0])[0], scene = kind==='qa'||kind==='hear';
      const terms = words(q.get('q')||''), field = scene ? '' : q.get('f')||'', all = g[kind];
      const found = all.filter(x => matches(kind==='speech' ? x.t+' '+x.q.join(' ') : kind==='told' ? x.t+' '+x.s : x.q+' '+x.m, terms));
      const list = field ? found.filter(x => x.f===field) : found, now = count(found,'f'), n = shown('list',PAGE);
      const fields = [...count(all,'f').keys()].sort((a,b) => (a==='기타')-(b==='기타'));
      put('filters', '<div class="gv-kinds">'+UI.seg(kinds.map(([k,t]) => [k,'<span>'+t+' <b>'+num(g[k].length)+'</b></span>']), kind, 'data-kind')+'</div>'
        +(kind==='told' ? note(NOTES.told) : scene ? note(NOTES.qa) : '')+(scene ? '' : chips('field','분야',fields.map(k => [k,now.get(k)||0]),field)));
      const by = speaker(g.who), card = x => kind==='speech' ? P().speechGroup(x,by,terms,speechUrl) : toldCard(x,by,terms);
      put('list', countLine(KINDS.find(k => k[0]===kind)[1]+' '+num(list.length)+'건', terms.length||field)
        +(!list.length ? empty : (scene ? rows(list.slice(0,n).map(x => sceneRow(g,kind,x,terms)).join('')) : '<div class="pr-cards">'+list.slice(0,n).map(card).join('')+'</div>')+moreButton('list',list.length-n,PAGE)));
    }},
  법안:{title:g => (g.who.office==='국무총리' ? '국무조정실이' : UI.j(g.who.org,'이','가'))+' 낸 정부 법안',
    html(g){
      const w = g.who, word = startWord(w), after = g.bills.filter(b => !b.pre), before = g.bills.filter(b => b.pre);
      const list = items => '<div class="pr-accs">'+items.map(x => P().govDetail(x,[],[['낼 때 부처',esc(x.was||'')]])).join('')+'</div>';
      return `<p class="ui-cnt gv-cnt">${word} 뒤 ${num(after.length)}건 · ${word} 전 ${num(before.length)}건</p>`
        +(after.length ? list(after) : note(word+' 뒤에 낸 법안은 아직 없어요.'))
        +(before.length ? `<h2 class="gv-split">${day(w.since)} ${w.act ? '직무대행 시작' : '임명'}. 아래는 ${word} 전에 낸 법안이에요.</h2>`+list(before) : '')
        +note(NOTES.bill)+allBills(seat(g.id));
    }},
  국정과제:{title:g => UI.j(g.who.office==='국무총리' ? '국무조정실' : g.who.org,'이','가')+' 맡은 국정과제 '+g.tasks.length+'개',
    html:g => rows(g.tasks.map(x => taskRow(g.id,x)).join(''))+note(NOTES.task)},
  재산:{title:g => g.who.name+' '+roleOf(g.who)+' 재산',
    html:g => assetFacts(g)+'<div data-assets></div>'+out(g.asset.src.u,'공개 원문 찾기','재산'), after:(root,g) => drawAssets(root.querySelector('[data-assets]'),g.asset)},
  의원시절:{title:g => g.who.name+' '+roleOf(g.who)+' 의원 시절',
    html:g => P().mpPage.html(g), update:(g,q,put) => P().mpPage.update(g,null,q,put)},
};

/* ---- 직위 상세: 틀 ---- */
function rail(g, sec){
  const w = g.who, n = g.num, s = seat(g.id), pm = g.id==='pm', tag = sec ? 'p' : 'h1';
  const line = w.act ? w.act+' · '+day(w.since)+'부터 장관 직무대행' : w.wasOffice ? w.office+' · '+w.wasOffice+'으로 '+day(w.first||w.since)+' 임명' : w.office+' · '+day(w.since)+' 임명';
  const tags = [w.act && '직무대행', w.dpm, g.mp?.st==='now' && '의원 겸직', w.kept && '전 정부 임명, 유임'].filter(Boolean);
  const cell = (label, value, href) => `<div>${href ? `<a href="${esc(href)}">` : '<span>'}<em>${label}</em><b>${value}</b>${href ? '</a>' : '</span>'}</div>`;
  return `<div class="pr-rail"><header class="pg-hd pr-who"><div class="fact-head"><div class="ui-phd">${portrait(w.photo?.src,w.name,true)}<div class="ui-tx"><${tag} class="ui-q">${esc(w.name)}</${tag}><span class="ui-s">${esc(line)}</span>${tags.length ? '<span class="gv-tags">'+tags.map(t => UI.tag(esc(t))).join('')+'</span>' : ''}</div></div></div></header>`
    +(w.act ? `<p class="gv-vacant" role="note">${esc(w.office)}은 공석이에요. ${esc(w.name)} ${esc(w.act.split(' ').at(-1))}이 ${day(w.since)}부터 직무를 대행해요.</p>` : '')
    +`<nav class="pr-nav" aria-label="${esc(s.slug)} 기록">${SECS.filter(([k]) => has[k](g)).map(([k,t]) => `<a class="ps-chip" href="${s.href}${k?'/'+k:''}"${k===sec?' aria-current="page"':''}>${t}</a>`).join('')}</nav>`
    +'<div class="ui-3 pr-num">'+cell('연설·보도자료',num(n.speech+n.told)+'건',n.speech+n.told && s.href+'/발언')+cell('국회 답변',num(n.qa)+'건',n.qa && s.href+'/발언?s=qa')
    +(pm ? cell('주재한 국무회의',num(n.meet)+'회',n.meet && s.href+'?at=meet') : cell('정부 법안',num(n.bill)+'건',g.bills.length && s.href+'/법안'))+'</div></div>';
}
function drawSeat(root, g, sec, query){
  const s = seat(g.id), {MEET_PAGE, meetRow, moreButton, shown, wire, jump, showCurrentChip} = P();
  /* 자료가 없는 구역 주소는 프로필로 돌린다 */
  if (sec && !has[sec](g)){ sec = ''; history.replaceState(history.state,'',s.href); }
  const page = PAGES[sec], title = page ? page.title(g) : g.who.name+' '+officeOf(g.who);
  root.dataset.sec = sec; root.setAttribute('aria-label',title); setTitle(title);
  const own = page?.html(g,query)||'';
  root.innerHTML = rail(g,sec)+'<div class="pr-main">'+(page ? (/^<h1/.test(own) ? '' : `<h1 class="ui-h1">${esc(title)}</h1>`)+own : profile(g))+sources(g)+'</div>';
  page?.after?.(root,g);
  if (!sec) committee(root.querySelector('[data-committee]'),g,'seatCard');
  const kinds = KINDS.filter(([k]) => g[k].length);
  wire(root, {path:s.href+(sec ? '/'+sec : ''), query, kind0:kinds[0]?.[0], update(put){
    page?.update?.(g,query,put);
    if (!sec && g.meet.length){
      const n = shown('meet',3);
      put('meet', rows(g.meet.slice(0,n).map(x => meetRow({...x, by:''},true)).join(''))+moreButton('meet',g.meet.length-n,MEET_PAGE).replace('건 더','회 더'));
    }
  }});
  showCurrentChip(root);
  if (query.get('at')==='meet') jump(root,'#gvMeet');
}

/* ---- 총리·장관 발언 모아 보기 ---- */
function drawAll(root, L, G, query){
  const {searchBox, shown, moreButton, countLine, empty, wire, PAGE} = P(), who = new Map(G.seats.map(s => [s.id,s]));
  root.innerHTML = '<div class="pr-main"><h1 class="ui-h1">총리·장관 발언</h1>'+UI.recordSwitch('speech','gov')
    +'<div data-part="filters"></div><div data-part="list"></div>'
    +P().sourceBox(['연설문·보도자료: <a href="https://www.korea.kr/" target="_blank" rel="noopener">대한민국 정책브리핑</a>. 공공누리 1유형과 4유형이 섞여 있어요. 짧은 문장만 싣고 전문은 원문으로 이어요.', NOTES.told,
      '지금 자리를 맡은 뒤의 연설과 전한 말 가운데 가장 최근 '+num(L.rows.length)+'건이에요. 국회 답변은 각 직위 화면에 있어요.'], L.gen, '출처 · 수집 범위')+'</div>';
  wire(root, {path:BASE+'/발언', query, update(put){
    const org = query.get('부처')||'', picked = SEATS.find(s => s.slug===org), n = shown('list',PAGE);
    const list = org ? L.rows.filter(x => x.i===picked?.id) : L.rows;
    put('filters', '<select class="pr-select" id="gvOrg" data-q="부처" aria-label="부처"><option value="">총리와 부처 모두</option>'+SEATS.map(s => `<option${s===picked?' selected':''}>${s.slug}</option>`).join('')+'</select>'
      +(picked ? more(picked.href+'/발언',esc(picked.slug)+' 발언 모두 보기') : ''));
    put('list', countLine(num(list.length)+'건',org)+(list.length ? '<div class="pr-cards">'+list.slice(0,n).map(x => {
      const s = who.get(x.i);
      return toldCard(x,UI.speaker({name:s.name, line:officeOf(s), photo:s.photo, href:seat(x.i).href}));
    }).join('')+'</div>'+moreButton('list',list.length-n,PAGE) : org ? '<div class="ui-empty"><b>최근 '+num(L.rows.length)+'건 안에는 없어요.</b><button class="ui-btn sm" type="button" data-clear>조건 지우기</button></div>' : empty));
  }});
}

function render(app, slug, sec, query){
  const {stage, readQuery} = P(), retry = () => render(app,slug,sec,query), what = '정부 기록';
  if (!slug){
    setTitle('총리·장관');
    return stage(app, {kind:'gov', sec:'', label:'총리·장관', what, cls:'pg gov-list', pg:'gov', files:['gov'], draw:drawList, retry});
  }
  if (slug==='발언'){
    setTitle('총리·장관 발언');
    return stage(app, {kind:'gov', sec:'발언', label:'총리·장관 발언', what, cls:'pg pres gov-all', files:['gov-latest','gov'], draw:(root,L,G) => drawAll(root,L,G,readQuery(query)), retry});
  }
  const s = SEATS.find(x => x.slug===slug);
  setTitle(s ? s.slug : '총리·장관');
  if (s) return stage(app, {kind:'gov', sec:SECS.some(x => x[0]===sec) ? sec : '', label:s.slug, what, cls:'pg pres gov-seat', files:['gov/'+s.id],
    draw:(root,g) => drawSeat(root,g,SECS.some(x => x[0]===sec) ? sec : '',readQuery(query)), retry});
  /* 줄임말이나 옛 부처 이름으로 온 주소는 지금 자리로 잇는다 */
  stage(app, {kind:'gov', sec:'', label:'총리·장관', what, cls:'pg gov-list', pg:'gov', files:['gov'], retry, draw(root,G){
    const hit = G.seats.find(x => x.alias?.includes(slug));
    if (hit) location.replace(BASE+'/'+hit.slug+(sec ? '/'+sec : ''));
    else root.innerHTML = '<div class="ui-empty"><b>찾는 자리가 없어요.</b><a class="ui-btn sm" href="'+BASE+'">총리·장관 명단 보기</a></div>';
  }});
}
window.DogamGov = {render, SEATS, seat, seatByName};
})();
