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
  return {escape, exact, money, model};
})();

async function renderMemberAssets(host, options) {
  const {escape:e, exact, money, model} = MemberAssets;
  const data = model(options);
  host.classList.add('member-assets');
  if (data.missing) {
    host.innerHTML = `<div class="ma-empty"><h3>공개된 재산 자료가 없어요</h3><p>${e(data.note)}</p><p>자료가 없는 경우는 재산 0원과 다릅니다.</p></div>`;
    return;
  }
  const {asset:a, composition, sum, rows, categories, relations, delta} = data;
  const scale = Math.max(...[a.a,a.b,a.t].filter(Number.isFinite).map(Math.abs),1);
  const width = value => Number.isFinite(value) ? Math.max(0,Math.min(100,Math.abs(value)/scale*100)) : 0;
  const amount = value => `<span title="${e(exact(value))}">${e(money(value))}</span>`;
  const change = delta === null ? '전년 자료 없음' : delta === 0 ? '전년과 같음' : `전년보다 ${money(Math.abs(delta))} ${delta > 0 ? '증가' : '감소'}`;
  const meta = options.meta?.ameta || options.meta || {};
  host.innerHTML = `<header class="ma-head"><div><p class="ma-eyebrow">신고 순재산 · 가족 합산</p><h3>${amount(a.t)}</h3></div><div class="ma-change"><strong>${e(change)}</strong><span>종전 신고 ${e(money(a.p))}</span></div></header>
    <section class="ma-section" aria-label="자산과 채무 비교"><div class="ma-section-title"><h4>자산에서 채무를 빼면</h4><span>${a.t < 0 ? '막대 길이는 금액의 절댓값' : '같은 눈금으로 비교'}</span></div>
      <div class="ma-balance">${[[a.a,'총자산','gross'],[a.b,'채무','debt'],[a.t,'순재산','net']].map(([v,label,type])=>`<div class="ma-balance-row"><span>${label}</span><div class="ma-track"><i class="ma-fill ma-${type}" style="width:${width(v)}%"></i></div><strong>${amount(v)}</strong></div>`).join('')}</div>
      <button type="button" class="ma-debt-filter" data-category="${categories.indexOf('채무')}" aria-pressed="false">채무 ${e(money(a.b))} · 신고 내역 보기 ›</button><p class="ma-explain">총자산 ${e(money(a.a))} − 채무 ${e(money(a.b))} = 순재산 ${e(money(a.t))}${a.t < 0 ? ' · 채무가 총자산보다 많습니다.' : ''}</p>
    </section>
    <section class="ma-section"><div class="ma-section-title"><h4>어떤 자산이 많을까</h4><span>채무 제외 · 종류를 누르면 내역</span></div>
      ${composition.length ? `<div class="ma-composition" aria-label="자산 구성 비율">${composition.map((item,index)=>`<span style="width:${item.value/sum*100}%;--ma-color:var(--ma-c${index%6})" title="${e(item.label)} ${e(exact(item.value))}"></span>`).join('')}</div><div class="ma-types">${composition.map((item,index)=>`<button type="button" class="ma-type" data-category="${item.id}" aria-pressed="false"><i style="--ma-color:var(--ma-c${index%6})"></i><span>${e(item.label)}</span><small>${(item.value/sum*100).toLocaleString('ko-KR',{maximumFractionDigits:1})}%</small><strong>${amount(item.value)}</strong><span aria-hidden="true">›</span></button>`).join('')}</div>` : '<p class="ma-explain">자산 종류별 자료가 없습니다.</p>'}
    </section>
    <section class="ma-section ma-records"><div class="ma-section-title"><h4 data-record-title>신고 내역 ${rows.length}건</h4><button type="button" class="ma-reset" hidden>전체 보기</button></div><p class="ma-explain">항목을 펼치면 종전 금액과 변동 사유를 볼 수 있어요.</p><div class="ma-record-list"></div></section>
    <details class="ma-source"><summary>명의별 합계 · 자료 기준</summary><dl>${(a.r || []).map(([id,value])=>`<div><dt>${e(relations[id] || '관계 미상')}</dt><dd>${amount(value)}</dd></div>`).join('')}</dl><p>본인과 신고 대상 가족의 순재산을 합산했습니다. 고지거부 항목은 공개 금액에 포함되지 않습니다.</p><p>${e(meta.src || '국회공보 재산 공개 자료')}<br>${e(meta.by || '')}</p><p>금액은 원자료의 천원을 억·만 단위로 반올림했습니다. 신고 내역에서 천원 단위 원래 금액을 확인할 수 있어요.</p><a href="full/p/${encodeURIComponent(options.member.cd)}.json" target="_blank" rel="noopener">수록 데이터 보기 ↗</a></details>`;
  let selected = null;
  const list = host.querySelector('.ma-record-list');
  function drawRecords() {
    const visible = selected === null ? rows : rows.filter(row => row.category === selected);
    host.querySelector('[data-record-title]').textContent = `${selected === null ? '신고 내역' : categories[selected] || '기타'} ${visible.length}건`;
    host.querySelector('.ma-reset').hidden = selected === null;
    host.querySelectorAll('[data-category]').forEach(button => button.setAttribute('aria-pressed',String(Number(button.dataset.category) === selected)));
    list.innerHTML = visible.length ? visible.map(row => `<details class="ma-record"><summary><span><small>${e(row.relation)} · ${e(categories[row.category] || '기타')}</small><b>${e(row.kind || categories[row.category] || '신고 항목')}</b></span><strong>${amount(row.value)}</strong></summary><div class="ma-record-body"><p>${e(row.description || '세부 설명 없음')}</p><dl><div><dt>현재 신고</dt><dd>${e(exact(row.value))}</dd></div><div><dt>종전 신고</dt><dd>${e(exact(row.previous))}</dd></div></dl>${row.reason ? `<p>변동 사유 · ${e(row.reason)}</p>` : ''}</div></details>`).join('') : '<p class="ma-explain">이 종류의 세부 내역이 없습니다.</p>';
  }
  host.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
    selected = selected === Number(button.dataset.category) ? null : Number(button.dataset.category);
    drawRecords();
    host.querySelector('.ma-records').scrollIntoView({block:'nearest',behavior:'auto'});
  }));
  host.querySelector('.ma-reset').addEventListener('click', () => {selected = null; drawRecords();});
  drawRecords();
}
