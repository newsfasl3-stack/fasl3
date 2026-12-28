import { actorOf } from "./index.js";
import { panelHeader, PANEL_HEADER_CSS } from "./panel-header.js";
import { manusDailyBudgetAvailable, MANUS_JOBS_PER_USER_PER_DAY } from "./manus-budget.js";

const json = (data, status=200) => new Response(JSON.stringify(data), { status, headers: { "content-type":"application/json; charset=utf-8", "cache-control":"no-store" } });
const allowed = (actor) => Boolean(actor && (
  ["admin","media_manager","managing_director","development_manager","chief_editor","dept_multimedia_editor","multimedia_producer"].some(r => (actor.allRoles || actor.roles || []).includes(r)) ||
  (actor.allPanelAccess || actor.panelAccess || []).includes("video_production")
));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const page = () => new Response(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تولید کلیپ تحلیلی | فصل سوم</title><style>${PANEL_HEADER_CSS}
:root{font-family:Vazirmatn,Tahoma,sans-serif;color:#17263d;background:#f5f7fa}*{box-sizing:border-box}body{margin:0;background:#f5f7fa}.wrap{max-width:1100px;margin:0 auto;padding:18px 20px}.card{background:#fff;border:1px solid #dfe5eb;border-radius:15px;padding:18px;margin:12px 0;box-shadow:0 3px 14px #1234}label{display:block;font-weight:700;margin:12px 0 6px}input,textarea,select{width:100%;padding:12px;border:1px solid #cbd5df;border-radius:10px;font:inherit}textarea{min-height:150px}button{background:#14527a;color:white;border:0;border-radius:10px;padding:12px 18px;font:inherit;font-weight:700;cursor:pointer}button:disabled{opacity:.5}.muted{color:#64748b;font-size:13px}.job{border-top:1px solid #e5eaf0;padding:12px 0}.status{font-weight:700;color:#8a6412}a{color:#14527a}.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.intro{color:#526477;line-height:1.9}
</style></head><body>${panelHeader("تولید کلیپ تحلیلی","ویژه مدیر ارشد")}<main class="wrap"><section class="card"><h2>ساخت کلیپ جدید</h2><p class="intro">متن یا موضوع را وارد کنید. Manus سناریو و ویدئو را در یک کار خصوصی تولید می‌کند؛ انتشار در سایت و تلگرام انجام نمی‌شود و فایل پس از بررسی شما قابل استفاده خواهد بود.</p><p><a href="/panel/audio">رفتن به بخش تولید فایل صوتی مستقل ←</a></p><form id="f"><label>عنوان کلیپ</label><input name="title" maxlength="180" required placeholder="عنوان کوتاه و روشن"><label>متن خبر، گزارش یا سناریو</label><textarea name="brief" maxlength="12000" required placeholder="متن و نکات حقوقی موردنظر را وارد کنید…"></textarea><label>قالب محتوا</label><select name="format"><option value="news_short">کلیپ خبری کوتاه</option><option value="analysis_motion">موشن‌گرافیک تحلیلی</option><option value="legal_report">گزارش حقوقی</option></select><label>نسبت تصویر</label><select name="template"><option value="vertical-9x16">عمودی ۹:۱۶ (پیشنهادی)</option><option value="horizontal-16x9">افقی ۱۶:۹</option><option value="square-1x1">مربعی ۱:۱</option></select><label>مدت تقریبی</label><select name="duration"><option value="30">۳۰ تا ۴۵ ثانیه</option><option value="60">حدود یک دقیقه</option><option value="90">حدود ۹۰ ثانیه</option></select><p class="muted">خروجی فارسی راست‌به‌چپ، لحن حرفه‌ای و بی‌طرف، بدون انتشار خودکار.</p><button id="go">ارسال برای تولید در Manus</button></form><p id="msg" role="status" aria-live="polite"></p></section><section class="card"><h2>صف تولید</h2><div id="jobs" class="muted">در حال دریافت…</div></section></main><script>
const $=s=>document.querySelector(s);const activeRole=new URLSearchParams(location.search).get("role")||"admin";
async function api(url,opts={}){const headers={"content-type":"application/json","x-active-role":activeRole,...(opts.headers||{})};const r=await fetch(url,{credentials:"same-origin",...opts,headers});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"درخواست ناموفق بود");return d}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function draw(items){$("#jobs").innerHTML=items.length?items.map(j=>'<div class="job"><b>'+esc(j.title)+'</b><div class="status">'+esc(j.status_label||j.status)+'</div><div class="muted">'+esc(j.created_at||"")+'</div>'+(j.task_url?'<a target="_blank" rel="noopener" href="'+esc(j.task_url)+'">مشاهده کار در Manus</a>':"")+(j.output_url?'<div><a target="_blank" rel="noopener" href="'+esc(j.output_url)+'">مشاهده ویدئو</a></div>':"")+(j.error?'<p>'+esc(j.error)+'</p>':"")+'</div>').join(""):"هنوز کاری ثبت نشده است."}
async function load(){try{const d=await api("/api/video/jobs");const jobs=await Promise.all((d.jobs||[]).map(async j=>{try{const x=await api("/api/video/jobs/"+j.id);return x.job||j}catch(e){return j}}));draw(jobs)}catch(e){$("#jobs").textContent=e.message}}
$("#f").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget;const b=$("#go");b.disabled=true;$("#msg").textContent="در حال ثبت درخواست…";try{const fd=new FormData(form);const d=await api("/api/video/jobs",{method:"POST",body:JSON.stringify(Object.fromEntries(fd))});$("#msg").textContent=d.message||"درخواست ثبت شد.";form.reset();await load()}catch(err){$("#msg").textContent=err.message}finally{b.disabled=false}});
load();setInterval(load,20000);
</script></body></html>`,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
const labels = {queued:"در صف",submitted:"ارسال‌شده به Manus",running:"در حال تولید",waiting:"نیازمند اقدام در Manus",stopped:"تولید متوقف شد",error:"خطا",setup_required:"نیازمند تنظیم کلید Manus",done:"تکمیل‌شده"};
async function manusRequest(env, path, init={}) {
  const response = await fetch("https://api.manus.ai/v2/"+path, { ...init, headers: { "content-type":"application/json", "x-manus-api-key":env.MANUS_API_KEY, ...(init.headers||{}) }, signal: AbortSignal.timeout(25000) });
  const data = await response.json().catch(()=>({}));
  if (!response.ok || data.ok === false) throw new Error(data.error?.message || "Manus API error ("+response.status+")");
  return data;
}
function promptFor({title,brief,format,duration,template}) {
  const types={news_short:"کلیپ خبری کوتاه",analysis_motion:"موشن‌گرافیک تحلیلی",legal_report:"گزارش حقوقی"};
  const aspect={ "vertical-9x16":"عمودی 9:16", "horizontal-16x9":"افقی 16:9", "square-1x1":"مربعی 1:1" }[template] || "عمودی 9:16";
  return `برای رسانه حقوقی و اجتماعی «فصل سوم» یک ویدئوی فارسی آماده کن.
عنوان: ${title}
قالب محتوا: ${types[format]||types.news_short}
نسبت تصویر: ${aspect}
مدت هدف: حدود ${duration||60} ثانیه
متن مبنا:
${brief}

الزامات قطعی:
- نسبت تصویر مطابق مقدار تعیین‌شده؛ مناسب انتشار در شبکه‌های اجتماعی.
- زبان فارسی معیار، راست‌به‌چپ، با نگارش صحیح اسامی و اصطلاحات حقوقی.
- هویت بصری فاخر و مینیمال: آبی نفتی/سرمه‌ای و طلایی، فونت خوانای فارسی (ترجیحاً Vazirmatn)، بدون رنگ سبز.
- لحن گوینده حرفه‌ای، شمرده، بی‌طرف و قابل فهم برای عموم؛ از ادعا یا ماده قانونیِ ذکرنشده در متن مبنا چیزی جعل نکن.
- سناریو، تقسیم‌بندی صحنه‌ها، متن گویندگی، زیرنویس فارسی و پیشنهاد تصاویر را تهیه و سپس ویدئو را تدوین کن.
- موسیقی پس‌زمینه ملایم و کم‌حجم؛ صدای گوینده واضح.
- اگر منبع یا داده‌ای در متن نیست، آن را به‌عنوان واقعیت قطعی اضافه نکن.
- خروجی نهایی MP4 و همچنین متن سناریو/گویندگی را ارائه کن.
- هیچ‌جا ویدئو را منتشر نکن؛ فقط فایل و پیش‌نمایش را در همین کار تحویل بده.`;
}
export async function manusVideoFetch(request, env, ctx) {
  const url = new URL(request.url);
  // فقط اطلاعات هویتی لازم به actorOf داده می‌شود؛ ساختن Request از POST اصلی
  // می‌تواند stream بدنه را مصرف/قفل کند و باعث خطای «بدنه درخواست معتبر نیست» شود.
  const role = request.headers.get("x-active-role") || url.searchParams.get("role") || "";
  const authHeaders = new Headers(request.headers);
  if (role) authHeaders.set("x-active-role", role);
  const identityRequest = new Request(url.toString(), { method:"GET", headers:authHeaders });
  const actor = await actorOf(identityRequest, env);
  if (!allowed(actor)) return json({error: actor?.roleSelectionRequired ? "ابتدا از منوی پنل نقش مدیر ارشد را انتخاب کنید." : "دسترسی به تولید کلیپ برای حساب شما فعال نیست."}, actor?.roleSelectionRequired ? 409 : 403);
  if (url.pathname === "/panel/video" && request.method === "GET") return page();
  if (url.pathname === "/api/video/jobs" && request.method === "GET") {
    const result = await env.DB.prepare("SELECT id,title,status,task_url,output_url,error,created_at FROM video_jobs WHERE created_by=? ORDER BY created_at DESC LIMIT 30").bind(actor.id).all();
    const jobs=(result.results||[]).map(j=>({...j,status_label:labels[j.status]||j.status}));
    return json({jobs,manus_configured:Boolean(env.MANUS_API_KEY)});
  }
  if (url.pathname === "/api/video/jobs" && request.method === "POST") {
    let body; try { body=await request.json(); } catch { return json({error:"بدنه درخواست معتبر نیست؛ قالب JSON درخواست را بررسی کنید."},400); }
    const title=String(body.title||"").trim().slice(0,180);
    const brief=String(body.brief ?? body.scenario ?? "").trim().slice(0,12000);
    const format=["news_short","analysis_motion","legal_report"].includes(body.format)?body.format:"news_short";
    const template=["vertical-9x16","horizontal-16x9","square-1x1"].includes(body.template)?body.template:"vertical-9x16";
    const duration=["30","60","90"].includes(String(body.duration))?String(body.duration):"60";
    if(!title||brief.length<30) return json({error:"عنوان و متن مبنا (حداقل ۳۰ نویسه) الزامی است."},400);
    if(!(await manusDailyBudgetAvailable(env,actor.id)))return json({error:"سقف روزانه تولید Manus برای حساب شما تکمیل شده است ("+MANUS_JOBS_PER_USER_PER_DAY+" کار در شبانه‌روز)؛ فردا دوباره تلاش کنید."},429);
    const id=crypto.randomUUID(), now=new Date().toISOString();
    if(!env.MANUS_API_KEY){
      await env.DB.prepare("INSERT INTO video_jobs (id,created_by,title,format,status,error,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)").bind(id,actor.id,title,format,"setup_required","کلید MANUS_API_KEY در محیط سرور تنظیم نشده است.",now,now).run();
      return json({job_id:id,status:"setup_required",message:"درخواست در صف ثبت شد؛ برای فعال‌سازی، کلید Manus باید به‌صورت Secret در Cloudflare ثبت شود."},202);
    }
    try {
      const task=await manusRequest(env,"task.create",{method:"POST",body:JSON.stringify({message:{content:[{type:"text",text:promptFor({title,brief,format,duration,template}),visibility:"visible"}]},title:"فصل سوم | "+title,agent_profile:"lite",share_visibility:"private",interactive_mode:false})});
      await env.DB.prepare("INSERT INTO video_jobs (id,created_by,title,format,status,manus_task_id,task_url,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(id,actor.id,title,format,"submitted",task.task_id,task.task_url,now,now).run();
      return json({job_id:id,status:"submitted",task_url:task.task_url,message:"کار در Manus ایجاد شد؛ تولید در پس‌زمینه ادامه دارد."},202);
    } catch(error) {
      await env.DB.prepare("INSERT INTO video_jobs (id,created_by,title,format,status,error,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)").bind(id,actor.id,title,format,"error",String(error.message||error).slice(0,1000),now,now).run();
      return json({error:"ثبت کار در Manus انجام نشد: "+String(error.message||error).slice(0,240)},502);
    }
  }
  const match=url.pathname.match(/^\/api\/video\/jobs\/([0-9a-f-]{36})$/i);
  if(match && request.method==="GET"){
    const job=await env.DB.prepare("SELECT * FROM video_jobs WHERE id=? AND created_by=?").bind(match[1],actor.id).first();
    if(!job)return json({error:"کار پیدا نشد."},404);
    if(job.manus_task_id && env.MANUS_API_KEY && ["submitted","running","waiting","stopped","done"].includes(job.status)){
      try{
        const remote=await manusRequest(env,"task.detail?task_id="+encodeURIComponent(job.manus_task_id));
        const state=remote.task?.status||job.status;
        let status=state==="running"?"running":state==="waiting"?"waiting":state==="error"?"error":state==="stopped"?"stopped":job.status;
        let outputUrl=job.output_url||null;
        if(state==="stopped" || state==="waiting" || state==="running"){
          const events=await manusRequest(env,"task.listMessages?task_id="+encodeURIComponent(job.manus_task_id)+"&order=desc&limit=30");
          const attachments=(events.messages||[]).flatMap(m=>m.assistant_message?.attachments||[]);
          const video=attachments.find(a=>/^video\//i.test(a.content_type||"") || /\.mp4(?:$|[?#])/i.test(a.filename||""));
          if(video?.url && /^https:\/\//i.test(video.url)){outputUrl=video.url;status="done";}
        }
        await env.DB.prepare("UPDATE video_jobs SET status=?,output_url=COALESCE(?,output_url),credit_usage=?,updated_at=? WHERE id=?").bind(status,outputUrl,remote.task?.credit_usage??null,new Date().toISOString(),job.id).run();
        job.status=status;job.output_url=outputUrl;job.credit_usage=remote.task?.credit_usage??null;
      }catch(error){job.error=String(error.message||error).slice(0,500)}
    }
    return json({job:{...job,status_label:labels[job.status]||job.status}});
  }
  return json({error:"مسیر پیدا نشد."},404);
}
