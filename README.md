# Live Proxy

## 🙏 特别鸣谢 / Special Thanks

特别感谢 **饭太硬大神** 对 TVBox / 影视仓开源生态的分享与贡献。

本项目参考并使用了饭太硬相关配置资源，在此向原作者致以诚挚感谢。

- **原作者**：饭太硬
- **相关项目仓库**：[qist/tvbox](https://github.com/qist/tvbox)
- **本项目使用的配置来源**：[qist/tvbox](https://github.com/qist/tvbox)
- **配置文件**：[fty.json](https://github.com/qist/tvbox/blob/master/fty.json)

> 本项目仅对直播源进行代理转发，不代表原作者参与本项目开发。原作者及上游项目保留其各自内容的权利。

---

## 📺 项目介绍

一个基于 **Vercel Serverless Functions** 的轻量级 IPTV 直播源代理项目。

通过读取 GitHub 上的远程 JSON 配置，自动获取指定直播源，并通过自己的域名提供代理访问地址。

---

🌐 **访问地址(1) · CDN 加速**
```
https://iptv.gaoops.top/live.m3u
```

🌐 **访问地址(2) · CDN 加速**
```
https://iptv.gaoops.top/live2.m3u
```

## ✨ 项目特点

- **远程配置**：从 GitHub 获取 IPTV 直播源配置。
- **双接口支持**：提供两个独立的直播源访问入口。
- **自动更新**：远程 JSON 中的直播源 URL 修改后，无需修改代理代码。
- **UA 支持**：自动读取配置中的 User-Agent 并转发。
- **CDN 缓存**：利用 Vercel 缓存机制减少重复请求。
- **轻量部署**：无需数据库，无需额外服务器。

## 📁 项目结构

```text
live-proxy/
├── api/
│   ├── live.js
│   └── live2.js
│
└── vercel.json
```

| 文件 | 说明 |
|---|---|
| `api/live.js` | 第一个直播源代理接口，支持通过 index 参数选择直播源 |
| `api/live2.js` | 独立的第二个直播源代理接口 |
| `vercel.json` | Vercel 路由重写配置 |

## 🔗 访问地址

部署并绑定自己的域名后，可以通过以下地址访问：

| 接口 | 访问路径 | 读取配置 |
|---|---|---|
| 直播源 1 | `/live.m3u` | `lives[0]` |
| 直播源 2 | `/live2.m3u` | `lives[1]` |

例如：

```text
https://你的域名/live.m3u
https://你的域名/live2.m3u
```

当前 `vercel.json` 配置：

```json
{
  "rewrites": [
    {
      "source": "/live.m3u",
      "destination": "/api/live"
    },
    {
      "source": "/live2.m3u",
      "destination": "/api/live?index=1"
    }
  ]
}
```

说明：目前 `/live2.m3u` 通过 `live.js` 的 `index=1` 参数读取第二个直播源。`live2.js` 是另外一个独立实现的第二直播源接口，目前没有被上述重写规则调用。

## ⚙️ 工作原理

项目从远程 JSON 配置读取直播源：

```text
GitHub 远程 JSON
       │
       ▼
读取 lives 数组
       │
       ├── lives[0]
       │      │
       │      ▼
       │   live.m3u
       │
       └── lives[1]
              │
              ▼
           live2.m3u
```

代理程序读取对应直播源的 URL，并根据配置中的 UA 设置请求头，然后向上游发起请求。

上游返回的内容由 Vercel 接口转发给客户端。

## 🌐 远程配置

当前项目使用的远程 JSON 地址：[qist/tvbox](https://github.com/qist/tvbox/)

```text
https://raw.githubusercontent.com/qist/tvbox/master/fty.json
```

代理程序根据 `lives` 数组的位置读取直播源：

- `lives[0]`：第一个直播源。
- `lives[1]`：第二个直播源。

如果远程 JSON 中对应直播源的 URL 发生变化，代理程序在重新获取配置后会自动使用新的 URL，无需修改本项目代码。

## 🚀 部署方法

### 1. 导入 GitHub 仓库

将本项目导入 Vercel：

https://github.com/mrgaoshuiquan/live-proxy

### 2. 部署项目

在 Vercel 中导入仓库，保持默认部署配置即可。

### 3. 绑定域名

进入 Vercel 项目设置：

`Settings → Domains`

添加自己的域名，并按照 Vercel 提示完成 DNS 配置。

### 4. 测试接口

部署成功后，分别访问：

```text
https://你的域名/live.m3u
https://你的域名/live2.m3u
```

如果接口正常，应返回对应上游直播源的内容。

## 🗄️ 缓存机制

当前接口使用以下缓存配置：

```http
Cache-Control: s-maxage=300, stale-while-revalidate=86400
```

| 参数 | 含义 |
|---|---|
| `s-maxage=300` | 共享缓存有效期为 300 秒 |
| `stale-while-revalidate=86400` | 过期后允许在后台重新验证期间使用旧缓存，窗口为 86400 秒 |

注意：远程 JSON 修改后，缓存可能导致新直播源地址不会立即生效。

## ⚠️ 注意事项

1. 远程 JSON 必须能够正常访问。
2. 对应 `lives` 数组必须存在有效的 URL。
3. 上游直播服务器必须允许 Vercel 服务器访问。
4. 配置中的 UA 会作为 User-Agent 请求头发送。
5. 接口目前没有用户身份验证，知道接口地址的用户均可访问。
6. 当前代理采用完整响应读取后再返回的方式，不是流式转发。
7. CDN 缓存可能影响直播源更新的即时性。

## 🛠️ 技术栈

- JavaScript
- Node.js
- Vercel Serverless Functions
- GitHub Raw
- HTTP / HTTPS
- CDN Cache

## 📄 License

本项目仅提供轻量级直播源代理功能。

使用者应确保远程直播源及相关内容具有合法使用和传播权限。