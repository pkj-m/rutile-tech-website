// PostHog for every page of rutiletech.com (the React home page and the static /brogen/ pages).
// Include it in <head>: <script src="/analytics.js"></script>
// Page views, page leaves and clicks are captured automatically. Named events: give any link or button
// data-ph="event_name", plus data-ph-<prop>="value" for properties, e.g.
//   <a data-ph="brogen_cta_clicked" data-ph-cta="install_play" href="...">
// The project token is a public client key (it can only send events), so it is safe in page source.
(function () {
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  posthog.init("phc_mEk2Uhz67USYDXasq8Gq3KnYHbbG5qp22LnGNLtnyUXA", {
    api_host: "https://us.i.posthog.com",
    defaults: "2025-05-24",            // page views on load and on SPA navigation, page leaves, autocapture
    person_profiles: "identified_only", // anonymous visitors: no person profiles (cheaper, no PII)
    disable_session_recording: true,    // no screen replays: the privacy policy promises pages and clicks only
    loaded: function (ph) { if (local) ph.opt_out_capturing(); } // never count local development
  });

  // Which part of the site an event came from, on every event.
  var section = location.pathname.indexOf("/brogen") === 0 ? "brogen" : "rutile";
  posthog.register({ site_section: section });

  // data-ph click tracking. sendBeacon so the event survives the navigation the click starts.
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-ph]");
    if (!el) return;
    var props = { href: el.getAttribute("href") || undefined, label: (el.textContent || "").trim().slice(0, 80) };
    for (var k in el.dataset) {
      if (k.indexOf("ph") === 0 && k.length > 2) props[k.charAt(2).toLowerCase() + k.slice(3)] = el.dataset[k];
    }
    posthog.capture(el.dataset.ph, props, { transport: "sendBeacon" });
  }, true);
})();
