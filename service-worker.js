// 仓库货架查询系统 - Service Worker
// 缓存版本号：每次更新静态资源时请修改此版本号，以便强制刷新缓存
const CACHE_NAME = 'warehouse-app-cache-v18';

// 需要缓存的核心文件（保证离线也能打开App；不缓存外部CDN，避免CDN偶尔连不上导致整个离线安装失败）
const CORE_ASSETS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// 安装阶段：预缓存核心资源
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
});

// 激活阶段：清理旧版本缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) return caches.delete(key);
        })
      )
    )
  );
  self.clients.claim();
});

// 请求拦截：缓存优先，网络兜底（并把新内容写回缓存）
self.addEventListener('fetch', (event) => {
  // 只处理 GET 请求
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          // 只缓存有效响应
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse); // 离线时网络失败，回退到缓存

      return cachedResponse || fetchPromise;
    })
  );
});
