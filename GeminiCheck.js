/* Quantumult X | Gemini 节点检测 v1.0.0
 * [task_local]
 * event-interaction https://raw.githubusercontent.com/goatxr7/QuantumultX/main/GeminiCheck.js, tag=Gemini 解锁查询, img-url=checkmark.seal.system, enabled=true
 * 不需要 MITM、账号、Cookie 或 API Key。
 * 地区 RPC: RegionRestrictionCheck (1-stream), K4WWud.
 * QX UI: crossutility/Quantumult-X/sample-fetch-opts-policy.js.
 */
(function () {
  'use strict';
  var title = 'Gemini 解锁查询';
  var policy = typeof $environment !== 'undefined' && typeof $environment.params === 'string' ? $environment.params.trim() : '';
  var ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  function fetch(url, method, body) {
    var start = Date.now();
    var req = {url: url, method: method || 'GET', headers: {'User-Agent': ua, 'Accept-Language': 'en-US,en;q=0.9', 'Cache-Control': 'no-cache'}};
    if (policy) req.opts = {policy: policy};
    if (body !== undefined) {
      req.body = body;
      req.headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
      req.headers.Origin = 'https://gemini.google.com';
      req.headers.Referer = 'https://gemini.google.com/';
    }
    return Promise.resolve().then(function () {return $task.fetch(req);}).then(function (r) {
      return {code: Number(r.statusCode), body: String(r.body || ''), ms: Date.now()-start};
    }, function (e) {
      return {code: 0, body: '', ms: Date.now()-start, error: String(e && (e.error || e.message) || e).slice(0, 180)};
    });
  }
  function regionFromRPC(body) {
    function scan(x) {
      if (!Array.isArray(x)) return '';
      if (typeof x[0] === 'string' && typeof x[1] === 'string' && /^S/i.test(x[1]) && x[0].length > 0 && x[0].length < 200) return x[0];
      for (var i=0; i<x.length; i++) {var y=scan(x[i]); if(y) return y;}
      return '';
    }
    function find(x) {
      if (!Array.isArray(x)) return '';
      if (x[0] === 'wrb.fr' && x[1] === 'K4WWud' && typeof x[2] === 'string') {
        try {return scan(JSON.parse(x[2]));} catch(e) {return '';}
      }
      for (var i=0;i<x.length;i++) {var y=find(x[i]); if(y) return y;}
      return '';
    }
    var lines = body.split(/\r?\n/);
    for (var i=0;i<lines.length;i++) {
      var line=lines[i].trim();
      if (line.charAt(0) !== '[' || line.indexOf('K4WWud') < 0) continue;
      try {var r=find(JSON.parse(line)); if(r) return r;} catch(e) {}
    }
    return '';
  }
  function readable(html) {
    return html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,' ')
      .replace(/<[^>]*>/g,' ').replace(/&#39;|&#x27;|&apos;/gi,"'")
      .replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim();
  }
  function inspectWeb(r) {
    var text=readable(r.body);
    if (!r.code) return {kind:'error', text:'网络请求失败'};
    if (/gemini\s+(?:is\s+not|isn['’]t)(?:\s+currently)?\s+(?:available|supported)\s+in\s+(?:your|this)\s+(?:country|region)|(?:this service|this app)\s+is\s+not\s+available\s+in\s+your\s+(?:country|region)/i.test(text)) return {kind:'blocked',text:'明确地区限制'};
    if (r.code === 429 || /our systems have detected unusual traffic|unusual traffic from your computer network|verify you are human/i.test(text)) return {kind:'risk',text:'限流或人机验证'};
    if (r.code === 403) return {kind:'risk',text:'访问被拒绝，原因未确定'};
    if (r.code !== 200) return {kind:'unknown',text:'非正常网页响应'};
    if (/\b(?:ask gemini|ask me anything|enter a prompt|how can i help you today)\b/i.test(text)) return {kind:'app',text:'检测到对话界面文本'};
    if (/\b(?:sign in|log in)\b/i.test(text)) return {kind:'unknown',text:'网页可达，包含登录提示'};
    return {kind:'unknown',text:'网页可达，未确认对话界面'};
  }
  function describe(r) {return r.code ? 'HTTP '+r.code+' / '+r.ms+' ms' : (r.error || '请求失败')+' / '+r.ms+' ms';}
  function finish(message) {$done({title:title,message:message});}
  var rpcBody='f.req='+encodeURIComponent(JSON.stringify([[['K4WWud',JSON.stringify([[0],['en-US']]),null,'generic']]]));
  Promise.all([
    fetch('https://gemini.google.com/app?hl=en-US'),
    fetch('https://gemini.google.com/_/BardChatUi/data/batchexecute','POST',rpcBody)
  ]).then(function (results) {
    var web=results[0], rpc=results[1], region=regionFromRPC(rpc.body), w=inspectWeb(web);
    var verdict='无法确认解锁';
    if (w.kind==='blocked') verdict='未解锁（网页明确地区限制）';
    else if (w.kind==='risk') verdict='受限或风控，无法确认解锁';
    else if (w.kind==='app') verdict='初步通过（检测到对话界面）';
    else if (w.kind==='error' && !rpc.code) verdict='检测失败（网络异常）';
    else if (region) verdict='已识别地区，解锁仍待确认';
    finish(['节点：'+(policy || '当前分流路径（未指定节点）'), '结果：'+verdict, '','Gemini 网页：'+w.text, describe(web), '', 'Google 识别位置：'+(region || '未取得'), '地区接口：'+describe(rpc), '', '说明：匿名网络检测，不验证登录账号或实际生成能力。'].join('\n'));
  }).catch(function(e){finish('节点：'+(policy || '当前分流路径')+'\n检测异常：'+String(e && e.message || e));});
})();
