const uid=()=>crypto.randomUUID();
const stamp=()=>new Date().toISOString();
const clean=(value,max=220)=>String(value||"").replace(/<[^>]*>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#39;/gi,"'").replace(/\s+/g," ").trim().slice(0,max);

export async function sendPublishedArticleToTelegram(env,article){
 if(!article?.id||!env.DB)return {enabled:false,sent:0,errors:0,reason:"پرونده معتبر برای ارسال تلگرامی در دسترس نیست."};
 const publication=await env.DB.prepare("SELECT status,published_at FROM articles WHERE id=?").bind(article.id).first();
 if(publication?.status!=="published"||!publication?.published_at)return {enabled:true,sent:0,errors:0,skipped:1,reason:"ارسال تلگرامی فقط برای خبری مجاز است که از مسیر نهایی کاربر منتشر شده باشد."};
 if(!env.TELEGRAM_BOT_TOKEN)return {enabled:false,sent:0,errors:0,reason:"توکن ربات تنظیم نشده است."};
 if(!article?.desk_id||!article?.slug)return {enabled:true,sent:0,errors:0,reason:"مطلب به دپارتمان یا نشانی معتبر متصل نیست."};
 if(!article.image_url||!article.desk_title){
  const stored=await env.DB.prepare("SELECT a.image_url,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.id=?").bind(article.id).first();
  article={...article,image_url:article.image_url||stored?.image_url||null,desk_title:article.desk_title||stored?.desk_title||null};
 }
 const channels=await env.DB.prepare("SELECT id,chat_id FROM desk_telegram_channels WHERE desk_id=? AND is_active=1").bind(article.desk_id).all();
 let sent=0,errors=0,skipped=0;
 const link="https://faslesevom.ir/news/"+encodeURIComponent(article.slug);
 const title=clean(article.title,220),lead=clean(article.lead,1000),desk=clean(article.desk_title||"بخش خبری",100);
 const message=("خبر منتشرشده | فصل سوم\n"+title+"\n\n"+lead+"\n\n"+desk+"\n"+link).slice(0,4000);
 const caption=("خبر منتشرشده | فصل سوم\n"+title+"\n\n"+lead+"\n\n"+desk+"\n"+link).slice(0,1000);
 for(const channel of channels.results||[]){
  const prior=await env.DB.prepare("SELECT id,status,updated_at FROM article_telegram_deliveries WHERE article_id=? AND channel_id=?").bind(article.id,channel.id).first();
  if(prior?.status==="sent"){skipped++;continue}
  const cutoff=new Date(Date.now()-10*60*1000).toISOString();
  if(prior?.status==="sending"&&prior.updated_at&&prior.updated_at>cutoff){skipped++;continue}
  const deliveryId=prior?.id||uid(),now=stamp();
  await env.DB.prepare("INSERT OR IGNORE INTO article_telegram_deliveries (id,article_id,channel_id,chat_id,status) VALUES (?,?,?,?,'pending')").bind(deliveryId,article.id,channel.id,channel.chat_id).run();
  const claim=await env.DB.prepare("UPDATE article_telegram_deliveries SET chat_id=?,status='sending',error=NULL,updated_at=? WHERE id=? AND status IN ('pending','failed') OR id=? AND status='sending' AND updated_at<?").bind(channel.chat_id,now,deliveryId,deliveryId,cutoff).run();
  if(!Number(claim.meta?.changes||0)){skipped++;continue}
  try{
   let response,result;
   if(article.image_url&&/^https:\/\//i.test(article.image_url)){
    response=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendPhoto",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:channel.chat_id,photo:article.image_url,caption,disable_notification:false}),signal:AbortSignal.timeout(12000)});
    result=await response.json();
    if(!response.ok||!result.ok){
     response=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:channel.chat_id,text:message,disable_web_page_preview:false}),signal:AbortSignal.timeout(10000)});
     result=await response.json();
    }
   }else{
    response=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:channel.chat_id,text:message,disable_web_page_preview:false}),signal:AbortSignal.timeout(10000)});
    result=await response.json();
   }
   if(!response.ok||!result.ok)throw new Error(clean(result.description||("Telegram "+response.status),220));
   await env.DB.prepare("UPDATE article_telegram_deliveries SET status='sent',telegram_message_id=?,sent_at=?,error=NULL,updated_at=? WHERE id=?").bind(result.result?.message_id||null,stamp(),stamp(),deliveryId).run();
   sent++;
  }catch(error){
   errors++;
   await env.DB.prepare("UPDATE article_telegram_deliveries SET status='failed',error=?,updated_at=? WHERE id=?").bind(clean(error?.message||"ارسال ناموفق بود.",240),stamp(),deliveryId).run();
  }
 }
 return {enabled:true,sent,errors,skipped,channels:(channels.results||[]).length};
}
