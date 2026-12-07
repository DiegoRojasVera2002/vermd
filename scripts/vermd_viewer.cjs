#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { performance } = require('node:perf_hooks');

function dependency(name) {
  try { return require.resolve(name); }
  catch { return require.resolve(name, { paths: [path.join(os.homedir(), '.local/bin/.vermd')] }); }
}

const css = `
:root { color-scheme: light; font-family: system-ui, sans-serif; line-height: 1.65; color: #253346; background: #f4f6f9; }
html[data-theme="dark"] { color-scheme: dark; color: #d5dfec; background: #101823; }
* { box-sizing: border-box; } body { margin: 0; } header { display: flex; align-items: center; gap: 12px; padding: 12px 24px; border-bottom: 1px solid #dde3eb; font-size: .85rem; overflow-wrap: anywhere; }
main { max-width: 1240px; margin: 24px auto; padding: clamp(18px, 4vw, 48px); background: #fff; border: 1px solid #dde3eb; border-radius: 12px; }
h1,h2,h3,h4 { line-height: 1.25; color: #142c47; scroll-margin-top: 20px; } h1 { font-size: clamp(1.8rem, 4vw, 2.5rem); } h2 { margin-top: 2em; }
a { color: #145eb5; text-underline-offset: 3px; } img,svg { max-width: 100%; height: auto; } pre { overflow-x: auto; background: #edf1f6; padding: 18px; border-radius: 8px; }
code { font-family: ui-monospace, monospace; font-size: .9em; } :not(pre)>code { background: #edf1f6; padding: .15em .35em; border-radius: 4px; }
.table-scroll { overflow-x: auto; } table { width: 100%; border-collapse: collapse; font-size: .93rem; } th,td { padding: 12px 14px; border: 1px solid #d9e0e9; text-align: left; vertical-align: top; min-width: 130px; }
th { background: #eaf0f7; } tr:nth-child(even) { background: #f8fafc; } blockquote { margin-left: 0; border-left: 4px solid #7b9dbf; padding-left: 20px; color: #52647a; }
pre.mermaid { background: transparent; text-align: center; } .diagram-error { font-size: .85rem; color: #a64a23; } hr { border: 0; border-top: 1px solid #dde3eb; }
@media(max-width: 600px) { main { margin: 0; border: 0; border-radius: 0; } header { padding: 10px 18px; } }
html[data-theme="dark"] main,html[data-theme="dark"] .diagram-panel,html[data-theme="dark"] .diagram-viewport { background: #162130; border-color: #34465c; }
html[data-theme="dark"] h1,html[data-theme="dark"] h2,html[data-theme="dark"] h3,html[data-theme="dark"] h4 { color: #e1edfc; }
html[data-theme="dark"] a { color: #87bfff; }
html[data-theme="dark"] pre,html[data-theme="dark"] :not(pre)>code,html[data-theme="dark"] th { background: #223247; }
html[data-theme="dark"] tr:nth-child(even) { background: #1a283a; }
html[data-theme="dark"] th,html[data-theme="dark"] td,html[data-theme="dark"] header,html[data-theme="dark"] main { border-color: #34465c; }
/* Diseño de controles: variables para tema claro y oscuro */
:root { --accent: #2878ce; --accent-strong: #145eb5; --surface: #fff; --surface-2: #f8fafc; --line: #d9e0e9; --ink: #253346; --muted: #52647a; --soft: #eaf0f7; --ring: rgba(74,145,232,.5); --shadow: 0 1px 2px rgba(20,44,71,.08), 0 4px 12px rgba(20,44,71,.06); }
html[data-theme="dark"] { --accent: #4a91e8; --accent-strong: #87bfff; --surface: #162130; --surface-2: #1a283a; --line: #34465c; --ink: #d5dfec; --muted: #9db0c6; --soft: #223247; --ring: rgba(135,191,255,.55); --shadow: 0 1px 2px rgba(0,0,0,.4), 0 4px 14px rgba(0,0,0,.3); }
header { position: sticky; top: 0; z-index: 20; gap: 14px; background: var(--surface); background: color-mix(in srgb, var(--surface) 84%, transparent); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
.brand { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px 5px 8px; border-radius: 999px; background: linear-gradient(135deg, var(--accent), var(--accent-strong)); color: #fff; font-size: .85rem; letter-spacing: .02em; box-shadow: 0 2px 8px rgba(40,120,206,.3); }
html[data-theme="dark"] .brand { color: #0b1a2c; }
.brand svg { display: block; }
.doc-name { display: inline-flex; align-items: center; gap: 8px; min-width: 0; font-weight: 600; color: var(--ink); } .doc-name span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.doc-name svg { flex: none; color: var(--accent); }
.doc-hint { color: var(--muted); font-size: .78rem; white-space: nowrap; }
@media(max-width: 760px) { .doc-hint { display: none; } }
.theme-toggle { margin-left: auto; display: inline-flex; align-items: center; gap: 10px; padding: 4px 12px 4px 4px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--ink); font: inherit; font-size: .82rem; font-weight: 600; cursor: pointer; box-shadow: var(--shadow); transition: border-color .2s, box-shadow .2s, transform .1s; }
.theme-toggle:hover { border-color: var(--accent); } .theme-toggle:active { transform: scale(.97); }
.theme-toggle:focus-visible, .tool-btn:focus-visible, .diagram-width:focus-visible, .diagram-viewport:focus-visible { outline: 3px solid var(--ring); outline-offset: 2px; }
.theme-track { position: relative; display: inline-flex; align-items: center; justify-content: space-between; width: 58px; height: 30px; padding: 0 7px; border-radius: 999px; background: var(--soft); color: var(--muted); }
.theme-track svg { display: block; width: 16px; height: 16px; position: relative; z-index: 1; }
.theme-sun { color: #e8a317; } .theme-moon { color: var(--muted); }
html[data-theme="dark"] .theme-sun { color: var(--muted); } html[data-theme="dark"] .theme-moon { color: #fff; }
.theme-thumb { position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: linear-gradient(135deg, var(--accent), var(--accent-strong)); box-shadow: 0 2px 6px rgba(20,44,71,.3); transition: transform .25s cubic-bezier(.4,0,.2,1); }
html[data-theme="dark"] .theme-thumb { transform: translateX(28px); }
.theme-sun, .theme-moon { display: inline-flex; position: relative; z-index: 2; }
.theme-label { min-width: 46px; text-align: left; }
.diagram-panel { margin: 18px 0 28px; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--surface); box-shadow: var(--shadow); }
.diagram-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; padding: 10px 14px; border-bottom: 1px solid var(--line); background: var(--surface-2); }
.tool-group { display: inline-flex; align-items: center; gap: 4px; padding: 4px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); box-shadow: var(--shadow); }
.tool-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 38px; height: 38px; padding: 0 10px; border: 0; border-radius: 9px; background: transparent; color: var(--ink); font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer; transition: background .15s, transform .1s, box-shadow .15s; }
.tool-btn:hover { background: var(--soft); } .tool-btn:active { transform: scale(.94); } .tool-btn svg { flex: none; }
.tool-btn.is-primary { padding: 0 14px 0 12px; color: #fff; background: linear-gradient(135deg, var(--accent), var(--accent-strong)); box-shadow: 0 2px 8px rgba(40,120,206,.35); }
html[data-theme="dark"] .tool-btn.is-primary { color: #0b1a2c; }
.tool-btn.is-primary:hover { filter: brightness(1.08); box-shadow: 0 4px 12px rgba(40,120,206,.45); }
.tool-chip { min-width: 58px; padding: 6px 8px; border-radius: 8px; background: var(--soft); color: var(--accent-strong); text-align: center; font-size: .82rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.width-control { gap: 10px; padding: 4px 6px 4px 12px; cursor: default; }
.width-icon { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: .82rem; font-weight: 600; }
.diagram-width { -webkit-appearance: none; appearance: none; width: clamp(120px, 18vw, 260px); height: 6px; border-radius: 999px; background: linear-gradient(to right, var(--accent) var(--fill, 50%), var(--soft) var(--fill, 50%)); outline: none; cursor: pointer; }
.diagram-width::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; border-radius: 50%; background: #fff; border: 3px solid var(--accent); box-shadow: 0 1px 4px rgba(20,44,71,.35); transition: transform .12s; }
.diagram-width::-webkit-slider-thumb:hover { transform: scale(1.15); }
.diagram-width::-moz-range-track { background: transparent; } .diagram-width::-moz-range-progress { background: transparent; }
.diagram-width::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 3px solid var(--accent); box-shadow: 0 1px 4px rgba(20,44,71,.35); }
.drag-hint { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; color: var(--muted); font-size: .8rem; } .drag-hint svg { width: 16px; height: 16px; }
.diagram-viewport { min-height: 180px; max-height: 75vh; overflow: hidden; position: relative; touch-action: none; cursor: grab; background: var(--surface); }
.diagram-viewport.is-dragging { cursor: grabbing; } .diagram-viewport pre.mermaid { width: 100%; margin: 0; padding: 18px; background: transparent; transform-origin: center center; user-select: none; }
@media(max-width: 600px) { .diagram-viewport { max-height: 68vh; } .tool-btn { min-width: 44px; height: 44px; } .drag-hint { display: none; } }
@media(prefers-reduced-motion: reduce) { .theme-thumb, .tool-btn, .theme-toggle { transition: none; } }
@media print { header { display: none; } main { border: 0; margin: 0; max-width: none; } .diagram-tools { display: none; } .diagram-viewport { height: auto !important; max-height: none; overflow: visible; } .diagram-viewport pre.mermaid { transform: none !important; } }
`;

const svgIcon = (body, size = 18) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const brandIcon = svgIcon('<path d="M4 6h16M4 12h10M4 18h16"/><path d="m16 10 3 2-3 2" />', 18);
const docIcon = svgIcon('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', 18);
const sunIcon = svgIcon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 16);
const moonIcon = svgIcon('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', 16);
// Aplica el tema antes de pintar para evitar el parpadeo claro al abrir.
const themeBootstrap = "try{var t=localStorage.getItem('vermd-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t}catch(e){}";

// No CDN, npm, comprobaciones de versiones ni módulos de diagramas en el arranque.
const client = `
(() => {
  const route = location.pathname;
  let signature = document.documentElement.dataset.signature;
  const themeButton = document.querySelector('[data-theme-toggle]');
  let theme = localStorage.getItem('vermd-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  let redrawDiagrams = null;
  const applyTheme = () => {
    document.documentElement.dataset.theme = theme;
    if (themeButton) {
      const dark = theme === 'dark';
      themeButton.setAttribute('aria-checked', String(dark));
      themeButton.setAttribute('aria-label', 'Tema oscuro ' + (dark ? 'activado' : 'desactivado'));
      themeButton.title = dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
      const label = themeButton.querySelector('.theme-label');
      if (label) label.textContent = dark ? 'Oscuro' : 'Claro';
    }
  };
  applyTheme();
  themeButton?.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('vermd-theme', theme);
    applyTheme();
    if (redrawDiagrams) redrawDiagrams();
  });
  setInterval(async () => {
    try {
      const response = await fetch('/__vermd/state?document=' + encodeURIComponent(route), {cache: 'no-store'});
      if (!response.ok) return;
      const state = await response.json();
      if (signature !== state.signature) location.reload();
    } catch {}
  }, 1000);
  if (document.querySelector('.mermaid')) {
    const script = document.createElement('script');
    script.src = '/__vermd/mermaid.js';
    const diagrams = [...document.querySelectorAll('.mermaid')];
    diagrams.forEach(diagram => { diagram.dataset.source = diagram.textContent; });
    const fitSvg = diagram => {
      const svg = diagram.querySelector('svg');
      if (svg) { svg.style.maxWidth = 'none'; svg.style.width = '100%'; svg.style.height = 'auto'; }
    };
    const drawAll = async () => {
      mermaid.initialize({startOnLoad: false, securityLevel: 'strict', theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'default'});
      diagrams.forEach(diagram => { diagram.textContent = diagram.dataset.source; diagram.removeAttribute('data-processed'); });
      await mermaid.run({nodes: diagrams});
      diagrams.forEach(fitSvg);
    };
    script.onload = async () => {
      try {
        await drawAll();
        diagrams.forEach(addDiagramControls);
        redrawDiagrams = () => { drawAll().catch(showError); };
      } catch { showError(); }
    };
    script.onerror = showError;
    function showError() {
      const message = document.createElement('p');
      message.className = 'diagram-error';
      message.textContent = 'No se pudo dibujar un diagrama. Su código permanece disponible.';
      document.querySelector('main').append(message);
    }
    const ICONS = {
      lupaMenos: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7.5 10h5"/>',
      lupaMas: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7.5 10h5M10 7.5v5"/>',
      restablecer: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
      ajustar: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
      mover: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
      ancho: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>'
    };
    const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + '</svg>';
    function addDiagramControls(diagram) {
      const panel = document.createElement('section');
      panel.className = 'diagram-panel';
      const toolbar = document.createElement('div');
      toolbar.className = 'diagram-tools';
      toolbar.setAttribute('role', 'group');
      toolbar.setAttribute('aria-label', 'Controles del diagrama');
      const viewport = document.createElement('div');
      viewport.className = 'diagram-viewport';
      viewport.tabIndex = 0;
      viewport.setAttribute('role', 'region');
      viewport.setAttribute('aria-label', 'Diagrama. Usa los botones o la rueda para acercar y arrastra para desplazarte.');

      let scale = 1;
      let x = 0;
      let y = 0;
      let activePointer = null;
      let lastX = 0;
      let lastY = 0;
      const zoomLabel = document.createElement('output');
      zoomLabel.className = 'tool-chip';
      zoomLabel.setAttribute('aria-live', 'polite');
      const update = () => {
        diagram.style.transform = 'translate(' + x + 'px, ' + y + 'px) scale(' + scale + ')';
        zoomLabel.value = Math.round(scale * 100) + '%';
        zoomLabel.textContent = zoomLabel.value;
      };
      const zoom = (factor, centerX, centerY) => {
        const next = Math.max(0.4, Math.min(4, scale * factor));
        const ratio = next / scale;
        const rect = viewport.getBoundingClientRect();
        const px = (centerX ?? (rect.left + rect.width / 2)) - (rect.left + rect.width / 2);
        const py = (centerY ?? (rect.top + rect.height / 2)) - (rect.top + rect.height / 2);
        x = (1 - ratio) * px + ratio * x;
        y = (1 - ratio) * py + ratio * y;
        scale = next;
        update();
      };
      const resetView = () => { scale = 1; x = 0; y = 0; update(); };
      const button = (group, name, accessibleName, action, options = {}) => {
        const control = document.createElement('button');
        control.type = 'button';
        control.className = 'tool-btn' + (options.primary ? ' is-primary' : '');
        control.innerHTML = icon(name) + (options.text ? '<span>' + options.text + '</span>' : '');
        control.setAttribute('aria-label', accessibleName);
        control.title = accessibleName;
        control.addEventListener('click', action);
        group.append(control);
        return control;
      };

      const zoomGroup = document.createElement('div');
      zoomGroup.className = 'tool-group';
      zoomGroup.setAttribute('role', 'group');
      zoomGroup.setAttribute('aria-label', 'Lupa');
      button(zoomGroup, 'lupaMenos', 'Alejar diagrama', () => zoom(1 / 1.2));
      zoomGroup.append(zoomLabel);
      button(zoomGroup, 'lupaMas', 'Acercar con lupa', () => zoom(1.2), {primary: true, text: 'Lupa'});
      button(zoomGroup, 'restablecer', 'Restablecer zoom y posición', resetView);

      const widthGroup = document.createElement('label');
      widthGroup.className = 'tool-group width-control';
      const widthIcon = document.createElement('span');
      widthIcon.className = 'width-icon';
      widthIcon.innerHTML = icon('ancho') + '<span>Ancho</span>';
      const widthSlider = document.createElement('input');
      widthSlider.className = 'diagram-width';
      widthSlider.type = 'range';
      widthSlider.min = '320';
      widthSlider.max = '3200';
      widthSlider.step = '80';
      widthSlider.setAttribute('aria-label', 'Ancho del diagrama en píxeles');
      const widthValue = document.createElement('output');
      widthValue.className = 'tool-chip';
      widthValue.setAttribute('aria-live', 'polite');
      widthGroup.append(widthIcon, widthSlider, widthValue);
      const setWidth = value => {
        const bounded = Math.max(Number(widthSlider.min), Math.min(Number(widthSlider.max), value));
        widthSlider.value = String(bounded);
        diagram.style.width = bounded + 'px';
        widthValue.value = bounded + ' px';
        widthValue.textContent = widthValue.value;
        const fill = ((bounded - Number(widthSlider.min)) / (Number(widthSlider.max) - Number(widthSlider.min))) * 100;
        widthSlider.style.setProperty('--fill', fill + '%');
      };

      const fitGroup = document.createElement('div');
      fitGroup.className = 'tool-group';
      fitGroup.setAttribute('role', 'group');
      fitGroup.setAttribute('aria-label', 'Ajuste');
      button(fitGroup, 'ajustar', 'Ajustar al ancho de la página', () => { resetView(); setWidth(Math.round(viewport.clientWidth / 80) * 80); }, {text: 'Ajustar'});

      const hint = document.createElement('span');
      hint.className = 'drag-hint';
      hint.innerHTML = icon('mover') + '<span>Arrastra para mover</span>';

      const parent = diagram.parentNode;
      parent.insertBefore(panel, diagram);
      panel.append(toolbar, viewport);
      viewport.append(diagram);
      toolbar.append(zoomGroup, widthGroup, fitGroup, hint);
      requestAnimationFrame(() => {
        const height = diagram.querySelector('svg')?.getBoundingClientRect().height || 0;
        viewport.style.height = Math.max(180, Math.min(Math.round(innerHeight * 0.72), Math.ceil(height) + 36)) + 'px';
        diagram.style.maxWidth = 'none';
        fitSvg(diagram);
        setWidth(Math.round(viewport.clientWidth / 80) * 80);
      });
      widthSlider.addEventListener('input', () => setWidth(Number(widthSlider.value)));
      viewport.addEventListener('wheel', event => {
        event.preventDefault();
        zoom(event.deltaY < 0 ? 1.12 : 1 / 1.12, event.clientX, event.clientY);
      }, {passive: false});
      viewport.addEventListener('pointerdown', event => {
        if (event.button !== 0 || event.target.closest('a')) return;
        activePointer = event.pointerId;
        lastX = event.clientX;
        lastY = event.clientY;
        viewport.setPointerCapture(activePointer);
      });
      viewport.addEventListener('pointermove', event => {
        if (event.pointerId !== activePointer) return;
        x += event.clientX - lastX;
        y += event.clientY - lastY;
        lastX = event.clientX;
        lastY = event.clientY;
        viewport.classList.add('is-dragging');
        update();
      });
      const finishDrag = event => {
        if (event.pointerId !== activePointer) return;
        activePointer = null;
        viewport.classList.remove('is-dragging');
      };
      viewport.addEventListener('pointerup', finishDrag);
      viewport.addEventListener('pointercancel', finishDrag);
      viewport.addEventListener('keydown', event => {
        if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(1.2); }
        else if (event.key === '-') { event.preventDefault(); zoom(1 / 1.2); }
        else if (event.key === '0') { event.preventDefault(); resetView(); }
        else if (event.key.startsWith('Arrow')) {
          event.preventDefault();
          const step = event.shiftKey ? 80 : 30;
          if (event.key === 'ArrowLeft') x += step;
          if (event.key === 'ArrowRight') x -= step;
          if (event.key === 'ArrowUp') y += step;
          if (event.key === 'ArrowDown') y -= step;
          update();
        }
      });
      update();
    }
    document.head.append(script);
  }
})();`;

const mediaTypes = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.avif': 'image/avif',
  '.pdf': 'application/pdf', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
const isMarkdown = file => /\.(md|markdown)$/i.test(file);
const signature = file => { const stat = fs.statSync(file); return `${stat.mtimeMs}:${stat.size}`; };

function createViewer(filename, options = {}) {
  const MarkdownIt = options.MarkdownIt || require(dependency('markdown-it'));
  const md = new MarkdownIt({ html: false, linkify: true });
  const originalFence = md.renderer.rules.fence;
  md.renderer.rules.fence = (tokens, index, ...args) => tokens[index].info.trim() === 'mermaid'
    ? `<pre class="mermaid">${md.utils.escapeHtml(tokens[index].content)}</pre>\n`
    : originalFence(tokens, index, ...args);

  const selected = path.resolve(filename);
  const documentPath = '/' + encodeURIComponent(path.basename(selected));
  const files = new Map([[documentPath, selected]]);
  const cache = new Map();

  function linkedFiles(html, file) {
    return html.replace(/\b(href|src)="([^"]+)"/g, (original, attribute, value) => {
      if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(value)) return original;
      try {
        const [relative, fragment] = value.split('#');
        const destination = path.resolve(path.dirname(file), decodeURIComponent(relative.split('?')[0]));
        const extension = path.extname(destination).toLowerCase();
        if ((!isMarkdown(destination) && !mediaTypes[extension]) || !fs.statSync(destination).isFile()) return original;
        const hash = crypto.createHash('sha256').update(destination).digest('hex').slice(0, 20);
        const route = '/__vermd/file/' + hash + '/' + encodeURIComponent(path.basename(destination));
        files.set(route, destination);
        return `${attribute}="${route}${fragment === undefined ? '' : '#' + fragment}"`;
      } catch { return original; }
    });
  }

  function render(route) {
    const file = files.get(route);
    if (!file || !isMarkdown(file)) return null;
    const stamp = signature(file);
    const previous = cache.get(file);
    if (previous?.signature === stamp) return previous.html;
    let body = linkedFiles(md.render(fs.readFileSync(file, 'utf8')), file);
    body = body.replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, '</table></div>');
    const title = md.utils.escapeHtml(path.basename(file));
    const html = `<!doctype html><html lang="es" data-signature="${stamp}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · vermd</title><style>${css}</style><script>${themeBootstrap}</script><script src="/__vermd/client.js" defer></script></head><body><header><span class="brand">${brandIcon}<b>vermd</b></span><span class="doc-name" title="${title}">${docIcon}<span>${title}</span></span><span class="doc-hint">se actualiza al guardar</span><button class="theme-toggle" type="button" role="switch" aria-checked="false" data-theme-toggle aria-label="Cambiar tema" title="Cambiar tema"><span class="theme-track" aria-hidden="true"><span class="theme-sun">${sunIcon}</span><span class="theme-moon">${moonIcon}</span><span class="theme-thumb"></span></span><span class="theme-label">Claro</span></button></header><main>${body}</main></body></html>`;
    cache.set(file, {signature: stamp, html});
    return html;
  }

  function handler(request, response) {
    const send = (status, type, body, extra = {}) => {
      response.writeHead(status, {'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra});
      response.end(request.method === 'HEAD' ? undefined : body);
    };
    try {
      if (!['GET', 'HEAD'].includes(request.method)) return send(405, 'text/plain; charset=utf-8', 'Método no permitido', {'Allow': 'GET, HEAD'});
      const url = new URL(request.url, 'http://127.0.0.1');
      if (url.pathname === '/') return send(302, 'text/plain', '', {'Location': documentPath});
      if (url.pathname === '/__vermd/client.js') return send(200, 'text/javascript; charset=utf-8', client);
      if (url.pathname === '/__vermd/state') {
        const file = files.get(url.searchParams.get('document'));
        if (!file || !isMarkdown(file)) return send(404, 'text/plain', 'Documento no encontrado');
        return send(200, 'application/json', JSON.stringify({signature: signature(file)}));
      }
      if (url.pathname === '/__vermd/mermaid.js') {
        const bundle = path.join(path.dirname(dependency('mermaid')), 'mermaid.min.js');
        return send(200, 'text/javascript; charset=utf-8', fs.readFileSync(bundle));
      }
      const file = files.get(url.pathname);
      if (!file) return send(404, 'text/plain; charset=utf-8', 'Archivo no encontrado');
      if (isMarkdown(file)) return send(200, 'text/html; charset=utf-8', render(url.pathname));
      const type = mediaTypes[path.extname(file).toLowerCase()];
      if (!type) return send(404, 'text/plain', 'Archivo no encontrado');
      return send(200, type, fs.readFileSync(file));
    } catch (error) {
      if (error.code === 'ENOENT') return send(404, 'text/plain; charset=utf-8', 'El archivo ya no existe');
      send(500, 'text/plain; charset=utf-8', 'No se pudo leer el documento');
    }
  }

  // El documento ya está preparado cuando se abre el navegador.
  render(documentPath);
  return {handler, documentPath, render};
}

function launchBrowser(url, spawnProcess = spawn, platform = process.platform) {
  const command = platform === 'darwin' ? 'open' : platform === 'win32' ? 'explorer.exe' : 'xdg-open';
  const child = spawnProcess(command, [url], {stdio: 'ignore', detached: true});
  child.on('error', () => process.stderr.write('No se pudo abrir el navegador automáticamente. Usa el enlace mostrado.\n'));
  child.unref();
}

function startViewer(filename, options = {}) {
  const started = performance.now();
  const viewer = createViewer(filename, options);
  const server = (options.createServer || http.createServer)(viewer.handler);
  const rawPort = options.port ?? process.env.VERMD_PORT ?? 0;
  const port = Number(rawPort);
  if (!/^\d+$/.test(String(rawPort)) || !Number.isInteger(port) || port < 0 || port > 65535) throw new Error('VERMD_PORT debe ser un número entre 0 y 65535.');
  server.on('error', error => {
    process.stderr.write(`No se pudo iniciar el visor: ${error.message}\n`);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${server.address().port}${viewer.documentPath}`;
    process.stdout.write(`Documento: ${path.resolve(filename)}\nEnlace directo: ${url}\nVisor listo en ${Math.round(performance.now() - started)} ms. Ctrl+C para detenerlo.\n`);
    if (options.open !== false && process.env.VERMD_NO_OPEN !== '1') (options.launchBrowser || launchBrowser)(url);
  });
  return server;
}

if (require.main === module) {
  try { startViewer(process.argv[2]); }
  catch (error) {
    process.stderr.write(error.code === 'MODULE_NOT_FOUND'
      ? 'Faltan dependencias del visor. Ejecuta una vez: bash scripts/instalar_vermd.sh\n'
      : `No se pudo abrir el Markdown: ${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = {createViewer, startViewer, launchBrowser};
