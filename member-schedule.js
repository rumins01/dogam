/* 의원 화면의 '일정' 탭: 본회의, 소속 위원회 회의, 의원실이 연 토론회, 기자회견, 신고한 국외활동, 블로그 글.
   자료는 schedule/<의원코드>.json과 schedule/plenary.json(scripts/build_schedule.mjs). 블로그 글만 매일 바뀌는 의원 조각에서 읽는다 */
const MemberSchedule = (() => {
  const KINDS = [['hall','본회의'],['meet','위원회'],['event','토론회·행사'],['press','기자회견'],['trip','국외활동'],['blog','블로그 글']];
  const LABEL = Object.fromEntries(KINDS), PAGE = 20, DAYS = ['일','월','화','수','목','금','토'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const digits = value => /^\d+$/.test(value || '');
  const parts = day => day.split('-').map(Number);
  const weekday = day => { const [y,m,d] = parts(day); return new Date(Date.UTC(y,m-1,d)).getUTCDay(); };
  const shift = (day, n) => { const [y,m,d] = parts(day); return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10); };
  const moveMonth = (month, n) => { const [y,m] = parts(month); return new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7); };
  const dayLabel = day => { const [,m,d] = parts(day); return `${m}월 ${d}일 ${DAYS[weekday(day)]}요일`; };
  const today = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul'}).format(new Date());

  function blogUrl(raw) {
    try { const u = new URL(String(raw || '').replace(/^<!\[CDATA\[|\]\]>$/g, '')); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; }
  }
  /* 며칠 치를 몰아 올리는 의원이 많다. 제목에 (26.12.06)처럼 활동한 날이 적혀 있고 올린 날보다 두 달 안쪽이면 그날에 놓는다 */
  function activityDay(title, posted) {
    const m = String(title).match(/[(\[]\s*(?:20)?(\d{2})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})\s*\.?\s*[)\]]\s*$/); if (!m) return posted;
    const day = `20${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
    return shift(day,0) === day && day <= posted && day >= shift(posted,-60) ? day : posted;
  }
  /* 임기 중간에 들어온 의원에게 그 전 본회의를 붙이지 않는다: 표결 기록이 있는 첫 회기부터 */
  function firstSession(m) {
    const all = Object.keys(m.sessVote || {}).map(k => Number(/\d+/.exec(k)?.[0])).filter(Boolean);
    return all.length ? Math.min(...all) : Infinity;
  }
  function events({schedule, plenary, slice}) {
    const list = [], first = firstSession(slice.m), committee = i => schedule.c[i] || ['', ''];
    for (const [day, at, session, degree, id] of plenary?.p || []) if (session >= first)
      list.push({kind:'hall', day, at, title:`제${session}회 국회 ${degree} 본회의`, url:digits(id) ? 'https://www.assembly.go.kr/portal/na/agenda/agendaSchl.do?menuNo=600015&scheduleDivCd=ASSEM&uniqId='+id : ''});
    for (const [day, at, i, title, div, sn] of schedule.m) { const [name, host] = committee(i);
      list.push({kind:'meet', day, at, title:`${name} ${title}`, url:/^[a-z0-9]+$/.test(host) && digits(div) && digits(sn) ? `https://${host}.na.go.kr/cmmit/schl/cmitSchl/view.do?menuNo=2000048&cmtCnclDivCd=${div}&cmtSchSn=${sn}` : ''}); }
    for (const [day, at, title, place, others] of schedule.s)
      list.push({kind:'event', day, at, title, sub:[place, others ? `다른 현직 의원 ${others}명과 공동 주최` : ''].filter(Boolean).join(' · '), url:'https://ampos.nanet.go.kr:7443/seminarList.do#fromDate='+day.replaceAll('-','')+'&endDate='+day.replaceAll('-','')+'&searchGubun=search'});
    for (const [day, at, title, cid, sid] of schedule.r)
      list.push({kind:'press', day, at, title, url:digits(cid) && digits(sid) ? `https://vplatform.assembly.go.kr/video/policy/PRESSCONF?cid=${cid}&sid=${sid}` : '', sub:digits(cid) ? '국회 영상' : ''});
    for (const [day, end, place, purpose, payer, varies] of schedule.a)
      list.push({kind:'trip', day, end, at:'', title:[place, purpose].filter(Boolean).join(' · '), sub:[end !== day ? dayLabel(end)+'까지' : '', varies ? '의원마다 날짜가 다름' : '', payer ? '비용 '+payer : ''].filter(Boolean).join(' · ')});
    for (const [day, title, raw] of slice.add?.blog?.[slice.cd] || []) if (/^\d{4}-\d{2}-\d{2}$/.test(day))
      { const real = activityDay(title, day); list.push({kind:'blog', day:real, at:'', title, sub:real === day ? '' : dayLabel(day)+'에 올린 글', url:blogUrl(raw)}); }
    return list.sort((a,b) => a.day.localeCompare(b.day) || (a.at || '99').localeCompare(b.at || '99'));
  }
  const covers = (x, day) => x.day <= day && (x.end || x.day) >= day;
  const inMonth = (x, month) => x.day.slice(0,7) <= month && (x.end || x.day).slice(0,7) >= month;

  function row(x) {
    const name = escape(x.title), sub = [x.at, x.sub].filter(Boolean).map(escape).join(' · ');
    return `<li><span class="ms-tag ms-${x.kind}">${LABEL[x.kind]}</span><b>${x.url ? `<a href="${escape(x.url)}" target="_blank" rel="noopener">${name} <i aria-hidden="true">↗</i></a>` : name}</b>${sub ? `<small>${sub}</small>` : ''}</li>`;
  }
  function grouped(list, now) {
    let html = '', day = '';
    for (const x of list) {
      if (x.day !== day) { html += (day ? '</ul>' : '')+`<h5>${dayLabel(x.day)}${x.day === now ? ' <em>오늘</em>' : x.day === shift(now,1) ? ' <em>내일</em>' : ''}</h5><ul class="ms-list">`; day = x.day; }
      html += row(x);
    }
    return html+(day ? '</ul>' : '');
  }

  function render(host, {schedule, plenary, slice}) {
    host.classList.add('member-schedule');
    if (!schedule) { host.innerHTML = '<p class="ms-none">일정은 아직 모으지 못했어요. 일정이 없다는 뜻은 아니에요.</p>'; return; }
    const all = events({schedule, plenary, slice}), now = today(), last = all.filter(x => x.day <= now).at(-1)?.day || all[0]?.day || now;
    const months = all.length ? [all[0].day.slice(0,7), [all.at(-1).day, now].sort().at(-1).slice(0,7)] : [now.slice(0,7), now.slice(0,7)];
    const kinds = KINDS.filter(([key]) => all.some(x => x.kind === key));
    const next = all.filter(x => x.kind !== 'blog' && (x.end || x.day) >= now);
    const state = {month:last.slice(0,7), day:'', kind:'', limit:PAGE};
    host.innerHTML = `<section class="ms-section"><header><h4>다가오는 일정</h4>${next.length ? `<span>${next.length}건</span>` : ''}</header>${next.length ? grouped(next.slice(0,6), now) : '<p class="ms-none">지금 올라와 있는 예정 일정이 없어요.</p>'}</section>
    <section class="ms-section"><header><h4>월별 일정</h4></header>
      <div class="ms-filters" role="group" aria-label="일정 종류">${[['','전체'],...kinds].map(([key,label]) => `<button type="button" data-kind="${key}" aria-pressed="${!key}">${key ? `<i class="ms-dot ms-${key}" aria-hidden="true"></i>` : ''}${label}</button>`).join('')}</div>
      <div class="ms-month"><button type="button" data-step="-1" aria-label="이전 달">‹</button><b aria-live="polite"></b><button type="button" data-step="1" aria-label="다음 달">›</button></div>
      <div class="ms-grid"></div><div class="ms-result"></div></section>
    <details class="ms-source"><summary>자료 기준</summary><p>열린국회정보에서 ${escape(schedule.day.replaceAll('-','.'))}에 받은 제22대 국회 자료예요. 블로그 글은 매일 새로 받고, 제목에 활동한 날이 있으면 그 날짜에 놓아요.</p><p>본회의와 위원회는 이 의원이 속한 회의의 일정이에요. 실제로 출석했는지는 알 수 없고, 위원이 아닌 소위원회의 회의도 들어 있을 수 있어요. 예정된 회의는 바뀔 수 있어요.</p><p>토론회·행사는 의원실이 주최자로 적힌 국회 안 행사예요. 날짜가 바뀌거나 취소된 행사가 남아 있을 수 있어요.</p>${schedule.same ? `<p>같은 이름의 의원이 있어 누구의 일정인지 가릴 수 없는 ${schedule.same}건은 넣지 않았어요.</p>` : ''}</details>`;
    const $ = q => host.querySelector(q);
    function draw() {
      const shown = all.filter(x => !state.kind || x.kind === state.kind), month = shown.filter(x => inMonth(x, state.month));
      const [y,m] = parts(state.month), size = new Date(Date.UTC(y,m,0)).getUTCDate(), start = weekday(state.month+'-01');
      $('.ms-month b').textContent = `${y}년 ${m}월`;
      $('[data-step="-1"]').disabled = state.month <= months[0]; $('[data-step="1"]').disabled = state.month >= months[1];
      let cells = DAYS.map(d => `<span class="ms-dow">${d}</span>`).join('')+'<span></span>'.repeat(start);
      for (let d = 1; d <= size; d++) {
        const day = `${state.month}-${String(d).padStart(2,'0')}`, on = month.filter(x => covers(x, day)), dots = kinds.filter(([key]) => on.some(x => x.kind === key));
        const cls = `ms-day${day === now ? ' is-today' : ''}`;
        cells += on.length ? `<button type="button" class="${cls}" data-day="${day}" aria-pressed="${state.day === day}" aria-label="${dayLabel(day)} ${on.length}건"><span>${d}</span><i aria-hidden="true">${dots.slice(0,4).map(([key]) => `<u class="ms-dot ms-${key}"></u>`).join('')}</i></button>` : `<span class="${cls}"><span>${d}</span></span>`;
      }
      $('.ms-grid').innerHTML = cells;
      const list = state.day ? month.filter(x => covers(x, state.day)) : month;
      /* 지난 달은 최근 것부터 보이면 날짜 흐름이 거꾸로라서, 달력과 같은 날짜순으로 둔다 */
      $('.ms-result').innerHTML = `<div class="ms-count"><span>${state.day ? dayLabel(state.day) : `${m}월`} ${list.length}건</span>${state.day ? '<button type="button" data-all>이 달 전체 보기</button>' : ''}</div>${list.length ? grouped(list.slice(0,state.limit), now) : '<p class="ms-none">이 달에는 해당하는 일정이 없어요.</p>'}${list.length > state.limit ? `<button type="button" class="ms-more" data-more>나머지 ${list.length-state.limit}건 보기</button>` : ''}`;
    }
    host.onclick = event => {
      const b = event.target.closest('button'); if (!b || !host.contains(b)) return;
      const {step, day, kind} = b.dataset;
      let focus = '';
      if (step) Object.assign(state, {month:moveMonth(state.month, Number(step)), day:'', limit:PAGE});
      else if (day) { Object.assign(state, {day:state.day === day ? '' : day, limit:PAGE}); focus = `[data-day="${day}"]`; }
      else if (kind !== undefined) { Object.assign(state, {kind, day:'', limit:PAGE}); host.querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }
      else if ('all' in b.dataset) { focus = `[data-day="${state.day}"]`; Object.assign(state, {day:'', limit:PAGE}); }
      else if ('more' in b.dataset) { const seen = host.querySelectorAll('.ms-result li').length; state.limit = Infinity; draw(); const li = host.querySelectorAll('.ms-result li')[seen]; if (li) { li.tabIndex = -1; li.focus({preventScroll:true}); } return; }
      else return;
      draw();
      if (focus) $(focus)?.focus({preventScroll:true});
      else if (step && b.disabled) $('[data-step]:not(:disabled)')?.focus({preventScroll:true});
    };
    draw();
  }
  return {render, events, activityDay, blogUrl, firstSession, shift, moveMonth, weekday};
})();
