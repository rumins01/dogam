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
    const asset = slice?.add?.assets?.[member.cd];
    if (!asset || member.at == null) return {missing:true, note:member.assetNote || '공개된 재산 자료가 없습니다.'};
    const categories = assetTypes.categories || [], relations = assetTypes.relations || [];
    const composition = (asset.c || []).map(([id,value]) => ({id, label:categories[id] || '기타', value}))
      .filter(item => finite(item.value) && item.value > 0 && !['채무','고지거부'].includes(item.label)).sort((a,b) => b.value - a.value);
    const sum = composition.reduce((total,item) => total + item.value,0);
    return {asset, composition, sum, categories, relations, previous:finite(asset.p), delta:finite(asset.t) && finite(asset.p) ? asset.t - asset.p : null,
      rows:(asset.i || []).map(([category,relation,kind,description,value,previous,reason]) => ({category, relation:relations[relation] || '관계 미상', kind, description, value, previous, reason}))};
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
  return {escape, exact, money, model, waterfall};
})();

async function renderMemberAssets(host, options) {
  const {escape:e, exact, money, model, waterfall} = MemberAssets;
  const data = model(options);
  host.classList.add('member-assets');
  if (data.missing) {
    host.innerHTML = `<div class="ma-empty"><h3>공개된 재산 자료가 없어요</h3><p>${e(data.note)}</p><p>자료가 없는 경우는 재산 0원과 다릅니다.</p></div>`;
    return;
  }
  const {asset:a, composition, sum, rows, categories, relations, delta} = data;
  const chart = waterfall(a);
  const amount = value => `<span title="${e(exact(value))}">${e(money(value))}</span>`;
  const change = delta === null ? '종전 신고 자료 없음' : delta === 0 ? '종전 신고와 같음' : `종전보다 ${money(Math.abs(delta))} ${delta > 0 ? '증가' : '감소'}`;
  const meta = options.meta?.ameta || options.meta || {};
  const debtCategory = categories.indexOf('채무');
  const stages = [
    {value:a.a, label:'총자산', type:'gross'},
    {value:Number.isFinite(a.b) ? -a.b : a.b, label:'채무', type:'debt'},
    {value:a.t, label:'순재산', type:'net'}
  ].map(({value, label, type}, index) => {
    const step = chart?.steps[index];
    const isDebt = type === 'debt' && debtCategory !== -1;
    const mark = step ? `<span class="ma-waterfall-plot" aria-hidden="true">
      <i class="ma-waterfall-bar${step.height === '0.0000%' ? ' is-zero' : ''}" style="bottom:${step.bottom};height:${step.height}"></i>
      ${type === 'net' ? '' : `<i class="ma-waterfall-link" style="bottom:${step.link}"></i>`}
      </span>` : '';
    const key = `<span class="ma-waterfall-key"><span>${label}${isDebt ? ' <i aria-hidden="true">›</i>' : ''}</span><strong>${amount(value)}</strong></span>`;
    return isDebt
      ? `<button type="button" class="ma-waterfall-step ma-debt ma-debt-filter" data-category="${debtCategory}" aria-label="채무 ${e(exact(a.b))} 신고 내역" aria-pressed="false">${mark}${key}</button>`
      : `<div class="ma-waterfall-step ma-${type}">${mark}${key}</div>`;
  }).join('');
  const share = value => (value / sum * 100).toLocaleString('ko-KR', {maximumFractionDigits:1}) + '%';
  host.innerHTML = `<section class="ma-hero" aria-label="총자산, 채무, 순재산">
    <header class="ma-head"><div><p class="ma-eyebrow">신고 순재산 · 가족 합산</p><h3>${amount(a.t)}</h3></div><div class="ma-change"><strong>${e(change)}</strong>${Number.isFinite(a.p) && delta !== 0 ? `<span>종전 신고 ${amount(a.p)}</span>` : ''}</div></header>
    <div class="ma-waterfall${chart ? ' has-plot' : ''}">
      ${chart ? `<div class="ma-waterfall-axis" aria-hidden="true"><i style="bottom:${chart.zero}"><span>0원</span></i></div>` : ''}
      ${stages}
    </div>
    <p class="ma-hero-note">${!chart ? '합계를 잇는 그래프에 필요한 자료를 확인할 수 없어 신고 금액만 표시했어요.' : a.t < 0 ? '채무가 총자산보다 많아 순재산이 0원 아래로 내려갑니다.' : '총자산에서 채무를 빼면 순재산이 됩니다.'}</p>
    </section>
    <section class="ma-section ma-assets"><div class="ma-section-title"><h4>종류별 자산</h4><span>채무 제외</span></div>
      ${composition.length ? `<div class="ma-composition" aria-hidden="true">${composition.map((item,index)=>`<span style="width:${item.value/sum*100}%;--ma-color:var(--ma-c${index%6})" title="${e(item.label)} ${e(exact(item.value))}"></span>`).join('')}</div><div class="ma-types">${composition.map((item,index)=>`<button type="button" class="ma-type${index === 0 ? ' ma-type-major' : ''}" data-category="${item.id}" aria-pressed="false"><i style="--ma-color:var(--ma-c${index%6})"></i><span>${e(item.label)}</span><small>${share(item.value)}</small><strong>${amount(item.value)}</strong><span aria-hidden="true">›</span></button>`).join('')}</div>` : '<p class="ma-explain">자산 종류별 자료가 없습니다.</p>'}
    </section>
    <section class="ma-section ma-records"><div class="ma-section-title"><h4 data-record-title tabindex="-1">신고 내역 ${rows.length}건</h4><button type="button" class="ma-reset" hidden>전체 보기</button></div><p class="ma-explain">항목을 펼치면 종전 금액과 변동 사유를 볼 수 있어요.</p><div class="ma-record-list"></div></section>
    <details class="ma-source"><summary>명의별 합계 · 자료 기준</summary><dl>${(a.r || []).map(([id,value])=>`<div><dt>${e(relations[id] || '관계 미상')}</dt><dd>${amount(value)}</dd></div>`).join('')}</dl><p>본인과 신고 대상 가족의 순재산을 합산했습니다. 고지거부 항목은 공개 금액에 포함되지 않습니다.</p><p>${e(meta.src || '국회공보 재산 공개 자료')}<br>${e(meta.by || '')}</p><p>금액은 원자료의 천원을 억·만 단위로 반올림했습니다. 신고 내역에서 천원 단위 원래 금액을 확인할 수 있어요.</p><a href="full/p/${encodeURIComponent(options.member.cd)}.json" target="_blank" rel="noopener">수록 데이터 보기 ↗</a></details>`;
  let selected = null;
  const list = host.querySelector('.ma-record-list');
  const recordTitle = host.querySelector('[data-record-title]');
  function drawRecords() {
    const visible = selected === null ? rows : rows.filter(row => row.category === selected);
    recordTitle.textContent = `${selected === null ? '신고 내역' : categories[selected] || '기타'} ${visible.length}건`;
    host.querySelector('.ma-reset').hidden = selected === null;
    host.querySelectorAll('[data-category]').forEach(button => button.setAttribute('aria-pressed',String(Number(button.dataset.category) === selected)));
    list.innerHTML = visible.length ? visible.map(row => `<details class="ma-record"><summary><span><small>${e(row.relation)} · ${e(categories[row.category] || '기타')}</small><b>${e(row.kind || categories[row.category] || '신고 항목')}</b></span><strong>${amount(row.value)}</strong></summary><div class="ma-record-body"><p>${e(row.description || '세부 설명 없음')}</p><dl><div><dt>현재 신고</dt><dd>${e(exact(row.value))}</dd></div><div><dt>종전 신고</dt><dd>${e(exact(row.previous))}</dd></div></dl>${row.reason ? `<p>변동 사유 · ${e(row.reason)}</p>` : ''}</div></details>`).join('') : '<p class="ma-explain">이 종류의 세부 내역이 없습니다.</p>';
  }
  host.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
    selected = selected === Number(button.dataset.category) ? null : Number(button.dataset.category);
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
