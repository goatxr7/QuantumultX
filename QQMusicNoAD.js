/*
 * QQMusicNoAD v1.3.0 | Quantumult X
 * Maintainer: goatxr7
 * Independent conservative implementation, informed by:
 * https://github.com/ddddsj1321918923/QuantumultX-QQMusic-AdBlock
 * Domain filter separately based on Kelee's QQ Music rules.
 * No VIP changes, no external requests, no logging of user data.
 */
(function () {
  "use strict";
  var output = {};
  var diagnostic = "pass";
  try {
    if (typeof $response === "undefined" || typeof $response.body !== "string") {
      $done({});
      return;
    }
    var res = JSON.parse($response.body);
    var req = typeof $request === "undefined" ? {} : $request;
    var url = String(req.url || "");
    if (!/^https:\/\/u\.y\.qq\.com\/cgi-bin\/musicu\.fcg(?:\?|$)/.test(url)) {
      $done({});
      return;
    }
    function obj(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
    function parse(v) {
      try { var p = typeof v === "string" ? JSON.parse(v) : v; return obj(p) ? p : null; }
      catch (_) { return null; }
    }
    var request = parse(req.body);
    if (!request) {
      try {
        var m = url.match(/[?&]data=([^&]+)/);
        if (m) request = parse(decodeURIComponent(m[1].replace(/\+/g, "%20")));
      } catch (_) {}
    }

    var changed = false;
    var adHosts = /^(?:ad|adstats|adcdn|adcdn6|adexpo|adclick)\.tencentmusic\.com$|^(?:tmead|tmeadbak|tmeadquic|tmeadcomm)\.y\.qq\.com$/i;
    function adUrl(v) {
      if (typeof v !== "string") return false;
      var m = v.match(/^(?:https?:)?\/\/([^\/?#:]+)(?::\d+)?(?:[\/?#]|$)/i);
      return !!m && (adHosts.test(m[1]) ||
        /^(?:pgdt\.gtimg\.cn|(?:[^.]+\.)*(?:gdtimg\.com|ugdtimg\.com|gdt\.qq\.com)|rdelivery\.qq\.com)$/i.test(m[1]) ||
        /^https?:\/\/y\.gtimg\.cn\/music\/common\/{1,2}upload\/(?:t_splash_info\/|(?:kg_ad|targeted_ads)(?:[\/_.-]|[0-9]|$))/i.test(v));
    }
    function adId(v) {
      return (typeof v === "number" && Number.isFinite(v) && v > 0) ||
        (typeof v === "string" && !/^(?:0+|false|null|undefined)?$/i.test(v.trim()));
    }
    function adFlag(v) { return v === true || v === 1 || v === "1" || v === "true"; }
    function isAd(card) {
      if (!obj(card)) return false;
      if (["adid","ad_id","adId"].some(function (k) { return adId(card[k]); })) return true;
      if (["is_ad","isAd","is_advertisement"].some(function (k) { return adFlag(card[k]); })) return true;
      var fields = ["clickurl","click_url","exposeurl","expose_url","url","jump_url","jumpUrl","image_url","imageUrl","pic_url","picUrl"];
      return [card, card.miscellany].some(function (node) {
        return obj(node) && fields.some(function (k) { return adUrl(node[k]); });
      });
    }
    // Limit changes to UI-shaped containers, not arbitrary response fields.
    function cleanUI(node, depth) {
      if (!obj(node) || depth > 8) return;
      ["ad_config","ad_list","ad_info","splash_ad","splash_ad_list","popup_ad","popup_ads"].forEach(function (key) {
        if (Array.isArray(node[key]) && node[key].length) {
          node[key] = []; changed = true;
        } else if (obj(node[key]) && Object.keys(node[key]).length) {
          node[key] = {}; changed = true;
        }
      });
      if (Array.isArray(node.v_card)) {
        var kept = node.v_card.filter(function (card) { return !isAd(card); });
        if (kept.length !== node.v_card.length) { node.v_card = kept; changed = true; }
      }
      if (Array.isArray(node.v_niche)) {
        var niches = node.v_niche.filter(function (n) { return !isAd(n); });
        if (niches.length !== node.v_niche.length) { node.v_niche = niches; changed = true; }
        node.v_niche.forEach(function (n) { cleanUI(n, depth + 1); });
      }
      if (obj(node.shelf)) cleanUI(node.shelf, depth + 1);
    }
    if (obj(res)) Object.keys(res).forEach(function (key) {
      if (!/^req(?:_\d+)?$/.test(key)) return;
      var item = res[key];
      if (!obj(item) || !obj(item.data) || (item.code !== undefined && item.code !== 0)) return;
      var meta = request && obj(request[key]) ? request[key] : null;
      var module = meta ? String(meta.module || "") : "";
      var method = meta ? String(meta.method || "") : "";
      // Do not change playback, authentication, purchases or download responses.
      if (/(?:vkey|playurl|playback|download|login|auth|pay|order|purchase|vip)/i.test(module+"."+method)) return;
      // Only clear a positively identified ad-specific module AND method.
      if (/(?:^|[._])(?:ad|ads|advert|advertisement|splashad|adpush|pushad)(?:[._]|$)/i.test(module) &&
          /^(?:getad|getads|getadinfo|getadconfig|getsplashad|splashad|getlaunchad|getadpush)$/i.test(method) &&
          item.code === 0) {
        if (Object.keys(item.data).length) { item.data = {}; changed = true; }
        return;
      }
      // GetFocus: preserve ordinary carousel content. Filter only marked cards.
      if (/^GetFocus$/i.test(method) || Array.isArray(item.data.v_card) || Array.isArray(item.data.v_niche)) cleanUI(item.data, 0);
      // Fallback when QX cannot expose POST body: only UI shelf-shaped data.
      if (obj(item.data.shelf) && (Array.isArray(item.data.shelf.v_card) || Array.isArray(item.data.shelf.v_niche))) {
        cleanUI(item.data.shelf, 0);
      }
    });
    if (changed) output = {body: JSON.stringify(res)};
    diagnostic = changed ? "modified" : "no matching ad fields";
  } catch (_) {
    output = {};
    diagnostic = "parse/processing failed; passed through";
  }
  // Local QX log only. Never log URLs, headers, request bodies or account data.
  try { console.log("[QQMusicNoAD v1.3.0] " + diagnostic); } catch (_) {}
  $done(output);
})();
