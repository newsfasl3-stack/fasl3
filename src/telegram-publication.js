import { shortUrl } from "./slug.js";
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
 // لینک ارسالی تلگرام کوتاه است (/n/<code>)؛ کد قطعی از اسلاگ ساخته می‌شود
 // و در برخورد هش با اسلاگ منتشرشده دیگری، کد ۹نویسه‌ای یکتا می‌رود.
 let publishedSlugs=[];
 try{const sr=await env.DB.prepare("SELECT slug FROM articles WHERE status='published' LIMIT 5000").all();publishedSlugs=(sr.results||[]).map(r=>r.slug)}catch{}
 const link=shortUrl(article.slug,publishedSlugs);
 const title=clean(article.title,220),lead=clean(article.lead,1000),desk=clean(article.desk_title||"بخش خبری",100);
 const message=("خبر منتشرشده | فصل سوم\n"+title+"\n\n"+lead+"\n\n"+desk+"\n"+link).slice(0,4000);
 const caption=("خبر منتشرشده | فصل سوم\n"+title+"\n\n"+lead+"\n\n"+desk+"\n"+link).slice(0,1000);
 for(const channel of channels.results||[]){
  const prior=await env.DB.prepare("SELECT id,status,updated_at FROM article_telegram_deliveries WHERE article_id=? AND channel_id=?").bind(article.id,channel.id).first();
  if(prior&&prior.status!=="pending"){skipped++;continue}
  const deliveryId=prior?.id||uid(),now=stamp();
  await env.DB.prepare("INSERT OR IGNORE INTO article_telegram_deliveries (id,article_id,channel_id,chat_id,status) VALUES (?,?,?,?,'pending')").bind(deliveryId,article.id,channel.id,channel.chat_id).run();
  const claim=await env.DB.prepare("UPDATE article_telegram_deliveries SET chat_id=?,status='sending',error=NULL,updated_at=? WHERE id=? AND status='pending'").bind(channel.chat_id,now,deliveryId).run();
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

const sleep=(ms)=>new Promise((resolve)=>setTimeout(resolve,ms));

// فقط خبرهای منتشرشده‌ای را می‌فرستد که برای دست‌کم یک مقصد فعال، هنوز
// سابقه ارسال موفق/ناموفق/در حال ارسال ندارند؛ سوابق ارسال هرگز بازنشانی
// نمی‌شود تا هیچ خبری دوبار به کانال نرود. گزینه sinceDays ارسال خودکار
// زمان‌بندی‌شده را به خبرهای تازه محدود می‌کند تا آرشیو قدیمی کانال را
// پر نکند؛ مسیر دستی پنل بدون این محدودیت کل باقی‌مانده را می‌فرستد.
export async function sendPendingPublishedArticlesToTelegram(env,options={}){
 if(!env?.DB)return {enabled:false,processed:0,sent:0,errors:0,selected:0,reason:"پایگاه داده در دسترس نیست."};
 if(!env.TELEGRAM_BOT_TOKEN)return {enabled:false,processed:0,sent:0,errors:0,selected:0,reason:"توکن ربات تنظیم نشده است."};
 const limit=Math.min(20,Math.max(1,Number(options.limit)||5));
 const paceMs=Math.min(5000,Math.max(0,Number(options.paceMs??1000)||0));
 const sinceDays=Number(options.sinceDays)>0?Number(options.sinceDays):null;
 const cutoff=sinceDays?new Date(Date.now()-sinceDays*24*60*60*1000).toISOString():null;
 const rows=await env.DB.prepare(
  "SELECT a.id,a.desk_id,a.title,a.slug,a.lead,a.image_url,d.title AS desk_title " +
  "FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 " +
  "WHERE a.status='published' AND COALESCE(a.content_type,'news')='news' AND a.published_at IS NOT NULL " +
  "AND EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1 " +
  "AND NOT EXISTS (SELECT 1 FROM article_telegram_deliveries x WHERE x.article_id=a.id AND x.channel_id=ch.id AND x.status IN ('sent','failed','sending'))) " +
  (cutoff?"AND COALESCE(a.published_at,a.created_at)>=? ":"") +
  "ORDER BY COALESCE(a.published_at,a.created_at) ASC LIMIT ?"
 ).bind(...(cutoff?[cutoff,limit]:[limit])).all();
 const articles=rows.results||[];
 let processed=0,sent=0,errors=0;
 for(let i=0;i<articles.length;i++){
  if(i>0&&paceMs>0)await sleep(paceMs);
  const result=await sendPublishedArticleToTelegram(env,articles[i]).catch(error=>{console.error("Telegram pending send failed",articles[i].id,clean(error?.message,200));return {sent:0,errors:1}});
  sent+=Number(result.sent||0);errors+=Number(result.errors||0);
  if(Number(result.sent||0)+Number(result.errors||0)>0)processed++;
 }
 return {enabled:true,processed,sent,errors,selected:articles.length};
}

// حذف پست تلگرامی خبر (دستور شهرام، ۲۳ آذر ۱۴۰۵): پیام ارسال‌شده با
// deleteMessage از کانال حذف می‌شود و رکورد ارسال با deleted_at علامت
// می‌خورد تا ارسال خودکار هرگز آن را دوباره نفرستد؛ ارسال دوباره فقط
// با درخواست صریح تازه ممکن است، نه خودکار.
async function deleteDeliveryMessage(env,row){
 const response=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/deleteMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:row.chat_id,message_id:row.telegram_message_id}),signal:AbortSignal.timeout(10000)});
 const result=await response.json().catch(()=>({}));
 if(response.ok&&result.ok)return {ok:true};
 const description=clean(result.description||("Telegram "+response.status),220);
 if(/message to delete not found|message_id_invalid/i.test(description))return {ok:true,alreadyGone:true};
 return {ok:false,error:description};
}

export async function deleteArticleFromTelegram(env,articleId,actor=null){
 if(!env?.DB||!articleId)return {ok:false,deleted:0,errors:1,reason:"پرونده معتبر برای حذف از تلگرام در دسترس نیست."};
 if(!env.TELEGRAM_BOT_TOKEN)return {ok:false,deleted:0,errors:1,reason:"توکن ربات تنظیم نشده است."};
 const rows=await env.DB.prepare("SELECT id,chat_id,telegram_message_id FROM article_telegram_deliveries WHERE article_id=? AND status='sent' AND deleted_at IS NULL").bind(articleId).all();
 let deleted=0,errors=0;const failures=[];
 for(const row of rows.results||[]){
  if(!row.telegram_message_id){errors++;failures.push("شناسه پیام تلگرام برای این ارسال ثبت نشده است.");continue}
  try{
   const result=await deleteDeliveryMessage(env,row);
   if(result.ok){
    await env.DB.prepare("UPDATE article_telegram_deliveries SET deleted_at=?,delete_requested_at=NULL,error=NULL,updated_at=? WHERE id=?").bind(stamp(),stamp(),row.id).run();
    deleted++;
   }else{
    errors++;failures.push(result.error);
    await env.DB.prepare("UPDATE article_telegram_deliveries SET error=?,updated_at=? WHERE id=?").bind(clean(result.error,240),stamp(),row.id).run();
   }
  }catch(error){errors++;failures.push(clean(error?.message||"حذف از تلگرام ناموفق بود.",220))}
 }
 try{
  await env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,?,?,?)")
   .bind(uid(),actor?.id||null,"telegram_post_deleted","article",articleId,JSON.stringify({deleted,errors,failures})).run();
 }catch{}
 return {ok:errors===0,deleted,errors,failures,found:(rows.results||[]).length};
}

// درخواست‌های حذف ثبت‌شده (از جمله مهاجرت) در چرخه زمان‌بندی‌شده اجرا
// می‌شوند تا حذف بدون کلیک پنل هم انجام شود.
export async function processTelegramDeletionRequests(env){
 if(!env?.DB||!env.TELEGRAM_BOT_TOKEN)return {processed:0,deleted:0,errors:0};
 const rows=await env.DB.prepare("SELECT DISTINCT article_id FROM article_telegram_deliveries WHERE delete_requested_at IS NOT NULL AND deleted_at IS NULL AND status='sent' LIMIT 10").all();
 let deleted=0,errors=0,processed=(rows.results||[]).length;
 for(const row of rows.results||[]){
  const result=await deleteArticleFromTelegram(env,row.article_id);
  deleted+=result.deleted;errors+=result.errors;
 }
 // درخواست‌های مستقلِ مقاله حذف‌شده: رکورد ارسال با حذف مقاله cascade
 // می‌شود، پس chat/message در جدول جدا می‌ماند تا deleteMessage گم نشود.
 try{
  const independent=await env.DB.prepare("SELECT id,chat_id,telegram_message_id FROM telegram_deletion_requests WHERE deleted_at IS NULL LIMIT 10").all();
  for(const row of independent.results||[]){
   processed++;
   try{
    const result=await deleteDeliveryMessage(env,row);
    if(result.ok){
     await env.DB.prepare("UPDATE telegram_deletion_requests SET deleted_at=?,error=NULL,updated_at=? WHERE id=?").bind(stamp(),stamp(),row.id).run();
     deleted++;
    }else{
     errors++;
     await env.DB.prepare("UPDATE telegram_deletion_requests SET error=?,updated_at=? WHERE id=?").bind(clean(result.error,240),stamp(),row.id).run();
    }
   }catch(error){errors++}
  }
 }catch{}
 return {processed,deleted,errors};
}
