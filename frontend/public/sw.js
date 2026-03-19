/**
 * Service Worker de SportTracker
 *
 * QUE ES UN SERVICE WORKER?
 * Es un script que el navegador ejecuta en segundo plano, separado de la pagina.
 * Actua como un "proxy" entre la app y la red. Puede:
 * - Cachear recursos para carga offline/rapida
 * - Interceptar requests de red
 * - Mostrar notificaciones push (futuro)
 * - Sincronizar datos en background (futuro)
 *
 * CICLO DE VIDA:
 * 1. INSTALL: Se descarga y cachea los recursos estaticos (app shell)
 * 2. ACTIVATE: Limpia caches viejas de versiones anteriores
 * 3. FETCH: Intercepta cada request y decide si servir del cache o la red
 *
 * ESTRATEGIA DE CACHE:
 * Usamos "Stale While Revalidate" para paginas y "Cache First" para assets.
 *
 * - Assets estaticos (JS, CSS, imagenes, fuentes):
 *   -> Cache First: sirve del cache si existe, si no va a la red.
 *   Razon: estos archivos tienen hash en el nombre (bundle-abc123.js),
 *   asi que si el hash cambia, es un archivo nuevo -> cache miss -> red.
 *
 * - Paginas HTML y API calls:
 *   -> Network First: intenta la red, si falla sirve del cache.
 *   Razon: queremos datos frescos, pero si no hay internet mostramos
 *   la ultima version cacheada.
 *
 * - API de datos (/api/*):
 *   -> Network Only para mutaciones (POST, PATCH, DELETE)
 *   -> Network First para lecturas (GET)
 */

const CACHE_VERSION = 'sporttracker-v1';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;

// Recursos del app shell que se cachean al instalar
const APP_SHELL = [
  '/',
  '/login',
  '/register',
  '/dashboard',
  '/manifest.json',
  '/icons/icon-192.svg',
];

// ─── INSTALL ─────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...');

  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => {
        console.log('[SW] Caching app shell');
        // addAll falla si alguno da error; usamos add individual para tolerancia
        return Promise.allSettled(
          APP_SHELL.map((url) => cache.add(url).catch(() => {}))
        );
      })
      .then(() => {
        // skipWaiting fuerza la activacion inmediata (no espera a que
        // el usuario cierre todas las tabs)
        return self.skipWaiting();
      })
  );
});

// ─── ACTIVATE ────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');

  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        // Eliminar caches de versiones viejas
        return Promise.all(
          cacheNames
            .filter((name) => name !== STATIC_CACHE && name !== DYNAMIC_CACHE)
            .map((name) => {
              console.log(`[SW] Deleting old cache: ${name}`);
              return caches.delete(name);
            })
        );
      })
      .then(() => {
        // clients.claim() toma control inmediato de todas las paginas
        // sin necesidad de recargar
        return self.clients.claim();
      })
  );
});

// ─── FETCH ───────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Solo interceptamos requests de nuestro dominio
  if (url.origin !== self.location.origin) return;

  // No cachear mutaciones (POST, PATCH, DELETE, PUT)
  if (request.method !== 'GET') return;

  // No cachear API calls de auth (contienen tokens sensibles)
  if (url.pathname.startsWith('/api/auth')) return;

  // API calls de lectura -> Network First
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request, DYNAMIC_CACHE));
    return;
  }

  // Assets estaticos (JS, CSS, imagenes, fuentes) -> Cache First
  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Paginas HTML -> Network First (para tener siempre la version mas nueva)
  event.respondWith(networkFirst(request, DYNAMIC_CACHE));
});

// ─── Estrategias de cache ────────────────────────────────────────

/**
 * Cache First: busca en cache, si no esta va a la red y cachea.
 * Ideal para assets que no cambian (tienen hash en el nombre).
 */
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    // Offline y no esta en cache -> pagina de error
    return new Response('Offline', { status: 503 });
  }
}

/**
 * Network First: intenta la red, si falla sirve del cache.
 * Ideal para contenido dinamico que queremos fresco.
 */
async function networkFirst(request, cacheName) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;

    // Si es una pagina HTML, devolver el shell cacheado
    if (request.headers.get('accept')?.includes('text/html')) {
      const shellCached = await caches.match('/dashboard');
      if (shellCached) return shellCached;
    }

    return new Response('Offline', { status: 503 });
  }
}

/**
 * Determina si un path es un asset estatico.
 */
function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/icons/') ||
    pathname.endsWith('.js') ||
    pathname.endsWith('.css') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.jpg') ||
    pathname.endsWith('.svg') ||
    pathname.endsWith('.woff2') ||
    pathname.endsWith('.woff') ||
    pathname.endsWith('.ico')
  );
}
