// Luma Playroom 오프라인 우선 기본 Service Worker
// 프로덕션 빌드 시 vite.config.ts가 PRECACHE_URLS에 정적 에셋 목록을 자동 주입한다.

const CACHE_NAME = 'luma-playroom-v2-cache';
const PRECACHE_URLS = [
  "/",
  "/assets/bg_bakery_mid-BqNd2TwS.webp",
  "/assets/bg_bedroom_morning-DO0mDQH9.webp",
  "/assets/bg_bedroom_night-DEX0TFIw.webp",
  "/assets/bg_ep01_s1_gray_meadow-C37w-XKX.webp",
  "/assets/bg_ep01_s2_village_color-Bk5tSoCS.webp",
  "/assets/bg_ep01_s2_village_gray-BnXTTcFF.webp",
  "/assets/bg_ep01_s4_flower_field-gA9A4vuz.webp",
  "/assets/bg_ep01_s5_sunset_hill-DdroS5p9.webp",
  "/assets/bg_home_far-Bve81BjO.webp",
  "/assets/bg_home_mid-Q5GnvMgx.webp",
  "/assets/bg_picnic_mid-CapwdvE2.webp",
  "/assets/index-Cc965Lg5.js",
  "/assets/index-DbxSqxL2.css",
  "/assets/luma_happy-B0b4VTet.webp",
  "/assets/luma_surprised-wKPe_69n.webp",
  "/audio/voice/bakery-arrive.m4a",
  "/audio/voice/bakery-baked.m4a",
  "/audio/voice/bakery-demo.m4a",
  "/audio/voice/bakery-dungsil-eat.m4a",
  "/audio/voice/bakery-lets-bake.m4a",
  "/audio/voice/bakery-one-more.m4a",
  "/audio/voice/bakery-request-1.m4a",
  "/audio/voice/bakery-request-2.m4a",
  "/audio/voice/bakery-request-3.m4a",
  "/audio/voice/bakery-thanks.m4a",
  "/audio/voice/bakery-to-village.m4a",
  "/audio/voice/bakery-together.m4a",
  "/audio/voice/bakery-your-turn.m4a",
  "/audio/voice/bath-arrive.m4a",
  "/audio/voice/bath-ask-wash.m4a",
  "/audio/voice/bath-clean.m4a",
  "/audio/voice/bath-demo.m4a",
  "/audio/voice/bath-duck.m4a",
  "/audio/voice/bath-foam-done.m4a",
  "/audio/voice/bath-request.m4a",
  "/audio/voice/bath-shower-early.m4a",
  "/audio/voice/bath-to-village.m4a",
  "/audio/voice/bath-together.m4a",
  "/audio/voice/bath-your-turn.m4a",
  "/audio/voice/ep01-bedtime-complete.m4a",
  "/audio/voice/ep01-bedtime-enter.m4a",
  "/audio/voice/ep01-bedtime-next.m4a",
  "/audio/voice/ep01-color-complete.m4a",
  "/audio/voice/ep01-color-enter.m4a",
  "/audio/voice/ep01-house-complete.m4a",
  "/audio/voice/ep01-house-enter.m4a",
  "/audio/voice/ep01-hunt-complete.m4a",
  "/audio/voice/ep01-hunt-enter.m4a",
  "/audio/voice/ep01-intro-complete.m4a",
  "/audio/voice/ep01-intro-enter-1.m4a",
  "/audio/voice/ep01-wish-complete.m4a",
  "/audio/voice/ep01-wish-enter.m4a",
  "/audio/voice/hub-greet-back.m4a",
  "/audio/voice/hub-greet-first.m4a",
  "/audio/voice/hub-guide-bakery.m4a",
  "/audio/voice/hub-guide-bath.m4a",
  "/audio/voice/hub-guide-bubbles.m4a",
  "/audio/voice/hub-guide-coloring.m4a",
  "/audio/voice/hub-guide-episode.m4a",
  "/audio/voice/hub-guide-picnic.m4a",
  "/audio/voice/hub-guide-puzzle.m4a",
  "/audio/voice/hub-guide-stickers.m4a",
  "/audio/voice/hub-mongsil-giggle.m4a",
  "/audio/voice/luma-apple.m4a",
  "/audio/voice/luma-bread.m4a",
  "/audio/voice/luma-bubble.m4a",
  "/audio/voice/luma-good-night.m4a",
  "/audio/voice/luma-hello.m4a",
  "/audio/voice/luma-intro.m4a",
  "/audio/voice/luma-ko-apple.m4a",
  "/audio/voice/luma-ko-bread.m4a",
  "/audio/voice/luma-ko-bubble.m4a",
  "/audio/voice/luma-ko-hello.m4a",
  "/audio/voice/luma-ko-red.m4a",
  "/audio/voice/luma-ko-splash.m4a",
  "/audio/voice/luma-ko-yummy.m4a",
  "/audio/voice/luma-red.m4a",
  "/audio/voice/luma-splash.m4a",
  "/audio/voice/luma-thank-you.m4a",
  "/audio/voice/luma-wow.m4a",
  "/audio/voice/luma-yummy.m4a",
  "/audio/voice/picnic-arrive.m4a",
  "/audio/voice/picnic-basket.m4a",
  "/audio/voice/picnic-demo.m4a",
  "/audio/voice/picnic-done.m4a",
  "/audio/voice/picnic-match.m4a",
  "/audio/voice/picnic-request-purple.m4a",
  "/audio/voice/picnic-request-red.m4a",
  "/audio/voice/picnic-request-yellow.m4a",
  "/audio/voice/picnic-to-village.m4a",
  "/audio/voice/picnic-together.m4a",
  "/audio/voice/picnic-your-turn.m4a",
  "/audio/voice/picnic-yum.m4a",
  "/icons/app-icon.svg",
  "/icons/apple-touch-icon-180.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/index.html",
  "/manifest.json",
  "/src/assets/backgrounds/bg_bakery_far.webp",
  "/src/assets/backgrounds/bg_bakery_mid.webp",
  "/src/assets/backgrounds/bg_bedroom_morning.webp",
  "/src/assets/backgrounds/bg_bedroom_night.webp",
  "/src/assets/backgrounds/bg_ep01_s1_gray_meadow.webp",
  "/src/assets/backgrounds/bg_ep01_s2_village_color.webp",
  "/src/assets/backgrounds/bg_ep01_s2_village_gray.webp",
  "/src/assets/backgrounds/bg_ep01_s4_flower_field.webp",
  "/src/assets/backgrounds/bg_ep01_s5_sunset_hill.webp",
  "/src/assets/backgrounds/bg_garden_morning.webp",
  "/src/assets/backgrounds/bg_home_far.webp",
  "/src/assets/backgrounds/bg_home_mid.webp",
  "/src/assets/backgrounds/bg_picnic_far.webp",
  "/src/assets/backgrounds/bg_picnic_mid.webp",
  "/src/assets/characters/luma_happy.webp",
  "/src/assets/characters/luma_surprised.webp"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // 동일 오리진의 정적 에셋 및 페이지 요청만 캐시 처리
  if (url.origin !== self.location.origin) return;

  // 페이지 네비게이션: 네트워크 우선, 비행기 모드(오프라인) 시 캐시된 index.html 즉시 반환
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // 정적 에셋(JS/CSS/아이콘/매니페스트): 캐시 우선 + 백그라운드 최신화
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
