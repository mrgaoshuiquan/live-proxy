const SRC = "https://raw.githubusercontent.com/qist/tvbox/master/fty.json";

export default async function handler(req, res) {
  try {
    const cfg = await (await fetch(SRC)).json();
    const live = cfg.lives?.[1];              // 按位置取第二项
    if (!live?.url) throw new Error("no live url");

    const headers = {};
    if (live.ua) headers["User-Agent"] = live.ua;

    const r = await fetch(live.url, { headers });
    if (!r.ok) throw new Error("upstream " + r.status);

    res.setHeader("content-type", r.headers.get("content-type") || "text/plain; charset=utf-8");
    res.setHeader("cache-control", "s-maxage=300, stale-while-revalidate=86400");
    res.status(200).send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    res.status(502).send("error: " + e.message + " | " + (e.cause?.code || e.cause?.message || ""));
  }
}