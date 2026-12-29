// 인물 상세에 필요한 자료만 받는다. 세 탭을 옮겨 다녀도 같은 의원 자료를 다시 받지 않는다.
const MemberRecords = (() => {
  const slices = new Map();
  let assetTypes;
  const PROFILE_V = '20261229', SCHEDULE_V = '20261229', ASSET_V = '20261229';   // 자료를 다시 만들면 올린다

  async function json(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('의원 자료 응답 '+response.status);
    return response.json();
  }

  function memberSlice(code, generation) {
    const key = code+'|'+generation;
    if (slices.has(key)) return slices.get(key);
    const pending = json('full/p/'+encodeURIComponent(code)+'.json?gen='+encodeURIComponent(generation)).then(data => {
      if (data.cd !== code || data.m?.cd !== code || !data.add || !data.set) throw new Error('선택한 의원과 자료가 일치하지 않습니다');
      return data;
    }).catch(error => {
      if (slices.get(key) === pending) slices.delete(key);
      throw error;
    });
    slices.set(key,pending);
    if (slices.size > 8) slices.delete(slices.keys().next().value);
    return pending;
  }

  /* 새로 들어온 의원은 자료가 아직 없을 수 있다. 없는 것(404)과 불러오지 못한 것을 가른다 */
  async function own(folder, code, version, lists) {
    const response = await fetch(folder+'/'+encodeURIComponent(code)+'.json?v='+version);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('의원 자료 응답 '+response.status);
    const data = await response.json();
    if (data.cd !== code || lists.some(name => !Array.isArray(data[name]))) throw new Error('선택한 의원과 자료가 일치하지 않습니다');
    return data;
  }

  /* 국회공보 정기 공개에 없는 의원의 재산은 관보나 국회공보 수시 공개에서 따로 읽는다 */
  const assetExtra = member => member.ax ? own('asset-extra', member.cd, ASSET_V, ['cats','items']) : Promise.resolve(null);

  function assetLabels(generation) {
    if (assetTypes?.generation === generation) return assetTypes.pending;
    const pending = json('full/core.json?gen='+encodeURIComponent(generation)).then(data => {
      const categories = data.d?.acats;
      const relations = data.d?.arels;
      if (!Array.isArray(categories) || !Array.isArray(relations)) throw new Error('재산 유형 자료 형식 불일치');
      return {categories,relations};
    }).catch(error => {
      if (assetTypes?.pending === pending) assetTypes = undefined;
      throw error;
    });
    assetTypes = {generation,pending};
    return pending;
  }

  async function render(host, key, context) {
    const {member,meta} = context;
    const generation = meta?.gen || String(LOCAL_V);
    const layouts = {speech:renderMemberSpeech,assets:renderMemberAssets,news:renderMemberNews,profile:MemberProfile.render,schedule:MemberSchedule.render};
    if (key==='committee') { host.classList.add('member-record'); return DogamCommittee.member(host,context); }
    const layout = layouts[key];
    if (!layout) throw new Error('지원하지 않는 기록 탭');

    const [slice,labels,profile,schedule,plenary,extra] = await Promise.all([
      memberSlice(member.cd, generation),
      key==='assets' ? assetLabels(generation) : null,
      key==='profile' ? own('profiles',member.cd,PROFILE_V,['o','p','b']) : null,
      key==='schedule' ? own('schedule',member.cd,SCHEDULE_V,['c','m','s','r','a']) : null,
      key==='schedule' ? json('schedule/plenary.json?v='+SCHEDULE_V) : null,
      key==='assets' ? assetExtra(member) : null,
    ]);
    if (!host.isConnected) return;
    host.classList.add('member-record');
    return layout(host,{...context,slice:extra ? {...slice,assetExtra:extra} : slice,assetTypes:labels,profile,schedule,plenary});
  }

  return {render,memberSlice,assetExtra};
})();
