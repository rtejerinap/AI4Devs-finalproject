> Detalla en esta sección los prompts principales utilizados durante la creación del proyecto, que justifiquen el uso de asistentes de código en todas las fases del ciclo de vida del desarrollo. Esperamos un máximo de 3 por sección, principalmente los de creación inicial o  los de corrección o adición de funcionalidades que consideres más relevantes.
Puedes añadir adicionalmente la conversación completa como link o archivo adjunto si así lo consideras

## Cómo leer este archivo

En este proyecto casi no hay prompts sueltos. El trabajo con IA se apoya en **contexto escrito en el repositorio** (reglas, agentes, comandos y especificaciones) que el asistente lee en cada sesión, y en **comandos cortos** que disparan un flujo ya definido. Por eso este archivo muestra, en cada sección, el comando o pedido y la regla del repositorio que lo gobierna.

Dos tipos de entrada:

- **Texto del repositorio:** fragmentos literales de los archivos de instrucciones que el asistente recibe como contexto.
- **Pedido reconstruido:** el pedido que originó un cambio, rearmado a partir de su especificación (`proposal.md`) y del historial de commits, porque la conversación original no se conservó.

## Índice

0. [Herramientas, modelos, contexto y ajustes manuales](#0-herramientas-modelos-contexto-y-ajustes-manuales)
1. [Descripción general del producto](#1-descripción-general-del-producto)
2. [Arquitectura del sistema](#2-arquitectura-del-sistema)
3. [Modelo de datos](#3-modelo-de-datos)
4. [Especificación de la API](#4-especificación-de-la-api)
5. [Historias de usuario](#5-historias-de-usuario)
6. [Tickets de trabajo](#6-tickets-de-trabajo)
7. [Pull requests](#7-pull-requests)

---

## 0. Herramientas, modelos, contexto y ajustes manuales

### 0.1. Herramientas por fase

| Fase | Herramienta | Uso |
|---|---|---|
| Análisis | Asistente de código en terminal, con OpenSpec (`/opsx:explore`, `/opsx:propose`) | Convertir una idea o un problema reportado en una propuesta con alcance, invariantes afectados y lo que queda fuera. |
| Diseño | OpenSpec (`design.md`) | Contrato de API con tabla de errores, efectos externos e impacto en datos, antes de escribir código. |
| Implementación | Asistente de código con subagentes por dominio (`/tech-lead`, `/opsx:apply`) | Un orquestador reparte las tareas a implementadores de backend, frontend e integraciones, cada uno en su rama de trabajo. |
| Pruebas | Agente `quality` y los implementadores | El agente analiza qué flujos no tienen cobertura y arma el plan; los tests los escribe quien implementa. |
| Revisión y seguridad | Comando `/constitution-check` y agente `security` | Verificación del cambio contra los principios del proyecto antes de abrir el pull request. |
| Despliegue | GitHub Actions | Lint, build y tests en cada pull request; publicación del sitio al integrar en `main`. |
| Mantenimiento | Registro de deuda técnica y servidor MCP de grafo de código | Cada problema detectado se anota con un identificador; el grafo responde qué se rompe si se toca un símbolo. |

### 0.2. Modelos

El desarrollo se hizo con Claude Code. Los modelos quedaron registrados en la co-autoría de los commits del repositorio (143 de 164 commits llevan la firma del modelo que participó):

| Modelo | Commits co-firmados |
|---|---|
| Claude Opus 4.8 | 63 |
| Claude Opus 5 | 52 |
| Claude Sonnet 4.6 | 17 |
| Claude Opus 5.5 | 7 |
| Claude Fable 5 | 4 |

Dentro del producto, el copiloto que le sugiere respuestas al asesor usa un modelo de la familia Gemini, configurable por variable de entorno.

No se usó un único modelo para todo. El modelo se elige por clase de trabajo, y el criterio está escrito en el manual de agentes del repositorio:

> | Clase de trabajo | Modelo | Por qué |
> |---|---|---|
> | Réplica mecánica de un patrón ya fijado | El económico | Mismo CRUD replicado en N entidades, misma pantalla de listado |
> | Cambio con decisión de diseño acoplada | El más capaz | Cotización, handoff, prompts de IA, migraciones — donde el orden equivocado empeora las cosas |
> | Tests que tienen que probar algo de verdad | El más capaz | Es donde peor rinde un modelo chico: escribe tests que pasan sin verificar nada |

### 0.3. Contexto avanzado armado para el asistente

- **Archivo de instrucciones del proyecto** (`CLAUDE.md`, replicado en `AGENTS.md`): qué es el producto, la regla de ruteo del trabajo, la metodología y las reglas de documentación.
- **Principios** (`docs/principles.md`): 30 invariantes numerados en cuatro grupos (negocio, arquitectura, seguridad y regulatorio). Ninguna propuesta ni pull request puede contradecirlos.
- **Configuración de OpenSpec** (`openspec/config.yaml`): inyecta el contexto del proyecto y reglas por tipo de artefacto cada vez que la IA escribe una propuesta, un diseño, una lista de tareas o una especificación.
- **Siete agentes** (`.claude/agents/`): un orquestador (`tech-lead`), tres implementadores (`backend-eng`, `frontend-eng`, `integraciones-eng`) y tres de apoyo (`quality`, `security`, `marketing-seguros`), cada uno con su dominio de archivos.
- **Comandos propios** (`.claude/commands/`): `/tech-lead`, `/constitution-check` y la familia `/opsx:*`.
- **Skills** de diseño y animación para el sitio público, y las de OpenSpec.
- **Servidor MCP de grafo de código** (`code-graph`): búsqueda por concepto, grafo de llamadas e impacto de un cambio, para no cargar archivos enteros en el contexto.

### 0.4. Ajustes manuales sobre lo que devolvió la IA

1. **La documentación decía que algo estaba hecho y no lo estaba.** El archivo de principios, escrito con ayuda de IA, declaraba implementada y con test la deduplicación de solicitudes. Al verificar el código antes de repartir otro cambio apareció que el alta decía lo contrario, de forma deliberada. Se registró como deuda, se abrió un cambio propio y, además, se corrigió la regla: la ventana de 24 horas pasó a 10 minutos y se agregó la excepción para cuando la cotización anterior falló. Esa decisión fue del productor y no del asistente.
2. **Un test en verde que no probaba nada.** Un problema del sitio se dio por cerrado porque su prueba pasaba: llamaba a la función de render directamente, mientras el build real no ejecutaba ningún render y producción entregaba la página vacía. Se reescribió la prueba para que lea el sitio ya generado y se cambió el orden de la integración continua: el build corre antes que los tests.
3. **El orquestador no puede ser un subagente.** Los subagentes no pueden lanzar otros subagentes. Un `tech-lead` despachado como subagente queda como implementador solitario: el trabajo sale, pero sin descomposición ni revisión, y nada falla de forma visible. Por eso el rol se asume en la sesión principal con un comando, y la regla quedó escrita en el manual de agentes.
4. **Verificar antes de planificar.** El procedimiento del orquestador exige comparar el estado real del código contra lo que dice la especificación y publicar la diferencia antes de repartir tareas, porque la especificación describe el pasado.
5. **Modelo más capaz para los tests.** El manual de agentes fija que los tests se escriben con el modelo más capaz, porque es donde peor rinde uno chico: escribe pruebas que pasan sin verificar nada.
---

## 1. Descripción general del producto

**Prompt 1 (texto del repositorio).** Contexto del producto que recibe la IA en cada artefacto de especificación:

```
Pucará Seguros — plataforma del productor asesor de seguros. Capta leads,
cotiza, conversa por WhatsApp, gestiona asegurados y retiene. Español en
toda la documentación.

Stack: React + Vite 4 (client/) · Node.js + Express ESM (server/, puerto 3001) ·
PostgreSQL con Prisma 5 · JWT + bcryptjs. Un solo repo (monorepo con client/
y server/).
```

**Prompt 2 (texto del repositorio).** Regla que obliga a acotar el alcance en cada propuesta:

```
proposal:
  - Escribir en español.
  - Nombrar qué partes toca el cambio (client, server, prisma, integraciones,
    infra) y, si toca varias, marcarlo como cross-cutting.
  - Listar qué invariantes de docs/principles.md (N/A/S/R) toca o debe
    respetar la feature.
  - Incluir siempre una sección "No-goals" (qué queda explícitamente fuera
    de alcance).
```

**Prompt 3 (pedido reconstruido).** Origen del cotizador por pasos:

```
/opsx:propose "Reemplazar el formulario único de la portada por un cotizador
por pasos pensado para el teléfono: el recorrido de auto tiene que
completarse en seis interacciones o menos y a lo sumo dos pasos pueden
pedir teclado."
```

---

## 2. Arquitectura del Sistema

### **2.1. Diagrama de arquitectura:**

**Prompt 1 (pedido reconstruido).**

```
Documentá cómo se conecta el asistente de WhatsApp con el backend y el panel:
un diagrama de texto con cada pieza, qué dispara a qué, y qué pasa con el
panel si el backend falla. Tiene que servir de referencia rápida.
```

**Prompt 2 (texto del repositorio).** Regla de consulta de contexto antes de leer archivos:

```
Regla: primero el grafo, leer el archivo entero es el ÚLTIMO recurso.
Flujo: ubicar con semantic_code_search → leer el símbolo puntual con show →
abrir el archivo entero solo si ninguno alcanza. Antes de un cambio, correr
impact para ver el alcance real.
```

### **2.2. Descripción de componentes principales:**

**Prompt 1 (texto del repositorio).** Reparto de dominios entre agentes, que es también el mapa de componentes:

```
- backend-eng — server/src/routes/, server/src/middleware/, server/src/config/, prisma/.
- frontend-eng — client/.
- integraciones-eng — server/src/services/** (mensajería, IA/copiloto,
  cotizador, archivos, handoff), la ruta de ingesta, y la operación.

La frontera entre backend-eng e integraciones-eng es el directorio services/:
si el cambio toca un sistema externo o la infra de deploy, es de
integraciones-eng.
```

### **2.3. Descripción de alto nivel del proyecto y estructura de ficheros**

**Prompt 1 (texto del repositorio).** Orden de trabajo que fija la estructura por capas:

```
tasks:
  - Organizar las tareas en orden bottom-up: prisma/schema.prisma y db push,
    servicio en server/src/services, ruta y validación en server/src/routes,
    pantalla o componente en client/src, integración externa, y tests.
```

### **2.4. Infraestructura y despliegue**

**Prompt 1 (pedido reconstruido).**

```
Agregá un flujo de integración continua que corra lint, build y tests en cada
push a main y en cada pull request. El build tiene que ir antes que los tests:
hay una prueba que lee el sitio ya generado y sin build no verifica nada.
```

**Prompt 2 (pedido reconstruido).**

```
El deploy del sitio tiene que publicar el empaquetado con el HTML
prerenderizado. Nombrá el script de forma explícita en el flujo para que no
dependa de qué signifique "build" el día de mañana.
```

### **2.5. Seguridad**

**Prompt 1 (texto del repositorio).** Comando que se corre antes de todo pull request:

```
/constitution-check

Verificar los invariantes de docs/principles.md sobre el diff actual.
Ejecutar antes de abrir cualquier PR. Si un invariante falla, no se abre el
PR hasta resolverlo.

No todos los invariantes aplican a todo cambio: se verifican los que el diff
toca, y se declara explícitamente cuáles quedaron fuera de alcance. Un check
que dice "todo ✅" sin decir qué miró no sirve.
```

**Prompt 2 (texto del repositorio).** Principios de seguridad que la IA tiene que respetar:

```
S1 Autenticación siempre: ningún endpoint de panel sin requireAuth; los de
   administración además con requireRol.
S2 Datos personales de clientes nunca en URLs, query params ni logs.
S3 Sin secretos en el repo. Todo lo que entra por VITE_* es público.
S6 Rate limiting en todo endpoint público.
S7 Los webhooks de ingest se autentican por X-Ingest-Token.
```

**Prompt 3 (pedido reconstruido).**

```
El avance del cotizador no puede viajar en la dirección de la página: nombre,
teléfono y correo quedarían en el historial y en los registros del servidor.
Guardalo en el dispositivo, y que el flujo siga funcionando si el
almacenamiento está bloqueado. El consentimiento no se guarda nunca.
```

### **2.6. Tests**

**Prompt 1 (texto del repositorio).** Reglas que atan cada test a un escenario de la especificación:

```
specs:
  - Cada Requirement usa lenguaje normativo (El sistema SHALL o MUST ...).
  - El nombre de cada Scenario empieza con un ID estable entre corchetes
    (por ejemplo, "[T-01] ..."); ese ID se referencia luego en los tests.
  - Incluir escenarios de límite y de error (no solo el camino feliz),
    especialmente los que blindan un invariante.
tasks:
  - Cada tarea de test debe referenciar el ID de escenario que verifica.
  - Incluir una tarea explícita de "tests de invariante" para cada principio
    que la feature toque.
```

**Prompt 2 (texto del repositorio).** Identidad del agente de calidad:

```
Dos responsabilidades:
1. Estado real de la cobertura — qué está testeado, qué no, y qué tan
   mentiroso es lo que hay.
2. Cobertura de flujos completos — detectar recorridos que atraviesan varias
   piezas y que ningún test cubre de punta a punta.

No escribe los tests. Produce el reporte y el plan; los tests los escriben
los implementadores.
```

**Prompt 3 (pedido reconstruido).**

```
Probá la ruta real de ingesta montada en Express, con Prisma reemplazado en
memoria y la mensajería en modo mock: no tiene que tocar la base ni enviar
nada. Los teléfonos de las pruebas son ficticios.
```

---

### 3. Modelo de Datos

**Prompt 1 (texto del repositorio).** Regla de diseño sobre los datos:

```
En "Decisions", incluir SIEMPRE una subsección "Impacto en datos": qué
modelos de prisma/schema.prisma se agregan o cambian, si requiere
prisma db push (corrido desde la raíz), y confirmar que no se toca el
esquema de otros sistemas.
```

**Prompt 2 (pedido reconstruido).**

```
El código de solicitud se genera contando filas y se rompe al borrar una
solicitud: deja un hueco y el siguiente alta choca con la restricción de
unicidad. Cambialo para que tome el correlativo más alto del año más uno y
reintente si dos envíos simultáneos chocan.
```

**Prompt 3 (pedido reconstruido).**

```
Volvé opcional el parámetro de aseguradora en las consultas del catálogo:
si no viene y hay una sola en el catálogo, usá esa; si hay varias, la
primera en orden alfabético; con el catálogo vacío devolvé vacío y no
inventes un nombre.
```

---

### 4. Especificación de la API

**Prompt 1 (texto del repositorio).** Regla que obliga a escribir el contrato antes del código:

```
En "Decisions", incluir SIEMPRE una subsección "Contrato de API" con método
y ruta (bajo /api/**), headers relevantes, request y response de ejemplo en
JSON, y una TABLA de errores con columnas HTTP, codigo.interno y cuándo.
Los códigos de error son claves estables, no prosa.
```

**Prompt 2 (texto del repositorio).** Regla sobre lo que la ruta dispara hacia afuera:

```
En "Decisions", incluir SIEMPRE una subsección "Efectos externos": si la
feature dispara mensajería, IA, almacenamiento de archivos o el cotizador,
definir qué se dispara, con qué payload, si es idempotente y qué pasa si
falla; si no dispara nada, escribir explícitamente "No tiene efectos
externos".
```

---

### 5. Historias de Usuario

**Prompt 1 (pedido reconstruido).** Origen del cambio de sincronización del panel, a partir de un reporte del usuario:

```
/opsx:propose "En el panel no llegan todos los mensajes de WhatsApp.
Verificá contra las conversaciones reales qué falta y por qué antes de
proponer el arreglo."
```

**Prompt 2 (pedido reconstruido).**

```
Un asesor tiene que poder tomar la conversación de un cliente desde el panel.
Mientras está tomada, el asistente no le escribe. Tomar y liberar son
acciones explícitas y quedan registradas.
```

---

### 6. Tickets de Trabajo

**Prompt 1 (texto del repositorio).** Comando que convierte una especificación en trabajo repartido:

```
/tech-lead <nombre-del-change>

1. Leer el rol y el manual de reparto.
2. Verificar que exista el change de OpenSpec. Sin change no hay
   implementación.
3. Verificar el estado real del código antes de planificar. El change
   describe el pasado.
4. Operar como tech-lead desde esta sesión. No despacharse a sí mismo como
   subagente.
5. Cerrar con la documentación obligatoria y /constitution-check antes del PR.

Antes de tocar código, publicar:
- El estado real verificado contra lo que dice el change, con la diferencia
  si la hay.
- La tabla de asignación (tarea · agente · modelo · por qué ese modelo),
  antes de lanzar, nunca después.
```

**Prompt 2 (texto del repositorio).** Regla de que no hay implementación sin especificación:

```
Sin change de OpenSpec no hay implementación. Si el trabajo no tiene un
change, el primer paso es crearlo (/opsx:propose). Única excepción: el
bugfix puntual, que igual exige entrada en el registro de deuda técnica.
```

---

### 7. Pull Requests

**Prompt 1 (pedido reconstruido).** Pull request 2, el panel en el teléfono:

```
El panel se rompe en el teléfono: las tablas se recortan, los campos hacen
zoom al tomar foco y la barra ocupa dos filas. Arreglalo de forma defensiva,
sin rediseñar, y registrá como deuda lo que encuentres y no entre en este
cambio.
```

**Prompt 2 (pedido reconstruido).** Pull request 3, adjuntos de WhatsApp:

```
El envío de un adjunto falla cuando el archivo está fuera de las carpetas
que el gateway de mensajería permite leer. Copialo a una carpeta permitida
antes de enviarlo y cubrí la función nueva con tests.
```

**Prompt 3 (texto del repositorio).** Regla de cierre de todo trabajo que termina en un pull request:

```
Antes de todo PR: /constitution-check contra docs/principles.md.
Un ❌ bloqueante = no se abre el PR.
```
