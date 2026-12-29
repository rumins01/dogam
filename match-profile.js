/* The result uses the same slice and recommendation order as member detail. */
const MatchProfile = (() => {
  const nf = n => n.toLocaleString('ko-KR');
  const valid = Number.isFinite;
  const clamp = n => Math.max(0, Math.min(100, n));
  const range = values => values.length ? [Math.min(...values), Math.max(...values)] : null;

  function portrait(m) {
    return m.ph ? `<img class="mxp-photo" src="local/${esc(m.ph)}" alt="${esc(m.name)} 의원 사진" width="88" height="108" decoding="async">`
      : `<span class="mxp-photo" aria-hidden="true">${esc(m.name.charAt(0))}</span>`;
  }

  function head(row, {answered, answers, title, name, rows}) {
    const {m, j, k} = row;
    const party = PCL[m.party] ? m.party : '무소속';
    const marks = answered.map(bill => {
      const answer = answers[bill.id];
      const {vote,mark} = matchVote(bill.v.charAt(j),answer);
      const [icon,text] = matchMarks[mark];
      const label = `${bill.position}번 ${bill.title || bill.name}: 나 ${answer === 1 ? '찬성' : '반대'}, 의원 ${vote} · ${text}`;
      return `<span class="mx-mark mx-mark--${mark}" role="img" title="${esc(label)}" aria-label="${esc(label)}">${icon}</span>`;
    }).join('');
    return `<div class="mxp-identity">${portrait(m)}<div>
      <h3 id="mxShareTitle">${esc(k===rows[0].k ? title : '나와 비슷하게 투표한 국회의원')}<strong>${esc(name(m.name))}</strong></h3>
      <p class="mxp-party" style="--mxp-party:${PCL[party]};--mxp-party-dark:${PCD[party]}">${esc(m.party)}</p>
      <p class="mxp-meta">${esc([m.prop ? '비례대표' : m.dist,m.reele].filter(Boolean).join(' · '))}</p>
      ${m.cmt ? `<p class="mxp-meta">${esc(m.cmt.replace(/,\s*/g,' · '))}</p>` : ''}
    </div></div>
    <p class="mx-share-count">${answered.length}건 중 ${k}건 같은 선택</p>
    <div class="mxp-marks mx-marks" role="group" aria-label="내가 찬반을 선택한 문항별 비교" style="--mx-columns:${answered.length}">${marks}</div>
    ${starButton(m,true)}`;
  }

  function loading(count, layout) {
    return `<div class="mxp-skeleton ${layout}">${Array.from({length:count}, () => '<i></i>').join('')}</div>`;
  }

  function render(profile) {
    const {rows} = profile;
    return `<div class="mxp-layout">
      <div class="mxp-overview" data-mxp-head>${head(rows[0],profile)}</div>
      <div class="mxp-data" aria-busy="true">
        <div data-mxp="stats">${loading(3,'mxp-stats')}</div>
        <div data-mxp="laws">${loading(3,'mxp-laws')}</div>
        <div data-mxp="speech">${loading(2,'mxp-speech')}</div>
      </div>
      <a class="mxp-detail lk" data-mxp-detail href="${memHref(rows[0].m)}">의원 상세 전체 보기 <span aria-hidden="true">→</span></a>
    </div>`;
  }

  function scale(caption, value, extents, median, percent = false) {
    if (!valid(value) || !extents) return '';
    const [min,max] = extents;
    const pos = n => clamp(max === min ? 50 : (n-min)/(max-min)*100).toFixed(2);
    const format = n => percent ? `${nf(n)}%` : `${nf(n)}건`;
    const context = percent && valid(median) ? `중앙값 ${format(median)}` : `${format(min)}~${format(max)}`;
    return `<div class="mxp-stat"><span>${caption}</span><strong>${format(value)}</strong>
      <div class="mxp-scale" aria-hidden="true"><i style="--mxp-pos:${pos(value)}%"></i>${valid(median) ? `<b style="--mxp-pos:${pos(median)}%"></b>` : ''}</div><small>${context}</small></div>`;
  }

  function assets(member,slice,extents) {
    const {asset} = MemberAssets.model({member,slice});
    if (!asset || !valid(asset.t)) return '';
    const {a,b,t} = asset, chart = MemberAssets.waterfall(asset);
    const labels = ['총자산','채무','순재산'];
    const [min,max] = extents || [t,t];
    const pos = max === min ? 50 : clamp((t-min)/(max-min)*100);
    const context = `공개 순재산 범위 ${MemberAssets.money(min)}~${MemberAssets.money(max)} 중 ${MemberAssets.money(t)}`;
    return `<div class="mxp-stat" title="${esc(MemberAssets.exact(t))}"><span>순재산</span><strong>${esc(MemberAssets.money(t))}</strong>
      ${chart ? `<div class="mxp-waterfall" role="img" aria-label="${esc([a,b,t].map((v,i) => labels[i]+' '+MemberAssets.exact(v)).join(', '))}">${chart.steps.map((step,i) => `<span><i style="bottom:${step.bottom};height:${step.height}"></i><small>${['자산','채무','순'][i]}</small></span>`).join('')}</div>` : ''}
      <div class="mxp-scale" role="img" aria-label="${esc(context)}" title="${esc(context)}"><i style="--mxp-pos:${pos.toFixed(2)}%"></i></div></div>`;
  }

  function stats(member,slice,{meta, extents}) {
    const tiles = [
      scale('본회의 참여율', member.tot ? member.part : null,[0,100],meta?.stats?.medPart,true),
      scale('대표발의',member.pn,extents.bills,meta?.stats?.medProp),
      assets(member,slice,extents.assets)
    ].join('');
    return tiles ? `<div class="mxp-stats" role="group" aria-label="의원 활동과 재산 수치 · ${meta?.stats?.n || 299}명 중 자료가 있는 의원 기준">${tiles}</div>` : '';
  }

  function laws(slice) {
    const rep = slice.m.rep;
    const items = (rep?.b || []).slice(0, Math.min(rep?.bTop || 0, 3));
    if (!items.length) return '';
    return `<section class="mxp-laws"><h4>대표 법안</h4><ul>${items.map(b => {
      const name = `<span class="mxp-law-name">${esc(b.name)}</span>`;
      const url = /^https?:\/\//i.test(b.link || '') ? esc(b.link.replace(/^http:/i,'https:')) : '';
      return `<li>${url ? `<a class="lk" href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>` : name}<div class="mxp-row-meta">${esc(b.dt || '')}<span class="mxp-proc">${esc(b.proc || '처리 결과 미기재')}</span></div></li>`;
    }).join('')}</ul></section>`;
  }

  /* 의원 상세의 발언 탭과 같은 원문을 연다. 기사는 언론사, 국정감사 발언은 국회 회의록이고, 원문 주소가 없으면 글자로만 둔다 */
  function source(q,meeting,date) {
    const press = q.src === '언론', url = press ? q.mu : q.rid && `https://record.assembly.go.kr/assembly/viewer/minutes/xml.do?id=${encodeURIComponent(q.rid)}&type=view`;
    if (!/^https?:\/\//i.test(url || '')) return null;
    return {url, title:press ? q.mt || '기사 원문' : `${meeting || '국회'} 국정감사 회의록`, meta:[press ? meeting : '국회 회의록',date].filter(Boolean).join(' · '), label:press ? '기사 원문' : '회의록 원문'};
  }

  function speech(member,slice) {
    const rep = slice.m.rep;
    const {quotes,press} = MemberSpeech.model({member,slice});
    const allowed = new Set([...quotes,...press]);
    const raw = slice.set.quotes || [];
    const order = rep?.press?.top?.length ? rep.press.top : (rep?.q || []).slice(0,rep?.qTop || 0).map(x => x.i);
    const norm = t => String(t||'').replace(/[^가-힣A-Za-z0-9]/gu,'');
    const grams = t => { const n = norm(t), g = new Set(); for (let k = 0; k < n.length-1; k++) g.add(n.slice(k,k+2)); return g; };
    const near = (a,b) => { const x = grams(a), y = grams(b); if (!x.size || !y.size) return false; let hit = 0; x.forEach(g => { if (y.has(g)) hit++; }); return hit / Math.min(x.size,y.size) >= 0.6; };
    const picked = [];
    for (const i of order) { if (!allowed.has(raw[i]) || picked.some(j => near(raw[j].s, raw[i].s))) continue; picked.push(i); if (picked.length === 2) break; }
    const items = picked.map(i => {
      const q = raw[i], group = rep?.press?.groups?.find(indices => indices[0] === i);
      const dates = group?.map(index => raw[index]?.d).filter(Boolean).sort();
      return {q, date:dates?.[0] || q.d};
    });
    if (!items.length) return '';
    return `<section class="mxp-speech"><h4>대표 발언</h4><ul>${items.map(({q,date}) => {
      const meeting = q.src === '언론' ? q.ms || q.m || '언론' : q.m && !/(위원회|회의|본회의)$/u.test(q.m) ? q.m+'위원회' : q.m;
      const by = q.src === '언론' ? UI.speaker({name:slice.m.name, line:'국회의원 · '+slice.m.dist, party:slice.m.party, photo:slice.m.photo}) : '';
      const open = source(q,meeting,q.d);
      return `<li><article class="mxp-quote">${by}<blockquote>“${esc(q.s)}”</blockquote><div class="mxp-row-meta">${esc([meeting,date].filter(Boolean).join(' · '))}${open ? `<a class="mxp-open" href="${esc(open.url)}" target="_blank" rel="noopener noreferrer" data-rd data-rd-t="${esc(open.title)}" data-rd-m="${esc(open.meta)}">${open.label}</a>` : ''}</div></article></li>`;
    }).join('')}</ul></section>`;
  }

  function bind(root, profile, rankList) {
    const host = root.querySelector('.mxp-data');
    const blocks = [['stats',4,'mxp-stats',stats],['laws',3,'mxp-laws',(_,slice) => laws(slice)],['speech',2,'mxp-speech',speech]];
    const {meta, members, rows} = profile;
    profile.extents = {bills:range(members.map(m=>m.pn).filter(valid)),news:range(members.filter(m=>!m.nwNA).map(m=>m.nw).filter(valid)),assets:range(members.map(m=>m.at).filter(valid))};
    let index = 0, sequence = 0;
    async function fill(row) {
      const request = ++sequence;
      const active = () => root.isConnected && request === sequence;
      const blocksWithNodes = blocks.map(block => [host.querySelector(`[data-mxp="${block[0]}"]`), ...block.slice(1)]);
      host.setAttribute('aria-busy','true');
      blocksWithNodes.forEach(([node,count,layout]) => { node.hidden=false; node.innerHTML=loading(count,layout); });
      const {m} = row;
      const [base, extra] = await Promise.all([MemberRecords.memberSlice(m.cd, meta?.gen || String(LOCAL_V)), MemberRecords.assetExtra(m).catch(() => null)]).catch(() => [null]);
      const slice = base && extra ? {...base,assetExtra:extra} : base;
      if (!active()) return;
      blocksWithNodes.forEach(([node,,,content]) => {
        try { node.innerHTML = slice ? content(m,slice,profile) : ''; }
        catch (_) { node.replaceChildren(); }
        node.hidden = !node.firstElementChild;
      });
      host.setAttribute('aria-busy','false');
    }
    rankList?.addEventListener('click', event => {
      const chip = event.target.closest('[data-mxp-rank]');
      if (!chip) return;
      const rank = Number(chip.dataset.mxpRank), next = rank-1;
      if (next === index || !rows[next]) return;
      rankList.querySelector(`[data-mxp-rank="${index+1}"]`).setAttribute('aria-pressed','false');
      chip.setAttribute('aria-pressed','true');
      index = next;
      const row = rows[index];
      root.querySelector('[data-mxp-head]').innerHTML = head(row,profile);
      root.querySelector('[data-mxp-detail]').href = memHref(row.m);
      window.dgTrack?.('result_profile_switched',{rank});
      fill(row);
    });
    // Two frames let the in-memory result be painted even when a slice is cached.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (root.isConnected && sequence === 0) fill(rows[0]);
    }));
  }
  return {render,bind,speech};
})();
