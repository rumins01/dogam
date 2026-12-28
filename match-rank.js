const MatchRank = (() => {
  const moreTitle = '3문항 더 답하고 더 잘 맞는 의원 찾기';

  function rankCard(rows, {eligible,bins,highest}, final) {
    if (!rows.length) return '';
    const count = bins.length-1, first = bins[highest];
    const distribution = bins.map((n,k) => ({n,k})).reverse();
    let rank = 1;
    const list = rows.map(({m,k},i) => {
      if (i && rows[i-1].k !== k) rank = i+1;
      const joint = bins[k] > 1, party = PCL[m.party] ? m.party : '무소속';
      const matches = Array.from({length:count}, (_,j) => `<i${j<k?' class="on"':''}></i>`).join('');
      return `<li${i>=5?' hidden data-mxr-extra':''}><button type="button" class="mxr-row" data-mxp-rank="${i+1}" aria-pressed="${i===0}" aria-controls="mxProfile" aria-label="${joint?'공동 ':''}${rank}위 ${esc(m.name)} · ${esc(m.party)} · ${count}건 중 ${k}건 같은 선택">
        <span class="mxr-place">${joint?'공동 ':''}${rank}</span>${m.ph ? `<img class="mxr-face" src="local/${esc(m.ph)}" alt="" width="36" height="36" decoding="async">` : '<span class="mxr-face"></span>'}
        <strong>${esc(m.name)}</strong><span class="mxr-party mxp-party" style="--mxp-party:${PCL[party]};--mxp-party-dark:${PCD[party]}">${esc(m.party)}</span>
        <span class="mxr-choice" aria-hidden="true"><span class="mxr-cells${count>5?' compact':''}">${matches}</span><b>${k}/${count}</b></span>
      </button>${starButton(m)}</li>`;
    }).join('');
    return `<section class="mx-rank rule-card" aria-labelledby="mxRankTitle"><h2 id="mxRankTitle">나와 비슷하게 투표한 의원</h2>
      <div class="mxr-dist" role="group" aria-label="같은 선택 건수 분포 · ${eligible.length}명">
        <div class="mxr-track" aria-hidden="true">${distribution.filter(x=>x.n).map(({n,k}) => `<i${k===highest?' class="top"':''} style="flex-grow:${n}"></i>`).join('')}</div>
        <ul class="mxr-legend${count>4?' compact':''}">${distribution.map(({n,k})=>`<li${k===highest?' class="top"':''} data-mxr-bin="${k}" data-count="${n}" aria-label="${k}건 같음 ${n}명">${k}건 <b>${n}명</b></li>`).join('')}</ul>
      </div><ol class="mxr-list" id="mxRankRows">${list}</ol>
      <div class="mxr-foot"><p class="${first>1?'mxr-joint':''}">${first>1 ? `공동 1위 ${first}명${final?'':' · 아래 3문항으로 좁혀 보세요'}` : '가장 가까운 의원 1명'}</p>
        ${rows.length>5?'<button class="footnote-btn" type="button" data-mxr-expand aria-expanded="false" aria-controls="mxRankRows">순위 더 보기</button>':''}</div>
    </section>`;
  }

  function next(round, tie) {
    const subtitle = tie>1 ? `공동 1위 ${tie}명 → 3문항이면 좁혀져요` : tie===1 ? '3문항 더 답하면 더 많은 선택을 비교할 수 있어요' : '찬성이나 반대를 고르면 의원을 비교할 수 있어요';
    return `<section class="mx-next" aria-labelledby="mxNextTitle"><div class="mx-next-head">
      <h2 id="mxNextTitle">${moreTitle}</h2><span class="mx-next-steps" role="img" aria-label="3단계 중 ${round}단계 완료">${[1,2,3].map(n=>`<i${n<=round?' class="on"':''}></i>`).join('')}</span></div>
      <p>${subtitle}</p><button class="ui-btn" type="button" data-more="inline">3문항 더 답하기 <span aria-hidden="true">→</span></button></section>
      <button class="mx-sticky-more" type="button" data-more="sticky" hidden>${moreTitle} <span aria-hidden="true">→</span></button>`;
  }

  function bind(page, app, onMore) {
    const rank = page.querySelector('.mx-rank'), expand = rank?.querySelector('[data-mxr-expand]');
    expand?.addEventListener('click',() => {
      const open = expand.getAttribute('aria-expanded')==='true';
      rank.querySelectorAll('[data-mxr-extra]').forEach(li => { li.hidden=open; });
      expand.setAttribute('aria-expanded',String(!open));
      expand.textContent = open ? '순위 더 보기' : '순위 접기';
    });
    const inline = page.querySelector('.mx-next'), sticky = page.querySelector('.mx-sticky-more');
    if (!inline || !sticky) return;
    page.querySelectorAll('[data-more]').forEach(button => button.addEventListener('click', () => onMore(button.dataset.more)));
    const css = getComputedStyle(document.documentElement);
    const nav = parseFloat(css.getPropertyValue('--navH')) || 0;
    const tab = parseFloat(css.getPropertyValue('--tabbarH')) || 0;
    const observer = new IntersectionObserver(([entry]) => {
      sticky.hidden = entry.isIntersecting;
    },{rootMargin:`-${nav}px 0px -${tab}px 0px`});
    const removed = new MutationObserver(() => {
      if (page.isConnected) return;
      observer.disconnect();
      removed.disconnect();
    });
    removed.observe(app,{childList:true});
    observer.observe(inline);
  }
  return {rankCard,next,bind};
})();
