// Test de punta a punta del flujo principal de Pucara.
//
// Recorre el sistema real por HTTP, contra el servidor levantado y la base de
// la demo: envio del cotizador -> solicitud creada -> ingreso al panel ->
// la solicitud aparece -> cambio de estado y nota -> mensaje entrante del
// cliente -> tomar y liberar la conversacion.
//
// No simula nada del servidor. La mensajeria esta en modo "mock" por el .env
// de la demo, asi que no se envia nada a nadie.
//
// Uso, con `npm run dev` corriendo en otra ventana:
//   node --test e2e-flujo-principal.test.mjs

import { test, before } from 'node:test';
import assert from 'node:assert/strict';

const API = process.env.API_URL || 'http://localhost:3001/api';
const EMAIL = process.env.DEMO_EMAIL || 'demo@example.com';
const CLAVE = process.env.DEMO_PASSWORD || 'Demo1234!';
const INGEST_TOKEN = process.env.INGEST_TOKEN || 'token-demo-local';

// Telefono ficticio distinto en cada corrida, para no mezclar conversaciones.
const TEL = '38755' + String(Date.now()).slice(-5);
const NOMBRE = 'Prueba Extremo';

const estado = { codigo: null, id: null, token: null };

async function pedir(ruta, { metodo = 'GET', cuerpo, token, cabeceras = {} } = {}) {
  const res = await fetch(API + ruta, {
    method: metodo,
    headers: {
      ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...cabeceras,
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* respuesta sin cuerpo */ }
  return { status: res.status, json };
}

before(async () => {
  try {
    await fetch(API + '/auth/me');
  } catch {
    throw new Error(`No hay servidor en ${API}. Levantalo con "npm run dev" y volve a correr el test.`);
  }
});

test('[E2E-01] el cotizador sin consentimiento no crea la solicitud', async () => {
  const r = await pedir('/solicitudes/nueva', {
    metodo: 'POST',
    cuerpo: { nombre: NOMBRE, telefono: TEL, ramo: 'auto', consentimiento: false },
  });
  assert.equal(r.status, 400);
  assert.match(r.json.error, /consentimiento/i);
});

test('[E2E-02] un envio completo del cotizador crea la solicitud y devuelve su codigo', async () => {
  const r = await pedir('/solicitudes/nueva', {
    metodo: 'POST',
    cuerpo: {
      nombre: NOMBRE,
      telefono: TEL,
      ramo: 'auto',
      consentimiento: true,
      origen: 'web',
      vehiculo: {
        marca: 'ANDINA', anio: 2020, modelo: 'ANDINA SEDAN 1.6 4P',
        cp: '4400', gnc: false, nombreCompleto: 'ANDINA SEDAN 1.6 4P 2020',
      },
      utm: { source: 'e2e', medium: 'test', campaign: 'entrega-final' },
    },
  });
  assert.equal(r.status, 201);
  assert.equal(r.json.ok, true);
  assert.match(r.json.codigo, /^PS-\d{4}-\d{4}$/);
  estado.codigo = r.json.codigo;
});

test('[E2E-03] el panel no entrega solicitudes sin sesion', async () => {
  const r = await pedir('/solicitudes');
  assert.equal(r.status, 401);
});

test('[E2E-04] el asesor inicia sesion', async () => {
  const mal = await pedir('/auth/login', { metodo: 'POST', cuerpo: { email: EMAIL, password: 'clave-incorrecta' } });
  assert.equal(mal.status, 401);

  const r = await pedir('/auth/login', { metodo: 'POST', cuerpo: { email: EMAIL, password: CLAVE } });
  assert.equal(r.status, 200);
  assert.ok(r.json.token, 'el login devuelve un token');
  assert.equal(r.json.usuario.email, EMAIL);
  estado.token = r.json.token;
});

test('[E2E-05] la solicitud recien creada aparece en el listado del panel', async () => {
  const r = await pedir('/solicitudes', { token: estado.token });
  assert.equal(r.status, 200);
  const fila = r.json.data.find((s) => s.codigo === estado.codigo);
  assert.ok(fila, `la solicitud ${estado.codigo} esta en el listado`);
  assert.equal(fila.estado, 'PENDIENTE');
  assert.equal(fila.ramo, 'AUTO');
  assert.equal(fila.origen, 'web');
  assert.equal(fila.nombre, 'Prueba');
  assert.equal(fila.apellido, 'Extremo');
  assert.equal(fila.telefono, TEL);
  assert.equal(fila.consentimientoDatos, true);
  assert.equal(fila.utmSource, 'e2e');
  assert.equal(fila.datosBien.vehiculo.marca, 'ANDINA');
  estado.id = fila.id;
});

test('[E2E-06] el detalle trae el acuse de recibo registrado', async () => {
  const r = await pedir(`/solicitudes/${estado.id}`, { token: estado.token });
  assert.equal(r.status, 200);
  const acuse = r.json.mensajes.find((m) => m.tipo === 'ACUSE_RECIBO');
  assert.ok(acuse, 'el alta registro el acuse de recibo');
  assert.equal(acuse.estado, 'ENVIADO');
  assert.match(acuse.contenido, /Recibimos tu solicitud/);
});

test('[E2E-07] el asesor cambia el estado y deja una nota', async () => {
  const invalido = await pedir(`/solicitudes/${estado.id}`, {
    metodo: 'PATCH', token: estado.token, cuerpo: { estado: 'INEXISTENTE' },
  });
  assert.equal(invalido.status, 400);

  const r = await pedir(`/solicitudes/${estado.id}`, {
    metodo: 'PATCH', token: estado.token,
    cuerpo: { estado: 'COTIZADA', nota: 'Nota del test de punta a punta' },
  });
  assert.equal(r.status, 200);
  assert.equal(r.json.estado, 'COTIZADA');
  assert.ok(r.json.notas.some((n) => n.contenido === 'Nota del test de punta a punta'));
});

test('[E2E-08] un mensaje entrante sin token de ingesta se rechaza', async () => {
  const r = await pedir('/ingest/mensaje', {
    metodo: 'POST',
    cuerpo: { direccion: 'in', telefono: TEL, contenido: 'Hola' },
  });
  assert.equal(r.status, 401);
});

test('[E2E-09] un mensaje entrante del cliente llega a la conversacion de su solicitud', async () => {
  const texto = `Hola, queria saber por mi cotizacion ${Date.now()}`;
  const r = await pedir('/ingest/mensaje', {
    metodo: 'POST',
    cabeceras: { 'X-Ingest-Token': INGEST_TOKEN },
    cuerpo: { direccion: 'in', telefono: '549' + TEL, contenido: texto, messageId: `e2e-${Date.now()}` },
  });
  assert.equal(r.status, 200);
  assert.equal(r.json.codigo, estado.codigo, 'el mensaje cae en la misma solicitud, no en una nueva');

  const conv = await pedir(`/whatsapp/conversacion/${estado.id}`, { token: estado.token });
  assert.equal(conv.status, 200);
  const entrante = conv.json.mensajes.find((m) => m.contenido === texto);
  assert.ok(entrante, 'el mensaje aparece en la conversacion');
  assert.equal(entrante.direccion, 'in');
});

test('[E2E-10] tomar la conversacion pausa al asistente y liberarla lo reactiva', async () => {
  const tomar = await pedir('/whatsapp/tomar', {
    metodo: 'POST', token: estado.token, cuerpo: { solicitudId: estado.id },
  });
  assert.equal(tomar.status, 200);
  assert.equal(tomar.json.solicitud.botPausado, true);
  assert.equal(tomar.json.solicitud.atendidoPor.nombre, 'Asesor Demo');

  const liberar = await pedir('/whatsapp/liberar', {
    metodo: 'POST', token: estado.token, cuerpo: { solicitudId: estado.id },
  });
  assert.equal(liberar.status, 200);
  assert.equal(liberar.json.solicitud.botPausado, false);
  assert.equal(liberar.json.solicitud.atendidoPor, null);
});
