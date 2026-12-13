/* Public lobby. No chat data is sent to analytics. */
(() => {
  if (window.top !== window || new URLSearchParams(location.search).get('embed') === '1') return;
  const base = 'https://dogam-chat.rumins01.workers.dev';
  const appMode = () => document.documentElement.dataset.ui === 'app';
  const random = max => crypto.getRandomValues(new Uint32Array(1))[0] % max;
  const pick = values => values[random(values.length)];
  const load = key => { try { return localStorage.getItem('dogam.chat.' + key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem('dogam.chat.' + key, value); } catch {} };
  const readIds = key => {
    try { return new Set(JSON.parse(load(key) || '[]').filter(Number.isInteger)); } catch { return new Set(); }
  };
  const persistId = (set, key, id) => {
    set.add(id);
    if (set.size > 500) set.delete(set.values().next().value);
    save(key, JSON.stringify([...set]));
  };
  let uid = load('uid');
  if (!/^[a-z0-9]{16}$/i.test(uid || '')) {
    uid = [...crypto.getRandomValues(new Uint8Array(8))].map(n => n.toString(16).padStart(2, '0')).join('');
    save('uid', uid);
  }
  const nickPattern = /^[가-힣a-zA-Z0-9 _-]{2,12}$/;
  let nick = load('nick');
  if (!nickPattern.test(nick || '')) {
    nick = pick(['조용한','부지런한','차분한','씩씩한','바쁜','느긋한','산뜻한','작은']) +
      pick(['고래','연필','참새','오리','소나무','책갈피','구름','바위']);
    save('nick', nick);
  }

  const root = document.createElement('div');
  root.id = 'dg-chat';
  const icon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  root.innerHTML = `
    <button type="button" class="dc-launch" aria-controls="dc-panel" aria-label="라이브 채팅 열기" aria-expanded="false">
      <svg class="dc-ico" viewBox="0 0 32 32" aria-hidden="true"><path class="dc-ico-back" d="M21 4H6a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h1v4l4.6-4H13v-6a4 4 0 0 1 4-4h7V7a3 3 0 0 0-3-3Z"/><path class="dc-ico-front" d="M17 12h9a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-1v3.5L21 25h-4a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3Z"/><circle class="dc-ico-dot" cx="18.6" cy="18.5" r="1.25"/><circle class="dc-ico-dot" cx="21.5" cy="18.5" r="1.25"/><circle class="dc-ico-dot" cx="24.4" cy="18.5" r="1.25"/></svg>
      <span class="dc-launch-t" aria-hidden="true">라이브 채팅</span>
      <span class="dc-live" aria-hidden="true"><i></i>LIVE</span>
      <span class="dc-badge" hidden aria-hidden="true"></span>
    </button>
    <dialog id="dc-panel" aria-labelledby="dc-title">
      <header class="dc-head"><span class="dc-dot" aria-hidden="true"></span><h2 id="dc-title">라이브 채팅</h2>
        <span class="dc-status" role="status"></span>
        <button type="button" class="dc-close" aria-label="라이브 채팅 닫기">${icon('<path d="m6 6 12 12M18 6 6 18"/>')}</button>
      </header>
      <p class="dc-notice">누구나 보는 공개 대화예요. 욕설·개인정보·광고는 가려질 수 있어요.</p>
      <div class="dc-feed" role="log" aria-label="채팅 메시지" tabindex="0"><p class="dc-empty"></p></div>
      <button type="button" class="dc-jump" hidden></button>
      <section class="dc-foot" aria-label="메시지 작성">
        <button type="button" class="dc-nick" aria-expanded="false" aria-controls="dc-nick-form"></button>
        <form id="dc-nick-form" hidden><input aria-label="새 닉네임" maxlength="12" autocomplete="off"><button>저장</button><button type="button" class="dc-nick-cancel">취소</button></form>
        <p class="dc-feedback" role="status" hidden></p>
        <form class="dc-compose"><input class="dc-input" aria-label="메시지" placeholder="의견을 남겨보세요" maxlength="200" autocomplete="off" enterkeyhint="send">
          <span class="dc-count" hidden></span><button class="dc-send" aria-label="메시지 보내기" disabled>${icon('<path d="M12 19V5m-6 6 6-6 6 6"/>')}</button>
        </form>
      </section>
    </dialog>`;
  document.body.append(root);
  const get = selector => root.querySelector(selector);
  const launch = get('.dc-launch'), badge = get('.dc-badge'), panel = get('#dc-panel');
  const feed = get('.dc-feed'), empty = get('.dc-empty'), jump = get('.dc-jump');
  const status = get('.dc-status'), feedback = get('.dc-feedback'), input = get('.dc-input');
  const send = get('.dc-send'), count = get('.dc-count'), nickButton = get('.dc-nick');
  const nickForm = get('#dc-nick-form'), nickInput = nickForm.elements[0];
  const own = readIds('own'), reported = readIds('reported');
  const messages = new Map(), rows = new Map();
  const unread = new Set(), unseen = new Set();
  const date = new Intl.DateTimeFormat('ko-KR', { dateStyle:'long' });
  const time = new Intl.DateTimeFormat('ko-KR', { hour:'numeric', minute:'2-digit' });
  const errors = { rate:'조금 천천히 보내 주세요', len:'200자까지 보낼 수 있어요', link:'링크와 연락처는 보낼 수 없어요', pii:'링크와 연락처는 보낼 수 없어요', dup:'같은 내용을 연달아 보낼 수 없어요', banned:'지금은 메시지를 보낼 수 없어요', bad:'잠시 후 다시 시도해 주세요' };
  const unavailable = '지금은 채팅에 연결할 수 없어요';
  const delays = [1000,2000,4000,8000,15000];
  let socket, attempt, retry, heartbeat, hiddenTimer, pending, pendingTimer;
  let opened = false, paused = false, failures = 0, online = 0, phase = 'initial', mobileOpen = false;
  let composing = false, historyOpen = false, closeBack = false;

  function element(tag, cls, text) {
    const el = document.createElement(tag); el.className = cls; el.textContent = text; return el;
  }
  const atBottom = () => feed.scrollHeight - feed.clientHeight - feed.scrollTop < 24;
  function counters() {
    badge.hidden = !unread.size;
    badge.textContent = unread.size > 99 ? '99+' : String(unread.size);
    launch.setAttribute('aria-description', unread.size ? `읽지 않은 메시지 ${badge.textContent}개` : '');
    jump.hidden = !unseen.size;
    jump.textContent = `새 메시지 ${unseen.size}개 ↓`;
  }
  function bottom() { feed.scrollTop = feed.scrollHeight; unseen.clear(); counters(); }
  function say(text = '') { feedback.textContent = text; feedback.hidden = !text; }
  function composer() {
    send.disabled = phase !== 'online' || !input.value.trim() || !!pending;
    count.hidden = input.value.length <= 180;
    count.textContent = `${200 - input.value.length}자 남음`;
  }
  function showState(next) {
    phase = next;
    panel.dataset.phase = next;
    status.textContent = next === 'online' ? `${online}명 보는 중` : next === 'initial' ? '연결 중' : '다시 연결 중';
    empty.hidden = !!messages.size;
    empty.textContent = next === 'online' ? '아직 메시지가 없어요.' : next === 'initial' ? '채팅을 불러오는 중이에요.' : '';
    composer();
  }
  function refreshNick() { nickButton.textContent = `닉네임: ${nick} · 바꾸기`; }
  function toggleNick(open) {
    nickForm.hidden = !open; nickButton.setAttribute('aria-expanded', String(open));
    if (open) { nickInput.value = nick; nickInput.focus(); nickInput.select(); }
    else if (nickForm.contains(document.activeElement)) nickButton.focus();
  }
  function post(payload) {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    try { socket.send(JSON.stringify(payload)); return true; } catch { return false; }
  }
  addEventListener('storage', event => {
    if (event.key === 'dogam.chat.nick' && nickPattern.test(event.newValue || '')) {
      nick = event.newValue; refreshNick();
    }
    const key = event.key === 'dogam.chat.own' ? 'own' : event.key === 'dogam.chat.reported' ? 'reported' : '';
    if (!key) return;
    const ids = key === 'own' ? own : reported;
    for (const id of readIds(key)) {
      if (ids.has(id)) continue;
      ids.add(id);
      if (ids.size > 500) ids.delete(ids.values().next().value);
      if (key === 'own') { unread.delete(id); unseen.delete(id); }
      const row = rows.get(id), m = messages.get(id);
      if (row && m) { const next = messageRow(m); row.replaceWith(next); rows.set(id,next); }
    }
    counters();
  });
  function messageRow(m) {
    const row = element('article','dc-row','');
    row.dataset.id = m.id;
    row.classList.toggle('dc-reported', reported.has(m.id));
    const avatar = element('span','dc-avatar',[...m.nick][0] || '?');
    avatar.dataset.tone = m.av; avatar.setAttribute('aria-hidden','true');
    const detail = element('div','dc-detail',''), meta = element('div','dc-meta','');
    const name = element('strong','dc-name',m.nick), when = element('time','dc-time',time.format(m.ts));
    when.dateTime = new Date(m.ts).toISOString();
    const action = own.has(m.id) ? element('span','dc-me','나') : element('button','dc-report',reported.has(m.id) ? '신고됨' : '신고');
    if (action instanceof HTMLButtonElement) { action.type = 'button'; action.disabled = reported.has(m.id); }
    meta.append(name,action,when); detail.append(meta,element('p','dc-text',m.text)); row.append(avatar,detail);
    return row;
  }
  const valid = m => Number.isInteger(m?.id) && typeof m.nick === 'string' && typeof m.text === 'string' && Number.isFinite(m.ts) && Math.abs(m.ts) <= 8.64e15;
  function append(m) {
    const previous = [...messages.values()].at(-1);
    if (!previous || date.format(previous.ts) !== date.format(m.ts)) feed.append(element('p','dc-date',date.format(m.ts)));
    const row = messageRow(m); rows.set(m.id,row); messages.set(m.id,m); feed.append(row); empty.hidden = true;
  }
  function refresh(items) {
    const stick = atBottom(), top = feed.scrollTop;
    const anchor = [...rows.values()].find(row => row.getBoundingClientRect().bottom > feed.getBoundingClientRect().top);
    const offset = anchor?.getBoundingClientRect().top;
    messages.clear(); rows.clear(); feed.replaceChildren(empty);
    items.filter(valid).sort((a,b) => a.id-b.id).forEach(m => { if (!messages.has(m.id)) append(m); });
    for (const set of [unseen, unread]) for (const id of set) if (!messages.has(id)) set.delete(id);
    empty.hidden = !!messages.size;
    if (stick) bottom();
    else {
      const replacement = anchor && rows.get(Number(anchor.dataset.id));
      feed.scrollTop = replacement ? top + replacement.getBoundingClientRect().top - offset : top;
      counters();
    }
  }
  function incoming(m) {
    if (!valid(m) || messages.has(m.id)) return;
    const stick = atBottom();
    if (!own.has(m.id)) {
      if (!panel.open) unread.add(m.id); else if (!stick) unseen.add(m.id);
    }
    if (messages.size >= 500 || ([...messages.keys()].at(-1) ?? 0) > m.id) refresh([...messages.values(),m].sort((a,b) => a.id-b.id).slice(-500));
    else append(m);
    if (panel.open && stick) bottom(); else counters();
  }
  function clearPending() { clearTimeout(pendingTimer); const prev = pending; pending = null; composer(); return prev; }
  function receive(event) {
    let data; try { data = JSON.parse(event.data); } catch { return; }
    switch (data?.t) {
      case 'msg': incoming(data.m); break;
      case 'hide': if (messages.has(data.id)) refresh([...messages.values()].filter(m => m.id !== data.id)); break;
      case 'online': if (Number.isFinite(data.n)) { online = data.n; showState('online'); } break;
      case 'ok': {
        if (!Number.isInteger(data.id)) break;
        persistId(own,'own',data.id);
        const sent = clearPending();
        if (sent && sent.draft === input.value) input.value = '';
        composer(); window.dgTrack?.('chat_send');
        break;
      }
      case 'err': clearPending(); say(Object.hasOwn(errors,data.code) ? errors[data.code] : errors.bad); break;
    }
  }

  function disconnect() {
    clearTimeout(retry); clearInterval(heartbeat); attempt?.abort(); attempt = null;
    const old = socket; socket = null; old?.close();
    if (pending) { clearPending(); say('전송을 확인하지 못했어요.'); }
  }
  function lost() {
    disconnect();
    if (paused) return;
    showState('retry'); say(unavailable);
    retry = setTimeout(connect, delays[Math.min(failures++, delays.length - 1)]);
  }
  async function connect() {
    if (paused) return;
    const current = new AbortController(); attempt = current;
    let timeout = setTimeout(() => current.abort(), 8000);
    try {
      const res = await fetch(base + '/history?room=lobby', { signal:current.signal, cache:'no-store' });
      if (!res.ok) throw new Error('history');
      const data = await res.json();
      if (!Array.isArray(data.msgs)) throw new Error('history');
      if (attempt !== current) return;
      clearTimeout(timeout);
      const last = [...messages.keys()].at(-1);
      if (last) for (const m of data.msgs) if (valid(m) && m.id > last && !own.has(m.id)) {
        if (!panel.open) unread.add(m.id); else if (!atBottom()) unseen.add(m.id);
      }
      refresh(data.msgs);
      online = Number.isFinite(data.online) ? data.online : 0;
      const ws = new WebSocket(base.replace('https:', 'wss:') + '/ws?room=lobby');
      socket = ws;
      timeout = setTimeout(() => { if (socket === ws && phase !== 'online') lost(); }, 8000);
      let pong = true;
      ws.addEventListener('open', () => {
        if (socket !== ws) return;
        post({t:'hello',uid,nick});
        heartbeat = setInterval(() => {
          if (!pong || !post({t:'ping'})) { lost(); return; }
          pong = false;
        }, 25000);
      });
      ws.addEventListener('message', event => {
        if (socket !== ws) return;
        if (event.data === '{"t":"pong"}') { pong = true; return; }
        receive(event);
        if (phase === 'online' && attempt === current) {
          attempt = null; clearTimeout(timeout); failures = 0;
          if (feedback.textContent === unavailable) say();
        }
      });
      const failed = () => { clearTimeout(timeout); if (socket === ws) lost(); };
      ws.addEventListener('error', failed);
      ws.addEventListener('close', failed);
    } catch {
      if (attempt === current) lost();
    } finally {
      if (!socket || attempt !== current) clearTimeout(timeout);
    }
  }
  function visibility() {
    clearTimeout(hiddenTimer);
    if (!opened) return;
    if (document.hidden) hiddenTimer = setTimeout(() => { paused = true; disconnect(); showState('retry'); }, 300000);
    else if (paused) { paused = false; connect(); }
  }
  const suppressed = () => root.inert || !!document.fullscreenElement || !!document.querySelector('body.sheet-on,#engHost.eng-sheet,.ui-sheet.on,#dgCmpModal.on');
  function show(fromHistory = false) {
    if (panel.open || suppressed() || closeBack) return;
    mobileOpen = appMode();
    if (mobileOpen) {
      if (fromHistory) historyOpen = true;
      else try { history.pushState({...history.state,dgChat:true}, ''); historyOpen = true; } catch {}
      panel.showModal();
    } else panel.show();
    launch.setAttribute('aria-expanded','true');
    launch.setAttribute('aria-label','라이브 채팅 닫기');
    unread.clear(); bottom();
    input.focus({preventScroll:true});
    if (!fromHistory) window.dgTrack?.('chat_open');
    if (!opened) { opened = true; showState('initial'); connect(); visibility(); }
  }
  function close(useBack = true, focus = true) {
    if (!panel.open) return;
    toggleNick(false); panel.close(); mobileOpen = false;
    launch.setAttribute('aria-expanded','false');
    launch.setAttribute('aria-label','라이브 채팅 열기');
    if (focus && !suppressed()) launch.focus({preventScroll:true});
    if (useBack && historyOpen && history.state?.dgChat) { closeBack = true; history.back(); }
    historyOpen = false;
  }
  addEventListener('popstate', () => {
    closeBack = false;
    if (historyOpen && !history.state?.dgChat) close(false);
    else if (history.state?.dgChat && appMode()) show(true);
  });
  addEventListener('hashchange', () => close(false,false));
  let layoutFrame;
  function queueLayout() {
    if (layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      if (!appMode()) { root.style.removeProperty('--dc-clearance'); return; }
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      const controls = document.querySelectorAll('nav.tabs > .wrap:not(.subnav), #memSum .ps-act, #memSum .ms-cta, #app .ui-cta, #dgCmpBar.on, #msCompareBar');
      let clearance = 0;
      for (const control of controls) {
        const style = getComputedStyle(control), box = control.getBoundingClientRect();
        if (!['fixed','sticky'].includes(style.position) || style.visibility === 'hidden' || !box.height || box.top < vh / 2 || box.top >= vh || box.right <= vw - 70 || box.left >= vw - 14) continue;
        clearance = Math.max(clearance, vh - box.top + 12);
      }
      if (clearance) root.style.setProperty('--dc-clearance', clearance + 'px');
      else root.style.removeProperty('--dc-clearance');
      const viewport = window.visualViewport;
      const gap = viewport ? Math.max(0, vh - viewport.height - viewport.offsetTop) : 0;
      root.style.setProperty('--dc-keyboard', gap + 'px');
    });
  }
  addEventListener('resize',queueLayout);
  addEventListener('scroll',queueLayout,{capture:true,passive:true});
  window.visualViewport?.addEventListener('resize',queueLayout);
  window.visualViewport?.addEventListener('scroll',queueLayout);
  const checkOverlay = () => {
    const hide = suppressed();
    if (launch.hidden !== hide) launch.hidden = hide;
    queueLayout();
    if (hide && panel.open) close(true,false);
  };
  const layoutObserver = new MutationObserver(records => {
    if (records.some(record => !root.contains(record.target))) checkOverlay();
  });
  layoutObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','inert','hidden']});
  layoutObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-ui']});
  document.addEventListener('fullscreenchange',checkOverlay);
  document.addEventListener('visibilitychange',visibility);
  launch.addEventListener('click', () => panel.open ? close() : show());
  get('.dc-close').addEventListener('click', () => close());
  panel.addEventListener('click', event => { if (mobileOpen && event.target === panel) {
    const box = panel.getBoundingClientRect();
    if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) close();
  }});
  panel.addEventListener('cancel', event => { event.preventDefault(); close(); });
  window.addEventListener('keydown', event => {
    if (panel.open && event.key === 'Escape' && !event.isComposing && !composing) {
      event.preventDefault(); event.stopImmediatePropagation(); close();
    }
  }, true);
  feed.addEventListener('scroll', () => { if (atBottom() && unseen.size) { unseen.clear(); counters(); } }, {passive:true});
  jump.addEventListener('click', () => { bottom(); feed.focus({preventScroll:true}); });
  feed.addEventListener('click', event => {
    const button = event.target.closest('.dc-report');
    if (!button || !window.confirm('이 메시지를 신고할까요?')) return;
    const id = Number(button.closest('.dc-row').dataset.id);
    if (!post({t:'report',uid,id})) { say(unavailable); return; }
    persistId(reported,'reported',id); button.textContent = '신고됨'; button.disabled = true;
    rows.get(id)?.classList.add('dc-reported');
  });
  nickButton.addEventListener('click', () => toggleNick(nickForm.hidden));
  get('.dc-nick-cancel').addEventListener('click', () => toggleNick(false));
  nickInput.addEventListener('input', () => nickInput.setCustomValidity(''));
  nickForm.addEventListener('submit', event => {
    event.preventDefault();
    const next = nickInput.value.trim();
    if (!nickPattern.test(next)) { nickInput.setCustomValidity('한글, 영문, 숫자 등으로 닉네임을 2~12자 입력해 주세요.'); nickInput.reportValidity(); return; }
    nick = next; save('nick',nick); refreshNick(); toggleNick(false); post({t:'hello',uid,nick});
  });
  input.addEventListener('input', composer);
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.isComposing || composing || event.keyCode === 229)) event.preventDefault();
  });
  get('.dc-compose').addEventListener('submit', event => {
    event.preventDefault();
    if (composing || send.disabled) return;
    const text = input.value.trim();
    if (!post({t:'msg',uid,nick,text})) { say(unavailable); return; }
    say(); pending = {draft:input.value}; composer();
    pendingTimer = setTimeout(() => { clearPending(); say('전송을 확인하지 못했어요.'); }, 8000);
  });
  refreshNick(); showState('initial'); checkOverlay();
})();
