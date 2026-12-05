/* 정치인 도감 — 방문 기록 (Mixpanel, 정치인 도감과 같은 프로젝트 · 익명)
   공식 로더 스니펫(mixpanel-js, Apache-2.0)은 도감 dashboard_shell.html에서 그대로 옮겼다. */
(function(){
  try{ if (localStorage.getItem('dogam.noTrack')==='1') return; }catch(e){}
  var MIXPANEL_LIB_URL='https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js';
(function(document, mixpanel) {
    // Only stub out if this is the first time running the snippet.
    if (!mixpanel['__SV']) {
        var script, first_script, gen_fn, functions, i, lib_name = "mixpanel";
        window[lib_name] = mixpanel;

        mixpanel['_i'] = [];

        mixpanel['init'] = function (token, config, name) {
            // support multiple mixpanel instances
            var target = mixpanel;
            if (typeof(name) !== 'undefined') {
                target = mixpanel[name] = [];
            } else {
                name = lib_name;
            }

            // Pass in current people object if it exists
            target['people'] = target['people'] || [];
            target['toString'] = function(no_stub) {
                var str = lib_name;
                if (name !== lib_name) {
                    str += "." + name;
                }
                if (!no_stub) {
                    str += " (stub)";
                }
                return str;
            };
            target['people']['toString'] = function() {
                // 1 instead of true for minifying
                return target.toString(1) + ".people (stub)";
            };

            function _set_and_defer(target, fn) {
                var split = fn.split(".");
                if (split.length == 2) {
                    target = target[split[0]];
                    fn = split[1];
                }
                target[fn] = function() {
                    target.push([fn].concat(Array.prototype.slice.call(arguments, 0)));
                };
            }

            // create shallow clone of the public mixpanel interface
            // Note: only supports 1 additional level atm, e.g. mixpanel.people.set, not mixpanel.people.set.do_something_else.
            functions = "disable time_event track track_pageview track_links track_forms track_with_groups add_group set_group remove_group register register_once alias unregister identify name_tag set_config reset opt_in_tracking opt_out_tracking has_opted_in_tracking has_opted_out_tracking clear_opt_in_out_tracking start_batch_senders start_session_recording stop_session_recording people.set people.set_once people.unset people.increment people.append people.union people.track_charge people.clear_charges people.delete_user people.remove".split(' ');
            for (i = 0; i < functions.length; i++) {
                _set_and_defer(target, functions[i]);
            }

            // special case for get_group(): chain method calls like mixpanel.get_group('foo', 'bar').unset('baz')
            var group_functions = "set set_once union unset remove delete".split(' ');
            target['get_group'] = function() {
                var mock_group = {};

                var call1_args = arguments;
                var call1 = ['get_group'].concat(Array.prototype.slice.call(call1_args, 0));

                function _set_and_defer_chained(fn_name) {
                    mock_group[fn_name] = function() {
                        var call2_args = arguments;
                        var call2 = [fn_name].concat(Array.prototype.slice.call(call2_args, 0));
                        target.push([call1, call2]);
                    };
                }
                for (var i = 0; i < group_functions.length; i++) {
                    _set_and_defer_chained(group_functions[i]);
                }
                return mock_group;
            };

            // register mixpanel instance
            mixpanel['_i'].push([token, config, name]);
        };

        // Snippet version, used to fail on new features w/ old snippet
        mixpanel['__SV'] = 1.2;

        script = document.createElement("script");
        script.type = "text/javascript";
        script.async = true;

        if (typeof MIXPANEL_CUSTOM_LIB_URL !== 'undefined') {
            script.src = MIXPANEL_CUSTOM_LIB_URL;
        } else if (document.location.protocol === 'file:' && MIXPANEL_LIB_URL.match(/^\/\//)) {
            script.src = 'https:' + MIXPANEL_LIB_URL;
        } else {
            script.src = MIXPANEL_LIB_URL;
        }

        first_script = document.getElementsByTagName("script")[0];
        first_script.parentNode.insertBefore(script, first_script);
    }
// Pass in current Mixpanel object if it exists (for ppl like Optimizely)
})(document, window['mixpanel'] || []);
  mixpanel.init('0ae4a4cf9b65206d1af1d563565c66f6',{persistence:'localStorage'});
  var track=window.dgTrack=function(n,p){ try{ mixpanel.track(n,Object.assign({app:'v2'},p||{})); }catch(e){} };
  track('page_viewed',{referrer:document.referrer||'direct'});
  var last='';
  function screenOf(h){ var p=(h||'').replace(/^#\/?/,'').split(/[\/?]/)[0]; try{ p=decodeURIComponent(p); }catch(e){} return p||'home'; }
  /* 내 동네(동 이름·지역 코드)는 이 기기에만 남기고 통계로 보내지 않는다 */
  function scrub(h){ if(!h) return h; var d=h; try{ d=decodeURIComponent(h); }catch(e){} return d.replace(/^#\/my\/[^?]*/, '#/my/*').replace(/^#\/my\?.*$/, '#/my?*').replace(/^#\/(gu|spot|biz|단체장|r|예산|의회)\/[^?]*/, '#/$1/*'); }
  function emit(){ var h=location.hash||'#'; if(h===last) return; last=h; track('screen_viewed',{screen:screenOf(h), path:scrub(h)}); }
  addEventListener('hashchange',emit); setTimeout(emit,0);
  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('a,button,select,summary,.chip');
    if(!t) return;
    /* 퀴즈 답·결과처럼 정치적 선택이 드러나는 곳은 누름 자체를 보내지 않는다 */
    if(t.closest('[data-notrack]') || /^#\/(%EB%A7%A4%EC%B9%AD|매칭)/.test(location.hash)) return;
    var label=t.getAttribute('aria-label')||t.title||(t.textContent||'').replace(/\s+/g,' ').trim().slice(0,60)||t.tagName;
    /* 내 동네 화면에서 누른 글자에는 동네·사람 이름이 들어 있어 보내지 않는다 */
    if(/^#\/my(\/|\?|$)/.test(location.hash)) label=t.tagName.toLowerCase();
    track('ui_clicked',{label:label, tag:t.tagName.toLowerCase(), href:scrub(t.getAttribute('href'))||undefined, path:scrub(location.hash)});
  },{capture:true,passive:true});
})();
