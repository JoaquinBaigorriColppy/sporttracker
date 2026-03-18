# SportTracker - Documentacion de Arquitectura

## Indice
1. [Por que Monorepo?](#1-por-que-monorepo)
2. [Stack Tecnologico](#2-stack-tecnologico)
3. [Seguridad](#3-seguridad)
4. [Estructura del Proyecto](#4-estructura-del-proyecto)
5. [Base de Datos](#5-base-de-datos)
6. [Autenticacion](#6-autenticacion)
7. [PWA](#7-pwa)
8. [Decisiones de Diseno](#8-decisiones-de-diseno)

---

## 1. Por que Monorepo?

Elegimos monorepo (un solo repositorio con frontend y backend) por estas razones:

- **Tipos compartidos**: Frontend y backend usan TypeScript. Con un monorepo podemos tener
  un paquete `shared/` con interfaces y enums que ambos consumen. Si cambias un tipo en el
  backend, el frontend se entera inmediatamente (no hay desincronizacion de contratos).

- **Un solo PR, un solo deploy**: Cuando un feature toca frontend y backend (ej: agregar
  un campo nuevo a "carreras"), todo va en un solo commit/PR. No hay que coordinar deploys
  entre dos repos.

- **npm workspaces**: Node soporta workspaces nativamente. Cada carpeta (frontend/, backend/)
  tiene su propio package.json, pero comparten un solo node_modules en la raiz para
  dependencias comunes. Esto ahorra espacio y evita conflictos de versiones.

- **DX (Developer Experience)**: Un solo `git clone`, un solo lugar para buscar codigo,
  un solo CI/CD pipeline.

**Cuando NO usar monorepo**: Si el equipo de frontend y backend son equipos separados con
ciclos de release independientes, o si el proyecto crece a +50 microservicios, un monorepo
puede ser contraproducente. Para nuestro caso (1 frontend + 1 backend + shared types) es ideal.

---

## 2. Stack Tecnologico

| Capa | Tecnologia | Por que |
|------|-----------|---------|
| Frontend | Next.js 15 + React 19 | SSR, App Router, middleware de auth, excelente DX |
| Estilos | Tailwind CSS 4 | Utility-first, rapido para prototipar, responsive nativo |
| Backend | NestJS 11 | Arquitectura modular (modulos/servicios/controladores), decoradores, DI, excelente para APIs REST |
| ORM | TypeORM | Integrado con NestJS, migraciones, soporte PostgreSQL nativo |
| DB | PostgreSQL | Relacional, JSONB para datos flexibles (distancias), arrays nativos, robusto |
| Auth | JWT + bcrypt | Stateless, escalable, cookies httpOnly para seguridad |
| PWA | next-pwa | Convierte la app Next.js en instalable (APK/iOS) |
| Deploy | Vercel (front) + Railway (back) | Vercel es nativo para Next.js; Railway soporta NestJS como servidor persistente |

---

## 3. Seguridad

### 3.1 Sanitizacion de Formularios (Frontend)

**Que es sanitizar?** Es limpiar los datos que el usuario ingresa antes de enviarlos
al servidor. Previene ataques como:

- **XSS (Cross-Site Scripting)**: Un usuario malicioso escribe `<script>alert('hack')</script>`
  en un campo de texto. Si no sanitizamos, ese script se ejecutaria en el navegador de
  otros usuarios que vean ese contenido.

- **SQL Injection**: Un usuario escribe `'; DROP TABLE users; --` en un campo. Si el
  backend concatena eso directo en una query SQL, borra la tabla.

**Como lo implementamos:**

```
FRONTEND (primera linea de defensa)
  |
  |-- Validacion de tipos: TypeScript verifica que los datos sean del tipo correcto
  |-- Validacion de formato: Expresiones regulares para email, longitudes maximas, etc.
  |-- Escape de HTML: React lo hace automaticamente al renderizar con JSX
  |     (React escapa todo lo que pones en {variable}, no permite HTML crudo)
  |-- Libreria de validacion: Usamos validacion nativa + patterns HTML5
  |
BACKEND (segunda linea de defensa - LA MAS IMPORTANTE)
  |
  |-- class-validator: Decoradores como @IsEmail(), @MinLength(), @IsEnum()
  |     que validan cada campo del DTO (Data Transfer Object) antes de que
  |     llegue al controlador.
  |-- class-transformer: Transforma y limpia los datos (ej: trim de espacios)
  |-- ValidationPipe global: NestJS rechaza automaticamente cualquier request
  |     que no pase la validacion, devolviendo un 400 Bad Request.
  |-- TypeORM parametrizado: NUNCA concatenamos SQL. TypeORM usa parametros
  |     preparados ($1, $2, etc.) que previenen SQL Injection por diseno.
  |-- Helmet: Headers HTTP de seguridad (X-Content-Type-Options, etc.)
  |-- CORS: Solo permite requests desde nuestro dominio frontend.
  |-- Rate Limiting: Limita intentos de login para prevenir fuerza bruta.
```

**Regla de oro**: NUNCA confiar en el frontend. Un atacante puede saltar toda validacion
del navegador enviando requests directos con curl/Postman. Por eso el backend SIEMPRE
valida todo, aunque el frontend ya lo haya validado.

### 3.2 Autenticacion

```
1. Usuario envia email + password al frontend
2. Frontend llama a Next.js API route /api/auth/login (mismo dominio)
3. Next.js API route llama al backend NestJS /auth/login
4. NestJS verifica password con bcrypt.compare()
5. NestJS genera JWT (access token + refresh token)
6. Next.js API route guarda el JWT en una cookie httpOnly
7. El navegador envia la cookie automaticamente en cada request

Por que cookies httpOnly y no localStorage?
- httpOnly: JavaScript NO puede leer la cookie (protege contra XSS)
- Secure: Solo se envia por HTTPS
- SameSite=Lax: Protege contra CSRF (Cross-Site Request Forgery)
- Si un atacante inyecta JS en la pagina, NO puede robar el token
```

### 3.3 Passwords

```
- Hasheamos con bcrypt (10 salt rounds)
- bcrypt es lento A PROPOSITO: si alguien roba la DB, le costaria
  anos descifrar los passwords por fuerza bruta
- NUNCA guardamos el password en texto plano
- NUNCA enviamos el hash al frontend
```

### 3.4 Headers HTTP (Helmet)

```
Helmet agrega estos headers automaticamente:
- X-Content-Type-Options: nosniff  (previene MIME sniffing)
- X-Frame-Options: DENY            (previene clickjacking con iframes)
- X-XSS-Protection: 1; mode=block  (filtro XSS del navegador)
- Strict-Transport-Security         (fuerza HTTPS)
- Content-Security-Policy           (controla que recursos se pueden cargar)
```

---

## 4. Estructura del Proyecto

```
sporttracker/
├── package.json                 # Raiz del monorepo (npm workspaces)
├── ARQUITECTURA.md              # Este archivo
├── .gitignore
├── .env.example
│
├── frontend/                    # Next.js 15 + React 19 + TypeScript
│   ├── app/
│   │   ├── (auth)/              # Grupo de rutas para login/register
│   │   │   ├── layout.tsx       # Layout con imagen deportiva
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (dashboard)/         # Grupo de rutas protegidas
│   │   │   ├── layout.tsx       # Sidebar + Header + UserMenu
│   │   │   └── dashboard/
│   │   │       ├── page.tsx     # Home
│   │   │       ├── calendario/
│   │   │       ├── historial/
│   │   │       ├── records/
│   │   │       ├── equipos/
│   │   │       └── perfil/
│   │   ├── api/                 # API routes (proxy al backend)
│   │   │   └── auth/
│   │   ├── layout.tsx           # Root layout (PWA meta, fuentes)
│   │   └── page.tsx             # Landing -> redirect a /dashboard
│   ├── components/              # Componentes reutilizables
│   ├── lib/                     # Utilidades (API client, auth helpers)
│   ├── hooks/                   # Custom hooks
│   └── middleware.ts            # Proteccion de rutas (lee cookie JWT)
│
├── backend/                     # NestJS 11
│   └── src/
│       ├── auth/                # Modulo de autenticacion
│       ├── users/               # Modulo de usuarios
│       ├── races/               # Modulo de carreras (calendario + historial)
│       ├── teams/               # Modulo de equipos
│       ├── news/                # Modulo de noticias
│       ├── scraper/             # Modulo de scraping
│       ├── import/              # Modulo de importacion (Excel/Sheets)
│       ├── stats/               # Modulo de estadisticas
│       └── common/              # Guards, decorators, filters, pipes
│
└── shared/                      # Tipos compartidos entre front y back
    └── types/
```

**Route Groups en Next.js** - Los parentesis `(auth)` y `(dashboard)` son "route groups":
agrupan rutas que comparten un layout sin afectar la URL. Asi `/login` usa el layout con
imagen deportiva, y `/dashboard` usa el layout con sidebar, sin que la URL sea `/auth/login`.

---

## 5. Base de Datos

### Diagrama de Relaciones

```
users ──────────────── race_history (1:N - un usuario tiene muchas carreras)
  |                         |
  |                         └── races_calendar (N:1 - una carrera del historial puede
  |                                                    vincularse a un evento del calendario)
  |
  ├── teams (1:N via created_by)
  |     |
  |     └── team_members (N:M - usuarios pertenecen a equipos)
  |           |
  |           └── team_race_signups (N:M - miembros se anotan a carreras del equipo)
  |
  └── races_calendar (1:N via created_by - carreras creadas manualmente)

news_cache (independiente - noticias scrapeadas)
```

### Por que JSONB para distancias?

Las carreras pueden tener multiples distancias (ej: un evento tiene 5K, 10K y 21K).
En vez de crear una tabla separada `race_distances`, usamos JSONB:

```json
[
  {"distance": 5, "unit": "km", "label": "5K"},
  {"distance": 10, "unit": "km", "label": "10K"},
  {"distance": 21.1, "unit": "km", "label": "Media Maraton"}
]
```

Ventajas: menos JOINs, mas simple de consultar, PostgreSQL puede indexar JSONB.
Desventaja: no se puede hacer foreign key a una distancia individual (no lo necesitamos).

---

## 6. Autenticacion - Flujo Completo

```
┌─────────┐     ┌──────────────┐     ┌──────────────┐     ┌────────────┐
│ Browser  │────>│ Next.js App  │────>│ Next.js API  │────>│  NestJS    │
│          │     │ (React)      │     │ Route /api/* │     │  Backend   │
└─────────┘     └──────────────┘     └──────────────┘     └────────────┘
     │                                      │                     │
     │  1. Usuario llena form               │                     │
     │  2. Submit a /api/auth/login ───────>│                     │
     │                                      │  3. Forward a ─────>│
     │                                      │     NestJS           │
     │                                      │                     │  4. Valida
     │                                      │                     │     credentials
     │                                      │  5. JWT response <──│
     │                                      │                     │
     │  6. Set-Cookie: httpOnly <───────────│                     │
     │                                      │                     │
     │  7. Redirect a /dashboard            │                     │
     │                                      │                     │
     │  8. Requests con cookie ────────────>│  9. Lee cookie ────>│ 10. Valida JWT
     │                                      │     forward          │     retorna data
```

---

## 7. PWA (Progressive Web App)

**Que es?** Una PWA es una web que se puede "instalar" en el celular como si fuera
una app nativa. Aparece en el home screen con su icono, se abre sin la barra del navegador,
y puede funcionar offline (parcialmente).

**Como funciona?**
1. `manifest.json` le dice al navegador: "esta web es instalable, este es su nombre,
   icono, color, y como debe mostrarse"
2. Un Service Worker (script que corre en segundo plano) cachea recursos para que
   la app cargue rapido e incluso funcione sin conexion
3. El navegador muestra un banner "Agregar a pantalla de inicio"

**Limitacion en iOS**: Apple tiene restricciones con PWAs (no hay push notifications
en versiones viejas, el cache se borra despues de semanas de no uso). Para una experiencia
completa en iOS, en el futuro se podria envolver la PWA con Capacitor para generar
un .ipa real.

---

## 8. Decisiones de Diseno

### Por que NestJS y no Express directo?

Express es minimalista: te da un servidor y vos armás todo. NestJS esta sobre Express
pero agrega:
- **Modulos**: organizacion clara del codigo (auth.module, users.module, etc.)
- **Inyeccion de dependencias**: no creas instancias manualmente, NestJS las maneja
- **Decoradores**: @Controller, @Get, @Post, @Body, @UseGuards hacen el codigo mas declarativo
- **Validacion integrada**: con ValidationPipe + class-validator
- **Estructura opinada**: todos los proyectos NestJS se ven similar, facil de mantener

### Por que TypeORM y no Prisma?

Ambos son excelentes. Elegimos TypeORM porque:
- Se integra nativamente con NestJS (@nestjs/typeorm)
- Usa decoradores (consistente con el estilo NestJS)
- Migraciones integradas
- Mas maduro con PostgreSQL features como JSONB y arrays

### Por que Tailwind y no Material UI / Chakra?

- Mas liviano (solo incluye los estilos que usas)
- Mas flexible (no estas atado a un sistema de diseno predefinido)
- Perfecto para PWA (bundle mas pequeno = carga mas rapida en mobile)
- Responsive de fabrica con prefijos como `md:`, `lg:`
