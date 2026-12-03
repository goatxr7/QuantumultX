/* GeminiCheck.js | v1.3.1 | Quantumult X
 * Anonymous generation probe (not authenticated eligibility).
 * Based on protocol details from https://github.com/muyni233/gemini-2api-server
 * Upstream license reproduced below.
 * QX: https://github.com/crossutility/Quantumult-X/blob/master/sample-fetch-opts-policy.js
 */
/*
MIT License

Copyright (c) 2025 从何开始123

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
async function checkGemini(env, task, done, log) {
  const VERSION="v1.3.1", title="Gemini 解锁检测（游客）", root="https://gemini.google.com";
  const policy=typeof env.params==="string"?env.params.trim():"";
  let finished=false;
  function finish(result,reason) {
    if(finished)return;
    finished=true;
    log("[GeminiCheck "+VERSION+"] "+policy+" | "+result+" | "+reason);
    done({title:title,message:result+(result==="检测失败"?"\n原因："+reason:"")+"\n节点："+(policy||"未指定")+"\n版本："+VERSION});
  }
  if(!policy){finish("检测失败","请从节点交互菜单执行");return;}
  const ua="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
  async function request(url,body) {
    const headers={"User-Agent":ua,"Accept-Language":"en-US,en;q=0.9","Cache-Control":"no-cache"};
    const options={url:url,method:body===undefined?"GET":"POST",headers:headers,opts:{policy:policy,redirection:false,"auto-cookie":false}};
    if(body!==undefined){
      options.body=body;
      headers["Content-Type"]="application/x-www-form-urlencoded";
      headers.Origin=root;
      headers.Referer=root+"/app";
      headers["X-Same-Domain"]="1";
    }
    const r=await task.fetch(options);
    const hs=r.headers||{};
    let location="";
    Object.keys(hs).forEach(k=>{if(k.toLowerCase()==="location")location=String(hs[k]);});
    const result={status:Number(r.statusCode),body:String(r.body||""),location:location};
    log("[GeminiCheck "+VERSION+"] "+options.method+" "+url.split("?")[0]+" HTTP "+result.status);
    return result;
  }
  function regionDenied(r) {
    if(/[?&]p=no_access(?:[&#]|$)/i.test(r.location))return true;
    if(r.status===451)return true;
    const visible=r.body.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi," ").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi," ").replace(/<[^>]*>/g," ").replace(/&#39;|&#x27;|&apos;/gi,"'").replace(/\s+/g," ");
    return /(?:gemini|this (?:service|app)) (?:is (?:not|currently not)|isn['’]t)(?: currently)? (?:available|supported) in (?:your|this) (?:country|region|location)/i.test(visible);
  }
  function risk(r) {return r.status===429||/\/sorry(?:\/|\?|$)/i.test(r.location)||/our systems have detected unusual traffic|unusual traffic from your computer network/i.test(r.body);}
  async function loadPage() {
    let url=root+"/app";
    for(let i=0;i<4;i++){
      const r=await request(url);
      if(regionDenied(r)||risk(r)||r.status<300||r.status>=400)return r;
      if(/^\/(?!\/)/.test(r.location))url=root+r.location;
      else if(/^https:\/\/gemini\.google\.com(?:\/|$)/i.test(r.location))url=r.location;
      else return r;
    }
    throw Error("redirect limit");
  }
  function makeUUID(){return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const n=Math.floor(Math.random()*16);return(c==="x"?n:(n&3)|8).toString(16);});}
  // Field positions follow the upstream anonymous Web RPC implementation.
  function buildBody(prompt) {
    const args=new Array(102).fill(null);
    const fields={0:[prompt,0,null,null,null,null,0],1:["en"],2:["","","",null,null,null,null,null,null,""],6:[0],7:1,10:1,11:0,17:[[4]],18:0,27:1,30:[4],41:[2],53:0,59:makeUUID(),61:[],68:1,79:1};
    Object.keys(fields).forEach(k=>{args[Number(k)]=fields[k];});
    return "f.req="+encodeURIComponent(JSON.stringify([null,JSON.stringify(args)]));
  }
  // QX supplies buffered response text, not a ReadableStream.
  function parseReply(raw) {
    const data=raw.replace(/^\uFEFF/,"").replace(/^\)\]\}'/,"");
    let text="",completion=null,selectedId,errors=[],frames=0,malformed=false;
    for(const line of data.split(/\r?\n/)){
      const part=line.trim();
      if(!part||/^\d+$/.test(part))continue;
      let rows;
      try{rows=JSON.parse(part);}catch(e){malformed=true;continue;}
      if(!Array.isArray(rows)){malformed=true;continue;}
      frames++;
      for(const row of rows){
        if(!Array.isArray(row))continue;
        const meta=row[5],error=meta&&meta[2]&&meta[2][0]&&meta[2][0][1]&&meta[2][0][1][0];
        if(Number.isInteger(error)&&error>0){errors.push(error);continue;}
        if(row[0]!=="wrb.fr"||row[2]==null||row[2]==="")continue;
        let inner;try{inner=JSON.parse(row[2]);}catch(e){malformed=true;continue;}
        if(!inner||!Array.isArray(inner[4]))continue;
        const candidate=inner[4].find(c=>Array.isArray(c)&&Array.isArray(c[1])&&typeof c[1][0]==="string"&&(c[0]==null||typeof c[0]==="string")&&(selectedId===undefined||selectedId===(c[0]==null?null:c[0])));
        if(!candidate)continue;
        if(selectedId===undefined)selectedId=candidate[0]==null?null:candidate[0];
        text=candidate[1][0];
        if(candidate[8]&&[1,2].indexOf(candidate[8][0])!==-1)completion=candidate[8][0];
      }
    }
    return {text:text,completion:completion,errors:errors,frames:frames,malformed:malformed};
  }
  try{
    const nonce="QX"+Math.random().toString(36).slice(2,10).toUpperCase();
    const page=await loadPage();
    if(regionDenied(page)){finish("未解锁","网页明确地区限制");return;}
    if(risk(page)){finish("未解锁","当前匿名访问被限流或风控，非确定地区封锁");return;}
    if(page.status!==200){finish("检测失败","首页 HTTP "+page.status);return;}
    const label=page.body.match(/boq_assistant-bard-web-server_\d+\.\d+_p\d+/);
    if(!label){finish("检测失败","未取得 Web build label");return;}
    const body=buildBody("Reply with exactly this token and nothing else: "+nonce);
    const response=await request(root+"/_/BardChatUi/data/assistant.lamda.BardFrontendService/StreamGenerate?bl="+encodeURIComponent(label[0])+"&hl=en&_reqid="+(Date.now()%1000000)+"&rt=c",body);
    if(regionDenied(response)){finish("未解锁","生成接口明确地区限制");return;}
    if(risk(response)){finish("未解锁","当前匿名生成被限流或风控");return;}
    if(response.status!==200){finish("检测失败","生成接口 HTTP "+response.status);return;}
    const parsed=parseReply(response.body);
    log("[GeminiCheck "+VERSION+"] RPC frames="+parsed.frames+" errors="+parsed.errors.join(",")+" completion="+parsed.completion+" malformed="+parsed.malformed);
    if(parsed.errors.indexOf(1060)>=0){finish("未解锁","RPC 1060: 当前网络被临时限制");return;}
    if(parsed.errors.indexOf(1037)>=0){finish("未解锁","RPC 1037: 当前匿名使用额度受限");return;}
    if(parsed.errors.length){finish("检测失败","RPC "+parsed.errors.join(", ")+"（"+(parsed.errors.indexOf(1052)>=0?"协议或模型不兼容":parsed.errors.indexOf(1013)>=0?"服务端临时异常":"服务端拒绝，原因待查")+"）");return;}
    if(parsed.malformed){finish("检测失败","RPC 响应格式解析异常");return;}
    if(parsed.completion===1){finish("检测失败","生成响应未完整结束");return;}
    if(parsed.text.indexOf(nonce)>=0){finish("已解锁","Gemini 真实匿名生成返回随机校验码");return;}
    finish("检测失败","未收到匹配的真实生成回复");
  }catch(e){finish("检测失败",String(e&&(e.error||e.message)||e).slice(0,180));}
}
checkGemini(typeof $environment==='undefined'?{}:$environment,$task,$done,function(s){console.log(s);});
