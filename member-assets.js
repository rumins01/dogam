/* Amounts in the public disclosure dataset are expressed in thousand won. */
const MemberAssets = (() => {
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const exact = value => finite(value) ? `${value.toLocaleString('ko-KR')}천원` : '자료 없음';
  const money = value => {
    if (!finite(value)) return '자료 없음';
    const n = Math.abs(value), sign = value < 0 ? '−' : '';
    return sign + (n >= 1e9 ? `${(n / 1e9).toLocaleString('ko-KR', {maximumFractionDigits:2})}조` : n >= 100000 ? `${(n / 100000).toLocaleString('ko-KR', {maximumFractionDigits:1})}억` : n >= 10000 ? `${(n / 10000).toLocaleString('ko-KR', {maximumFractionDigits:1})}천만` : n >= 10 ? `${(n / 10).toLocaleString('ko-KR', {maximumFractionDigits:1})}만` : `${n.toLocaleString('ko-KR')}천원`);
  };
  function model({member, slice, assetTypes = {}}) {
    if (slice?.assetExtra) return official(slice.assetExtra);
    const asset = slice?.add?.assets?.[member.cd];
    if (!asset || member.at == null) return {missing:true, note:member.assetNote || '공개된 재산 자료가 없습니다.'};
    return shape(asset, assetTypes.categories || [], assetTypes.relations || []);
  }
  function shape(asset, categories, relations) {
    const composition = (asset.c || []).map(([id,value]) => ({id, label:categories[id] || '기타', value}))
      .filter(item => finite(item.value) && item.value > 0 && !['채무','고지거부'].includes(item.label)).sort((a,b) => b.value - a.value);
    const sum = composition.reduce((total,item) => total + item.value,0);
    return {asset, composition, sum, categories, relations, previous:finite(asset.p), delta:finite(asset.t) && finite(asset.p) ? asset.t - asset.p : null,
      rows:(asset.i || []).map(([category,relation,kind,description,value,previous,reason]) => ({category, relation:relations[relation] || '관계 미상', kind, description, value, previous, reason}))};
  }
  /* 명의별 순재산. 본인, 배우자, 자녀, 부모 순서로 놓고 채무가 더 많은 명의는 음수 그대로 둔다. 금액이 없는 고지거부·등록제외 가족은 이름만 따로 모은다 */
  const KIN = ['본인','배우자','장남','차남','삼남','사남','장녀','차녀','삼녀','사녀','부','모','조부','조모'];
  function owners({asset, relations, categories, rows}) {
    const rank = name => { const i = KIN.indexOf(name); return i < 0 ? KIN.length : i; };
    const hidden = {refused:new Set(), excluded:new Set()};
    for (const row of rows) if (categories[row.category] === '고지거부') hidden[/등록\s*제외/.test(row.kind+row.description) ? 'excluded' : 'refused'].add(row.relation);
    const blank = new Set([...hidden.refused, ...hidden.excluded]);   /* 총리·장관 자료는 금액 없는 가족이 0으로 들어온다 */
    const list = (asset.r || []).filter(([id,value]) => finite(value) && !(value === 0 && blank.has(relations[id]))).map(([id,value]) => ({id, label:relations[id] || '관계 미상', value}))
      .sort((a,b) => rank(a.label) - rank(b.label));
    const max = Math.max(0, ...list.map(item => Math.abs(item.value)));
    return {list:list.map(item => ({...item, width:max ? Math.abs(item.value) / max * 100 : 0})), refused:[...hidden.refused], excluded:[...hidden.excluded]};
  }
  /* 총리·장관 자료 {total,diff,cats,items}를 의원 재산과 같은 꼴로 바꾼다. diff가 없으면 종전 순재산도 비워 두고 0으로 채우지 않는다 */
  function official({total, diff, cats, items}) {
    const label = name => ALIAS[name] || name, unique = list => [...new Set(list)];
    const categories = unique([...cats, ...(items || [])].map(([name]) => label(name))), relations = unique((items || []).map(item => item[1]));
    const sum = list => list.reduce((n,[,value]) => n + value, 0), id = name => categories.indexOf(label(name));
    const byRelation = new Map();
    for (const [name,relation,,,value] of items || []) if (finite(value)) byRelation.set(relation, (byRelation.get(relation) || 0) + (name === '채무' ? -value : value));
    return shape({
      t:total, p:finite(diff) ? total - diff : null,
      a:sum(cats.filter(([name]) => name !== '채무')), b:sum(cats.filter(([name]) => name === '채무')),
      c:cats.map(([name,value]) => [id(name),value]), r:[...byRelation].map(([name,value]) => [relations.indexOf(name),value]),
      i:(items || []).map(([name,relation,...rest]) => [id(name),relations.indexOf(relation),...rest])
    }, categories, relations);
  }
  function waterfall({a:gross, b:debt, t:net}) {
    if (![gross, debt, net].every(finite) || gross < 0 || debt < 0 || gross - debt !== net) return null;
    const min = Math.min(0, net);
    const max = Math.max(1, gross);
    const percent = value => (value / (max - min) * 100).toFixed(4) + '%';
    const bounds = (from, to) => ({
      bottom: percent(Math.min(from, to) - min),
      height: percent(Math.abs(to - from)),
      link: percent(to - min)
    });
    return {zero: percent(-min), steps: [bounds(0, gross), bounds(gross, net), bounds(0, net)]};
  }
  /* 재산 종류 픽토그램. 24칸 선 그림이고 .d는 옅게 칠하는 면이다. 채권은 받을 돈(개인 간에 빌려준 돈), 채무는 갚을 돈이라 화살표만 반대다 */
  const ICONS = {
    '토지':'<path class="d" d="m12 12.6 9 4.4-9 4.4L3 17z"/><path d="M7.6 14.7 3 17l9 4.4 9-4.4-4.6-2.3"/><path d="M12 17v-5.2M12 11.8c-3.6 0-5.4-2-5.4-5.4 3.6 0 5.4 2 5.4 5.4zM12 9.2c0-3.4 1.8-5.6 5.4-5.6 0 3.6-1.8 5.6-5.4 5.6z"/>',
    '건물':'<path class="d" d="M15.5 10H18a2 2 0 0 1 2 2v9h-4.5z"/><path d="M4.5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M15.5 10H18a2 2 0 0 1 2 2v9M2.8 21h18.4M8 7.2h.8M11.3 7.2h.8M8 10.8h.8M11.3 10.8h.8M8.3 21v-5.5h3.4V21"/>',
    '자동차·기타':'<path class="d" d="M3.5 17.3v-3.6a2.2 2.2 0 0 1 2.2-2.2h12.6a2.2 2.2 0 0 1 2.2 2.2v3.6z"/><path d="m5.2 11.5 1.5-4.6a2 2 0 0 1 1.9-1.4h6.8a2 2 0 0 1 1.9 1.4l1.5 4.6M3.5 17.3v-3.6a2.2 2.2 0 0 1 2.2-2.2h12.6a2.2 2.2 0 0 1 2.2 2.2v3.6zM5.7 17.3v2.2M18.3 17.3v2.2M7 14.4h1.3M15.7 14.4H17"/>',
    '예금':'<path class="d" d="M5 12.7C5 9.6 8.2 7.2 12.2 7.2c1 0 1.9.1 2.8.4l3-1.9v3.4c.8.7 1.4 1.5 1.7 2.4h1.6v3.9h-1.9c-.5.9-1.1 1.6-1.9 2.1V20h-3v-1.4c-.7.1-1.5.2-2.3.2-.7 0-1.3-.1-1.9-.2V20h-3v-2.7C5.9 16.2 5 14.6 5 12.7z"/><path d="M5 12.7C5 9.6 8.2 7.2 12.2 7.2c1 0 1.9.1 2.8.4l3-1.9v3.4c.8.7 1.4 1.5 1.7 2.4h1.6v3.9h-1.9c-.5.9-1.1 1.6-1.9 2.1V20h-3v-1.4c-.7.1-1.5.2-2.3.2-.7 0-1.3-.1-1.9-.2V20h-3v-2.7C5.9 16.2 5 14.6 5 12.7zM5 12.7c-1.5 0-2.4-.9-2.4-2.3M9.9 10.4c1.3-.4 2.7-.4 3.9 0M16.3 12h.01"/>',
    '정치자금 계좌':'<path class="d" d="M3 13h18v7.5H3z"/><path d="M7.2 13V4.8a1.8 1.8 0 0 1 1.8-1.8h6a1.8 1.8 0 0 1 1.8 1.8V13M4.5 13h15A1.5 1.5 0 0 1 21 14.5v4.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19v-4.5A1.5 1.5 0 0 1 4.5 13zM9.6 6.3l1.2 3.7L12 6.8l1.2 3.2 1.2-3.7M8.5 16.8h7"/>',
    '채권':'<circle class="d" cx="8.6" cy="12" r="7"/><circle cx="8.6" cy="12" r="7"/><path d="m5.5 9.5 1.5 5 1.6-4.5 1.6 4.5 1.5-5M5.1 11.9h7M22.6 12h-4.4M20.3 9.5 17.8 12l2.5 2.5"/>',
    '채무':'<circle class="d" cx="8.6" cy="12" r="7"/><circle cx="8.6" cy="12" r="7"/><path d="m5.5 9.5 1.5 5 1.6-4.5 1.6 4.5 1.5-5M5.1 11.9h7M18.2 12h4.4M20.2 9.5l2.5 2.5-2.5 2.5"/>',
    '고지거부':'<path d="M9.9 6.2A9 9 0 0 1 12 6c5.6 0 9 6 9 6a15 15 0 0 1-2.5 3.1M6.2 7.7A15 15 0 0 0 3 12s3.4 6 9 6a8.7 8.7 0 0 0 4-1M4 4l16 16M10 10.2a2.7 2.7 0 0 0 3.8 3.8"/>',
    '현금':'<rect class="d" x="2.8" y="8" width="18.4" height="11" rx="2"/><rect x="2.8" y="8" width="18.4" height="11" rx="2"/><circle cx="12" cy="13.5" r="2.7"/><path d="M5.5 4.8h13M6.3 13.5h.01M17.7 13.5h.01"/>',
    '증권':'<path class="d" d="M10.2 5.5h3.6v8h-3.6z"/><path d="M4.2 10h3.6v7H4.2zM10.2 5.5h3.6v8h-3.6zM16.2 8h3.6v8.5h-3.6zM6 7.5V10M6 17v2.5M12 3v2.5M12 13.5V17M18 5v3M18 16.5V20"/>',
    '가상자산':'<circle class="d" cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="8.8"/><path d="M9.6 8h3.3a2 2 0 0 1 0 4H9.6M9.6 12h3.7a2 2 0 0 1 0 4H9.6zM9.6 8v4M11.5 6.3V8M11.5 16v1.7"/>',
    '골동품·예술품':'<rect class="d" x="3.5" y="7.5" width="17" height="13" rx="1.6"/><rect x="3.5" y="7.5" width="17" height="13" rx="1.6"/><path d="M8.5 7.5 12 3.8l3.5 3.7M6.5 17.5l3.6-4.2 2.6 2.7 1.9-1.9 2.9 3.4M16.2 11.3h.01"/>',
    '회원권':'<rect class="d" x="3" y="5.5" width="18" height="13" rx="2.2"/><rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="m8.6 9 .9 1.9 2.1.3-1.5 1.5.3 2-1.8-1-1.8 1 .3-2-1.5-1.5 2.1-.3zM14.6 10.3h3.2M14.6 13.7h2"/>',
    '출자지분':'<path class="d" d="M14.3 3.4a8.2 8.2 0 0 1 6.3 6.3h-6.3z"/><path d="M10.8 5.2a8.2 8.2 0 1 0 8 8h-8zM14.3 3.4a8.2 8.2 0 0 1 6.3 6.3h-6.3z"/>',
    '금·백금':'<path class="d" d="m7.7 11.5 1.6-5.7h5.4l1.6 5.7z"/><path d="m7.7 11.5 1.6-5.7h5.4l1.6 5.7zM2.8 19.5l1.6-5.5h5.4l1.6 5.5zM12.6 19.5l1.6-5.5h5.4l1.6 5.5z"/>',
    '보석':'<path class="d" d="M3 9.5h18L12 20.5z"/><path d="M7 4h10l4 5.5-9 11-9-11zM3 9.5h18M9 9.5l3 11 3-11L12 4z"/>',
    '지식재산권':'<path class="d" d="M9 17c0-1.6-.7-2.5-1.6-3.5a6 6 0 1 1 9.2 0C15.7 14.5 15 15.4 15 17z"/><path d="M9 17c0-1.6-.7-2.5-1.6-3.5a6 6 0 1 1 9.2 0C15.7 14.5 15 15.4 15 17zM9.7 20.5h4.6"/>',
    '출연재산':'<path class="d" d="M12 12.3S6.8 9.7 6.8 6.3A2.7 2.7 0 0 1 12 5a2.7 2.7 0 0 1 5.2 1.3c0 3.4-5.2 6-5.2 6z"/><path d="M12 12.3S6.8 9.7 6.8 6.3A2.7 2.7 0 0 1 12 5a2.7 2.7 0 0 1 5.2 1.3c0 3.4-5.2 6-5.2 6zM3 15.3h3.6l2.9 1.5h3.2a1.5 1.5 0 0 1 0 3h-2.9M14 18.5l4.9-2.2a1.5 1.5 0 0 1 1.3 2.7L13.8 22H8.6L6.5 21H3"/>',
    '총자산':'<rect class="d" x="3.5" y="4" width="17" height="14.5" rx="2.2"/><rect x="3.5" y="4" width="17" height="14.5" rx="2.2"/><circle cx="12" cy="11.2" r="3.4"/><path d="M12 11.2V7.8M12 11.2l2.9 1.7M12 11.2l-2.9 1.7M7 18.5v2M17 18.5v2"/>',
    '순재산':'<path class="d" d="M4 7.3v9.9a2.3 2.3 0 0 0 2.3 2.3h11.9A1.8 1.8 0 0 0 20 17.7v-7a1.8 1.8 0 0 0-1.8-1.8H5.6A1.6 1.6 0 0 1 4 7.3z"/><path d="M17.2 8.9V6.3a1.8 1.8 0 0 0-1.8-1.8H6.3A2.2 2.2 0 0 0 4 6.7v10.5a2.3 2.3 0 0 0 2.3 2.3h11.9a1.8 1.8 0 0 0 1.8-1.8v-7a1.8 1.8 0 0 0-1.8-1.8H6.1A2.2 2.2 0 0 1 4 6.7M16.3 14.2h.01"/>',
    '기타':'<rect class="d" x="4" y="4" width="16" height="16" rx="3"/><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.3 12h.01M12 12h.01M15.7 12h.01"/>'
  };
  /* 관보는 같은 종류를 조금 다르게 적는다 */
  const ALIAS = {'금 및 백금':'금·백금', '합명·합자·유한회사 출자지분':'출자지분', '골동품 및 예술품':'골동품·예술품'};
  const icon = label => `<svg class="as-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[label] || ICONS[ALIAS[label]] || ICONS['기타']}</svg>`;
  const amount = value => `<span title="${escape(exact(value))}">${escape(money(value))}</span>`;

  /* 순재산, 증감, 총자산·채무·순재산 그래프. filter를 끄면 채무를 눌러 내역을 고르지 않는다(내역이 없거나 요약일 때) */
  function hero({asset:a, categories, delta}, {change, filter = true}) {
    const chart = waterfall(a);
    const debtCategory = categories.indexOf('채무');
    const stages = [
      {value:a.a, label:'총자산', type:'gross'},
      {value:finite(a.b) ? -a.b : a.b, label:'채무', type:'debt'},
      {value:a.t, label:'순재산', type:'net'}
    ].map(({value, label, type}, index) => {
      const step = chart?.steps[index];
      const isDebt = type === 'debt' && debtCategory !== -1 && filter;
      const mark = step ? `<span class="ma-waterfall-plot" aria-hidden="true">
        <i class="ma-waterfall-bar${step.height === '0.0000%' ? ' is-zero' : ''}" style="bottom:${step.bottom};height:${step.height}"></i>
        ${type === 'net' ? '' : `<i class="ma-waterfall-link" style="bottom:${step.link}"></i>`}
        </span>` : '';
      const key = `<span class="ma-waterfall-key"><span>${icon(label)}${label}${isDebt ? ' <i aria-hidden="true">›</i>' : ''}</span><strong>${amount(value)}</strong></span>`;
      return isDebt
        ? `<button type="button" class="ma-waterfall-step ma-debt ma-debt-filter" data-category="${debtCategory}" aria-label="채무 ${escape(exact(a.b))} 신고 내역" aria-pressed="false">${mark}${key}</button>`
        : `<div class="ma-waterfall-step ma-${type}">${mark}${key}</div>`;
    }).join('');
    return `<section class="ma-hero" aria-label="총자산, 채무, 순재산">
    <header class="ma-head"><div><p class="ma-eyebrow">신고 순재산 · 가족 합산</p><h3>${amount(a.t)}</h3></div><div class="ma-change"><strong>${escape(change)}</strong>${finite(a.p) && delta !== 0 ? `<span>종전 신고 ${amount(a.p)}</span>` : ''}</div></header>
    <div class="ma-waterfall${chart ? ' has-plot' : ''}">
      ${chart ? `<div class="ma-waterfall-axis" aria-hidden="true"><i style="bottom:${chart.zero}"><span>0원</span></i></div>` : ''}
      ${stages}
    </div>
    <p class="ma-hero-note">${!chart ? '합계를 잇는 그래프에 필요한 자료를 확인할 수 없어 신고 금액만 표시했어요.' : a.t < 0 ? '채무가 총자산보다 많아 순재산이 0원 아래로 내려갑니다.' : '총자산에서 채무를 빼면 순재산이 됩니다.'}</p>
    </section>`;
  }
  /* 재산 화면 전체. 의원과 총리·장관이 함께 쓴다. 신고 내역이 없는 자료는 종류별 목록까지만 그린다 */
  function render(host, data, {change, recordNote, reasonLabel = '변동 사유', source, link = '', listed = true}) {
    const {composition, sum, rows, categories, relations} = data;
    host.classList.add('member-assets');
    /* 색은 큰 것부터 다섯 가지. 그 뒤는 한 색으로 묶어 같은 색이 다른 종류에 되풀이되지 않게 한다 */
    const tone = index => 'ma-k'+Math.min(index,5);
    const {list:people, refused, excluded} = owners(data);
    const share = value => (value / sum * 100).toLocaleString('ko-KR', {maximumFractionDigits:1}) + '%';
    host.innerHTML = `${hero(data, {change, filter:listed})}
    <section class="ma-section ma-assets"><div class="ma-section-title"><h4>종류별 자산</h4><span>채무 제외</span></div>
      ${composition.length ? `<div class="ma-composition" aria-hidden="true">${composition.map((item,index)=>`<span class="${tone(index)}" style="width:${item.value/sum*100}%" title="${escape(item.label)} ${escape(exact(item.value))}">${icon(item.label)}</span>`).join('')}</div><div class="ma-types">${composition.map((item,index)=>`<${listed ? `button type="button"` : 'div'} class="ma-type${index === 0 ? ' ma-type-major' : ''}"${listed ? ` data-category="${item.id}" aria-pressed="false"` : ''}><i class="as-tile ${tone(index)}">${icon(item.label)}</i><span>${escape(item.label)}</span><small>${share(item.value)}</small><strong>${amount(item.value)}</strong><span aria-hidden="true">${listed ? '›' : ''}</span></${listed ? 'button' : 'div'}>`).join('')}</div>` : '<p class="ma-explain">자산 종류별 자료가 없습니다.</p>'}
    </section>
    ${people.length ? `<section class="ma-section ma-owners"><div class="ma-section-title"><h4>누구 명의일까</h4><span>채무를 뺀 금액</span></div>
      <div class="ma-owner-list">${people.map(item=>`<${listed ? `button type="button"` : 'div'} class="ma-owner"${listed ? ` data-relation="${item.id}" aria-pressed="false"` : ''}><span>${escape(item.label)}</span><i class="ma-owner-track" aria-hidden="true"><b${item.value < 0 ? ' class="is-minus"' : ''} style="width:${item.width.toFixed(2)}%"></b></i><strong>${amount(item.value)}</strong><span aria-hidden="true">${listed ? '›' : ''}</span></${listed ? 'button' : 'div'}>`).join('')}</div>
      ${people.some(item=>item.value < 0) ? '<p class="ma-explain">빗금 막대는 재산보다 채무가 많은 명의예요.</p>' : ''}${refused.length ? `<p class="ma-explain">고지거부로 금액이 공개되지 않은 가족: ${escape(refused.join(', '))}</p>` : ''}${excluded.length ? `<p class="ma-explain">등록 대상에서 제외된 가족: ${escape(excluded.join(', '))}</p>` : ''}
    </section>` : ''}
    ${listed ? `<section class="ma-section ma-records"><div class="ma-section-title"><h4 data-record-title tabindex="-1">신고 내역 ${rows.length}건</h4><button type="button" class="ma-reset" hidden>전체 보기</button></div><p class="ma-explain">${escape(recordNote)}</p><div class="ma-record-list"></div></section>` : ''}
    <details class="ma-source"><summary>자료 기준</summary><p>본인과 신고 대상 가족의 순재산을 합산했습니다. 고지거부 항목은 공개 금액에 포함되지 않습니다.</p><p>${source}</p><p>금액은 원자료의 천원을 억·만 단위로 반올림했습니다. ${listed ? '신고 내역에서 천원 단위 원래 금액을 확인할 수 있어요.' : ''}</p>${link}</details>`;
    if (!listed) return;
    let selected = null;   /* 한 번에 하나만 고른다: {category} 또는 {relation} */
    const filters = [...host.querySelectorAll('[data-category],[data-relation]')];
    const target = ({dataset}) => dataset.relation === undefined ? {category:Number(dataset.category)} : {relation:Number(dataset.relation)};
    const same = (x,y) => !!x && !!y && x.category === y.category && x.relation === y.relation;
    const list = host.querySelector('.ma-record-list');
    const recordTitle = host.querySelector('[data-record-title]');
    function drawRecords() {
      const visible = selected === null ? rows : selected.relation === undefined ? rows.filter(row => row.category === selected.category) : rows.filter(row => row.relation === relations[selected.relation]);
      recordTitle.textContent = `${selected === null ? '신고 내역' : selected.relation === undefined ? categories[selected.category] || '기타' : `${relations[selected.relation]} 명의`} ${visible.length}건`;
      host.querySelector('.ma-reset').hidden = selected === null;
      filters.forEach(button => button.setAttribute('aria-pressed',String(same(target(button), selected))));
      list.innerHTML = visible.length ? visible.map(row => `<details class="ma-record"><summary><i class="as-tile">${icon(categories[row.category])}</i><span><small>${escape(row.relation)} · ${escape(categories[row.category] || '기타')}</small><b>${escape(row.kind || categories[row.category] || '신고 항목')}</b></span><strong>${amount(row.value)}</strong></summary><div class="ma-record-body"><p>${escape(row.description || '세부 설명 없음')}</p><dl><div><dt>현재 신고</dt><dd>${escape(exact(row.value))}</dd></div><div><dt>종전 신고</dt><dd>${escape(exact(row.previous))}</dd></div></dl>${row.reason ? `<p>${escape(reasonLabel)} · ${escape(row.reason)}</p>` : ''}</div></details>`).join('') : '<p class="ma-explain">이 종류의 세부 내역이 없습니다.</p>';
    }
    filters.forEach(button => button.addEventListener('click', () => {
      selected = same(target(button), selected) ? null : target(button);
      drawRecords();
      recordTitle.focus({preventScroll:true});
      host.querySelector('.ma-records').scrollIntoView({block:'start',behavior:'auto'});
    }));
    host.querySelector('.ma-reset').addEventListener('click', () => {
      selected = null;
      drawRecords();
      recordTitle.focus({preventScroll:true});
    });
    drawRecords();
  }
  return {escape, exact, money, amount, model, official, owners, waterfall, icon, ICONS, hero, render};
})();

async function renderMemberAssets(host, options) {
  const {escape:e, money, model, render} = MemberAssets;
  const data = model(options);
  host.classList.add('member-assets');
  if (data.missing) {
    host.innerHTML = `<div class="ma-empty"><h3>공개된 재산 자료가 없어요</h3><p>${e(data.note)}</p><p>자료가 없는 경우는 재산 0원과 다릅니다.</p></div>`;
    return;
  }
  const extra = options.slice?.assetExtra;
  if (extra) {
    const dot = day => day.replaceAll('-','.'), regular = extra.kind === '정기', before = extra.items.some(item => item[5] != null);
    render(host, data, {
      change:!regular ? `${dot(extra.pub)} 공개` : extra.diff === 0 ? '1년 전 신고와 같음' : `1년 새 ${money(Math.abs(extra.diff))} ${extra.diff > 0 ? '증가' : '감소'}`,
      recordNote:before ? '항목을 펼치면 종전 금액과 변동 사유를 볼 수 있어요.' : '항목을 펼치면 자세한 신고 내용을 볼 수 있어요.', reasonLabel:before ? '변동 사유' : '비고',
      source:[extra.as === '국회의원' ? '' : `${e(extra.as)} 신분으로 낸 신고예요.`, `${extra.at ? dot(extra.at)+' 기준, ' : ''}${dot(extra.pub)} ${e(extra.kind)} 공개`, e(extra.note || '')].filter(Boolean).join('<br>'),
      link:`<a href="${e(extra.src.u)}" target="_blank" rel="noopener">${e(extra.src.t)} ↗</a>`
    });
    if (extra.as !== '국회의원') host.querySelector('.ma-eyebrow').textContent += ` · 신고 당시 ${extra.as}`;
    return;
  }
  const {delta} = data, meta = options.meta?.ameta || options.meta || {};
  render(host, data, {
    change:delta === null ? '종전 신고 자료 없음' : delta === 0 ? '종전 신고와 같음' : `종전보다 ${money(Math.abs(delta))} ${delta > 0 ? '증가' : '감소'}`,
    recordNote:'항목을 펼치면 종전 금액과 변동 사유를 볼 수 있어요.',
    source:`${e(meta.src || '국회공보 재산 공개 자료')}<br>${e(meta.by || '')}`,
    link:`<a href="full/p/${encodeURIComponent(options.member.cd)}.json" target="_blank" rel="noopener">수록 데이터 보기 ↗</a>`
  });
}
