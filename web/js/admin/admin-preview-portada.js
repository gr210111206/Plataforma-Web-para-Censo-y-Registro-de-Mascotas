/* ══════════════════════════════════════════════════ */
/*  VISTA PREVIA EN VIVO — Contenidos de Portada       */
/*  Mismo index.html real, en un iframe achicado con    */
/*  CSS (transform:scale), igual que el resto del panel */
/*  usa un bloque "Vista previa" aparte (ver footer en  */
/*  cfg-contactos). Se actualiza en cada tecla, antes de */
/*  guardar — necesita X-Frame-Options: SAMEORIGIN      */
/*  (antes era DENY, bloqueaba hasta un iframe propio). */
/* ══════════════════════════════════════════════════ */

function portadaPreviewIframe() {
  return document.getElementById('portada-preview-iframe');
}

function applyLivePortadaPreview() {
  const iframe = portadaPreviewIframe();
  const win = iframe && iframe.contentWindow;
  const doc = iframe && iframe.contentDocument;
  if (!win || !doc || !doc.body) return;

  const cfg = getSiteContentValues();
  Object.entries(cfg).forEach(([key, val]) => {
    if (!val) return;
    const id = key.replace(/_/g, '-');
    const el = doc.getElementById(id);
    if (el) {
      if (key === 'hero_title' && typeof win.sanitizeHeroTitleHtml === 'function') {
        el.innerHTML = win.sanitizeHeroTitleHtml(val);
      } else {
        el.textContent = val;
      }
      return;
    }
    const statMatch = key.match(/^stat_(\d)_num$/);
    if (statMatch) {
      const counterEl = doc.getElementById(`hero-stat-${statMatch[1]}-num`);
      if (counterEl) counterEl.textContent = val;
    }
  });
}

function wirePortadaPreviewLiveUpdates() {
  const iframe = portadaPreviewIframe();
  if (!iframe || iframe.dataset.wired) return;
  iframe.dataset.wired = '1';
  iframe.addEventListener('load', applyLivePortadaPreview);
  const panel = document.getElementById('cfg-portada');
  if (!panel) return;
  panel.addEventListener('input', (e) => {
    if (e.target.matches('input, textarea')) applyLivePortadaPreview();
  });
}

function initPortadaPreview() {
  const iframe = portadaPreviewIframe();
  if (!iframe) return;
  wirePortadaPreviewLiveUpdates();
  if (!iframe.src) iframe.src = 'index.html';
  else applyLivePortadaPreview();
}
