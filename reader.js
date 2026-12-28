/* ══════════════════════════════════════════════════════════════════
   정치인 도감 · 오른쪽 원문 창
   ──────────────────────────────────────────────────────────────────
   기사, 회의록, 국회 영상, 정부 발표의 원문 링크를 그냥 누르면 이 화면을 떠나지 않고 오른쪽 창에 띄운다.
   Cmd·Ctrl·Shift나 가운데 단추로 누르면 브라우저가 하던 대로 새 탭에 연다.
   방식은 Business Research Center의 원문 창과 같다(weekly-biz-research: NewsReader.tsx, news-fit.ts, news-slide.ts).
     · 창은 화면 오른쪽 밖에서 들어오고, 보던 화면은 남은 왼쪽으로 모인다. 누른 줄의 높이는 그대로다.
     · 창 크기가 바뀌면 배율만 바꾼다. 주소를 바꾸면 처음부터 다시 받아 읽던 자리를 잃는다.
     · 언론사가 막아 둔 원문은 우회하지 않는다. 그런 링크에는 '새 창' 표시를 달고, 누르면 브라우저가 하던 대로 새 탭에 연다.
       표를 아직 못 받았을 때 누른 것만 창을 먼저 열고, 창에 띄울 수 없으면 가진 글과 새 창 단추를 보여 준다.
   도감에는 서버가 없어서, 언론사가 허락하는지와 언론사 주소는 미리 확인한 표(press/)에서 읽는다(scripts/build_reader.mjs).
   ══════════════════════════════════════════════════════════════════ */
(() => {
'use strict';

/* ---------- 규칙. 브라우저 없이 시험한다(tests/reader.test.mjs) ---------- */
/* 원문이 있는 공식 사이트. 표를 기다리지 않고 바로 연다. fit은 기사와 같은 뜻이고, phone은 손가락으로 쓰는 기기에 여는 주소다(정책브리핑은 휴대폰에도 넓은 페이지를 보낸다) */
const OFFICIAL = {
  'record.assembly.go.kr': {kind:'minutes', name:'국회 회의록', at:/^\/assembly\/viewer\/minutes\//, f:1, w:null, plain:true},
  'w3.assembly.go.kr': {kind:'video', name:'국회 영상회의록', at:/\/player\.do$/, f:1, w:null, plain:true},
  'www.korea.kr': {kind:'gov', name:'정부 발표 원문', at:/View\.do$/, f:1, w:980, fit:[1290,100,819,1250,20], phone:'m.korea.kr'},
  'www.president.go.kr': {kind:'gov', name:'대통령실 원문', at:/^\/speeches\/[\w-]+$/, f:0},
};
const GOOGLE = /^\/(?:rss\/)?articles\/([\w-]+)/;
/* 옛 엔진(full/)이 그린 기사 링크. 의안, 검색, 블로그, 홈페이지 링크는 하던 대로 새 탭에 연다 */
const ENGINE_PRESS = 'a.qxart,a.nrow,a.cmn,a.dg-press-link,.qnews a,.qcnews a';
const parse = u => {try{return new URL(u);}catch{return null;}};

function kindOf(href, article){
  const u = parse(href); if(!u||!/^https?:$/.test(u.protocol)) return '';
  const o = Object.hasOwn(OFFICIAL,u.hostname) && OFFICIAL[u.hostname];
  if(o) return o.at.test(u.pathname) ? o.kind : '';
  if(u.hostname==='news.google.com') return GOOGLE.test(u.pathname) ? 'press' : '';
  return article ? 'press' : '';
}
/* 창에 넣을 주소. https 화면 안에는 https 페이지만 들어간다. 우리 화면을 우리 안에 넣지 않는다 */
function frameUrl(raw, host){
  const u = parse(String(raw).replace(/^http:/i,'https:'));
  return u && u.protocol==='https:' && u.host!==host && !u.username && !u.password ? u.href : null;
}
/* 구글 기사 번호를 짧은 글자로 바꾼다. scripts/build_reader.mjs와 같아야 한다 */
function keyOf(text){
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for(let i=0;i<text.length;i++){const c = text.charCodeAt(i); a = Math.imul(a^c,2654435761); b = Math.imul(b^c,1597334677);}
  a = Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);
  b = Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return (4294967296*(2097151&b)+(a>>>0)).toString(36);
}
const shardOf = key => key.slice(-1);
/* 같은 기사의 좁은 화면용 주소. 규칙은 언론사마다 [정규식, 바꿀 글] 하나다 */
function narrowed(rule, url){
  if(!rule) return null;
  const from = url.replace(/^http:/i,'https:').replace(/#.*$/,''), to = from.replace(new RegExp(rule[0]),rule[1]);
  return to!==from && /^https:\/\//.test(to) ? to : null;
}

const LARGEST = 24, LEAST = 11, MARGIN = 16, SMALLEST = .7, ASSUMED = 1200;
const FLOWS = {kind:'flows',column:640,text:18}, SHARED = {kind:'flows',column:600,text:16}, PLAIN = {kind:'plain'};
/* 어느 페이지를 어떻게 놓을지는 기사마다 한 번만 정한다. 그래서 창 폭은 보지 않는다
   row: f 1 띄울 수 있다 · 0 막아 두었다 · 2 모른다, w 페이지가 밝힌 폭, n 좁은 화면 규칙, fit 폭이 굳은 페이지에서 글이 놓인 자리 */
function pageFor(src, row, touch){
  if(row.plain) return {address:src, layout:PLAIN};
  if(touch && row.phone){const u = new URL(src); u.hostname = row.phone; return {address:u.href, layout:FLOWS};}
  if(!touch && row.fit){const [width,from,to,head,text] = row.fit; return {address:src, layout:{kind:'fixed',width,from,to,head:head||to,text}};}
  const small = narrowed(row.n,src);
  if(small) return {address:small, layout:new URL(small).pathname.endsWith('/articleViewAmp.html') ? SHARED : FLOWS};
  const width = row.f===1 ? row.w??null : ASSUMED;
  return {address:src, layout:touch||width===null ? FLOWS : {kind:'declared',width}};
}
/* 폭과 배율. start는 처음에 왼쪽에서 건너뛸 만큼이다 */
function fitPage(room, layout){
  if(layout.kind==='plain') return {width:room, scale:1, start:0};
  if(layout.kind==='flows'){const scale = Math.max(1,Math.min(LARGEST/layout.text,room/layout.column)); return {width:room/scale, scale, start:0};}
  if(layout.kind==='declared'){const scale = Math.min(1,Math.max(SMALLEST,room/layout.width)); return {width:room/scale, scale, start:0};}
  const {width,from,to,head,text} = layout, across = end => room/(end-from+2*MARGIN);
  const scale = Math.min(LARGEST/text,across(to),Math.max(LEAST/text,across(head)));
  return {width:Math.max(width,room/scale), scale, start:Math.max(0,from-MARGIN)};
}
/* 표에서 찾은 것으로 여는 자리를 정한다. 'side' 오른쪽 창, 'out' 새 탭, '' 아직 모른다.
   재 봤지만 뜨는지 확인하지 못한 곳(f 2)은 빈 창이 될 수 있어서 새 탭이다. 표에 없는 새 언론사는 창에서 열어 본다 */
function placeOf(href, hosts, links){
  const u = parse(href); if(!u) return '';
  if(Object.hasOwn(OFFICIAL,u.hostname)) return OFFICIAL[u.hostname].f ? 'side' : 'out';
  const google = u.hostname==='news.google.com';
  if(!hosts||google&&!links) return '';
  const url = google ? links[keyOf(GOOGLE.exec(u.pathname)?.[1]||'')] : href;   // 앞에 !가 있으면 그 기사만 막힌 곳이고, 주소로 읽히지 않아 새 탭이 된다
  if(!url||!frameUrl(url,'')) return 'out';
  const row = hosts.h[parse(url).hostname]; return row&&row[0]!==1 ? 'out' : 'side';
}
const plainPress = e => e.button===0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
/* 화면 폭으로 갈리는 스타일을, 창에 가려진 만큼 좁은 화면으로 읽게 한다 */
const WIDTH = /\((min|max)-width:\s*([\d.]+)px\)/g;
const shifted = (query, by) => query.replace(WIDTH,(all,side,n) => `(${side}-width: ${Number(n)+by}px)`);

const rules = {kindOf,frameUrl,keyOf,shardOf,placeOf,narrowed,pageFor,fitPage,plainPress,shifted};
if(typeof document==='undefined'){globalThis.DogamReader = {rules}; return;}

/* ---------- 표 ---------- */
const PATIENCE = 3000;   // 확인이 이보다 늦으면 기다리지 않고 원래 페이지를 연다
const SETTLED = 4000, LONG = 20000;    // 광고까지 다 받아야 끝나는 페이지가 많다. 이쯤이면 읽을 수 있다. 회의록 전문과 영상은 다 올 때까지 기다린다
const files = new Map(), got = {};   // got: 다 받은 표. 누르는 순간에 기다리지 않고 읽는다
function file(name){
  if(!files.has(name)) files.set(name, fetch(`press/${name}.json?v=${encodeURIComponent(window.LOCAL_V||'')}`).then(r => {if(!r.ok) throw new Error(r.status); return r.json();}).then(t => got[name] = t).catch(() => {files.delete(name); return null;}));
  return files.get(name);
}
async function lookup(href){
  const u = parse(href); let url = href;
  if(Object.hasOwn(OFFICIAL,u.hostname)) return {url, row:OFFICIAL[u.hostname]};
  const id = u.hostname==='news.google.com' && GOOGLE.exec(u.pathname)?.[1];
  const key = id && keyOf(id), [table,shard] = await Promise.all([file('hosts'), key && file('g-'+shardOf(key))]);
  if(id){url = shard?.[key]; if(!url) return {url:href, row:{f:0, google:true}}; if(url[0]==='!') return {url:url.slice(1), row:{f:0}};}
  const row = table?.h[new URL(url).hostname];
  return {url, row:row ? {f:row[0], w:row[1], n:row[2]==null ? null : table.r[row[2]], fit:row[3]} : {f:2}};
}

const shardFor = href => {const u = parse(href), id = u?.hostname==='news.google.com' && GOOGLE.exec(u.pathname)?.[1]; return id ? 'g-'+shardOf(keyOf(id)) : '';};
const placeNow = href => placeOf(href,got.hosts,got[shardFor(href)]);

/* ---------- '새 창' 표시. 창에 띄울 수 없는 원문은 누르기 전에 알 수 있게 한다 ---------- */
const asked = new WeakMap();   // 이미 본 링크와 그때의 주소
const outs = new WeakMap();    // 새 창 표시를 단 링크와 그 주소. 주소를 언론사 것으로 바꾼 뒤에도 새 탭으로 연다
function tell(a){
  if(a.querySelector('.rd-out')) return;
  const tag = a.ownerDocument.createElement('span'); tag.className = 'rd-out'; tag.textContent = '새 창';
  (a.querySelector('.qxt,.nt,.nt2,.t2')||a).append(' ',tag);
  const name = a.getAttribute('aria-label'); if(name&&!/새 창/.test(name)) a.setAttribute('aria-label',name+' (새 창)');
}
function check(a){
  const hit = linkOf(a); if(!hit||asked.get(a)===a.href) return;
  const href = a.href, at = placeNow(href);
  if(at){
    asked.set(a,href); if(at!=='out') return;
    const url = got[shardFor(href)]?.[keyOf(GOOGLE.exec(new URL(href).pathname)?.[1]||'')]; if(url){a.href = url.replace(/^!/,''); asked.set(a,a.href);}   // 언론사 주소를 알면 구글을 거치지 않는다
    outs.set(a,a.href); tell(a); return;
  }
  asked.set(a,href);
  const need = ['hosts',shardFor(href)].filter(Boolean);
  Promise.all(need.map(file)).then(t => {asked.delete(a); if(t.every(Boolean)&&a.isConnected) check(a);});
}
function mark(node){if(node.nodeType!==1) return; if(node.matches('a[target=_blank]')) check(node); else for(const a of node.querySelectorAll('a[target=_blank]')) check(a);}

/* ---------- 화면 ---------- */
const root = document.documentElement;
// 원문 페이지가 이 화면을 다른 곳으로 옮기거나 알림창을 띄우지 못하게 한다. 새 창 링크와 로그인은 된다
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';
const SLIDE = {duration:200, easing:'ease'};
const narrow = matchMedia('(max-width:900px)');
const isFull = () => narrow.matches || root.dataset.ui!=='web';
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, props={}, ...kids) => {const x = Object.assign(document.createElement(tag),props); x.append(...kids); return x;};
let now = null;      // 열린 창
let turn = 0;        // 늦게 온 확인 결과가 다른 원문을 덮지 않게 한다

/* 링크 하나에서 창에 적을 것을 읽는다. 화면이 달아 둔 값(data-rd-*)이 먼저다 */
const clean = s => String(s||'').replace(/\s*↗\s*/g,' ').replace(/\(새 (창|탭)\)/g,'').replace(/\s+/g,' ').trim();
function describe(a, kind){
  const said = q => clean(a.querySelector(q)?.textContent), d = a.dataset, card = a.closest('article,.qc,.qx,.qcbox,.qitem,.ui-sheet .ui-sbd');
  let title = clean(d.rdT)||said('.qxt,.nt,.nt2,.t2'), meta = clean(d.rdM)||said('.qxs,.ns,.s2')||[said('.nsrc'),said('.nd')].filter(Boolean).join(' · ');
  if(!title&&a.matches('.dg-press-link')){title = clean(a.title); meta = clean(a.getAttribute('aria-label')).split(' · ')[0];}
  /* 엔진의 회의록 링크에는 이름이 없다. 바로 위 머리글(앞뒤 맥락 · 국회운영위원회 2025-11-06)에서 읽는다 */
  const meeting = !title&&kind==='minutes' && /· (\S+위원회) ([\d-]{10})/.exec(clean(card?.querySelector('.qxh')?.textContent));
  if(meeting){title = meeting[1]+' 국정감사 회의록'; meta = '국회 회의록 · '+meeting[2];}
  const press = ' - '+meta.split(' · ')[0]; if(press.length>3&&title.endsWith(press)) title = title.slice(0,-press.length);   // 구글 뉴스 제목 끝의 매체 이름
  const text = clean(card?.querySelector('[data-quote] .qc-bd,blockquote,.qxc.now p,.cx.now p,.cx.now .cxq')?.textContent), host = new URL(a.href).hostname;
  return {href:a.href, kind, title:title||(Object.hasOwn(OFFICIAL,host) ? OFFICIAL[host].name : '기사 원문'), meta, quote:text.replace(/^[“"]|[”"]$/g,'').slice(0,600)};
}

const CROSS = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';
function build(){
  const title = el('h2',{id:'reader-title',tabIndex:-1},el('small'),el('span')), out = el('a',{target:'_blank',rel:'noopener noreferrer',textContent:'새 창으로 열기'});
  const x = el('button',{type:'button',title:'닫기 (Esc)',innerHTML:CROSS}); x.setAttribute('aria-label','원문 닫기'); x.addEventListener('click',() => close());
  const box = el('section',{className:'reader',id:'reader'},el('header',{},title,out,x),el('div',{className:'reader-body'}));
  box.setAttribute('aria-labelledby','reader-title');
  return {box, title, out, body:box.lastChild};
}
/* 막아 둔 원문. 가진 글을 보여 준다 */
function refused(item, row){
  const why = row.google ? '이 기사는 구글 뉴스를 거쳐야 열려서 이 화면 안에서 볼 수 없어요.' : item.kind==='press' ? '이 언론사의 원문은 이 화면 안에서 볼 수 없어요.' : '이 사이트의 원문은 이 화면 안에서 볼 수 없어요.';
  return el('div',{className:'reader-text'},
    el('p',{className:'reader-why',textContent:why+' 새 창으로 열어 주세요.'}), el('h3',{textContent:item.title}),
    ...(item.quote ? [el('small',{textContent:'도감에 실린 부분'}), el('p',{textContent:'“'+item.quote+'”'})] : []),
    el('a',{className:'reader-open',href:item.url,target:'_blank',rel:'noopener noreferrer',textContent:'원문 새 창으로 열기'}));
}
/* 원문 한 장. 창 크기가 바뀌면 배율만 바뀐다. iframe은 그대로라 다시 받지 않고 읽던 자리도 남는다 */
function page(src, row, name, note){
  const fit = pageFor(src,row,matchMedia('(pointer:coarse)').matches), layout = fit.layout, address = frameUrl(fit.address,location.host)||src, frame = el('iframe',{title:name,referrerPolicy:'no-referrer',allow:'fullscreen'});
  frame.setAttribute('sandbox',SANDBOX);
  const sheet = el('div',{className:'reader-sheet'},frame), view = el('div',{className:'reader-page'},sheet); let seen = 0;
  const loaded = () => {note.textContent = row.f===2 ? '화면이 비어 있으면 위의 ‘새 창으로 열기’를 눌러 주세요.' : '';};
  const place = room => {
    if(!room||room===seen) return; seen = room;
    const {width,scale,start} = fitPage(room,layout);
    sheet.style.width = width*scale+'px'; frame.style.width = width+'px'; frame.style.height = 100/scale+'%'; frame.style.transform = scale===1 ? '' : `scale(${scale})`;
    view.scrollTo({left:start*scale,behavior:'instant'});
  };
  const watch = new ResizeObserver(([entry]) => place(entry.contentRect.width)); watch.observe(view);
  const timer = setTimeout(loaded,row.plain ? LONG : SETTLED);
  frame.addEventListener('load',loaded);
  frame.src = address;   // 화면에 붙이기 전에 넣는다. 나중에 바꾸면 뒤로 가기가 그 안을 되돌린다
  return {view, end(){watch.disconnect(); clearTimeout(timer);}};
}
async function show(item){
  const mine = ++turn, {title,out,body} = now;
  now.end?.(); now.end = null;
  title.firstChild.textContent = item.meta; title.firstChild.hidden = !item.meta; title.lastChild.textContent = item.title; out.href = item.href;
  const note = el('p',{className:'reader-note',textContent:item.kind==='minutes' ? '회의록 전문을 여는 중이에요. 길어서 몇 초 걸려요.' : '원문을 여는 중이에요.'}); note.setAttribute('role','status');
  body.replaceChildren(note);
  const found = await Promise.race([lookup(item.href), new Promise(r => setTimeout(r,PATIENCE,null))]).catch(() => null) || {url:item.href, row:/^https:\/\/news\.google\./.test(item.href) ? {f:0,google:true} : {f:2}};
  if(mine!==turn||!now||now.leaving) return;
  item.url = found.url; out.href = found.url;
  const src = found.row.f===0 ? null : frameUrl(found.url,location.host);
  if(!src){body.replaceChildren(refused(item,found.row)); return;}
  const sheet = page(src,found.row,`원문: ${item.title}`,note);
  now.end = sheet.end; body.append(sheet.view);
}

/* ---------- 배치 ---------- */
/* 화면 폭으로 갈리는 규칙의 문턱을 창 폭만큼 옮긴다. 모든 화면이 좁은 창에서 쓰던 배치를 그대로 쓴다 */
const queries = new Map(); let squeezed = 0;
function squeeze(by){
  const visit = list => {for(const rule of list){
    if(rule.media){
      const was = queries.get(rule)??rule.media.mediaText;
      if(was.includes('-width')){queries.set(rule,was); const next = by ? shifted(was,by) : was; if(rule.media.mediaText!==next) rule.media.mediaText = next;}
    }
    if(rule.cssRules?.length) visit(rule.cssRules);
  }};
  if(by===squeezed&&!by) return;
  squeezed = by;
  for(const sheet of document.styleSheets){let list; try{list = sheet.cssRules;}catch{continue;} if(sheet.ownerNode?.id!=='readerCss') visit(list);}
  if(!by) queries.clear();
}
/* 화면을 그리다 새로 들어온 스타일도 같은 폭으로 읽게 한다 */
const styles = new MutationObserver(list => {if(squeezed&&list.some(m => [...m.addedNodes].some(n => /^(STYLE|LINK)$/.test(n.nodeName)))){const by = squeezed; squeeze(by); setTimeout(() => squeezed===by&&squeeze(by),400);}});

function arrange(){
  const on = now&&!now.leaving, full = on&&isFull();
  if(on) root.dataset.reader = full ? 'full' : 'side'; else delete root.dataset.reader;
  squeeze(on&&!full ? Math.round(now.box.offsetWidth) : 0);
  /* 다 덮는 창에서는 뒤의 화면으로 넘어가지 않는다 */
  const back = full ? [...document.body.children].filter(x => x!==now.box&&!x.inert&&!/^(SCRIPT|STYLE)$/.test(x.nodeName)) : [];
  if(full){for(const x of back) x.inert = true; now.inert.push(...back); now.box.setAttribute('role','dialog'); now.box.setAttribute('aria-modal','true');}
  else if(now){for(const x of now.inert.splice(0)) x.inert = false; now.box.removeAttribute('role'); now.box.removeAttribute('aria-modal');}
  if(!full){busy = true; dispatchEvent(new Event('resize')); busy = false;}   // 머리말 높이, 지도, 엔진 높이를 다시 잰다
}
let busy = false;
addEventListener('resize',() => {
  if(busy||!now||now.leaving) return;
  arrange(); if(isFull()&&!now.pushed){enter(); now.title.focus({preventScroll:true});}   // 옆 창이 다 덮는 창으로 바뀌었다
});

const frameOf = x => x.ownerDocument!==document ? x.ownerDocument.defaultView?.frameElement : null;
function topOf(x){let y = x.getBoundingClientRect().top; for(let f = frameOf(x);f;f = frameOf(f)) y += f.getBoundingClientRect().top; return y;}
function* scrollers(x){for(let p = x;p;p = p.parentElement||frameOf(p)) if(p!==document.body&&p!==root&&p.scrollHeight>p.clientHeight+1&&/auto|scroll/.test(getComputedStyle(p).overflowY)) yield p;}
/* 누른 줄을 같은 높이에 둔다 */
function putBack({mark,top}){
  if(!mark?.isConnected) return;
  for(const p of scrollers(mark)){const by = topOf(mark)-top; if(Math.abs(by)>=1) p.scrollTop += by;}
  const by = topOf(mark)-top; if(Math.abs(by)>=1) scrollBy({top:by,behavior:'instant'});
}
/* 배치가 바뀐 뒤에도 0.5초쯤은 목록이 조금씩 다시 접힌다. 그동안 줄을 붙잡고, 사람이 화면을 움직이면 바로 놓는다 */
let holding = null;
function letGo(){holding = null;}
for(const type of ['wheel','touchmove','pointerdown','keydown']) addEventListener(type,letGo,{passive:true,capture:true});
function keep(hold, each){
  const mine = holding = {}, until = performance.now()+600;
  const step = () => {if(holding!==mine) return; putBack(hold); each?.(); if(performance.now()<until) requestAnimationFrame(step); else holding = null;};
  step();
}
const spot = mark => ({mark, top:topOf(mark)});
const places = mark => ({y:scrollY, boxes:[...scrollers(mark)].map(p => [p,p.scrollTop])});
const same = (a, b) => Math.abs(a.y-b.y)<2 && a.boxes.length===b.boxes.length && a.boxes.every(([p,y],i) => p===b.boxes[i][0]&&Math.abs(y-b.boxes[i][1])<2);
/* 목록을 옮겨 두었으면 지금 맨 위에 보이는 것을 붙잡는다 */
function inView(){
  const y = topOf(now.link); if(now.link.isConnected&&y>0&&y<innerHeight) return now.link;
  const head = document.querySelector('header.top')?.getBoundingClientRect().bottom||0, main = document.getElementById('app')?.getBoundingClientRect();
  const x = main && document.elementFromPoint(main.left+main.width/2,head+60); return x&&x.closest('#app') ? x : null;
}

/* ---------- 움직임. 창이 오른쪽 밖에서 들어오고, 남는 화면이 같은 빠르기로 밀린다 ---------- */
const PUSHED = 'header.top>.wrap,nav.tabs>.wrap,#app,#foot';
const lefts = () => new Map([...document.querySelectorAll(PUSHED)].map(x => [x,x.getBoundingClientRect()]).filter(([,b]) => b.width));
function slide(before, box, leaving, done){
  if(still()){done?.(); return;}
  for(const [x,was] of before){const is = x.getBoundingClientRect(), by = was.left-is.left; if(is.width&&Math.abs(by)>=1) x.animate([{transform:`translateX(${by}px)`},{transform:'none'}],SLIDE);}
  const w = box.offsetWidth, move = box.animate(leaving ? [{transform:'none'},{transform:`translateX(${w}px)`}] : [{transform:`translateX(${w}px)`},{transform:'none'}],{...SLIDE,fill:leaving ? 'forwards' : 'none'});
  if(done) move.onfinish = done;
}

/* ---------- 열고 닫기 ---------- */
function light(link){
  for(const d of [document,frameOf(link) ? link.ownerDocument : null]) d?.querySelectorAll('[data-reading]').forEach(x => {x.removeAttribute('data-reading'); if(x.matches('a')) x.removeAttribute('aria-current');});
  if(!now||now.leaving) return;
  link.setAttribute('aria-current','true'); link.setAttribute('data-reading',''); link.closest('article,li')?.setAttribute('data-reading','');
}
function open(item, link, byKeyboard){
  const again = now&&!now.leaving;
  if(!again){
    if(now){now.box.getAnimations().forEach(a => a.cancel()); now.box.remove(); now = null;}
    const hold = spot(link), start = places(link), before = lefts();
    now = {...build(), inert:[], start, pushed:false, key:null, sheet:Boolean(link.closest('.ui-sheet'))};
    now.link = link; now.path = pathOf(location.href); now.watch = setInterval(follow,250); document.body.append(now.box); styles.observe(document.head,{childList:true});
    arrange();
    const mine = now; keep(hold,() => {mine.settled = places(link);});
    slide(before,now.box,false);
    if(isFull()) enter();
  } else now.link = link;
  light(link); show(item);
  if(byKeyboard||isFull()) now.title.focus({preventScroll:true});   // 마우스로 열었을 때는 목록에 둔 초점을 옮기지 않는다
}
function close({fromPop=false, moved=false}={}){
  if(!now||now.leaving) return;
  const {box,link,start,settled,pushed} = now, active = document.activeElement;
  const back = !moved&&(!active||active===document.body||active===link||box.contains(active)||active===frameOf(link));
  const home = !moved&&settled&&link.isConnected&&same(places(link),settled), mark = moved||home ? null : inView(), hold = mark&&spot(mark), before = lefts();
  now.leaving = true; clearInterval(now.watch); if(pushed) last = location.href; now.end?.(); turn++; box.inert = true; styles.disconnect(); letGo();
  const gone = now;
  arrange(); light(link);
  if(home){for(const [p,y] of start.boxes) p.scrollTop = y; scrollTo({top:start.y,behavior:'instant'});}
  else if(hold) keep(hold);
  slide(moved ? new Map() : before,box,true,() => {box.remove(); if(now===gone) now = null;});
  if(pushed&&!fromPop) leave(gone);
  if(back&&link.isConnected) link.focus({preventScroll:true});
}

/* ---------- 뒤로 가기. 다 덮는 창은 뒤로 가기로 닫힌다. 옆에 두는 창은 방문 기록을 만들지 않는다 ---------- */
const under = state => JSON.stringify(state||{});
let skip = null;   // 우리가 부른 이동. 바로 그 자리에 닿았을 때만 화면의 다른 처리를 건너뛴다
let last = location.href;   // 다 덮는 창을 마지막으로 닫은 주소
if(history.state?.dgReader){const {dgReader,...rest} = history.state; try{history.replaceState(rest,'');}catch{}}   // 창을 연 채 새로 고친 화면
function enter(){
  now.key = window.navigation?.currentEntry?.key||null; now.under = under(history.state);
  try{history.pushState({...history.state,dgReader:1},''); now.pushed = true;}catch{}
}
function leave(gone){
  skip = {under:gone.under, until:Date.now()+1500};
  /* 원문 안에서 링크를 따라갔으면 그 기록이 앞에 쌓여 있다. 열기 전 자리로 한 번에 간다 */
  try{if(gone.key&&window.navigation?.traverseTo){const r = navigation.traverseTo(gone.key); r.committed?.catch(() => {}); r.finished?.catch(() => {});} else history.back();}catch{skip = null;}
}
addEventListener('popstate',e => {
  const mine = skip&&skip.under===under(e.state)&&Date.now()<skip.until, open = now&&!now.leaving; skip = null;
  if(mine){e.stopImmediatePropagation(); return;}
  if(open&&now.pushed&&!e.state?.dgReader){e.stopImmediatePropagation(); close({fromPop:true}); return;}
  /* 닫은 창의 자리로 앞으로 갔다. 창을 되살리지 않고 보던 자리로 돌아간다. 열려 있던 시트도 그대로 둔다 */
  if(!open&&e.state?.dgReader&&location.href===last){
    e.stopImmediatePropagation(); const {dgReader,...rest} = e.state; skip = {under:under(rest), until:Date.now()+1500}; history.back();
  }
},true);
const pathOf = url => {try{return decodeURIComponent(new URL(url).hash).split('?')[0];}catch{return url;}};
/* 다른 화면이나 다른 사람으로 옮기면 닫는다. 기록만 바꾸는 이동(replaceState)은 알림이 없어서 열려 있는 동안 주소를 본다 */
function follow(){if(now&&!now.leaving&&pathOf(location.href)!==now.path){now.pushed = false; close({moved:true});}}
addEventListener('hashchange',follow,true);

/* ---------- 누르기 ---------- */
const linkOf = t => {const a = t?.closest?.('a[href]'); if(!a||a.closest('.reader')||a.target!=='_blank') return null; const kind = kindOf(a.href,a.dataset.rd!==undefined||a.matches(ENGINE_PRESS)); return kind ? [a,kind] : null;};
const CONTROLS = 'a,button,input,textarea,select,label,summary,dialog,iframe,svg,article,[role],[tabindex],.ui-sheet,.ui-dim,.reader,#dg-chat,[data-reading]';
const blank = t => Boolean(t?.closest)&&!t.closest(CONTROLS);
/* reader.css에도 같은 모양이 있다. 엔진 안에는 그 파일이 없다 */
const OUT_STYLE = '.rd-out{display:inline-block;flex:none;margin-left:4px;padding:0 5px;border:1px solid var(--rule,#ccc);border-radius:4px;color:var(--ink2,#555);font-size:11px;font-weight:500;line-height:16px;letter-spacing:0;white-space:nowrap;text-decoration:none;vertical-align:1px}';
function attach(doc){
  if(doc.dgReader) return; doc.dgReader = true; let from = null;
  /* 엔진에는 이 화면의 스타일이 없다. 읽는 중 표시만 넣고, 새 창을 뜻하던 화살표를 뺀다 */
  if(doc!==document) doc.head.append(Object.assign(doc.createElement('style'),{textContent:'a[data-reading]{background:var(--accent-soft,rgb(80 120 200/18%));border-radius:4px}a[href*="record.assembly.go.kr"] .ic-sm{display:none}'+OUT_STYLE}));
  doc.addEventListener('click',e => {
    const hit = plainPress(e)&&!e.defaultPrevented&&linkOf(e.target);
    if(!hit||outs.get(hit[0])===hit[0].href||placeNow(hit[0].href)==='out') return;   // 창에 띄울 수 없는 원문은 브라우저가 새 탭에 연다. 우리가 열면 팝업 차단에 걸린다
    e.preventDefault(); open(describe(...hit),hit[0],e.detail===0);
  },true);
  /* 원문 링크가 화면에 생기면 표를 미리 받아 둔다. 표가 있으면 그려지기 전에 표시가 붙어 줄이 흔들리지 않는다.
     받지 못했으면 손이 갈 때 다시 받는다 */
  new doc.defaultView.MutationObserver(list => {for(const m of list) for(const n of m.addedNodes) mark(n);}).observe(doc.documentElement,{childList:true,subtree:true});
  mark(doc.documentElement);
  for(const type of ['pointerover','focusin','touchstart']) doc.addEventListener(type,e => {const a = e.target?.closest?.('a[target=_blank]'); if(a) check(a);},{passive:true,capture:true});
  /* 창 밖의 빈 곳을 누르면 닫는다. 글자를 고르거나 창에서 끌고 나와 놓은 것은 아니다 */
  doc.addEventListener('pointerdown',e => {from = e.target;},true);
  doc.addEventListener('click',e => {if(now&&!now.leaving&&plainPress(e)&&!e.defaultPrevented&&blank(from)&&blank(e.target)&&!String(doc.defaultView.getSelection())) close();});
  doc.addEventListener('keydown',e => {
    if(e.key!=='Escape'||e.isComposing||e.defaultPrevented||!now||now.leaving) return;
    const t = e.target instanceof doc.defaultView.Element ? e.target : null;
    if(!t?.closest('.reader')&&(t?.closest('input,textarea,dialog')||t?.closest('.ui-sheet')&&!now.sheet)) return;
    e.preventDefault(); e.stopImmediatePropagation(); close();
  },true);
}
attach(document);
window.DogamReader = {rules, attach, close, get open(){return Boolean(now&&!now.leaving);}};
})();
