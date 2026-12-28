/* 법안 핵심 3줄 (2026-12-28). <bill-brief bill="의안 ID"></bill-brief> 하나로 모든 화면이 같은 설명을 쓴다. 국회 엔진 안에서도 같은 파일을 쓴다(scripts/patch_briefs.mjs).
   자료는 local/briefs/000~127.json 조각이고, 화면에 보일 때만 받는다. 요약이 없으면 다른 정보로 채우지 않고 없다고 적는다. */
(function(){
'use strict';
const PARTS = 128, BASE = /\/full\//.test(location.pathname) ? '../local/briefs/' : 'local/briefs/', pieces = new Map();
const NOTE = '국회 자료를 AI로 줄인 글이에요. 정확한 내용은 국회 원문에서 확인해 주세요.';
const AMENDED = '처음 낸 안을 AI로 줄인 글이에요. 심사하면서 일부가 바뀌어 통과됐으니 최종 내용은 국회 원문에서 확인해 주세요.';
const NONE = '핵심 3줄을 아직 정리하지 못했어요. 국회 원문에서 내용을 볼 수 있어요.', NONE_HERE = '핵심 3줄을 아직 정리하지 못해 제안이유 원문을 펼쳐 뒀어요.';
/* 조각 번호는 scripts/build_briefs.mjs의 piece와 같아야 한다 */
function part(key){ let h = 2166136261; for (const c of String(key)) h = Math.imul(h^c.codePointAt(0),16777619)>>>0; return String(h%PARTS).padStart(3,'0'); }
const esc = s => String(s??'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const version = () => typeof LOCAL_V==='undefined' ? new URLSearchParams(location.search).get('v')||'' : LOCAL_V;
function piece(id){
  const n = part(id);
  if (!pieces.has(n)) pieces.set(n, fetch(BASE+n+'.json?v='+encodeURIComponent(version())).then(r => { if (!r.ok) throw new Error('법안 요약 '+r.status); return r.json(); })
    .then(j => { if (j?.v!==1 || !j.b) throw new Error('법안 요약 형식'); return j.b; }).catch(err => { pieces.delete(n); throw err; }));
  return pieces.get(n);
}
const line = s => '<li>'+esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')+'</li>';
const html = x => x?.s?.length ? '<ul class="bf-l">'+x.s.map(line).join('')+'</ul><p class="bf-n">'+(x.a ? AMENDED : NOTE)+'</p>' : '<p class="bf-n">'+NONE+'</p>';
const slot = id => id ? '<bill-brief bill="'+esc(id)+'"></bill-brief>' : '';

/* 접힌 목록에 수십 개가 한꺼번에 놓이므로 펼쳐서 보일 때만 받는다 */
const watch = typeof IntersectionObserver==='function' ? new IntersectionObserver(list => { for (const x of list) if (x.isIntersecting){ watch.unobserve(x.target); x.target.load(); } },{rootMargin:'400px 0px'}) : null;
if (typeof customElements!=='undefined' && !customElements.get('bill-brief')) customElements.define('bill-brief', class extends HTMLElement {
  connectedCallback(){ if (this.dataset.state) return; this.wait(); watch ? watch.observe(this) : this.load(); }
  disconnectedCallback(){ watch?.unobserve(this); }
  wait(){ this.innerHTML = '<p class="bf-n bf-wait" role="status">핵심 내용을 불러오는 중이에요.</p>'; }
  load(){
    const id = this.getAttribute('bill'); this.dataset.state = 'wait';
    piece(id).then(b => { this.dataset.state = 'on'; this.innerHTML = html(Object.hasOwn(b,id) ? b[id] : null);
      /* 국회 엔진의 발의 목록은 제안이유 원문을 곁에 접어 둔다. 요약이 없으면 그것을 펼친다 */
      const full = !Object.hasOwn(b,id) && this.parentElement?.querySelector(':scope > details.dg-bill-full'); if (full){ full.open = true; this.querySelector('.bf-n').textContent = NONE_HERE; } }, err => {
      console.error(err); this.dataset.state = 'off';
      this.innerHTML = '<p class="bf-n" role="alert">핵심 내용을 불러오지 못했어요.</p><button class="bf-again" type="button">다시 불러오기</button>';
      this.querySelector('button').onclick = ev => { ev.stopPropagation(); this.wait(); this.load(); };
    });
  }
});
window.DogamBriefs = {slot, html, part};
})();
