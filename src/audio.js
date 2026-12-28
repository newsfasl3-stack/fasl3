import { actorOf } from "./index.js";
import { panelHeader, PANEL_HEADER_CSS } from "./panel-header.js";
import { manusDailyBudgetAvailable, MANUS_JOBS_PER_USER_PER_DAY } from "./manus-budget.js";

const json = (data, status=200) => new Response(JSON.stringify(data), { status, headers: { "content-type":"application/json; charset=utf-8", "cache-control":"no-store" } });
const allowed = (actor) => Boolean(actor && (
  ["admin","media_manager","managing_director","development_manager","chief_editor","dept_multimedia_editor","multimedia_producer"].some(r => (actor.allRoles || actor.roles || []).includes(r)) ||
  (actor.allPanelAccess || actor.panelAccess || []).includes("video_production")
));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const labels = {queued:"در صف",submitted:"ارسال‌شده به Manus",running:"در حال تولید",waiting:"نیازمند اقدام در Manus",stopped:"تولید متوقف شد",error:"خطا",setup_required:"نیازمند تنظیم کلید Manus",done:"تکمیل‌شده"};
const page = () => new Response(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تولید فایل صوتی | فصل سوم</title><style>${PANEL_HEADER_CSS}
:root{font-family:Vazirmatn,Tahoma,sans-serif;color:#17263d;background:#f5f7fa}*{box-sizing:border-box}body{margin:0;background:#f5f7fa}.wrap{max-width:1000px;margin:0 auto;padding:18px 20px}.card{background:#fff;border:1px solid #dfe5eb;border-radius:15px;padding:18px;margin:12px 0;box-shadow:0 3px 14px #1234}label{display:block;font-weight:700;margin:12px 0 6px}input,textarea,select{width:100%;padding:12px;border:1px solid #cbd5df;border-radius:10px;font:inherit}textarea{min-height:190px}button{background:#14527a;color:white;border:0;border-radius:10px;padding:12px 18px;font:inherit;font-weight:700;cursor:pointer}button:disabled{opacity:.5}.muted{color:#64748b;font-size:13px;line-height:1.9}.job{border-top:1px solid #e5eaf0;padding:14px 0}.status{font-weight:700;color:#8a6412;margin:5px 0}a{color:#14527a}.job audio{display:block;width:100%;margin:10px 0}.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.intro{color:#526477;line-height:1.9}
</style></head><body>${panelHeader("تولید فایل صوتی","ویژه مدیر ارشد")}<main class="wrap"><section class="card"><h2>ساخت فایل صوتی مستقل</h2><p class="intro">متن گویندگی را وارد کنید تا Manus آن را به گفتار فارسی تبدیل کند و فایل صوتی جداگانه تحویل دهد. این فرایند مستقل از ساخت کلیپ است و هیچ محتوایی را در سایت یا تلگرام منتشر نمی‌کند.</p><p><a href="/panel/video">بازگشت به بخش تولید کلیپ ←</a></p><form id="f"><label>عنوان فایل</label><input name="title" maxlength="180" placeholder="مثلاً گویندگی گزارش مسئولیت اجتماعی وکیل"><label>متن گویندگی</label><textarea name="script" maxlength="10000" required placeholder="متن کامل موردنظر برای خوانش را وارد کنید…"></textarea><label>ترجیح صدای گوینده</label><select name="voice"><option value="neutral">صدای رسمی و متعادل</option><option value="female">گوینده زن</option><option value="male">گوینده مرد</option></select><label>لحن خوانش</label><select name="tone"><option value="professional">رسمی و خبری</option><option value="warm">گرم و صمیمی</option><option value="documentary">مستند و روایی</option></select><label>سرعت خوانش</label><select name="speed"><option value="normal">معمولی و شمرده</option><option value="slow">آهسته</option><option value="fast">کمی تندتر</option></select><p class="muted">خروجی در قالب MP3 درخواست می‌شود. Manus از ابزار صوتی متصل و مجاز حساب شما استفاده می‌کند؛ در صورت نیاز به اتصال یا اعتبار سرویس صوتی، وضعیت آن در کار ثبت‌شده مشخص خواهد شد. برای جلوگیری از هزینه ناخواسته، هیچ اشتراک یا سرویس تازه‌ای فعال نمی‌شود.</p><button id="go">تولید فایل صوتی</button></form><p id="msg" role="status" aria-live="polite"></p></section><section class="card"><h2>صف تولید فایل‌های صوتی</h2><div id="jobs" class="muted">در حال دریافت…</div></section></main><script>
const $=s=>document.querySelector(s);const activeRole=new URLSearchParams(location.search).get("role")||"admin";
async function api(url,opts={}){const headers={"content-type":"application/json","x-active-role":activeRole,...(opts.headers||{})};const r=await fetch(url,{credentials:"same-origin",...opts,headers});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"درخواست ناموفق بود");return d}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function draw(items){$("#jobs").innerHTML=items.length?items.map(j=>'<div class="job"><b>'+esc(j.title)+'</b><div class="status">'+esc(j.status_label||j.status)+'</div><div class="muted">'+esc(j.created_at||"")+'</div>'+(j.audio_url?'<audio controls preload="none" src="'+esc(j.audio_url)+'"></audio><a download href="'+esc(j.audio_url)+'">دریافت فایل صوتی</a>':"")+(j.task_url?'<div><a target="_blank" rel="noopener" href="'+esc(j.task_url)+'">مشاهده کار در Manus</a></div>':"")+(j.error?'<p>'+esc(j.error)+'</p>':"")+'</div>').join(""):"هنوز فایلی تولید نشده است."}
async function load(){try{const d=await api("/api/audio/jobs");const jobs=await Promise.all((d.jobs||[]).map(async j=>{try{const x=await api("/api/audio/jobs/"+j.id);return x.job||j}catch(e){return j}}));draw(jobs)}catch(e){$("#jobs").textContent=e.message}}
$("#f").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,b=$("#go");b.disabled=true;$("#msg").textContent="در حال ثبت درخواست در Manus…";try{const d=await api("/api/audio/jobs",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(form)))});$("#msg").textContent=d.message||"درخواست ثبت شد.";form.reset();await load()}catch(err){$("#msg").textContent=err.message}finally{b.disabled=false}});
load();setInterval(load,20000);
</script></body></html>`,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
async function manusRequest(env,path,init={}) {
  const response=await fetch("https://api.manus.ai/v2/"+path,{...init,headers:{"content-type":"application/json","x-manus-api-key":env.MANUS_API_KEY,...(init.headers||{})},signal:AbortSignal.timeout(25000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok||data.ok===false)throw new Error(data.error?.message||"Manus API error ("+response.status+")");
  return data;
}
function audioPrompt({title,script,voice,tone,speed}) {
  const voices={neutral:"صدای رسمی و متعادل؛ جنس صدا را متناسب با متن انتخاب کن",female:"گوینده زن فارسی‌زبان",male:"گوینده مرد فارسی‌زبان"};
  const tones={professional:"رسمی و خبری",warm:"گرم و صمیمی",documentary:"مستند و روایی"};
  const speeds={normal:"معمولی و شمرده",slow:"آهسته و واضح",fast:"کمی تندتر اما کاملاً قابل فهم"};
  return `برای رسانه «فصل سوم» فقط یک فایل صوتی مستقل از متن زیر تولید کن.
عنوان: ${title||"گویندگی فصل سوم"}
زبان: فارسی معیار ایران
صدای موردنظر: ${voices[voice]||voices.neutral}
لحن: ${tones[tone]||tones.professional}
سرعت: ${speeds[speed]||speeds.normal}

متن باید دقیقاً مطابق نسخه زیر خوانده شود؛ هیچ جمله یا ادعای تازه‌ای اضافه نکن و متن را خلاصه یا بازنویسی نکن. تلفظ اصطلاحات حقوقی و نام‌ها را دقیق رعایت کن. مکث‌های طبیعی و لحن حرفه‌ای داشته باش.
متن:
${script}

خروجی الزامی: فایل صوتی قابل دانلود با فرمت MP3، بدون تصویر و بدون ویدئو. از ابزار تولید گفتار یا اتصال صوتی‌ای که همین حالا در حساب Manus مجاز و متصل است استفاده کن. اگر چنین ابزاری در دسترس نیست، سرویس پولی یا اشتراک جدیدی فعال نکن و درخواست را با توضیح روشن درباره نیاز به اتصال ابزار صوتی متوقف کن. فایل را در همین Task ضمیمه کن. هیچ‌جا محتوا را منتشر نکن.`;
}
function audioAttachment(messages=[]) {
  const all=(messages||[]).flatMap(m=>m.assistant_message?.attachments||[]);
  return all.find(a=>/^audio\//i.test(a.content_type||"")||/\.(mp3|m4a|wav|ogg|opus|aac)(?:$|[?#])/i.test(a.filename||"")||/audio/i.test(a.filename||""));
}
export async function manusAudioFetch(request,env) {
  const url=new URL(request.url);
  const role=request.headers.get("x-active-role")||url.searchParams.get("role")||"";
  const authHeaders=new Headers(request.headers);if(role)authHeaders.set("x-active-role",role);
  const actor=await actorOf(new Request(url.toString(),{method:"GET",headers:authHeaders}),env);
  if(!allowed(actor))return json({error:actor?.roleSelectionRequired?"ابتدا نقش مجاز پنل را انتخاب کنید.":"دسترسی به تولید فایل صوتی برای حساب شما فعال نیست."},actor?.roleSelectionRequired?409:403);
  if(url.pathname==="/panel/audio"&&request.method==="GET")return page();
  if(url.pathname==="/api/audio/jobs"&&request.method==="GET"){
    const result=await env.DB.prepare("SELECT id,title,status,task_url,output_url,error,created_at FROM video_jobs WHERE created_by=? AND format='audio' ORDER BY created_at DESC LIMIT 30").bind(actor.id).all();
    return json({jobs:(result.results||[]).map(j=>({...j,audio_url:j.output_url,status_label:labels[j.status]||j.status})),manus_configured:Boolean(env.MANUS_API_KEY)});
  }
  if(url.pathname==="/api/audio/jobs"&&request.method==="POST"){
    let body;try{body=await request.json()}catch{return json({error:"بدنه درخواست معتبر نیست."},400)}
    const title=String(body.title||"گویندگی فصل سوم").trim().slice(0,180);
    const script=String(body.script||"").trim().slice(0,10000);
    const voice=["neutral","female","male"].includes(body.voice)?body.voice:"neutral";
    const tone=["professional","warm","documentary"].includes(body.tone)?body.tone:"professional";
    const speed=["normal","slow","fast"].includes(body.speed)?body.speed:"normal";
    if(script.length<20)return json({error:"متن گویندگی باید دست‌کم ۲۰ نویسه داشته باشد."},400);
    if(!(await manusDailyBudgetAvailable(env,actor.id)))return json({error:"سقف روزانه تولید Manus برای حساب شما تکمیل شده است ("+MANUS_JOBS_PER_USER_PER_DAY+" کار در شبانه‌روز)؛ فردا دوباره تلاش کنید."},429);
    if(!env.MANUS_API_KEY)return json({error:"کلید Manus در سرور تنظیم نشده است."},503);
    const id=crypto.randomUUID(),now=new Date().toISOString();
    try{
      const task=await manusRequest(env,"task.create",{method:"POST",body:JSON.stringify({message:{content:[{type:"text",text:audioPrompt({title,script,voice,tone,speed}),visibility:"visible"}]},title:"فصل سوم | فایل صوتی | "+title,agent_profile:"lite",share_visibility:"private",interactive_mode:false})});
      await env.DB.prepare("INSERT INTO video_jobs (id,created_by,title,format,status,manus_task_id,task_url,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(id,actor.id,title,"audio","submitted",task.task_id,task.task_url,now,now).run();
      return json({job_id:id,status:"submitted",task_url:task.task_url,message:"درخواست تولید فایل صوتی در Manus ثبت شد؛ پس از آماده‌شدن MP3 در همین صفحه نمایش داده می‌شود."},202);
    }catch(error){return json({error:"ثبت درخواست صوتی در Manus انجام نشد: "+String(error.message||error).slice(0,240)},502)}
  }
  const match=url.pathname.match(/^\/api\/audio\/jobs\/([0-9a-f-]{36})$/i);
  if(match&&request.method==="GET"){
    const job=await env.DB.prepare("SELECT * FROM video_jobs WHERE id=? AND created_by=? AND format='audio'").bind(match[1],actor.id).first();
    if(!job)return json({error:"درخواست صوتی پیدا نشد."},404);
    if(job.manus_task_id&&env.MANUS_API_KEY&&["submitted","running","waiting","stopped","done"].includes(job.status)){
      try{
        const remote=await manusRequest(env,"task.detail?task_id="+encodeURIComponent(job.manus_task_id));
        const state=remote.task?.status||job.status;
        let status=state==="running"?"running":state==="waiting"?"waiting":state==="error"?"error":state==="stopped"?"stopped":job.status;
        let outputUrl=job.output_url||null;
        const events=await manusRequest(env,"task.listMessages?task_id="+encodeURIComponent(job.manus_task_id)+"&order=desc&limit=30");
        const audio=audioAttachment(events.messages||[]);
        if(audio?.url&&/^https:\/\//i.test(audio.url)){outputUrl=audio.url;status="done";}
        if(state==="completed"&&!outputUrl)status="waiting";
        await env.DB.prepare("UPDATE video_jobs SET status=?,output_url=COALESCE(?,output_url),credit_usage=?,updated_at=? WHERE id=?").bind(status,outputUrl,remote.task?.credit_usage??null,new Date().toISOString(),job.id).run();
        job.status=status;job.output_url=outputUrl;job.credit_usage=remote.task?.credit_usage??null;
        if(state==="completed"&&!outputUrl)job.error="Manus کار را تمام کرده، اما فایل صوتی ضمیمه‌شده در پیام‌های خروجی پیدا نشد؛ جزئیات کار را در Manus بررسی کنید.";
      }catch(error){job.error=String(error.message||error).slice(0,500)}
    }
    return json({job:{...job,audio_url:job.output_url,status_label:labels[job.status]||job.status}});
  }
  return json({error:"مسیر پیدا نشد."},404);
}
