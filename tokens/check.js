// Quick pattern check for Shopify expiring offline access token readiness. Runs in the browser; nothing is sent anywhere.
(function () {
  'use strict';
  var d = document.getElementById('days');
  var days = Math.max(0, Math.ceil((Date.UTC(2027, 0, 1) - Date.now()) / 86400000));
  if (d) d.textContent = String(days);
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  document.getElementById('run').addEventListener('click', function () {
    var code = document.getElementById('src').value;
    var out = document.getElementById('out');
    out.textContent = '';
    if (window.goatcounter && window.goatcounter.count) { window.goatcounter.count({ path: 'tokens-check', title: 'Token readiness check', event: true }); }
    if (!code.trim()) { out.appendChild(el('p', 'warn', 'Paste some code first.')); return; }
    var f = [];
    var usesLib = /@shopify\/shopify-app-(remix|react-router|express|api)|shopifyApp\s*\(/.test(code);
    var hasFlag = /expiringOfflineAccessTokens\s*:\s*true/.test(code);
    var rawOauth = /\/admin\/oauth\/access_token/.test(code);
    var expiringParam = /expiring\s*=\s*1|expiring\s*:\s*(1|true|['"]1['"])|['"]expiring['"]\s*,\s*['"]?1/.test(code);
    var exchange = /urn:shopify:params:oauth:token-type|subject_token|token-exchange|token_exchange/.test(code);
    var refresh = /refresh_token|refreshToken/.test(code);
    var otherStack = /ShopifyAPI::|shopify_app|osiset|laravel-shopify|ShopifyApp\b|shopify-api-python|ShopifySharp/.test(code);
    if (/shopifyApp\s*\(/.test(code)) {
      if (hasFlag) f.push(['ok', 'Found expiringOfflineAccessTokens: true in your shopifyApp() config. Redeploy with shopify app deploy if you have not, then check the logs for remaining non-expiring requests.']);
      else f.push(['bad', 'shopifyApp() is configured without the expiringOfflineAccessTokens flag. Per Shopify\'s guide, add future: { expiringOfflineAccessTokens: true } and run shopify app deploy. Check that your session storage can keep the new refresh token and expiry.']);
    }
    if (rawOauth) {
      if (expiringParam) f.push(['ok', 'Your /admin/oauth/access_token request includes the expiring parameter.']);
      else f.push(['bad', 'You call /admin/oauth/access_token without expiring=1. Add expiring=1 so each store moves to an expiring token the next time you request one.']);
    }
    if (exchange) {
      if (expiringParam) f.push(['ok', 'Token exchange with expiring set found.']);
      else f.push(['warn', 'Token exchange found, but no expiring=1. Without it you get a non-expiring token back.']);
    }
    if (rawOauth || exchange) {
      if (refresh) f.push(['ok', 'You reference a refresh token. Make sure you refresh before expires_in passes and store the new refresh token each time.']);
      else f.push(['warn', 'No refresh-token handling found in what you pasted. Expiring tokens need a refresh step and storage for the refresh token and both expiry times.']);
    } else if (usesLib) {
      f.push(['warn', 'Also check that your session storage keeps the refresh token and expiry times, and test a refresh after expires_in passes. Shopify\'s guide has the details.']);
    }
    if (otherStack && !usesLib && !rawOauth && !exchange) f.push(['warn', 'This looks like a Ruby, PHP, Python or .NET library. Check how it requests the offline token and add expiring=1 to that request, or upgrade to a version that supports it. Shopify\'s guide has the details.']);
    if (!f.length) f.push(['warn', 'No Shopify token code recognized. Paste the file where you request the access token (shopify.server.ts, an auth module, or your OAuth callback).']);
    var bad = f.some(function (x) { return x[0] === 'bad'; });
    var none = f.length === 1 && /No Shopify token code recognized/.test(f[0][1]);
    var head = none ? 'Nothing recognized yet.' : (bad ? 'Not ready: fix the red items before January 1.' : (f.some(function (x) { return x[0] === 'warn'; }) ? 'Mostly there: check the yellow items.' : 'Looks ready from what you pasted.'));
    out.appendChild(el('p', none ? 'warn' : (bad ? 'bad' : 'ok'), head));
    var ul = el('ul');
    f.forEach(function (x) { var li = el('li', x[0] === 'bad' ? 'bad' : (x[0] === 'warn' ? 'warn' : 'ok'), (x[0] === 'bad' ? 'Fix: ' : x[0] === 'warn' ? 'Check: ' : 'OK: ') + x[1]); ul.appendChild(li); });
    out.appendChild(ul);
    out.appendChild(el('p', 'small', 'This only sees the code you pasted. Confirm in the Dev Dashboard logs that no requests still use "Offline, non-expiring" tokens.'));
  });
})();
