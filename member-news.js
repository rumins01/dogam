/* Member news: the dated articles in each member slice are the count source. */
(function (global) {
  'use strict';
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number = value => Number(value).toLocaleString('ko-KR');
  const unitName = {day:'일별', month:'월별', year:'연도별'};
  const periodLabel = (value, unit) => value === 'unknown' ? '날짜 미상' : unit === 'day' ? value.replaceAll('-','.') : unit === 'month' ? value.replace('-','년 ')+'월' : value+'년';
  const bucket = (row, unit) => row.date ? row.date.slice(0, unit === 'day' ? 10 : unit === 'month' ? 7 : 4) : 'unknown';
  function validDate(value) {
    const text = String(value || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return '';
    const date = new Date(text + 'T00:00:00Z');
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === text ? text : '';
  }
  function safeUrl(value) {
    try { const url = new URL(value); return /^(https?:)$/.test(url.protocol) ? url.href : ''; } catch (_) { return ''; }
  }
  function model({member = {}, slice = {}, meta = {}} = {}) {
    const raw = slice.add?.news5?.[member.cd] || slice.set?.news5?.[member.cd] || [];
    const rows = (Array.isArray(raw) ? raw : []).filter(Array.isArray).map((row, index) => ({
      id: index, date: validDate(row[0]), title: String(row[1] || '제목 없음'),
      source: String(row[2] || '매체 미상'), url: safeUrl(row[3])
    })).sort((a,b) => b.date.localeCompare(a.date) || a.id - b.id);
    const dates = rows.map(row => row.date).filter(Boolean);
    const observed = [...new Set(dates.map(date => Number(date.slice(0,4))))];
    const end = Math.max(Number(validDate(meta.gen).slice(0,4)) || 0, ...observed) || new Date().getFullYear();
    const start = Math.min(end - 4, ...observed);
    const years = Array.from({length: end-start+1}, (_, index) => String(start + index));
    const span = dates.length ? (Date.parse(dates[0])-Date.parse(dates.at(-1)))/86400000 : 0;
    const units = dates.length && span <= 31 ? ['day','month','year'] : dates.length && span <= 366 ? ['month','year'] : ['year'];
    const periods = {year:years};
    if (units.includes('day')) {
      periods.day=[];
      const cursor=new Date(dates.at(-1)+'T00:00:00Z');
      while(cursor.toISOString().slice(0,10) <= dates[0]) {periods.day.push(cursor.toISOString().slice(0,10));cursor.setUTCDate(cursor.getUTCDate()+1);}
    }
    if (units.includes('month')) {
      periods.month=[];
      const cursor=new Date(dates.at(-1).slice(0,7)+'-01T00:00:00Z');
      while(cursor.toISOString().slice(0,7) <= dates[0].slice(0,7)) {periods.month.push(cursor.toISOString().slice(0,7));cursor.setUTCMonth(cursor.getUTCMonth()+1);}
    }
    return {rows, years, periods, units, defaultUnit:units[0], sources: [...new Set(rows.map(row => row.source))], dates,
      generated: validDate(meta.gen), ambiguous: Boolean(member.nwNA || member.same > 1)};
  }
  function select(rows, year, source, unit = 'year') {
    return rows.filter(row => (!year || bucket(row,unit) === year) && (!source || row.source === source));
  }
  function counts(rows, field, unit = 'year') {
    const result = new Map();
    rows.forEach(row => { const key = field === 'year' ? bucket(row,unit) : row.source; result.set(key, (result.get(key) || 0) + 1); });
    return result;
  }
  async function renderMemberNews(host, options) {
    const data = model(options);
    const state = {unit:data.defaultUnit, year: '', source: '', limit: 6, allSources: false};
    const total = data.rows.length;
    function render(focus) {
      const active = select(data.rows, state.year, state.source, state.unit);
      const yearCounts = counts(select(data.rows, '', state.source), 'year', state.unit);
      const sourceCounts = counts(select(data.rows, state.year, '', state.unit), 'source');
      const sourceEntries = data.sources.map(source => [source, sourceCounts.get(source) || 0]).sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
      const shownSources = state.allSources ? sourceEntries : sourceEntries.slice(0,5);
      if (state.source && !shownSources.some(row => row[0] === state.source)) shownSources.push([state.source, sourceCounts.get(state.source) || 0]);
      const maxYear = Math.max(1, ...yearCounts.values());
      const maxSource = Math.max(1, ...sourceCounts.values());
      const period = data.dates.length ? `${data.dates[data.dates.length - 1].replaceAll('-','.')} — ${data.dates[0].replaceAll('-','.')}` : '날짜가 확인된 기사 없음';
      const condition = [state.year && periodLabel(state.year,state.unit), state.source].filter(Boolean).join(' · ');
      const shell = `<div class="mn-panel">`;
      if (data.ambiguous) {
        host.innerHTML = shell + '<section class="mn-empty"><span class="mn-eyebrow">뉴스 자료 안내</span><h3>동명이인 기사를 구분하고 있어요</h3><p>이름으로 모은 기사에서 같은 이름의 의원을 구분할 수 없어, 기사 수와 목록을 표시하지 않습니다.</p></section></div>';
        return;
      }
      if (!total) {
        host.innerHTML = shell + '<section class="mn-empty"><span class="mn-eyebrow">뉴스 자료 안내</span><h3>수록된 기사가 아직 없어요</h3><p>현재 자료에 저장된 기사가 없습니다. 보도 여부나 의정활동을 뜻하지 않습니다.</p>' + (data.generated ? `<p class="mn-note">자료 갱신 ${data.generated.replaceAll('-','.')}</p>` : '') + '</section></div>';
        return;
      }
      host.innerHTML = shell + `
        <header class="mn-lead"><div><h3>어떤 보도가 나왔을까</h3><p class="mn-period">기사 날짜 ${period}</p></div><div class="mn-total"><strong>${number(total)}</strong><span>수록 기사 · ${number(data.sources.length)}개 매체</span></div></header>
        <section class="mn-section" aria-label="기간별 수록 기사"><div class="mn-section-head"><h4>언제 보도됐나</h4><div class="mn-unit-switch" role="group" aria-label="기사 분포 단위">${data.units.map(unit => `<button type="button" data-mn="unit" data-value="${unit}" aria-pressed="${state.unit === unit}">${unitName[unit]}</button>`).join('')}</div></div><div class="mn-chart-caption"><p class="mn-hint">${state.unit === 'year' ? escape(data.years[0])+'~'+escape(data.years.at(-1))+'년' : state.unit === 'month' ? '수록 기사 · 월별 분포' : '수록 기사 · 일별 분포'}${state.source ? ' · '+escape(state.source) : ''}</p><button type="button" data-mn="year" data-value="" aria-pressed="${!state.year}" class="mn-reset">전체 기간</button></div>
        <div class="mn-years">${data.periods[state.unit].map(year => { const count = yearCounts.get(year) || 0; return `<button type="button" class="mn-year${state.year === year ? ' is-selected' : ''}" data-mn="year" data-value="${year}" aria-pressed="${state.year === year}" aria-label="${periodLabel(year,state.unit)} 수록 ${count}건${state.source ? ', '+escape(state.source) : ''}"><span class="mn-year-count">${number(count)}<small>건</small></span><span class="mn-column"><span style="height:${count/maxYear*100}%"></span></span><span class="mn-year-label">${state.unit === 'day' ? year.slice(5).replace('-','.') : state.unit === 'month' ? year.slice(2).replace('-','.') : year}</span></button>`; }).join('')}</div>
        ${data.rows.some(row => !row.date) ? `<button type="button" class="mn-reset" data-mn="year" data-value="unknown" aria-pressed="${state.year === 'unknown'}">날짜 미상 ${number(yearCounts.get('unknown') || 0)}건</button>` : ''}
        <p class="mn-note">0건은 이 자료에 수록된 기사가 없다는 뜻입니다.</p></section>
        <section class="mn-section" aria-label="매체별 수록 기사"><div class="mn-section-head"><h4>어느 매체에서 다뤘나</h4><button type="button" data-mn="source" data-value="" aria-pressed="${!state.source}" class="mn-reset">전체 매체</button></div><p class="mn-hint">${state.year ? escape(periodLabel(state.year,state.unit)) : '전체 기간'} · 매체를 누르면 해당 기사만 보여요</p>
        <div class="mn-sources">${shownSources.map(([source,count]) => `<button type="button" class="mn-source${state.source === source ? ' is-selected' : ''}" data-mn="source" data-value="${escape(source)}" aria-pressed="${state.source === source}"><span class="mn-source-name">${escape(source)}</span><span class="mn-source-track" aria-hidden="true"><span style="width:${count/maxSource*100}%"></span></span><span class="mn-source-count">${number(count)}<small>건</small></span></button>`).join('')}</div>
        ${sourceEntries.length > 5 ? `<button type="button" data-mn="sources" class="mn-expand" aria-expanded="${state.allSources}">${state.allSources ? '상위 5개 매체만 보기' : '전체 '+number(sourceEntries.length)+'개 매체 보기'} <span aria-hidden="true">${state.allSources ? '−' : '+'}</span></button>` : ''}</section>
        <section class="mn-section mn-articles" aria-label="기사 원문"><div class="mn-section-head"><h4>기사 원문 <span class="mn-badge">${number(active.length)}</span></h4><span class="mn-hint">최신순</span></div>
        <div class="mn-filter-state" aria-live="polite" aria-atomic="true"><span>${condition ? escape(condition) : '전체 기사'} · ${number(active.length)}건</span>${condition ? '<button type="button" data-mn="reset" class="mn-reset">조건 지우기</button>' : ''}</div>
        ${active.length ? `<ol class="mn-article-list">${active.slice(0,state.limit).map(row => `<li><div><div class="mn-article-meta"><span>${escape(row.source)}</span>${row.date ? `<time datetime="${row.date}">${row.date.replaceAll('-','.')}</time>` : '<span>날짜 미상</span>'}</div>${row.url ? `<a href="${escape(row.url)}" target="_blank" rel="noopener noreferrer">${escape(row.title)} <span class="mn-external" aria-hidden="true">↗</span><span class="mn-sr"> (새 창)</span></a>` : `<span class="mn-article-title">${escape(row.title)}</span><small class="mn-note">원문 주소 없음</small>`}</div></li>`).join('')}</ol>` : '<p class="mn-no-results">선택한 조건에 맞는 기사가 없습니다.<br>연도나 매체를 바꿔 보세요.</p>'}
        ${active.length > state.limit ? `<button type="button" class="mn-more" data-mn="more">기사 ${Math.min(6,active.length-state.limit)}건 더 보기 <span>${number(state.limit)} / ${number(active.length)}</span></button>` : ''}</section>
        <footer class="mn-footnote">의원 이름으로 모은 구글 뉴스 검색 결과입니다. 기사 수는 언론 전체의 보도량이나 활동 평가가 아니며, 다른 인물이 언급된 기사도 포함될 수 있습니다.${data.generated ? '<br>자료 갱신 '+data.generated.replaceAll('-','.') : ''}</footer></div>`;
      host.querySelectorAll('button[data-mn]').forEach(button => button.addEventListener('click', () => {
        const action = button.dataset.mn, value = button.dataset.value || '';
        if (action === 'unit') {state.unit = value; state.year = ''; state.limit = 6;}
        if (action === 'year') {state.year = state.year === value ? '' : value; state.limit = 6;}
        if (action === 'source') {state.source = state.source === value ? '' : value; state.limit = 6;}
        if (action === 'sources') state.allSources = !state.allSources;
        if (action === 'reset') {state.year = ''; state.source = ''; state.limit = 6;}
        if (action === 'more') state.limit += 6;
        render({action, value});
      }));
      if (focus) {
        const target = [...host.querySelectorAll('button[data-mn]')].find(button => button.dataset.mn === focus.action && (button.dataset.value || '') === focus.value);
        if (target) target.focus({preventScroll: true});
        else {const heading = host.querySelector('.mn-articles h4'); heading?.setAttribute('tabindex','-1'); heading?.focus({preventScroll: true});}
      }
    }
    render();
  }
  global.renderMemberNews = renderMemberNews;
  if (typeof module !== 'undefined' && module.exports) module.exports = {model, select, counts, validDate, safeUrl, renderMemberNews};
})(typeof window !== 'undefined' ? window : globalThis);
