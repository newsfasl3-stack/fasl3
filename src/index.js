const json = (data, status = 200) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({
        ok: true,
        service: "fasl3",
        message: "هسته اولیه سامانه فصل سوم فعال است.",
      });
    }

    if (url.pathname === "/api") {
      return json({
        service: "سامانه جامع هوشمند رسانه‌ای فصل سوم",
        status: "initial",
        endpoints: ["/health", "/api"],
      });
    }

    return new Response(
      `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>فصل سوم | هسته سامانه</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101820;color:#f4f1e8;font-family:Tahoma,Arial,sans-serif}
    main{max-width:640px;margin:24px;padding:36px;border:1px solid #53616b;border-radius:18px;background:#182630}
    h1{margin-top:0;color:#e3c77a}p{line-height:2;color:#d4dce0}.tag{color:#9ed5b5;font-size:14px}
  </style>
</head>
<body>
  <main>
    <p class="tag">هسته فنی ـ نسخه آغازین</p>
    <h1>فصل سوم</h1>
    <p>زیرساخت اولیه سامانه جامع هوشمند رسانه‌ای با موفقیت اجرا شده است.</p>
    <p>پنل تحریریه و قابلیت‌های رسانه‌ای در مراحل بعدی توسعه خواهند یافت.</p>
  </main>
</body>
</html>`,
      { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }
    );
  },
};
