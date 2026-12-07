'use strict';

// Ejecutar: node tests/vermd.test.cjs
// Las dependencias se resuelven igual que en el visor instalado.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {EventEmitter} = require('node:events');
const {createViewer, startViewer, launchBrowser} = require('../scripts/vermd_viewer.cjs');

function fixture(t, content = '# Documento elegido\n\n| Error | Impacto |\n|---|---|\n| Tilde | Bajo |\n') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vermd-test-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const file = path.join(dir, 'Clasificación con espacios.md');
  fs.writeFileSync(file, content);
  return {dir, file, viewer: createViewer(file)};
}

function request(viewer, url, method = 'GET') {
  const result = {};
  viewer.handler({url, method}, {
    writeHead(status, headers) { Object.assign(result, {status, headers}); },
    end(body) { result.body = body; },
  });
  return result;
}

test('el enlace directo abre el archivo elegido, con espacios y Unicode, sin lista de archivos', t => {
  const {viewer} = fixture(t);
  assert.equal(viewer.documentPath, '/Clasificaci%C3%B3n%20con%20espacios.md');
  const direct = request(viewer, viewer.documentPath);
  assert.equal(direct.status, 200);
  assert.match(direct.body, /<h1>Documento elegido<\/h1>/);
  assert.match(direct.body, /<table>/);
  assert.doesNotMatch(direct.body, /Index of|directory listing/i);
  const root = request(viewer, '/');
  assert.equal(root.status, 302);
  assert.equal(root.headers.Location, viewer.documentPath);
});

test('resuelve imágenes, manual Word y otros Markdown relativos al documento', t => {
  const {dir, file} = fixture(t);
  fs.writeFileSync(path.join(dir, 'otro documento.md'), '# Segundo archivo');
  fs.writeFileSync(path.join(dir, 'Manual estilo.docx'), 'word-fixture');
  fs.writeFileSync(path.join(dir, 'foto.png'), 'image-fixture');
  fs.writeFileSync(file, '[Otro](otro%20documento.md)\n\n[Manual](Manual%20estilo.docx)\n\n![Foto](foto.png)');
  const viewer = createViewer(file);
  const html = request(viewer, viewer.documentPath).body;
  const routes = [...html.matchAll(/(?:href|src)="(\/__vermd\/file\/[^"]+)"/g)].map(match => match[1]);
  assert.equal(routes.length, 3);
  assert.match(request(viewer, routes[0]).body, /<h1>Segundo archivo<\/h1>/);
  assert.equal(request(viewer, routes[1]).body.toString(), 'word-fixture');
  assert.equal(request(viewer, routes[2]).headers['Content-Type'], 'image/png');
});

test('al guardar cambia la firma y se actualiza el HTML, sin reiniciar el visor', t => {
  const {file, viewer} = fixture(t);
  const statePath = '/__vermd/state?document=' + encodeURIComponent(viewer.documentPath);
  const before = JSON.parse(request(viewer, statePath).body).signature;
  fs.writeFileSync(file, '# Contenido nuevo y más extenso');
  const after = JSON.parse(request(viewer, statePath).body).signature;
  assert.notEqual(before, after);
  assert.match(request(viewer, viewer.documentPath).body, /Contenido nuevo y más extenso/);
  assert.match(request(viewer, '/__vermd/client.js').body, /location\.reload\(\)/);
});

test('Mermaid se conserva y su biblioteca se sirve localmente bajo demanda', t => {
  const {viewer} = fixture(t, '# Arquitectura\n\n```mermaid\nflowchart LR\n A-->B\n```');
  const html = request(viewer, viewer.documentPath).body;
  assert.match(html, /<pre class="mermaid">/);
  assert.doesNotMatch(html, /<script src="https?:/);
  assert.match(request(viewer, '/__vermd/client.js').body, /querySelector\('\.mermaid'\)/);
  const bundle = request(viewer, '/__vermd/mermaid.js');
  assert.equal(bundle.status, 200);
  assert.ok(bundle.body.length > 100000);
});

test('rutas no registradas y directorios no exponen archivos; HEAD y métodos inválidos', t => {
  const {viewer} = fixture(t, '# Texto\n<script>alert(1)</script>');
  for (const route of ['/otro.md', '/../package.json', '/__vermd/file/', '/__vermd/state?document=/secreto']) {
    assert.equal(request(viewer, route).status, 404);
  }
  assert.equal(request(viewer, viewer.documentPath, 'HEAD').body, undefined);
  assert.equal(request(viewer, viewer.documentPath, 'POST').status, 405);
  assert.doesNotMatch(request(viewer, viewer.documentPath).body, /<script>alert/);
});

test('borrar el documento produce un error comprensible', t => {
  const {file, viewer} = fixture(t);
  fs.unlinkSync(file);
  const result = request(viewer, viewer.documentPath);
  assert.equal(result.status, 404);
  assert.match(result.body, /ya no existe/);
});

test('abre el navegador una sola vez, con el enlace exacto, después de estar listo', t => {
  const {file} = fixture(t);
  const server = new EventEmitter();
  let ready;
  const opened = [];
  server.listen = (port, host, callback) => {
    assert.equal(port, 0);
    assert.equal(host, '127.0.0.1');
    ready = callback;
  };
  server.address = () => ({port: 45678});
  startViewer(file, {port: 0, createServer: () => server, launchBrowser: url => opened.push(url)});
  assert.deepEqual(opened, []);
  ready();
  assert.deepEqual(opened, ['http://127.0.0.1:45678/Clasificaci%C3%B3n%20con%20espacios.md']);
});

test('el lanzador del navegador recibe una URL como argumento y no bloquea el visor', () => {
  const calls = [];
  let unreferenced = false;
  const child = new EventEmitter();
  child.unref = () => { unreferenced = true; };
  launchBrowser('http://127.0.0.1:45678/archivo%20elegido.md', (...args) => { calls.push(args); return child; }, 'linux');
  assert.deepEqual(calls[0], ['xdg-open', ['http://127.0.0.1:45678/archivo%20elegido.md'], {stdio: 'ignore', detached: true}]);
  assert.ok(unreferenced);
});
