import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const LEGAL_PARA = "حق سلامت و حق درمان بیماران در اصل ۲۹ قانون اساسی به رسمیت شناخته شده و دولت مکلف به تأمین خدمات درمانی است و قانون برنامه هفتم توسعه وزارت بهداشت درمان و آموزش پزشکی را موظف کرده است پوشش بیمه‌ای بیماران را کامل کند و سازمان بیمه سلامت مکلف است هزینه دارو را بپردازد و بیمار می‌تواند برای دریافت پوشش به سازمان بیمه سلامت مراجعه کند و اعتراض خود را ثبت کند و پیگیری کند و اگر درخواست او رد شد به دادگاه مراجعه کند.";
const BODY = Array.from({ length: 6 }, () => LEGAL_PARA).join("\n\n");
function makeEnv(){
  const db=new DatabaseSync(":memory:"); db.exec("PRAGMA foreign_keys=OFF");
  const dir=new URL("../migrations/",import.meta.url);
  for(const f of readdirSync(dir).sort()){try{db.exec(readFileSync(new URL(f,dir),"utf8"))}catch{}}
  db.exec("PRAGMA foreign_keys=OFF");
  const DB={prepare(sql){return{_v:[],bind(...v){this._v=v;return this},async all(){return{results:db.prepare(sql).all(...this._v)}},async first(){return db.prepare(sql).get(...this._v)||null},async run(){const i=db.prepare(sql).run(...this._v);return{meta:{changes:Number(i.changes)}}}}},async batch(ss){const o=[];for(const s of ss)o.push(await s.run());return o}};
  return{db,env:{DB,AUTH_SECRET:"test-auth-secret-at-least-32-chars-long"}};
}
async function tokenFor(env,sub){
  const enc=new TextEncoder(),b64=b=>btoa(String.fromCharCode(...b)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
  const head=b64(enc.encode(JSON.stringify({alg:"HS256",typ:"JWT"}))),body=b64(enc.encode(JSON.stringify({sub,iat:1,exp:Math.floor(Date.now()/1000)+3600})));
  const key=await crypto.subtle.importKey("raw",enc.encode(env.AUTH_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,enc.encode(head+"."+body));
  return head+"."+body+"."+b64(new Uint8Array(sig));
}
test("panel has optional author name and title fields",()=>{
  assert.ok(panel.includes('field("نام نویسنده (اختیاری)",authorName)'));
  assert.ok(panel.includes('field("سمت نویسنده (اختیاری)",authorTitle)'));
  assert.ok(panel.includes('field("سمت نویسنده (اختیاری)",mAuthorTitle)'));
});
test("manual news and essay store optional author and title; empty shows nothing",async()=>{
  const{db,env}=makeEnv();
  try{
    db.exec(`INSERT INTO users (id,display_name,email,password_hash,status) VALUES ('admin-1','مدیر سایت','admin@example.com','x','active');
             INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');`);
    const token=await tokenFor(env,"admin-1");
    const call=(path,method,body)=>worker.fetch(new Request("https://faslesevom.ir"+path,{method,headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:body?JSON.stringify(body):undefined}),env,{waitUntil(){}});
    const created=await call("/api/articles","POST",{title:"خبر دستی با نویسنده",lead:"لید خبر",body:BODY,desk_id:"desk-rights",slug:"manual-author-test",author_name:"مهدی امینی",author_title:"وکیل دادگستری، عضو کانون وکلای فارس"});
    assert.equal(created.status,201,await created.clone().text());
    const art=(await created.json()).article;
    assert.equal(art.author_name,"مهدی امینی");
    const row=db.prepare("SELECT author_name,author_title FROM articles WHERE id=?").get(art.id);
    assert.equal(row.author_title,"وکیل دادگستری، عضو کانون وکلای فارس");
    // ویرایش: پاک‌کردن فیلدها یعنی نمایش ندادن
    const patched=await call("/api/articles/"+art.id,"PATCH",{author_name:"",author_title:""});
    assert.equal(patched.status,200,await patched.clone().text());
    assert.equal(db.prepare("SELECT author_name FROM articles WHERE id=?").get(art.id).author_name,null);
    const essayRes=await call("/api/essays","POST",{title:"مقاله با سمت نویسنده",lead:"لید",body:BODY,author_name:"مهدی امینی",author_title:"وکیل دادگستری",desk_id:"desk-rights",slug:"essay-author-test"});
    assert.equal(essayRes.status,201,await essayRes.clone().text());
    const essay=(await essayRes.json()).essay;
    assert.equal(essay.author_title,"وکیل دادگستری");
    db.exec("UPDATE articles SET image_url='https://faslesevom.ir/media/essay.jpg' WHERE id='"+essay.id+"'");await call("/api/essays/"+essay.id+"/publish","POST",{});
    const page=await worker.fetch(new Request("https://faslesevom.ir/articles/essay-author-test"),env,{waitUntil(){}});
    const html=await page.text();
    assert.match(html,/نویسنده: مهدی امینی، وکیل دادگستری/);
  }finally{db.close()}
});
test("article body and lead are justified, headings right-aligned",()=>{
  const home=readFileSync(new URL("../src/home.js",import.meta.url),"utf8");
  assert.match(home,/\.articlebody\{[^}]*text-align:justify/);
  assert.match(home,/\.article \.lead\{[^}]*text-align:justify/);
  assert.match(home,/\.article h1\{[^}]*text-align:right/);
});
