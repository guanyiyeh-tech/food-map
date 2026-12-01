// 用 Google Places API (New) 以店名搜尋店家。
// 呼叫方式：GET /functions/v1/place-search?q=<店名>
// 需要在 Supabase 的 Edge Function Secrets 設定 GOOGLE_MAPS_API_KEY。
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });

type Comp = { longText: string; types: string[] };
const pick = (cs: Comp[], t: string) => cs.find((c) => c.types?.includes(t))?.longText || "";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 100);
  if (!q) return json({ error: "請輸入店名" }, 400);
  const key = Deno.env.get("GOOGLE_MAPS_API_KEY");
  if (!key) return json({ error: "還沒設定 Google 地圖金鑰" }, 500);

  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri,places.addressComponents",
    },
    body: JSON.stringify({ textQuery: q, languageCode: "zh-TW", regionCode: "TW", maxResultCount: 5 }),
  });
  const d = await r.json();
  if (!r.ok) return json({ error: d?.error?.message || "Google 搜尋失敗" }, 502);
  const places = (d.places || []).map((p: any) => {
    const cs: Comp[] = p.addressComponents || [];
    return {
      id: p.id,
      name: p.displayName?.text || "",
      address: (p.formattedAddress || "").replace(/^\d{3,6}\s*/, "").replace(/^台灣/, ""),
      lat: p.location?.latitude,
      lng: p.location?.longitude,
      city: pick(cs, "administrative_area_level_1") || pick(cs, "locality"),
      district: pick(cs, "administrative_area_level_2") || pick(cs, "sublocality_level_1"),
      url: p.googleMapsUri || "",
    };
  });
  return json({ places });
});
