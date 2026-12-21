## Índice

0. [Ficha del proyecto](#0-ficha-del-proyecto)
1. [Descripción general del producto](#1-descripción-general-del-producto)
2. [Arquitectura del sistema](#2-arquitectura-del-sistema)
3. [Modelo de datos](#3-modelo-de-datos)
4. [Especificación de la API](#4-especificación-de-la-api)
5. [Historias de usuario](#5-historias-de-usuario)
6. [Tickets de trabajo](#6-tickets-de-trabajo)
7. [Pull requests](#7-pull-requests)

> **Modalidad de entrega: proyecto confidencial (opción B).** El código vive en un repositorio privado porque es el sistema en uso de una productora de seguros. Este fork contiene la documentación y el registro de prompts; el funcionamiento se muestra en el video. Todos los ejemplos, datos y credenciales de este documento son ficticios.

---

## 0. Ficha del proyecto

### **0.1. Tu nombre completo:**

Ricardo Tejerina Perezlindo

### **0.2. Nombre del proyecto:**

Pucará Seguros: plataforma de captación y gestión de solicitudes de seguro

### **0.3. Descripción breve del proyecto:**

Plataforma web para un productor asesor de seguros. Un interesado cotiza desde un cotizador por pasos en el sitio público y deja sus datos; cada pedido entra como una solicitud con código propio a un panel donde los asesores la siguen, conversan con el cliente por WhatsApp sin salir del panel y registran la cotización hasta el cierre.

### **0.4. URL del proyecto:**

Video de funcionamiento (2 minutos): https://drive.google.com/file/d/1pRwf77iXOzYV1CgLvO3eBd2bYd4ojHD8/view

El video muestra el sitio público y el panel de asesores sobre una instalación local con datos de prueba.

### 0.5. URL o archivo comprimido del repositorio

Repositorio privado (opción B). Este fork público contiene la documentación: https://github.com/rtejerinap/AI4Devs-finalproject

---

## 1. Descripción general del producto

### **1.1. Objetivo:**

Un productor asesor de seguros pierde ventas en dos lugares: el interesado que abandona un formulario largo, y el pedido que llega por WhatsApp y queda enterrado en el teléfono de una sola persona.

Pucará resuelve los dos. Al interesado le da un cotizador corto, pensado para el teléfono, que termina en una confirmación inmediata. Al productor y a sus asesores les da un panel único donde cada pedido es una solicitud con estado, historial, cotizaciones y la conversación completa, de modo que cualquier asesor puede retomar un caso sin depender del teléfono de otro.

Usuarios: el interesado en contratar un seguro (sitio público) y los asesores de la productora (panel, con roles ADMIN, SUPERVISOR y AGENTE).

### **1.2. Características y funcionalidades principales:**

Las cinco funcionalidades de la entrega:

1. **Cotizador por pasos en el sitio público.** El interesado elige el tipo de vehículo, la marca, el año y el modelo desde un catálogo, indica código postal y si tiene GNC, y deja nombre y teléfono con su consentimiento para el tratamiento de datos. El recorrido de auto tiene seis pasos y a lo sumo dos piden teclado; el de moto, tres. Se puede volver atrás sin perder lo cargado.
2. **Alta de la solicitud con código único.** El envío crea una solicitud `PS-AAAA-NNNN`, guarda el origen y los parámetros de campaña, y dispara un acuse de recibo por WhatsApp. La solicitud se guarda primero: si el mensaje falla, el pedido no se pierde y el fallo queda registrado.
3. **Panel de solicitudes para asesores.** Ingreso con usuario y contraseña, listado de solicitudes, detalle con cotizaciones, mensajes y notas, cambio de estado (pendiente, cotizada, enviada al cliente, en negociación, cerrada ganada o perdida) y edición de los datos de contacto. Solo un administrador puede borrar una solicitud.
4. **Conversación de WhatsApp dentro del panel.** El asesor ve el historial completo del cliente, con fotos, audios y videos, y puede tomar la conversación: mientras está tomada, el asistente automático no escribe. Al liberarla, el asistente vuelve a atender.
5. **Cotizaciones y copiloto.** Las cotizaciones que devuelve el cotizador externo entran por un webhook autenticado y quedan asociadas a la solicitud con su PDF. Un copiloto de IA le sugiere al asesor una respuesta para el cliente; la sugerencia nunca se envía sola y nunca inventa precio ni cobertura.

Fuera del alcance de esta entrega: la gestión de asegurados y pólizas y la base de conocimiento, que tienen su modelo de datos definido y sus rutas todavía sin implementar.

### **1.3. Diseño y experiencia de usuario:**

[Video de funcionamiento](https://drive.google.com/file/d/1pRwf77iXOzYV1CgLvO3eBd2bYd4ojHD8/view) (2 minutos). El video recorre, en este orden:

1. El sitio público y el cotizador por pasos hasta la confirmación con el código de solicitud.
2. El ingreso al panel y la solicitud recién creada en el listado.
3. El detalle de la solicitud: cambio de estado y una nota.
4. La conversación de WhatsApp en el panel: tomar, responder y liberar.
5. La corrida en vivo de los tests de punta a punta.

### **1.4. Instrucciones de instalación:**

Requisitos: Node.js 24, Docker y Git.

```bash
# 1. Dependencias (raíz, servidor y cliente)
npm install
npm run install:all

# 2. Base de datos local (PostgreSQL 16)
docker compose up -d

# 3. Variables de entorno
cp .env.example .env
# Editar .env: DATABASE_URL con el usuario y la contraseña del docker-compose.yml,
# y un JWT_SECRET propio. El resto de los valores de ejemplo sirven para desarrollo.

# 4. Esquema de la base (Prisma se corre desde la raíz)
npx prisma generate
npx prisma db push

# 5. Usuario de prueba para el panel
cd server
node scripts/crear-admin.mjs demo@example.com 'Demo1234!' 'Asesor Demo' ADMIN
cd ..

# 6. Levantar servidor y cliente
npm run dev
```

- Sitio público: http://localhost:5173
- Panel: http://localhost:5173/login con `demo@example.com` / `Demo1234!`
- API: http://localhost:3001

Con los valores de ejemplo, `WHATSAPP_PROVIDER="mock"` hace que los mensajes se registren en consola en lugar de enviarse, y `COTIZADOR_PROVIDER="off"` apaga el cotizador externo. Así la instalación local no envía nada a nadie.

En producción el catálogo de vehículos se importa desde otro sistema. Para la instalación local, este repositorio incluye una semilla con marcas y modelos ficticios (4 marcas, 264 modelos), que se puede correr más de una vez:

```bash
docker cp demo/seed-catalogo.sql <contenedor-de-postgres>:/tmp/seed-catalogo.sql
docker exec <contenedor-de-postgres> psql -U <usuario> -d pucara -f /tmp/seed-catalogo.sql
```

**Flujos a verificar**, con la instalación local levantada:

1. **Cotizar.** En el sitio, ir a "Cotizá ahora": Auto, marca ANDINA, un año, un modelo, sin GNC, datos de contacto y consentimiento. Al enviar aparece "Listo." con el código de la solicitud (`PS-AAAA-NNNN`).
2. **Panel.** Entrar a `/login` con el usuario de prueba. La solicitud recién creada está primera en el listado.
3. **Gestión.** Abrir la solicitud, pasar el estado a "Cotizada", escribir una nota y tocar "Guardar cambios". La nota aparece en la sección Notas.
4. **Conversación.** En el detalle, sección WhatsApp: "Tomar conversación", escribir una respuesta y enviarla con Enter, y después "Liberar". Con la mensajería en modo `mock`, el envío queda registrado y no sale a ningún teléfono.
5. **Punta a punta.** `node --test demo/e2e-flujo-principal.test.mjs` recorre los cuatro pasos anteriores por HTTP.

No hay despliegue público para la revisión, por ser la opción B: la evidencia de funcionamiento es el video.

Tests:

```bash
npm run build   # el build va antes: un test lee el sitio ya generado
npm test        # servidor (node:test) y cliente (Vitest)
```

---

## 2. Arquitectura del Sistema

### **2.1. Diagrama de arquitectura:**

```mermaid
flowchart LR
    V[Interesado<br/>navegador] --> L[Sitio público<br/>React, HTML prerenderizado]
    A[Asesor<br/>navegador] --> P[Panel<br/>React SPA]
    L -->|POST /api/solicitudes/nueva| API
    P -->|JWT| API[API REST<br/>Node.js + Express]
    API --> DB[(PostgreSQL<br/>Prisma)]
    API -->|envío de mensajes| G[Gateway de WhatsApp]
    G -->|webhook con token| API
    C[Cotizador externo] -->|webhook con token| API
    API -->|sugerencias| IA[Modelo de lenguaje]
    API -->|adjuntos y PDF| D[Almacenamiento de archivos]
    C2[Cliente<br/>WhatsApp] <--> G
```

Es un monolito modular en un solo repositorio: un cliente React y una API Express que comparten el modelo de datos de Prisma. El cliente nunca habla con la base; todo pasa por la API.

Por qué esta arquitectura: el equipo es una persona y el producto tenía que salir rápido. Un monolito con capas claras (rutas, servicios, acceso a datos) se despliega con un comando y se entiende entero. Las integraciones externas (mensajería, cotizador, IA, archivos) están aisladas en `services/`, cada una detrás de una función propia, de modo que se pueden simular en los tests y reemplazar sin tocar las rutas.

Lo que se sacrifica: no hay cola de trabajos persistente. La cotización automática corre en segundo plano dentro del mismo proceso, y si el proceso se reinicia en ese momento hay que volver a pedirla desde el panel. Las rutas acceden a Prisma directamente, sin una capa de repositorios, lo que simplifica el código y obliga a simular Prisma en los tests de integración.

### **2.2. Descripción de componentes principales:**

| Componente | Tecnología | Función |
|---|---|---|
| Sitio público | React 18, Vite 4, React Router 6 | Portada, páginas por ramo, cotizador por pasos. Se prerenderiza a HTML estático en el build para que el contenido llegue sin esperar JavaScript. |
| Panel de asesores | React 18 (misma aplicación, rutas protegidas) | Listado y detalle de solicitudes, conversación, usuarios, uso de IA. |
| API | Node.js, Express 4 (módulos ES) | Rutas REST bajo `/api`, validación, autenticación y reglas de negocio. |
| Acceso a datos | Prisma 5 sobre PostgreSQL 16 | Modelo, consultas y restricciones. |
| Autenticación | JWT (`jsonwebtoken`) y `bcryptjs` | Sesión del panel y roles. |
| Mensajería | Servicio `whatsapp` con proveedor intercambiable (`mock` en desarrollo) | Envío de mensajes y adjuntos; recepción por webhook. |
| Cotizador | Servicio `cotizador` | Encola y recibe cotizaciones del cotizador externo. |
| Copiloto | Servicio `ia` | Sugiere respuestas al asesor a partir de la conversación y la cotización. |
| Archivos | Servicio `drive` | Guarda adjuntos y PDF fuera del repositorio. |

### **2.3. Descripción de alto nivel del proyecto y estructura de ficheros**

```
├── client/                  Aplicación React
│   ├── src/pages/           Landing, Seguros, Privacidad, Admin
│   ├── src/components/      landing (incluye el cotizador), admin, ui
│   ├── src/content/         Textos y datos del sitio, separados de los componentes
│   ├── src/lib/             Cliente de la API
│   └── test/                Tests de Vitest
├── server/
│   ├── src/routes/          Una ruta por recurso: auth, solicitudes, catalogo, ingest…
│   ├── src/middleware/      requireAuth y requireRol
│   ├── src/services/        whatsapp, cotizador, ia, drive, handoff
│   ├── src/lib/             Funciones puras: avisos, catálogo, medios
│   ├── scripts/             crear-admin, import-catalogo
│   └── test/                Tests de node:test
├── prisma/schema.prisma     Modelo de datos
├── openspec/                Especificaciones: un directorio por cambio
├── docs/                    Principios, metodología, deuda técnica
├── .claude/                 Agentes, comandos y skills del asistente de código
└── .github/workflows/       Integración continua y despliegue del sitio
```

El servidor sigue una separación por capas: las rutas validan y orquestan, los servicios hablan con sistemas externos y `lib/` contiene lógica pura sin dependencias, que es la que cubren los tests unitarios.

### **2.4. Infraestructura y despliegue**

```mermaid
flowchart LR
    GH[GitHub<br/>rama main] -->|GitHub Actions:<br/>lint, build, tests| CI{CI en verde}
    CI -->|build + prerenderizado<br/>y publicación| H[Hosting estático<br/>sitio y panel]
    GH -->|git pull + reinicio del servicio| S[Servidor Linux<br/>API bajo systemd<br/>detrás de nginx]
    S --> N[(PostgreSQL gestionado)]
```

- **Integración continua:** cada push a `main` y cada pull request corre lint, build y tests en GitHub Actions. El build corre antes que los tests porque uno de ellos verifica el HTML ya generado.
- **Sitio y panel:** un flujo de GitHub Actions construye el cliente con prerenderizado y publica los archivos estáticos.
- **API:** corre como servicio de systemd detrás de nginx. El despliegue es actualizar el código y reiniciar el servicio.
- **Base de datos:** PostgreSQL gestionado en producción; PostgreSQL 16 en Docker para desarrollo.

### **2.5. Seguridad**

- **Autenticación y roles.** Toda ruta del panel exige un JWT válido (`requireAuth`); las de administración exigen además el rol (`requireRol('ADMIN')`), por ejemplo borrar una solicitud o gestionar usuarios. Las contraseñas se guardan con bcrypt.
- **Límite de peticiones en lo público.** El alta de solicitudes admite 10 envíos cada 15 minutos por origen y el login 20, con `express-rate-limit`.
- **Webhooks autenticados.** Las rutas de ingesta solo procesan peticiones con el encabezado `X-Ingest-Token` correcto. Hay un test que comprueba que sin el token la ruta responde 401.
- **Datos personales fuera de los registros.** Los teléfonos se enmascaran antes de escribirse en un log: solo quedan los últimos cuatro dígitos. También hay un test para esto.
- **Sin secretos en el repositorio.** El `.env` está excluido; `.env.example` lleva solo nombres y valores de ejemplo, y toda variable nueva se declara ahí en el mismo commit que la usa. Los archivos de clientes viven fuera del repositorio.
- **Consentimiento.** El alta rechaza un envío sin consentimiento para el tratamiento de datos y guarda esa marca en la solicitud.
- **La IA no decide.** El copiloto sugiere al asesor y no envía nada por su cuenta; los importes y coberturas que se muestran salen siempre de una cotización real.

### **2.6. Tests (Pruebas)**

| Tipo | Herramienta | Qué cubren |
|---|---|---|
| Unitarios | Vitest (cliente), `node:test` (servidor) | El reductor del cotizador y su validación, el armado del pedido, la resolución de aseguradora del catálogo, la comparación de teléfonos, los avisos a asesores, los límites de tamaño de adjuntos. |
| Integración | `node:test` | La ruta real de ingesta montada en Express, con la base simulada en memoria y la mensajería en modo `mock`: guardado de mensajes entrantes y salientes, promoción de estado en un cierre, rechazo sin token. |
| Contenido y build | Vitest | Que el HTML prerenderizado de cada ruta pública tenga contenido, contraste de colores, comportamiento responsive, textos legales y de privacidad. |
| Punta a punta | `node:test` por HTTP, contra el servidor levantado y una base PostgreSQL real | El flujo principal completo, sin simular nada del servidor: envío del cotizador, creación de la solicitud, ingreso al panel, aparición en el listado, acuse de recibo registrado, cambio de estado y nota, mensaje entrante del cliente en la conversación, tomar y liberar. El archivo está en [`demo/e2e-flujo-principal.test.mjs`](demo/e2e-flujo-principal.test.mjs). |

Ejemplos de tests, con el identificador del requisito que verifican:

- `CO-01` El recorrido de auto se completa en seis interacciones o menos y a lo sumo dos pasos piden teclado.
- `CO-04` Volver y avanzar conserva marca, año y modelo; cambiar la marca limpia solo lo que dependía de ella.
- `S7` Sin `X-Ingest-Token` la ruta de ingesta responde 401.
- Con el catálogo vacío, la resolución de aseguradora devuelve nulo: nunca inventa un nombre.

Resultado de la corrida del 21/12/2026:

- **Cliente:** 14 archivos, 450 tests, todos en verde.
- **Punta a punta:** 10 tests, todos en verde, sobre la instalación local con PostgreSQL 16 en Docker.
- **Servidor:** 5 archivos, 47 tests, todos en verde.

```
✔ [E2E-01] el cotizador sin consentimiento no crea la solicitud
✔ [E2E-02] un envio completo del cotizador crea la solicitud y devuelve su codigo
✔ [E2E-03] el panel no entrega solicitudes sin sesion
✔ [E2E-04] el asesor inicia sesion
✔ [E2E-05] la solicitud recien creada aparece en el listado del panel
✔ [E2E-06] el detalle trae el acuse de recibo registrado
✔ [E2E-07] el asesor cambia el estado y deja una nota
✔ [E2E-08] un mensaje entrante sin token de ingesta se rechaza
✔ [E2E-09] un mensaje entrante del cliente llega a la conversacion de su solicitud
✔ [E2E-10] tomar la conversacion pausa al asistente y liberarla lo reactiva
ℹ tests 10
ℹ pass 10
ℹ fail 0
```

---

## 3. Modelo de Datos

### **3.1. Diagrama del modelo de datos:**

```mermaid
erDiagram
    USUARIO ||--o{ SOLICITUD : "agente asignado"
    USUARIO ||--o{ SOLICITUD : "atiende el chat"
    USUARIO ||--o{ ASEGURADO : "agente"
    SOLICITUD ||--o{ COTIZACION : tiene
    SOLICITUD ||--o{ MENSAJE_WHATSAPP : tiene
    SOLICITUD ||--o{ NOTA : tiene
    ASEGURADO ||--o{ POLIZA : tiene
    ASEGURADO ||--o{ NOTA : tiene
    CATALOGO_MARCA ||--o{ CATALOGO_MODELO : agrupa

    USUARIO {
        string id PK "cuid"
        string email UK
        string password "hash bcrypt"
        string nombre
        string telefono "opcional"
        enum rol "ADMIN, SUPERVISOR, AGENTE"
        boolean activo
        boolean recibeAvisos
        datetime creadoEn
        datetime ultimoLogin "opcional"
    }
    SOLICITUD {
        string id PK "cuid"
        string codigo UK "PS-AAAA-NNNN"
        enum estado "8 estados"
        string origen "web, whatsapp, facebook, instagram, manual"
        enum ramo "AUTO, HOGAR, VIDA, AP, COMERCIO, OTRO"
        string nombre
        string apellido
        string telefono
        string email "opcional"
        string dni "opcional"
        json datosBien "vehículo y mensaje"
        string utmSource "opcional"
        string utmMedium "opcional"
        string utmCampaign "opcional"
        boolean consentimientoDatos
        string agenteId FK "opcional"
        boolean botPausado
        string atendidoPorId FK "opcional"
        datetime atendidoEn "opcional"
        datetime creadoEn
        datetime actualizadoEn
    }
    COTIZACION {
        string id PK "cuid"
        string solicitudId FK
        string cotizador
        enum estado "PENDIENTE, RECIBIDA, SIN_RESPUESTA, ERROR"
        string compania "opcional"
        decimal prima "10,2 opcional"
        json coberturas "opcional"
        string archivoUrl "opcional"
        string textoPersuasivo "opcional"
        datetime creadoEn
    }
    MENSAJE_WHATSAPP {
        string id PK "cuid"
        string solicitudId FK
        enum tipo "ACUSE_RECIBO, COTIZACIONES, SEGUIMIENTO_1..5, MANUAL, CHAT"
        string direccion "in u out"
        enum estado "PENDIENTE, ENVIADO, ENTREGADO, LEIDO, ERROR"
        string contenido
        string mediaUrl "opcional"
        string mediaType "opcional"
        string whatsappId UK "opcional"
        datetime enviadoEn "opcional"
        datetime creadoEn
    }
    NOTA {
        string id PK "cuid"
        string contenido
        string solicitudId FK "opcional"
        string aseguradoId FK "opcional"
        datetime creadoEn
    }
    ASEGURADO {
        string id PK "cuid"
        string nombre
        string apellido
        string telefono
        string agenteId FK
        datetime creadoEn
    }
    POLIZA {
        string id PK "cuid"
        string aseguradoId FK
        enum ramo
        string compania
        string numeroPoliza "opcional"
        decimal prima "10,2 opcional"
        datetime fechaInicio
        datetime fechaVencimiento
        enum estado "ACTIVA, VENCIDA, CANCELADA, EN_RENOVACION"
    }
    CATALOGO_MARCA {
        bigint id PK "autoincremental"
        string aseguradora
        string nombre
        boolean activo
    }
    CATALOGO_MODELO {
        bigint id PK "autoincremental"
        bigint marcaId FK
        string aseguradora
        int anio
        string nombre
        boolean activo
    }
```

Completan el modelo dos tablas sin relaciones: `Documento` (base de conocimiento) y `Configuracion` (pares clave y valor).

### **3.2. Descripción de entidades principales:**

**Solicitud** (`solicitudes`). Es el centro del sistema: un pedido de cotización de un interesado.

- `id` cuid, clave primaria. `codigo` único y no nulo, con formato `PS-AAAA-NNNN`, correlativo por año. Se genera a partir del correlativo más alto existente más uno, y el alta reintenta si dos envíos simultáneos chocan contra la restricción de unicidad.
- `estado` es un enumerado con valor inicial `PENDIENTE`: `PENDIENTE`, `ENVIADA_COTIZADOR`, `COTIZADA`, `ENVIADA_CLIENTE`, `NEGOCIACION`, `CERRADA_GANADA`, `CERRADA_PERDIDA`, `DUPLICADA`.
- `ramo` enumerado no nulo. `nombre`, `apellido` y `telefono` no nulos; `email` y `dni` opcionales.
- `datosBien` JSON opcional con el vehículo elegido en el cotizador y el mensaje libre.
- `consentimientoDatos` booleano, falso por defecto; el alta pública solo guarda solicitudes con consentimiento.
- `agenteId` clave foránea opcional a `Usuario` (asesor asignado). `atendidoPorId` clave foránea opcional a `Usuario` (quién tiene tomada la conversación), junto con `botPausado` y `atendidoEn`.
- Relaciones uno a muchos con `Cotizacion`, `MensajeWhatsApp` y `Nota`. No hay borrado en cascada: el borrado, reservado al rol ADMIN, elimina los hijos dentro de una transacción.

**Usuario** (`usuarios`). Un asesor con acceso al panel. `email` único; `password` guarda el hash de bcrypt; `rol` enumerado con valor inicial `AGENTE`; `activo` permite dar de baja sin borrar; `recibeAvisos` decide si recibe los avisos de casos nuevos.

**Cotizacion** (`cotizaciones`). Una respuesta del cotizador para una solicitud. `solicitudId` clave foránea no nula. `prima` decimal (10,2). `coberturas` JSON. `archivoUrl` apunta al PDF. Una cotización enviada no se reescribe: una corrección es una cotización nueva.

**MensajeWhatsApp** (`mensajes_whatsapp`). Cada mensaje de la conversación de una solicitud. `direccion` distingue entrante y saliente; `whatsappId` es único y opcional, y evita guardar dos veces el mismo mensaje cuando el webhook reintenta; `mediaUrl` y `mediaType` describen el adjunto.

**CatalogoMarca y CatalogoModelo** (`catalogo_marcas`, `catalogo_modelos`). El catálogo de vehículos del cotizador. `CatalogoMarca` tiene unicidad compuesta sobre (`aseguradora`, `nombre`) e índice por `aseguradora`. `CatalogoModelo` tiene clave foránea `marcaId` e índices sobre (`aseguradora`, `marcaId`, `anio`) y sobre `nombre`, que son las consultas que hace el cotizador en cada paso.

**Asegurado y Poliza** (`asegurados`, `polizas`). Definidas en el modelo para la etapa siguiente del producto; sus rutas todavía no están implementadas.

---

## 4. Especificación de la API

```yaml
openapi: 3.0.3
info:
  title: Pucará Seguros API
  version: 1.0.0
servers:
  - url: http://localhost:3001/api
paths:
  /solicitudes/nueva:
    post:
      summary: Alta pública de una solicitud desde el cotizador
      description: >
        Ruta pública con límite de 10 peticiones cada 15 minutos. Guarda la
        solicitud, registra el acuse de recibo y, si el cotizador está activo
        y el ramo es auto, encola la cotización en segundo plano.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [nombre, telefono, ramo, consentimiento]
              properties:
                nombre: { type: string, example: "Ana Gómez" }
                telefono: { type: string, example: "3875550100" }
                email: { type: string, format: email }
                ramo: { type: string, example: "auto" }
                mensaje: { type: string }
                consentimiento: { type: boolean, example: true }
                origen:
                  type: string
                  enum: [web, whatsapp, facebook, instagram, manual]
                vehiculo:
                  type: object
                  properties:
                    marca: { type: string, example: "Marca Demo" }
                    anio: { type: integer, example: 2020 }
                    modelo: { type: string, example: "Modelo Demo 1.6" }
                    cp: { type: string, example: "4400" }
                    gnc: { type: boolean, example: false }
                utm:
                  type: object
                  properties:
                    source: { type: string }
                    medium: { type: string }
                    campaign: { type: string }
      responses:
        "201":
          description: Solicitud creada
          content:
            application/json:
              schema:
                type: object
                properties:
                  ok: { type: boolean, example: true }
                  codigo: { type: string, example: "PS-2026-0042" }
        "400":
          description: >
            Faltan campos obligatorios, falta el consentimiento, o falta el
            código postal en una cotización de auto.
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Error" }
        "429":
          description: Se superó el límite de envíos
  /auth/login:
    post:
      summary: Ingreso al panel
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [email, password]
              properties:
                email: { type: string, format: email, example: "demo@example.com" }
                password: { type: string, example: "Demo1234!" }
      responses:
        "200":
          description: Sesión iniciada
          content:
            application/json:
              schema:
                type: object
                properties:
                  token: { type: string, description: JWT }
                  usuario:
                    type: object
                    properties:
                      id: { type: string }
                      email: { type: string }
                      nombre: { type: string }
                      rol: { type: string, enum: [ADMIN, SUPERVISOR, AGENTE] }
        "400":
          description: Falta el email o la contraseña
        "401":
          description: Credenciales inválidas o usuario inactivo
  /solicitudes/{id}:
    patch:
      summary: Cambia el estado o los datos de contacto y, opcionalmente, agrega una nota
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: string }
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                estado:
                  type: string
                  enum: [PENDIENTE, ENVIADA_COTIZADOR, COTIZADA, ENVIADA_CLIENTE,
                         NEGOCIACION, CERRADA_GANADA, CERRADA_PERDIDA, DUPLICADA]
                nota: { type: string }
                nombre: { type: string }
                apellido: { type: string }
                email: { type: string }
                dni: { type: string }
                telefono: { type: string }
      responses:
        "200":
          description: La solicitud actualizada, con sus cotizaciones, mensajes y notas
        "400":
          description: Estado inválido, email inválido, o nombre o teléfono vacíos
        "401":
          description: Falta el token o está vencido
        "404":
          description: Solicitud no encontrada
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  schemas:
    Error:
      type: object
      properties:
        error: { type: string, example: "Faltan campos obligatorios" }
```

Ejemplo de alta:

```bash
curl -X POST http://localhost:3001/api/solicitudes/nueva \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Ana Gómez","telefono":"3875550100","ramo":"auto","consentimiento":true,
       "vehiculo":{"marca":"Marca Demo","anio":2020,"modelo":"Modelo Demo 1.6","cp":"4400","gnc":false}}'
```

```json
{ "ok": true, "codigo": "PS-2026-0042" }
```

---

## 5. Historias de Usuario

**Historia de Usuario 1: cotizar desde el teléfono**

Como persona interesada en asegurar mi auto, quiero pedir una cotización en pocos pasos desde el teléfono, para no abandonar a mitad de un formulario largo.

Criterios de aceptación:

- Dado que entro al cotizador, cuando elijo tipo de vehículo, marca, año y modelo desde las opciones, entonces llego al paso de contacto en cinco avances o menos.
- Dado que estoy en cualquier paso, cuando vuelvo atrás y avanzo de nuevo, entonces conservo lo que había elegido.
- Dado que cambio la marca, cuando avanzo, entonces el año y el modelo se limpian y el resto se conserva.
- Dado que no acepto el tratamiento de mis datos, cuando envío, entonces el pedido no se registra y veo por qué.
- Dado que envío el pedido completo, entonces veo una confirmación con mi código de solicitud.

Prioridad: alta. Estimación: 8 puntos.

**Historia de Usuario 2: seguir cada pedido en un solo lugar**

Como asesor, quiero ver todas las solicitudes en un panel y cambiarles el estado, para saber qué está pendiente y qué ya se cerró sin revisar el teléfono.

Criterios de aceptación:

- Dado que no inicié sesión, cuando abro una ruta del panel, entonces soy enviado al login.
- Dado que inicié sesión, cuando abro el panel, entonces veo las solicitudes de la más nueva a la más vieja con su código, ramo, origen y estado.
- Dado que abro una solicitud, entonces veo sus cotizaciones, sus mensajes y sus notas.
- Dado que cambio el estado o agrego una nota, entonces el cambio queda guardado y lo ve cualquier otro asesor.
- Dado que mi rol no es ADMIN, cuando intento borrar una solicitud, entonces la API responde 403.

Prioridad: alta. Estimación: 5 puntos.

**Historia de Usuario 3: tomar una conversación sin pisarse con el asistente**

Como asesor, quiero tomar la conversación de WhatsApp de un cliente desde el panel, para atenderlo yo sin que el asistente automático le escriba al mismo tiempo.

Criterios de aceptación:

- Dado que abro una solicitud, entonces veo la conversación completa del cliente, con sus adjuntos.
- Dado que tomo la conversación, entonces el asistente deja de responderle a ese cliente y queda registrado quién la tomó y cuándo.
- Dado que libero la conversación, entonces el asistente vuelve a atender.

Prioridad: media. Estimación: 8 puntos.

---

## 6. Tickets de Trabajo

**Ticket 1 (backend): alta pública de solicitudes con código único y acuse**

- **Descripción.** Implementar `POST /api/solicitudes/nueva`, la ruta que recibe el envío del cotizador.
- **Detalle técnico.**
  - Validar `nombre`, `telefono` y `ramo` como obligatorios, exigir `consentimiento`, y exigir código postal de cuatro dígitos cuando el ramo es auto y viene un vehículo.
  - Normalizar el teléfono a solo dígitos, separar nombre y apellido, y mapear el ramo del formulario al enumerado `RamoSeguro`.
  - Generar `codigo` como `PS-AAAA-NNNN` tomando el correlativo más alto del año más uno. Reintentar hasta cinco veces ante el error de unicidad `P2002`.
  - Guardar la solicitud **antes** de enviar el acuse. Registrar el mensaje como `ENVIADO` o `ERROR` según el resultado, sin que un fallo de mensajería rompa la respuesta.
  - Si el cotizador está activo y están marca, año, modelo y código postal, encolar la cotización sin bloquear la respuesta.
  - Responder `201` con `{ ok, codigo }`.
  - Aplicar un límite de 10 peticiones cada 15 minutos.
- **Criterios de aceptación.** Un envío válido devuelve 201 y un código nuevo. Sin consentimiento devuelve 400. Dos envíos simultáneos no devuelven el mismo código. Con la mensajería caída, la solicitud queda guardada y el mensaje registrado con estado `ERROR`.
- **Tests.** Integración sobre la ruta con la base simulada y la mensajería en modo `mock`.
- **Estimación.** 5 puntos.

**Ticket 2 (frontend): cotizador por pasos**

- **Descripción.** Reemplazar el formulario único de la portada por un cotizador por pasos, pensado para el teléfono.
- **Detalle técnico.**
  - Modelar el recorrido con un reductor (`reductor.js`) cuyo estado inicial arranca en el paso `tipo`. El recorrido de auto tiene seis pasos; el de moto, tres, y no incluye GNC.
  - Separar la validación (`validacion.js`), el armado del pedido (`payload.js`), los textos (`textos.js`) y las consultas al catálogo (`catalogo.js`) del componente.
  - Guardar el avance en el navegador (`persistencia.js`) para que recargar no pierda lo cargado.
  - Al cambiar un dato, limpiar solo los que dependen de él.
  - Las opciones se eligen tocando; a lo sumo dos pasos piden teclado.
- **Criterios de aceptación.** Los de la historia 1.
- **Tests.** Unitarios del reductor, la validación y el armado del pedido, identificados como `CO-01` a `CO-04`.
- **Estimación.** 8 puntos.

**Ticket 3 (base de datos): catálogo de vehículos**

- **Descripción.** Crear las tablas del catálogo de marcas y modelos que consulta el cotizador, con los índices que esas consultas necesitan.
- **Detalle técnico.**
  - `catalogo_marcas`: `id` bigint autoincremental, `aseguradora`, `nombre`, `activo`. Unicidad compuesta sobre (`aseguradora`, `nombre`) e índice por `aseguradora`.
  - `catalogo_modelos`: `id` bigint autoincremental, `marcaId` clave foránea, `aseguradora`, `anio` entero, `nombre`, `activo`. Índice compuesto sobre (`aseguradora`, `marcaId`, `anio`) para listar años y modelos de una marca, e índice sobre `nombre` para la búsqueda por texto.
  - Habilitar la extensión `pg_trgm` para la búsqueda aproximada por nombre.
  - Script de importación idempotente: se puede volver a correr sin duplicar filas.
  - Aplicar el cambio con `prisma db push` desde la raíz del proyecto.
- **Criterios de aceptación.** Listar marcas, años y modelos responde usando los índices. Correr la importación dos veces deja la misma cantidad de filas. Con el catálogo vacío, la API devuelve listas vacías y no inventa una aseguradora.
- **Tests.** Unitarios de la resolución de aseguradora y de las claves de caché.
- **Estimación.** 3 puntos.

---

## 7. Pull Requests

**Pull Request 1: cotizador por pasos y rediseño del sitio público (#1)**

- **Rama:** `feat/catalogo-aseguradora-opcional`. Integrada el 10/09/2026.
- **Qué cambia.** Reemplaza el formulario único por el cotizador por pasos, vuelve opcional el parámetro de aseguradora del catálogo, incorpora el sistema de diseño del sitio público y el prerenderizado a HTML estático, y mueve las exclusiones de cobertura de la portada a las páginas de cada ramo.
- **Tamaño.** 144 archivos, 15.688 líneas agregadas y 1.784 quitadas. Es el cambio más grande del proyecto y agrupa varios cambios de especificación trabajados en ramas paralelas.
- **Verificación.** Tests unitarios del cotizador y del catálogo, y un test que comprueba que cada ruta pública prerenderizada tiene contenido.

**Pull Request 2: el panel en el teléfono (#2)**

- **Rama:** `fix/admin-movil-defensivo`. Integrada el 16/09/2026.
- **Qué cambia.** Hace desplazables las tablas del panel en lugar de recortarlas, lleva a 1 rem todo campo que recibe foco para que el navegador del teléfono no haga zoom, comprime la barra superior a una fila, corrige desbordes de grillas y textos largos, y reemplaza el alto de `100vh` por un patrón con respaldo.
- **Tamaño.** 5 archivos, 163 líneas agregadas y 37 quitadas.
- **Verificación.** El cambio toca solo estilos y dos pantallas del panel; durante el trabajo se registraron dos deudas técnicas nuevas en el archivo de deuda.

**Pull Request 3: adjuntos de WhatsApp que no llegaban (#5)**

- **Rama:** `fix/adjunto-whatsapp-fuera-de-allowlist`. Integrada el 16/09/2026.
- **Qué cambia.** El envío de un adjunto fallaba cuando el archivo estaba fuera de las carpetas que el gateway de mensajería permite leer. El cambio copia el adjunto a una carpeta permitida antes de enviarlo.
- **Tamaño.** 5 archivos, 257 líneas agregadas y 29 quitadas.
- **Verificación.** El PR agrega un archivo de tests unitarios para la nueva función de manejo de medios (87 líneas).
