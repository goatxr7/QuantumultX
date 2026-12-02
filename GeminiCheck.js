/* Quantumult X | Gemini 节点检测 v1.1.0
 * [task_local]
 * event-interaction https://raw.githubusercontent.com/goatxr7/QuantumultX/main/GeminiCheck.js, tag=Gemini 解锁查询, img-url=checkmark.seal.system, enabled=true
 * 不需要 MITM、账号、Cookie 或 API Key。
 * 地区 RPC: RegionRestrictionCheck (1-stream), K4WWud.
 * Region list: https://support.google.com/gemini/answer/13575153 (2026-12-02; personal web app)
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
  var supportedRegions="Åland Islands|Albania|Algeria|American Samoa|Andorra|Angola|Anguilla|Antarctica|Antigua and Barbuda|Argentina|Armenia|Aruba|Australia|Austria|Azerbaijan|Bahrain|Bangladesh|Barbados|Belgium|Belize|Benin|Bermuda|Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|British Indian Ocean Territory|British Virgin Islands|Brunei|Bulgaria|Burkina Faso|Burundi|Cabo Verde|Cambodia|Cameroon|Canada|Caribbean Netherlands|Cayman Islands|Central African Republic|Chad|Chile|Christmas Island|Cocos (Keeling) Islands|Colombia|Comoros|Cook Islands|Costa Rica|Côte d'Ivoire|Croatia|Curaçao|Czech Republic|Democratic Republic of the Congo|Denmark|Djibouti|Dominica|Dominican Republic|Ecuador|Egypt|El Salvador|Equatorial Guinea|Eritrea|Estonia|Eswatini|Ethiopia|Falkland Islands (Islas Malvinas)|Faroe Islands|Fiji|Finland|France|French Guiana|French Polynesia|French Southern and Antarctic Lands|Gabon|Georgia|Germany|Ghana|Gibraltar|Greece|Greenland|Grenada|Guadeloupe|Guam|Guatemala|Guernsey|Guinea|Guinea-Bissau|Guyana|Haiti|Heard Island and McDonald Islands|Honduras|Hong Kong|Hungary|Iceland|India|Indonesia|Iraq|Ireland|Isle of Man|Israel|Italy|Jamaica|Japan|Jersey|Jordan|Kazakhstan|Kenya|Kiribati|Kosovo|Kuwait|Kyrgyzstan|Laos|Latvia|Lebanon|Lesotho|Liberia|Libya|Liechtenstein|Lithuania|Luxembourg|Macau|Madagascar|Malawi|Malaysia|Maldives|Mali|Malta|Marshall Islands|Martinique|Mauritania|Mauritius|Mayotte|Mexico|Micronesia|Moldova|Monaco|Mongolia|Montenegro|Montserrat|Morocco|Mozambique|Myanmar|Namibia|Nauru|Nepal|Netherlands|New Caledonia|New Zealand|Nicaragua|Niger|Nigeria|Niue|Norfolk Island|North Macedonia|Northern Mariana Islands|Norway|Oman|Pakistan|Palau|Palestine|Panama|Papua New Guinea|Paraguay|Peru|Philippines|Pitcairn Islands|Poland|Portugal|Puerto Rico|Qatar|Republic of Cyprus|Republic of the Congo|Réunion|Romania|Rwanda|Saint Barthélemy|Saint Helena, Ascension and Tristan da Cunha|Saint Kitts and Nevis|Saint Lucia|Saint Martin|Saint Pierre and Miquelon|Saint Vincent and the Grenadines|Samoa|San Marino|São Tomé and Príncipe|Saudi Arabia|Senegal|Serbia|Seychelles|Sierra Leone|Singapore|Sint Maarten|Slovakia|Slovenia|Solomon Islands|Somalia|South Africa|South Georgia and the South Sandwich Islands|South Korea|South Sudan|Spain|Sri Lanka|Sudan|Suriname|Svalbard and Jan Mayen|Sweden|Switzerland|Taiwan|Tajikistan|Tanzania|Thailand|The Bahamas|The Gambia|Timor-Leste|Togo|Tokelau|Tonga|Trinidad and Tobago|Tunisia|Türkiye|Turkmenistan|Turks and Caicos Islands|Tuvalu|U.S. Virgin Islands|Uganda|Ukraine|United Arab Emirates|United Kingdom|United States|United States Minor Outlying Islands|Uruguay|Uzbekistan|Vanuatu|Vatican City|Venezuela|Vietnam|Wallis and Futuna|Western Sahara|Yemen|Zambia|Zimbabwe";
  function countryStatus(region,list) {
 const norm=s=>s.toLowerCase().trim().replace(/[’‘]/g,"'").replace(/\./g,"").replace(/\s+/g," ").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const aliases={usa:"united states",us:"united states","united states of america":"united states",uk:"united kingdom","great britain":"united kingdom","republic of korea":"south korea","korea, republic of":"south korea","korea":"south korea","viet nam":"vietnam","czechia":"czech republic","turkey":"turkiye","uae":"united arab emirates","russian federation":"russia","prc":"mainland china","china":"mainland china","hong kong sar":"hong kong","hong kong sar china":"hong kong","macao":"macau","macao sar":"macau","macau sar":"macau","taiwan, province of china":"taiwan","taiwan province of china":"taiwan","cyprus":"republic of cyprus","bahamas":"the bahamas","gambia":"the gambia","cape verde":"cabo verde","the maldives":"maldives","ivory coast":"cote d'ivoire","iran, islamic republic of":"iran","syrian arab republic":"syria","democratic people's republic of korea":"north korea","republic of ireland":"ireland"};
 const supported=list.split("|").map(norm);
 const excluded=["mainland china","russia","iran","syria","cuba","north korea","afghanistan","belarus"];
 const raw=norm(region||"");
 if(!raw)return "unknown";
 if(/(?:^|,\s*)(hong kong|macau|macao|taiwan)(?: sar)?(?:,\s*(?:china|prc))?$/.test(raw))return "supported";
 const parts=raw.split(",").map(s=>s.trim());
 for(let i=0;i<parts.length;i++){const tail=parts.slice(i).join(", "), country=aliases[tail]||tail;if(excluded.includes(country))return "excluded";if(supported.includes(country))return "supported";}
 return "unknown";
}
  function verdict(w,web,rpc,region,list) {
 const country=countryStatus(region,list);
 if(w.kind==="blocked")return "未解锁（网页地区限制）";
 if(w.kind==="risk")return "访问受限（403/429 或风控）";
 if(country==="excluded"&&rpc.code===200)return "未解锁（个人版地区不支持）";
 if(web.code===200&&rpc.code===200&&country==="supported")return "已解锁（地区检测通过）";
 if(!web.code||web.code!==200)return "检测失败（网页访问异常）";
 if(rpc.code!==200||!region)return "检测失败（未取得 Google 地区）";
 return "检测失败（地区未匹配官方名单）";
}
  function describe(r) {return r.code ? 'HTTP '+r.code+' / '+r.ms+' ms' : (r.error || '请求失败')+' / '+r.ms+' ms';}
  function finish(message) {$done({title:title,message:message});}
  var rpcBody='f.req='+encodeURIComponent(JSON.stringify([[['K4WWud',JSON.stringify([[0],['en-US']]),null,'generic']]]));
  Promise.all([
    fetch('https://gemini.google.com/app?hl=en-US'),
    fetch('https://gemini.google.com/_/BardChatUi/data/batchexecute','POST',rpcBody)
  ]).then(function (results) {
    var web=results[0], rpc=results[1], region=regionFromRPC(rpc.body), w=inspectWeb(web);
    var result=verdict(w,web,rpc,region,supportedRegions);
    finish(['节点：'+(policy || '当前分流路径（未指定节点）'), '结果：'+result, '','Gemini 网页：'+w.text, describe(web), '', 'Google 识别位置：'+(region || '未取得'), '地区接口：'+describe(rpc), '', '版本：v1.1.0（个人网页版地区检测）'].join('\n'));
  }).catch(function(e){finish('节点：'+(policy || '当前分流路径')+'\n检测异常：'+String(e && e.message || e));});
})();
