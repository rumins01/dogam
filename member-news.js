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
  function timeline(periods, periodCounts) {
    const points = periods.map(period => ({period, count: periodCounts.get(period) || 0}));
    const maximum = Math.max(0, ...points.map(point => point.count));
    const peaks = maximum ? points.filter(point => point.count === maximum) : [];
    return {points, maximum, peaks};
  }
  function shortPeriod(value, unit) {
    if (unit === 'day') return value.slice(5).replace('-', '.');
    if (unit === 'month') return value.slice(2).replace('-', '.');
    return value;
  }
  function peakPeriod(value, unit) {
    if (unit === 'day') return Number(value.slice(5, 7)) + '월 ' + Number(value.slice(8)) + '일';
    return periodLabel(value, unit);
  }
  function plot({points, maximum, peaks}, state) {
    const many = points.length > 8;
    return `<div class="mn-years${many ? ' mn-years-scroll' : ''}" role="group" aria-label="기간별 기사 선택" style="--mn-points:${points.length};--mn-mobile-points:${points.length > 6 ? 4 : Math.min(5,points.length)};--mn-narrow-points:${Math.min(4,points.length)}">${points.map(({period,count}) => {
      const selected = state.year === period;
      const peak = count > 0 && count === maximum;
      const diameter = count > 0 ? Math.sqrt(count / maximum).toFixed(5) : 0;
      const mark = peak && peaks.length === 1 ? ', 가장 많은 시기' : '';
      return `<button type="button" class="mn-year${selected ? ' is-selected' : ''}${peak ? ' is-peak' : ''}${count === 0 ? ' is-zero' : ''}" data-mn="year" data-value="${period}" aria-pressed="${selected}" aria-label="${periodLabel(period,state.unit)} 수록 ${count}건${mark}"><span class="mn-orbit" aria-hidden="true"><span class="mn-dot"${count ? ` style="--mn-ratio:${diameter}"` : ''}></span></span><span class="mn-year-count">${number(count)}<small>건</small></span><span class="mn-year-label">${shortPeriod(period,state.unit)}</span></button>`;
    }).join('')}</div>`;
  }
  async function renderMemberNews(host, options) {
    const data = model(options);
    const state = {unit:data.defaultUnit, year: '', source: '', limit: 6, allSources: false};
    const total = data.rows.length;
    function render(focus) {
      const oldScroll = host.querySelector?.('.mn-years')?.scrollLeft || 0;
      const sourceRows = select(data.rows, '', state.source);
      const active = select(sourceRows, state.year, '', state.unit);
      const yearCounts = counts(sourceRows, 'year', state.unit);
      const sourceCounts = counts(select(data.rows, state.year, '', state.unit), 'source');
      const sourceEntries = data.sources.map(source => [source, sourceCounts.get(source) || 0]).sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
      const shownSources = state.allSources ? sourceEntries : sourceEntries.slice(0,5);
      if (state.source && !shownSources.some(row => row[0] === state.source)) shownSources.push([state.source, sourceCounts.get(state.source) || 0]);
      const maxSource = Math.max(1, ...sourceCounts.values());
      const period = data.dates.length ? `${data.dates[data.dates.length - 1].replaceAll('-','.')} – ${data.dates[0].replaceAll('-','.')}` : '날짜가 확인된 기사 없음';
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
      const chart = timeline(data.dates.length ? data.periods[state.unit] : [], yearCounts);
      const {peaks, maximum} = chart;
      const peakShare = maximum ? Math.round(maximum / sourceRows.length * 100) : 0;
      const peakLabel = {day:'기사가 가장 많았던 날', month:'기사가 가장 많았던 달', year:'기사가 가장 많았던 해'}[state.unit];
      const focusLabel = state.year ? periodLabel(state.year,state.unit) : '전체 기간';
      host.innerHTML = shell + `
        <section class="mn-section mn-timeline" aria-label="보도 타임라인">
          <header class="mn-lead">
            <div><h3>보도 타임라인</h3><p class="mn-period">${period}</p><p class="mn-period">수록 기사 ${number(total)}건 · ${number(data.sources.length)}개 매체</p></div>
            ${data.dates.length && data.units.length > 1 ? `<div class="mn-unit-switch" role="group" aria-label="기사 분포 단위">${data.units.map(unit => `<button type="button" data-mn="unit" data-value="${unit}" aria-pressed="${state.unit === unit}">${unitName[unit]}</button>`).join('')}</div>` : ''}
          </header>
          <div class="mn-chart">
            ${maximum ? `<div class="mn-insight">
              <div><span class="mn-peak-label">${peaks.length === 1 ? peakLabel : `공동 최다 · ${peaks.length}개 구간`}</span>
                <p>${peaks.length === 1 ? `<strong>${peakPeriod(peaks[0].period,state.unit)}</strong>` : ''}<b class="mn-peak-count">${number(maximum)}건</b></p></div>
              <span class="mn-share">수록 ${number(sourceRows.length)}건 중 <b>${peakShare}%</b></span>
            </div>` : ''}
            ${chart.points.length ? plot(chart,state) : ''}
            ${chart.points.length ? `<p class="mn-chart-key">원이 클수록 수록 기사가 많아요. ${chart.points.length > 8 ? '옆으로 밀어 다음 구간을 보세요.' : '기간을 누르면 그때 나온 기사만 보여요.'}</p>` : ''}
            ${data.rows.some(row => !row.date) ? `<button type="button" class="mn-reset" data-mn="year" data-value="unknown" aria-pressed="${state.year === 'unknown'}">날짜 미상 ${number(yearCounts.get('unknown') || 0)}건</button>` : ''}
            <div class="mn-chart-caption">
              <div class="mn-chart-status"><strong aria-live="polite">${escape(focusLabel)}${state.source ? ' · '+escape(state.source) : ''}</strong>${state.year ? '<button type="button" data-mn="year" data-value="" class="mn-reset">전체 기간 보기</button>' : ''}</div>
              <button type="button" data-mn="jump" class="mn-jump">기사 ${number(active.length)}건 보기 <span aria-hidden="true">↓</span></button>
            </div>
          </div>
        </section>
        <section class="mn-section" aria-label="매체별 수록 기사"><div class="mn-section-head"><h4>어느 매체에서 다뤘나</h4><button type="button" data-mn="source" data-value="" aria-pressed="${!state.source}" class="mn-reset">전체 매체</button></div><p class="mn-hint">${state.year ? escape(periodLabel(state.year,state.unit)) : '전체 기간'} · 매체를 누르면 해당 기사만 보여요</p>
        <div class="mn-sources">${shownSources.map(([source,count]) => `<button type="button" class="mn-source${state.source === source ? ' is-selected' : ''}" data-mn="source" data-value="${escape(source)}" aria-pressed="${state.source === source}"><span class="mn-source-name">${escape(source)}</span><span class="mn-source-track" aria-hidden="true"><span style="width:${count/maxSource*100}%"></span></span><span class="mn-source-count">${number(count)}<small>건</small></span></button>`).join('')}</div>
        ${sourceEntries.length > 5 ? `<button type="button" data-mn="sources" class="mn-expand" aria-expanded="${state.allSources}">${state.allSources ? '상위 5개 매체만 보기' : '전체 '+number(sourceEntries.length)+'개 매체 보기'} <span aria-hidden="true">${state.allSources ? '−' : '+'}</span></button>` : ''}</section>
        <section class="mn-section mn-articles" aria-label="기사 원문"><div class="mn-section-head"><h4 tabindex="-1">기사 원문 <span class="mn-badge">${number(active.length)}</span></h4><span class="mn-hint">최신순</span></div>
        <div class="mn-filter-state" aria-live="polite" aria-atomic="true"><span>${condition ? escape(condition) : '전체 기사'} · ${number(active.length)}건</span>${condition ? '<button type="button" data-mn="reset" class="mn-reset">조건 지우기</button>' : ''}</div>
        ${active.length ? `<ol class="mn-article-list">${active.slice(0,state.limit).map(row => `<li><div><div class="mn-article-meta"><span>${escape(row.source)}</span>${row.date ? `<time datetime="${row.date}">${row.date.replaceAll('-','.')}</time>` : '<span>날짜 미상</span>'}</div>${row.url ? `<a href="${escape(row.url)}" target="_blank" rel="noopener noreferrer" data-rd data-rd-t="${escape(row.title)}" data-rd-m="${escape([row.source,(row.date||'').replaceAll('-','.')].filter(Boolean).join(' · '))}">${escape(row.title)}</a>` : `<span class="mn-article-title">${escape(row.title)}</span><small class="mn-note">원문 주소 없음</small>`}</div></li>`).join('')}</ol>` : '<p class="mn-no-results">선택한 조건에 맞는 기사가 없습니다.<br>기간이나 매체를 바꿔 보세요.</p>'}
        ${active.length > state.limit ? `<button type="button" class="mn-more" data-mn="more">기사 ${Math.min(6,active.length-state.limit)}건 더 보기 <span>${number(state.limit)} / ${number(active.length)}</span></button>` : ''}</section>
        <footer class="mn-footnote">의원 이름으로 모은 구글 뉴스 검색 결과입니다. 기사 수는 언론 전체의 보도량이나 활동 평가가 아니며, 다른 인물이 언급된 기사도 포함될 수 있습니다.${data.generated ? '<br>자료 갱신 '+data.generated.replaceAll('-','.') : ''}</footer></div>`;
      host.querySelectorAll('button[data-mn]').forEach(button => button.addEventListener('click', () => {
        const action = button.dataset.mn, value = button.dataset.value || '';
        if (action === 'jump') {
          const heading = host.querySelector('.mn-articles h4');
          heading.focus({preventScroll: true});
          heading.scrollIntoView({block: 'start'});
          return;
        }
        if (action === 'unit') {state.unit = value; state.year = ''; state.limit = 6;}
        if (action === 'year') {state.year = state.year === value ? '' : value; state.limit = 6;}
        if (action === 'source') {state.source = state.source === value ? '' : value; state.limit = 6;}
        if (action === 'sources') state.allSources = !state.allSources;
        if (action === 'reset') {state.year = ''; state.source = ''; state.limit = 6;}
        if (action === 'more') state.limit += 6;
        render({action, value});
      }));
      if (focus && focus.action !== 'unit' && oldScroll) {
        const chartScroller = host.querySelector('.mn-years');
        if (chartScroller) chartScroller.scrollLeft = oldScroll;
      }
      if (focus) {
        const target = [...host.querySelectorAll('button[data-mn]')].find(button => button.dataset.mn === focus.action && (button.dataset.value || '') === focus.value);
        if (target) target.focus({preventScroll: true});
        else (focus.action === 'year' ? host.querySelector('.mn-jump') : host.querySelector('.mn-articles h4'))?.focus({preventScroll: true});
      }
    }
    render();
  }
  global.renderMemberNews = renderMemberNews;
  global.MemberNews = {model};
  if (typeof module !== 'undefined' && module.exports) module.exports = {model, select, counts, timeline, validDate, safeUrl, renderMemberNews};
})(typeof window !== 'undefined' ? window : globalThis);
