// Tells us when something on a page breaks. window.pipdleReport(feature, error) sends one report per
// feature and visit, from the live site only. It sends what broke, the address of the page without anything
// after a "?", and the browser's name. On a shared-challenge page the code is left out. Nothing else about the visitor.
// The address below is Sentry's inbox for browser errors: public by design (it can only receive
// reports), and the same one the game uses.
'use strict';

(function () {
  var TO = 'https://o4511536553066496.ingest.us.sentry.io/api/4511536602808320/envelope/?sentry_version=7&sentry_key=1a5b9d2e0ccc95b931a70d9aed74dd1b';
  var LIVE = 'www.pipdle.com', sent = {};
  window.pipdleReport = function (feature, err) {
    if (sent[feature]) return; sent[feature] = true;
    var what = String((err && err.message) || err).slice(0, 300);
    if (location.hostname !== LIVE) { console.error(feature + ' failed (not reported from here):', what); return; }
    var id = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    var event = { event_id: id, timestamp: Date.now() / 1000, platform: 'javascript', level: 'error', environment: 'website',
      tags: { feature: feature }, fingerprint: [feature], request: { url: 'https://' + LIVE + String(location.pathname).replace(/^(\/play\/).+/, '$1'), headers: { 'User-Agent': navigator.userAgent } },
      exception: { values: [{ type: 'WebsiteFeatureFailed', value: feature + ': ' + what }] } };
    fetch(TO, { method: 'POST', keepalive: true, body: [{ event_id: id }, { type: 'event' }, event].map(JSON.stringify).join('\n') }).catch(function () {});
  };
})();
