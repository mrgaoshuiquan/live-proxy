const SRC = "https://raw.githubusercontent.com/qist/tvbox/master/fty.json";

export default async function handler(req, res) {
  try {
    const cfg = await (await fetch(SRC)).json();
    const live = cfg.lives?.[1];              // 按位置取第二项
    if (!live?.url) throw new Error("no live url");

    // 如果地址是 "代理前缀 + GitHub 原始地址"，去掉前缀，直接请求 GitHub
    let target = live.url;
    const m = target.match(/https?:\/\/(?:raw\.githubusercontent\.com|github\.com)\/.*$/);
    if (m) target = m[0];

    const headers = {};
    if (live.ua) headers["User-Agent"] = live.ua;

    const r = await fetch(target, { headers });
    if (!r.ok) throw new Error("upstream " + r.status);

    res.setHeader("content-type", r.headers.get("content-type") || "text/plain; charset=utf-8");
    // 缓存 5 分钟；过期后先返回旧内容，同时后台刷新
    res.setHeader("cache-control", "s-maxage=300, stale-while-revalidate=86400");
    res.status(200).send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    res.status(502).send("error: " + e.message + " | " + (e.cause?.code || e.cause?.message || ""));
  }
}