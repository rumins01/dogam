const MatchShare = (() => {
  const base = 'https://dogam.weekbiz.com';
  const title = '정치인 도감 · 나와 같은 표결을 한 의원';
  const friendKey = 'dg.friend', runKey = 'dg.friend.quiz';
  const answerCode = new Map([[1,'y'],[-1,'n'],[0,'u']]);
  const codeAnswer = new Map([...answerCode].map(([v,k])=>[k,v]));
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let memoryRun = null, incoming = null, initialised = false;

  function encode(bills, state) {
    const index = new Map(bills.map((b,i)=>[b.id,i]));
    return state.order.slice(0,9).map(id=>{
      const i=index.get(id), vote=answerCode.get(state.ans[id]);
      if(i===undefined||i>=36**2||!vote)throw new Error('공유할 수 없는 문항');
      return i.toString(36).padStart(2,'0')+vote;
    }).join('');
  }
  function decode(bills, code) {
    if(!/^(?:[a-z0-9]{2}[ynu]){1,9}$/.test(code||''))return null;
    const votes=new Map();
    for(let n=0;n<code.length;n+=3){
      const b=bills[parseInt(code.slice(n,n+2),36)];
      if(!b||votes.has(b.id))return null;
      votes.set(b.id,codeAnswer.get(code[n+2]));
    }
    return votes;
  }
  function friend(bills) {
    if(initialised)return incoming;
    initialised=true;
    const url=new URL(location.href), provided=url.searchParams.has('c');
    try{
      const old=sessionStorage.getItem(friendKey);
      const code=provided?url.searchParams.get('c'):old;
      incoming=decode(bills,code);
      if(incoming)sessionStorage.setItem(friendKey,code);
      else sessionStorage.removeItem(friendKey);
      if(!incoming||old!==code)sessionStorage.removeItem(runKey);
      if(provided){url.searchParams.delete('c');history.replaceState(history.state,'',url);}
    }catch(_){if(provided&&!incoming)incoming=decode(bills,url.searchParams.get('c'));}
    return incoming;
  }
  function friendState(value) {
    try{
      if(value){sessionStorage.setItem(runKey,JSON.stringify(value));return value;}
      return JSON.parse(sessionStorage.getItem(runKey)||'null');
    }catch(_){return memoryRun;}
  }
  function compare(votes, answers) {
    if(!votes)return null;
    let both=0,same=0;
    for(const [id,theirs] of votes){
      const mine=answers[id];
      if(Math.abs(theirs)!==1||Math.abs(mine)!==1)continue;
      both++;if(theirs===mine)same++;
    }
    return {both,same};
  }
  function shareId() {
    let id='';
    while(id.length<8)for(const b of crypto.getRandomValues(new Uint8Array(8))){
      if(b<248&&id.length<8)id+=alphabet[b%62];
    }
    return id;
  }
  function link(method, round, sentId, code) {
    const url=new URL('/q/',base);
    url.search=new URLSearchParams({utm_source:'share',utm_medium:method,utm_campaign:'quiz_share',utm_content:'r'+round,sh:sentId,c:code});
    return url.href;
  }
  function compareLine(comparison) {
    if(!comparison)return '';
    return '<p class="mx-share-compare">'+(comparison.both?`친구와 ${comparison.both}건 중 ${comparison.same}건 같은 선택`:'친구와 겹친 문항이 아직 없어요')+'</p>';
  }
  function label(r) { return r.total&&r.same===r.total?'나랑 똑같이 투표한 국회의원':'나와 가장 비슷하게 투표한 국회의원'; }
  function who(r) { return r.name?(r.count>1?`${r.name} 외 ${r.count-1}명`:r.name):'아직 찾는 중'; }
  function profileView(result) {
    return {...result.profile,title:label(result),name:name => name};
  }
  function card(result) {
    const {name,total,same,count,profile,final} = result;
    const content = profile ? MatchProfile.render(profileView(result)) : `<h3 id="mxShareTitle">${label({total,same})}<strong>${esc(who({name,count}))}</strong></h3><p class="mx-share-count">${total}건 중 ${same}건 같은 선택</p>`;
    return `<section class="mx-share rule-card" id="mxProfile" aria-labelledby="mxShareTitle">
      ${content}
      <div class="mx-share-actions${final?'':' secondary'}" role="group" aria-label="결과 친구에게 보내기">
        <button class="ui-btn${final?' pri':''}" type="button" data-mx-share="native">${final?'친구에게 공유하기':'결과 친구에게 보내기'}</button>
        <button class="ui-btn" type="button" data-mx-share="image">스토리 이미지</button>
        <button class="footnote-btn mx-share-copy" type="button" data-mx-share="copy">링크 복사</button>
      </div>
      <p class="mx-share-note">친구 화면에는 같은 문항에 답한 뒤 나와 몇 건 같은지만 나오고, 내 찬반은 나오지 않아요.</p>
    </section>`;
  }
  function loadLogo() {
    const src=document.querySelector('link[rel="icon"][type="image/svg+xml"]')?.href;
    return new Promise(resolve=>{
      if(!src){resolve(null);return;}
      const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=src;
    });
  }
  async function story({name,total,same,count,comparison}) {
    const [logo]=await Promise.all([loadLogo(),document.fonts.ready]);
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
    const c=canvas.getContext('2d'), font=getComputedStyle(document.body).fontFamily;
    c.fillStyle='#F4F2EE';c.fillRect(0,0,1080,1920);
    const write=(text,x,y,size,weight,color='#1A1917')=>{
      c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.fillText(text,x,y,900);
    };
    if(logo)c.drawImage(logo,90,123,64,64);
    write('정치인 도감',logo?176:90,170,44,700);
    c.fillStyle='#1F4B99';c.fillRect(90,615,900,5);
    write(label({total,same}),90,731,55,650,'#1F4B99');
    const whoText=who({name,count});
    write(whoText,90,955,whoText.length>8?104:146,800);
    write(`쟁점 법안 ${total}건 중 ${same}건 같은 선택`,90,1080,53,600);
    if(comparison?.both)write(`친구와 ${comparison.same}/${comparison.both}건 같아요`,90,1170,48,650,'#1F4B99');
    c.fillStyle='#1F4B99';c.fillRect(0,1496,1080,424);
    write('너는 누구랑 같을까?',90,1661,69,800,'#F4F2EE');
    write(new URL(base).hostname,90,1790,48,600,'#F4F2EE');
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('이미지를 만들지 못했어요')),'image/png'));
  }
  async function copy(url) {
    if(navigator.clipboard?.writeText){
      try{await navigator.clipboard.writeText(url);return;}catch(_){}
    }
    const input=document.createElement('textarea'), previous=document.activeElement;
    input.value=url;input.setAttribute('readonly','');input.style.position='fixed';input.style.opacity='0';
    document.body.append(input);input.select();
    try{if(!document.execCommand('copy'))throw new Error('복사를 할 수 없어요');}
    finally{input.remove();previous?.focus({preventScroll:true});}
  }
  function download(blob) {
    const object=URL.createObjectURL(blob), anchor=document.createElement('a');
    anchor.href=object;anchor.download='정치인-도감-퀴즈.png';document.body.append(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(object),30000);
  }
  function bind(root,bills,state,result,placement,round,rankList) {
    if(!root)return;
    if(result.profile) MatchProfile.bind(root,profileView(result),rankList);
    let busy=false, image;
    const imageButton=root.querySelector('[data-mx-share="image"]');
    const prepare=()=>image||=(story(result).then(blob=>({blob}),error=>({error})));
    imageButton.addEventListener('pointerenter',prepare,{once:true});
    imageButton.addEventListener('focus',prepare,{once:true});
    root.addEventListener('click',async event=>{
      const button=event.target.closest('[data-mx-share]');if(!button||busy)return;
      const requested=button.dataset.mxShare;
      const method=requested==='native'&&typeof navigator.share!=='function'?'copy':requested;
      const sentId=shareId();
      window.dgTrack?.('share_clicked',{method,placement,round,sent_share_id:sentId});
      busy=true;button.setAttribute('aria-busy','true');
      try{
        const url=link(method,round,sentId,encode(bills,state));
        if(method==='native'){
          const text=result.name?`${label(result)}은 ${who(result)}. 너는 누구랑 같을까? 쟁점 법안 3개면 돼요`:'쟁점 법안 3개로 나랑 똑같이 투표한 국회의원 찾기';
          await navigator.share({title,text,url});
        }else if(method==='copy'){
          await copy(url);dgToast('링크를 복사했어요');
        }else{
          const {blob,error}=await prepare();if(!blob)throw error;
          const files=[new File([blob],'정치인-도감-퀴즈.png',{type:'image/png'})];
          if(typeof navigator.share==='function'&&navigator.canShare?.({files})){
            await navigator.share(navigator.canShare({files,url})?{files,url}:{files});
          }else{download(blob);dgToast('스토리 이미지를 저장했어요');}
        }
        window.dgTrack?.('share_completed',{method,round,sent_share_id:sentId});
      }catch(error){
        if(error?.name==='AbortError')window.dgTrack?.('share_cancelled',{method,round});
        else dgToast(method==='image'?'스토리 이미지를 저장하지 못했어요':method==='copy'?'링크를 복사하지 못했어요':'공유하지 못했어요. 링크 복사를 눌러 주세요.');
      }finally{busy=false;button.removeAttribute('aria-busy');}
    });
  }
  return {friend,friendState,saveFriend(value){memoryRun=value;friendState(value);},compare,compareLine,card,bind};
})();
