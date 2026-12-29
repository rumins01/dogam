/* 의원 화면의 '겸직·약력' 탭: 겸직 결정, 소개한 청원, 국회에 등록한 약력, 기본 정보.
   자료는 profiles/<의원코드>.json(scripts/build_profiles.mjs). 기본 정보만 매일 바뀌는 의원 조각에서 읽는다 */
const MemberProfile = (() => {
  const LAW = 'https://www.law.go.kr/법령/국회법/제29조';
  const FIRST = 10;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value.replaceAll('-', '.') : '';
  /* 결정 문구는 뜻이 바뀌지 않게 풀어 쓴다. 모르는 문구는 원문 그대로 보여 준다 */
  function decision(text) {
    if (/제29조제1항 각 호의 직에 해당하지 않음$/.test(text)) return {label:'겸할 수 없는 직으로 결정', no:true};
    if (/제29조제1항 각 호의 직에 해당$/.test(text)) return {label:'겸할 수 있는 직으로 결정'};
    return {label:text};
  }
  function outcome(text) {
    return {'':'심사 중', '본회의불부의':'본회의에 올리지 않기로 함', '대안반영폐기':'대안에 반영하고 폐기'}[text || ''] || text;
  }
  const billUrl = id => /^[A-Z0-9_]+$/i.test(id || '') ? 'https://likms.assembly.go.kr/bill/billDetail.do?billId='+id : '';
  function webUrl(value) {
    try { const u = new URL(/^https?:/i.test(value) ? value : 'https://'+value); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
  }
  const section = (key, title, count, body) => `<section class="mp-section mp-${key}"><header><h4>${title}</h4>${count ? `<span>${count}</span>` : ''}</header>${body}</section>`;
  const more = (label, body) => `<details class="mp-more"><summary>${label}</summary>${body}</details>`;

  function jobs(list, unclear) {
    const row = ([place, role, day, text]) => { const d = decision(text); return `<li><b>${escape(place)}</b><span>${escape(role)}</span><small${d.no ? ' class="is-no"' : ''}>${escape(d.label)} · ${date(day)} 공개</small></li>`; };
    const rows = list.map(row);
    const refused = list.some(x => decision(x[3]).no);
    return section('jobs', '겸직', list.length ? list.length+'건' : '', `${list.length
      ? `<ul class="mp-list">${rows.slice(0, FIRST).join('')}</ul>${rows.length > FIRST ? more(`나머지 ${rows.length-FIRST}건 보기`, `<ul class="mp-list">${rows.slice(FIRST).join('')}</ul>`) : ''}`
      : '<p class="mp-none">제22대 국회에서 공개된 겸직 결정이 없어요.</p>'}
      ${unclear ? `<p class="mp-note">같은 이름의 의원이 있어 누구의 기록인지 가릴 수 없는 ${unclear}건은 넣지 않았어요.</p>` : ''}
      ${refused ? '<p class="mp-note">겸할 수 없는 직이라고 통보받으면 3개월 안에 휴직하거나 사직해야 해요. 그 뒤의 처리 결과는 이 자료에 없어요.</p>' : ''}
      ${list.length ? '<p class="mp-note">공개된 결정을 모은 목록이라, 지금도 그 직을 맡고 있는지는 알 수 없어요.</p>' : ''}`);
  }
  function petitions(list, unclear) {
    const row = ([title, id, day, committee, result, others]) => { const url = billUrl(id), name = escape(title); return `<li><b>${url ? `<a href="${url}" target="_blank" rel="noopener">${name} <i aria-hidden="true">↗</i></a>` : name}</b><small>${[outcome(result), committee, date(day)+' 접수', others ? '다른 의원 '+others+'명과 함께' : ''].filter(Boolean).map(escape).join(' · ')}</small></li>`; };
    const rows = list.map(row);
    return section('petitions', '소개한 청원', list.length ? list.length+'건' : '', `${list.length
      ? `<ul class="mp-list">${rows.slice(0, FIRST).join('')}</ul>${rows.length > FIRST ? more(`나머지 ${rows.length-FIRST}건 보기`, `<ul class="mp-list">${rows.slice(FIRST).join('')}</ul>`) : ''}<p class="mp-note">시민이 낸 청원을 국회에 소개한 기록이에요.</p>`
      : '<p class="mp-none">제22대 국회에서 소개한 청원이 없어요.</p>'}
      ${unclear ? `<p class="mp-note">같은 이름의 의원이 있어 누구의 기록인지 가릴 수 없는 ${unclear}건은 넣지 않았어요.</p>` : ''}`);
  }
  function lines(list) {
    let html = '', open = false;
    for (const x of list) {
      if (x.h) { html += (open ? '</ul>' : '')+`<h5>${escape(x.h)}</h5>`; open = false; continue; }
      if (!open || x.g) { html += (open ? '</ul>' : '')+'<ul class="mp-bio">'; open = true; }
      html += `<li>${escape(x.t)}</li>`;
    }
    return html + (open ? '</ul>' : '');
  }
  function career(list) {
    const total = list.filter(x => x.t).length;
    /* 두세 줄만 숨기는 접기는 만들지 않는다. 자른 자리가 제목이면 제목까지 다음으로 넘긴다 */
    let cut = list.length;
    if (total > FIRST + 4) { let n = 0; cut = 0; while (n < FIRST) if (list[cut++].t) n++; while (cut && list[cut-1].h) cut--; }
    const rest = list.slice(cut);
    return section('career', '약력', '', total
      ? lines(list.slice(0, cut))+(rest.length ? more(`나머지 ${rest.filter(x => x.t).length}줄 보기`, lines(rest)) : '')+'<p class="mp-note">의원이 국회에 직접 등록한 내용을 그대로 옮겼어요.</p>'
      : '<p class="mp-none">국회에 등록된 약력이 없어요.</p>');
  }
  function basics(m) {
    const home = webUrl(m.home), mail = /^[^\s@<>"]+@[^\s@<>"]+$/.test(m.email || '') ? m.email : '', born = /^\d{4}/.exec(m.bth || '')?.[0];
    const rows = [['당선', escape(m.units)], ['출생', born ? born+'년' : ''], ['위원회', DogamCommittee.links(DogamCommittee.split(m))], ['의원실', [m.addr, m.tel].filter(Boolean).map(escape).join(' · ')],
      ['이메일', mail ? `<a href="mailto:${escape(mail)}">${escape(mail)}</a>` : ''], ['홈페이지', home ? `<a href="${escape(home)}" target="_blank" rel="noopener">바로가기 <i aria-hidden="true">↗</i></a>` : '']].filter(row => row[1]);
    return section('basics', '기본 정보', '', `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`);
  }
  function render(host, {profile, slice}) {
    host.classList.add('member-profile');
    const same = profile?.same || {};
    host.innerHTML = (profile
      ? jobs(profile.o, same.o)+petitions(profile.p, same.p)+career(profile.b)
      : '<p class="mp-none">겸직, 청원, 약력은 아직 모으지 못했어요. 기록이 없다는 뜻은 아니에요.</p>')
      + basics(slice.m)
      + (profile ? `<details class="mp-more mp-source"><summary>자료 기준</summary><p>열린국회정보에서 ${date(profile.day)}에 받은 제22대 국회 자료예요.</p><p>의원은 원칙적으로 다른 직을 겸할 수 없어요. 공익 목적의 명예직, 다른 법률이 의원을 임명하거나 위촉하도록 정한 직, 정당의 직은 예외예요. 겸직 보수는 받을 수 없고 실비만 받을 수 있어요.</p><p><a href="${LAW}" target="_blank" rel="noopener">국회법 제29조 <i aria-hidden="true">↗</i></a></p></details>` : '');
  }
  return {render, decision, outcome, webUrl};
})();
