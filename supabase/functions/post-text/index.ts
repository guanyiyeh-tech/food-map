// 讀取 Threads / Instagram 公開貼文的文字（從網頁的分享預覽資訊取得）。
// 呼叫方式：GET /functions/v1/post-text?url=<貼文網址>
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const ALLOWED = /^(www\.)?(threads\.net|threads\.com|instagram\.com)$/;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
}
function decode(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
function meta(html: string, prop: string) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  const c = tag?.match(/content=["']([^"']*)["']/i)?.[1];
  return c ? decode(c) : "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const raw = new URL(req.url).searchParams.get("url") || "";
  let u: URL;
  try { u = new URL(raw); } catch { return json({ error: "網址格式不對" }, 400); }
  if (u.protocol !== "https:" || !ALLOWED.test(u.hostname)) return json({ error: "只支援 Threads 和 Instagram 的網址" }, 400);

  try {
    const r = await fetch(u.toString(), {
      redirect: "follow",
      headers: { "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", "Accept-Language": "zh-TW,zh;q=0.9" },
    });
    const html = await r.text();
    const text = meta(html, "og:description") || meta(html, "description");
    const title = meta(html, "og:title");
    const finalUrl = r.url || u.toString();
    const author = finalUrl.match(/\/@([^/?#]+)/)?.[1] || title.match(/@([\w.]+)/)?.[1] || "";
    if (!text) return json({ error: "讀不到這篇貼文的內容，可能是私人帳號或需要登入", url: finalUrl }, 404);
    return json({ text, title, author, url: finalUrl.split("?")[0] });
  } catch (e) {
    return json({ error: "抓取失敗：" + (e instanceof Error ? e.message : String(e)) }, 502);
  }
});
