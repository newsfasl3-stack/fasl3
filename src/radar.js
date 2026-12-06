const HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const json = (data,status=200)=>new Response(JSON.stringify(data),{status,headers:HEADERS});
const enc=new TextEncoder();
const b64=s=>btoa(String.fromCharCode(...enc.encode(s))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const uid=()=>crypto.randomUUID();
const stamp=()=>new Date().toISOString();
const clean=(v,n=1000)=>typeof v==="string"?v.trim().slice(0,n):"";
async function auth(req,env){
 const h=req.headers.get("Authorization")||"";
 if(!h.startsWith("Bearer ")||!env.AUTH_SECRET)return null;
 try{
  const p=h.slice(7).split(".");if(p.length!==3)return null;
  const key=await crypto.subtle.importKey("raw",enc.encode(env.AUTH_SECRET),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  if(!await crypto.subtle.verify("HMAC",key,unb64(p[2]),enc.encode(p[0]+"."+p[1])))return null;
  const payload=JSON.parse(new TextDecoder().decode(unb64(p[1])));
  if(!payload.sub||payload.exp<=Math.floor(Date.now()/1000))return null;
  const user=await env.DB.prepare("SELECT id,status FROM users WHERE id=?").bind(payload.sub).first();
  if(!user||user.status!=="active")return null;
  const roles=await env.DB.prepare("SELECT r.code FROM roles r JOIN user_roles u ON u.role_id=r.id WHERE u.user_id=?").bind(user.id).all();
  return {id:user.id,roles:(roles.results||[]).map(x=>x.code)};
 }catch{return null}
}
const canManage=a=>a&&a.roles.some(x=>["admin","media_manager","chief_editor","desk_editor"].includes(x));
const canRead=a=>a&&a.roles.some(x=>["admin","media_manager","chief_editor","desk_editor","reporter","researcher","fact_checker"].includes(x));
const xmlText=s=>String(s||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/\s+/g," ").trim();
function tags(block,names){
 for(const n of names){const re=new RegExp("<"+n+"(?:\\s[^>]*)?>([\\s\\S]*?)<\\/"+n+"\\s*>","i");const m=block.match(re);if(m)return xmlText(m[1]);}
 return "";
}
function entries(xml){
 const blocks=xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1\s*>/gi)||[];
 return blocks.slice(0,40).map(b=>{
  const title=tags(b,["title"]);
  let url=tags(b,["link","guid","id"]);
  if(!url){const m=b.match(/<link\b[^>]*href=["']([^"']+)["']/i);if(m)url=m[1];}
  const summary=tags(b,["description","summary","content:encoded","content"]);
  const date=tags(b,["pubDate","published","updated","dc:date"]);
  return {title,url,summary:summary.slice(0,2000),date};
 }).filter(x=>x.title&&/^https:\/\//i.test(x.url));
}
function safeFeedUrl(value){
 let u;try{u=new URL(value)}catch{return false}
 if(u.protocol!=="https:"||u.username||u.password)return false;
 const h=u.hostname.toLowerCase();
 if(h==="localhost"||h.endsWith(".localhost")||h.endsWith(".local")||/^\d{1,3}(\.\d{1,3}){3}$/.test(h)||h==="[::1]"||h==="::1")return false;
 return true;
}
async function fetchFeed(source){
 const response=await fetch(source.feed_url,{headers:{"accept":"application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9","user-agent":"Fasl3Radar/1.0"},redirect:"manual",signal:AbortSignal.timeout(12000)});
 if(response.status>=300&&response.status<400)throw new Error("نشانی خوراک تغییرمسیر می‌دهد؛ نشانی نهایی HTTPS را ثبت کنید.");
 if(!response.ok)throw new Error("پاسخ منبع: "+response.status);
 const type=response.headers.get("content-type")||"";
 if(!/xml|rss|atom|text\/plain/i.test(type))throw new Error("قالب پاسخ، خوراک XML نیست.");
 const reader=response.body?.getReader();if(!reader)throw new Error("پاسخ منبع خالی است.");
 const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>700000)throw new Error("حجم خوراک بیش از حد مجاز است.");chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
 return entries(new TextDecoder().decode(bytes));
}
export async function runRadar(env){
 const sources=await env.DB.prepare("SELECT id,title,feed_url FROM radar_sources WHERE is_active=1 ORDER BY last_checked_at ASC LIMIT 20").all();
 let checked=0,added=0,errors=0;
 for(const source of sources.results||[]){
  checked++;
  try{
   if(!safeFeedUrl(source.feed_url))throw new Error("فقط نشانی HTTPS عمومی پذیرفته می‌شود.");
   const items=await fetchFeed(source);
   for(const item of items){
    const id=uid();
    const result=await env.DB.prepare("INSERT OR IGNORE INTO radar_items (id,source_id,title,summary,item_url,published_at) VALUES (?,?,?,?,?,?)")
      .bind(id,source.id,item.title,item.summary||null,item.url,item.date&&Number.isFinite(Date.parse(item.date))?new Date(item.date).toISOString():null).run();
    added+=Number(result.meta?.changes||0);
   }
   await env.DB.prepare("UPDATE radar_sources SET last_checked_at=?,last_error=NULL,updated_at=? WHERE id=?").bind(stamp(),stamp(),source.id).run();
  }catch(e){errors++;await env.DB.prepare("UPDATE radar_sources SET last_checked_at=?,last_error=?,updated_at=? WHERE id=?").bind(stamp(),clean(e.message,300),stamp(),source.id).run();}
 }
 return {checked,added,errors};
}
export async function radarFetch(request,env){
 if(!env.DB)return json({error:"پایگاه داده در دسترس نیست."},503);
 const actor=await auth(request,env);if(!actor)return json({error:"برای دسترسی باید وارد شوید."},401);
 if(!canRead(actor))return json({error:"اجازه دسترسی ندارید."},403);
 const url=new URL(request.url),path=url.pathname,method=request.method;
 if(path==="/api/radar/sources"&&method==="GET"){
  const r=await env.DB.prepare("SELECT s.id,s.title,s.feed_url,s.desk_id,d.title desk_title,s.is_active,s.last_checked_at,s.last_error,s.created_at,(SELECT COUNT(*) FROM radar_items i WHERE i.source_id=s.id) item_count FROM radar_sources s LEFT JOIN desks d ON d.id=s.desk_id ORDER BY s.created_at DESC LIMIT 100").all();
  return json({sources:r.results||[]});
 }
 if(path==="/api/radar/items"&&method==="GET"){
  const limit=Math.min(Math.max(Number(url.searchParams.get("limit")||50),1),100),status=clean(url.searchParams.get("status"),20);
  let sql="SELECT i.id,i.title,i.summary,i.item_url,i.published_at,i.status,i.discovered_at,s.title source_title,d.title desk_title FROM radar_items i JOIN radar_sources s ON s.id=i.source_id LEFT JOIN radar_sources rs ON rs.id=s.id LEFT JOIN desks d ON d.id=rs.desk_id";
  const values=[];if(status){sql+=" WHERE i.status=?";values.push(status)}sql+=" ORDER BY i.discovered_at DESC LIMIT ?";values.push(limit);
  const r=await env.DB.prepare(sql).bind(...values).all();return json({items:r.results||[]});
 }
 if(path==="/api/radar/sources"&&method==="POST"){
  if(!canManage(actor))return json({error:"فقط مدیران تحریریه می‌توانند منبع رادار ثبت کنند."},403);
  const b=await request.json(),title=clean(b.title,180),feed=clean(b.feed_url,1500),desk=clean(b.desk_id,80);
  if(!title||!safeFeedUrl(feed))return json({error:"عنوان و نشانی عمومی HTTPS خوراک معتبر الزامی است."},400);
  if(desk&&!await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1").bind(desk).first())return json({error:"میز خبری فعال پیدا نشد."},400);
  const id=uid();await env.DB.prepare("INSERT INTO radar_sources (id,title,feed_url,desk_id,created_by) VALUES (?,?,?,?,?)").bind(id,title,feed,desk||null,actor.id).run();
  return json({ok:true,id},201);
 }
 const sourceMatch=path.match(/^\/api\/radar\/sources\/([^/]+)$/);
 if(sourceMatch&&method==="PATCH"){
  if(!canManage(actor))return json({error:"اجازه تغییر منبع را ندارید."},403);
  const id=decodeURIComponent(sourceMatch[1]),old=await env.DB.prepare("SELECT id,is_active FROM radar_sources WHERE id=?").bind(id).first();if(!old)return json({error:"منبع پیدا نشد."},404);
  const b=await request.json(),active=b.is_active===true||b.is_active===1?1:(b.is_active===false||b.is_active===0?0:-1);if(active<0)return json({error:"وضعیت معتبر نیست."},400);
  await env.DB.prepare("UPDATE radar_sources SET is_active=?,updated_at=? WHERE id=?").bind(active,stamp(),id).run();return json({ok:true});
 }
 if(path==="/api/radar/run"&&method==="POST"){
  if(!canManage(actor))return json({error:"اجازه اجرای رادار را ندارید."},403);
  return json({ok:true,...await runRadar(env)});
 }
 const promote=path.match(/^\/api\/radar\/items\/([^/]+)\/promote$/);
 if(promote&&method==="POST"){
  if(!canManage(actor))return json({error:"فقط دبیران می‌توانند سوژه را وارد تحریریه کنند."},403);
  const id=decodeURIComponent(promote[1]),item=await env.DB.prepare("SELECT i.*,s.desk_id FROM radar_items i JOIN radar_sources s ON s.id=i.source_id WHERE i.id=?").bind(id).first();
  if(!item)return json({error:"مورد رادار پیدا نشد."},404);if(item.status==="promoted"&&item.story_idea_id)return json({ok:true,story_idea_id:item.story_idea_id});
  const storyId=uid();await env.DB.prepare("INSERT INTO story_ideas (id,title,summary,desk_id,priority,source_url,created_by) VALUES (?,?,?,?,?,?,?)").bind(storyId,item.title,item.summary,item.desk_id,3,item.item_url,actor.id).run();
  await env.DB.prepare("UPDATE radar_items SET status='promoted',story_idea_id=? WHERE id=?").bind(storyId,id).run();
  return json({ok:true,story_idea_id:storyId},201);
 }
 const dismiss=path.match(/^\/api\/radar\/items\/([^/]+)\/dismiss$/);
 if(dismiss&&method==="POST"){
  if(!canManage(actor))return json({error:"اجازه رد کردن سوژه را ندارید."},403);
  const id=decodeURIComponent(dismiss[1]);await env.DB.prepare("UPDATE radar_items SET status='dismissed' WHERE id=? AND status!='promoted'").bind(id).run();return json({ok:true});
 }
 return json({error:"مسیر رادار پیدا نشد."},404);
}
