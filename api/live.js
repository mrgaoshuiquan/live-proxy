
import { Readable } from "node:stream";

const SRC = "https://raw.githubusercontent.com/qist/tvbox/master/fty.json";

async function fetchWithTimeout(url, options = {}, timeout = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).send("Method Not Allowed");
  }

  try {
    // 默认读取第一个直播源，index=1 时读取第二个
    const param = Array.isArray(req.query?.index)
      ? req.query.index[0]
      : req.query?.index;

    const index = param === undefined ? 0 : Number(param);

    if (!Number.isInteger(index) || ![0, 1].includes(index)) {
      return res.status(400).send("Invalid live index");
    }

    // 获取远程 JSON 配置
    const configResponse = await fetchWithTimeout(SRC);

    if (!configResponse.ok) {
      throw new Error("Failed to fetch live config");
    }

    const cfg = await configResponse.json();
    const live = cfg.lives?.[index];

    if (!live?.url) {
      throw new Error("Live source not found");
    }

    // 验证直播源地址
    const target = new URL(live.url);

    if (!["http:", "https:"].includes(target.protocol)) {
      throw new Error("Unsupported URL protocol");
    }

    // 设置上游请求头
    const headers = {};

    if (live.ua) {
      headers["User-Agent"] = live.ua;
    }

    if (req.headers.range) {
      headers["Range"] = req.headers.range;
    }

    // 请求上游直播源
    const upstream = await fetchWithTimeout(
      target.href,
      {
        method: req.method,
        headers,
        redirect: "follow"
      }
    );

    if (!upstream.ok) {
      throw new Error("Upstream error: " + upstream.status);
    }

    // 返回上游响应状态
    res.status(upstream.status);

    // 转发必要的响应头
    const responseHeaders = [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "last-modified",
      "etag"
    ];

    for (const name of responseHeaders) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }

    // 保留原有缓存策略
    res.setHeader(
      "Cache-Control",
      "s-maxage=300, stale-while-revalidate=86400"
    );

    // 流式转发，不再将整个视频文件读入内存
    if (req.method === "HEAD" || !upstream.body) {
      return res.end();
    }

    const stream = Readable.fromWeb(upstream.body);

    stream.on("error", () => {
      if (!res.destroyed) res.destroy();
    });

    stream.pipe(res);

  } catch (error) {
    console.error("Live proxy error:", error);

    if (!res.headersSent) {
      res.setHeader("Cache-Control", "no-store");
      res.status(502).send("Bad Gateway");
    } else {
      res.destroy();
    }
  }
}
