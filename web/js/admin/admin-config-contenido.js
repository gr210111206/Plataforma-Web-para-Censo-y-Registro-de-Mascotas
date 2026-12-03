/* ══════════════════════════════════════════════════ */
/*  SEO Y METADATOS                                   */
/* ══════════════════════════════════════════════════ */
function updateSeoPreview() {
  const title = document.getElementById('seo-title')?.value || '';
  const desc  = document.getElementById('seo-desc')?.value  || '';

  // Update counters
  const tc = document.getElementById('seo-title-count');
  const dc = document.getElementById('seo-desc-count');
  if (tc) {
    tc.textContent = `${title.length}/60 caracteres`;
    tc.style.color = title.length > 60 ? '#EF5350' : title.length > 50 ? '#4CAF50' : '#FF9800';
  }
  if (dc) {
    dc.textContent = `${desc.length}/160 caracteres`;
    dc.style.color = desc.length > 160 ? '#EF5350' : desc.length > 120 ? '#4CAF50' : '#FF9800';
  }

  // Update Google preview
  const pt = document.getElementById('seo-prev-title');
  const pd = document.getElementById('seo-prev-desc');
  const ot = document.getElementById('og-prev-title');
  if (pt) pt.textContent = title || '(sin título)';
  if (pd) pd.textContent = desc  || '(sin descripción)';
  if (ot) ot.textContent = title || '(sin título)';

  renderSeoChecklist();
}

function renderSeoChecklist() {
  const list = document.getElementById('seoChecklist');
  if (!list) return;
  const title    = document.getElementById('seo-title')?.value    || '';
  const desc     = document.getElementById('seo-desc')?.value     || '';
  const keywords = document.getElementById('seo-keywords')?.value || '';
  const ogImg    = document.getElementById('seo-og-img')?.value   || '';
  const ga       = document.getElementById('seo-ga')?.value       || '';
  const indexed  = document.getElementById('seo-index')?.checked;

  const items = [
    { ok: title.length >= 30 && title.length <= 60, text: 'Título entre 30 y 60 caracteres' },
    { ok: desc.length  >= 120 && desc.length <= 160, text: 'Descripción entre 120 y 160 caracteres' },
    { ok: keywords.length > 0,                       text: 'Palabras clave definidas' },
    { ok: ogImg.length > 0,                          text: 'Imagen OG configurada' },
    { ok: indexed,                                   text: 'Sitio indexable por buscadores' },
    { ok: ga.startsWith('G-'),                       text: 'Google Analytics conectado' },
  ];

  list.innerHTML = items.map(i => `
    <div style="display:flex; align-items:center; gap:8px;">
      <span style="color:${i.ok ? '#388E3C' : '#EF6C00'};">${i.ok ? ICON_CHECK_CIRCLE : ICON_ALERT}</span>
      <span style="color:${i.ok ? '#388E3C' : '#EF6C00'};">${i.text}</span>
    </div>`).join('');
}

function previewOgImg(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const thumb = document.getElementById('og-img-preview');
    const big   = document.getElementById('og-preview-img');
    if (thumb) thumb.innerHTML = `<img src="${e.target.result}" alt="Vista previa de la imagen para redes sociales" style="width:100%;height:100%;object-fit:cover;" />`;
    if (big)   big.innerHTML   = `<img src="${e.target.result}" alt="Vista previa de la imagen para redes sociales" style="width:100%;height:100%;object-fit:cover;" />`;
  };
  reader.readAsDataURL(file);
}

function previewOgImgUrl() {
  const url = document.getElementById('seo-og-img').value.trim();
  const big = document.getElementById('og-preview-img');
  if (big && url) big.innerHTML = `<img src="${url}" alt="Vista previa de la imagen para redes sociales" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentNode.innerHTML='URL inválida'" />`;
}

async function saveSEO() {
  const data = {
    title:     document.getElementById('seo-title').value,
    desc:      document.getElementById('seo-desc').value,
    keywords:  document.getElementById('seo-keywords').value,
    og_img:    document.getElementById('seo-og-img').value,
    ga:        document.getElementById('seo-ga').value,
    canonical: document.getElementById('seo-canonical').value,
    indexed:   document.getElementById('seo-index').checked,
  };
  localStorage.setItem('padron_seo_config', JSON.stringify(data));
  // No mostrar "guardado" sin saber si el servidor lo aceptó (ver Falla 12,
  // Reporte_fallas_Configuracion_del_sitio_2026-11-22.txt).
  const guardadoEnServidor = await pushConfigToServer('padron_seo_config', data); // si no, el <title>/<meta> del portal público nunca cambiaban (ver HISTORIAL_CAMBIOS.md)
  if (!guardadoEnServidor) return;
  const stEl = document.getElementById('statusSEO');
  if (stEl) stEl.innerHTML = '<div class="status-dot saved"></div> SEO guardado';
  document.querySelector('#cnav-seo .config-nav-badge')?.remove();
  const badge = document.createElement('div');
  badge.className = 'config-nav-badge saved';
  document.getElementById('cnav-seo').prepend(badge);
  showToast('Configuración SEO guardada correctamente', 'success');
}

// Restaura los campos del formulario SEO con lo último guardado (si no,
// el panel se veía siempre vacío al volver a entrar a esta pestaña).
function loadSEO() {
  const raw = localStorage.getItem('padron_seo_config');
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    const set = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined && val !== null) el.value = val; };
    set('seo-title', data.title);
    set('seo-desc', data.desc);
    set('seo-keywords', data.keywords);
    set('seo-og-img', data.og_img);
    set('seo-ga', data.ga);
    set('seo-canonical', data.canonical);
    const idx = document.getElementById('seo-index');
    if (idx) idx.checked = data.indexed !== false;
    updateSeoPreview();
    if (data.og_img) previewOgImgUrl();
  } catch (e) { /* ignore */ }
}

async function resetSEO() {
  if (!(await confirmarAccion('¿Restablecer la configuración SEO a los valores por defecto? Se perderá lo que hayas editado aquí sin guardar.'))) return;
  localStorage.removeItem('padron_seo_config');
  await pushConfigToServer('padron_seo_config', {});
  showToast('Configuración SEO restablecida', 'info');
}

/* ══════════════════════════════════════════════════ */
/*  AVISOS — en realidad son la tabla campanas: mismo   */
/*  concepto (título/descripción/fechas/banner), ya se  */
/*  mostraban juntos en el sitio público. Antes "avisos" */
/*  vivía aparte en site_config, desconectado de la      */
/*  tabla real — los cambios se perdían en cada recarga  */
/*  del panel (ver HISTORIAL_CAMBIOS.md, 2026-09-08).    */
/* ══════════════════════════════════════════════════ */
let editingAvisoId = null;

/* ── Vista previa del aviso: la misma tarjeta (clases .campaign-card…)
   que renderCampaigns() pinta en index.html para la sección pública de
   Campañas — se reusan las clases en vez de inventar un diseño aparte,
   así que si el diseño real cambia algún día, esta vista previa también
   cambia sola con el mismo CSS. ── */
function formatDateCorta(d) {
  const date = new Date(d + 'T12:00:00');
  return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}
function renderAvisoPreview() {
  const cont = document.getElementById('avisoPreviewCard');
  if (!cont) return;
  const titulo = document.getElementById('aviso-titulo').value.trim() || 'Título del aviso';
  const desc   = document.getElementById('aviso-desc').value.trim() || 'La descripción del aviso aparecerá aquí...';
  const inicio = document.getElementById('aviso-inicio').value;
  const fin    = document.getElementById('aviso-fin').value;
  const imgEl  = document.querySelector('#aviso-prev img');
  const bg = imgEl
    ? `background-image:linear-gradient(180deg, rgba(0,0,0,.15), rgba(0,0,0,.55)), url('${imgEl.src}'); background-size:cover; background-position:center;`
    : `background:#F27A00;`; // mismos valores por defecto que ya manda saveAviso()
  const fechaTxt = inicio ? formatDateCorta(inicio) + (fin ? ` — ${formatDateCorta(fin)}` : '') : '';

  cont.innerHTML = `
    <div class="campaign-card">
      <div class="campaign-banner" style="${bg}">
        ${imgEl ? '' : '<div class="campaign-icon">📢</div>'}
        <div class="campaign-banner-text">
          <div class="campaign-banner-tag">Campaña activa</div>
          <div class="campaign-banner-title">${escapeHtml(titulo)}</div>
        </div>
      </div>
      <div class="campaign-body">
        <p class="campaign-desc">${escapeHtml(desc)}</p>
        <div class="campaign-footer">
          <span class="campaign-date">${fechaTxt ? `<svg class="icon-line" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /></svg> ${fechaTxt}` : ''}</span>
        </div>
      </div>
    </div>
  `;
}
function initAvisoPreview() {
  renderAvisoPreview();
  const panel = document.getElementById('cfg-avisos');
  if (!panel || panel.dataset.previewWired) return;
  panel.dataset.previewWired = '1';
  panel.addEventListener('input', (e) => {
    if (e.target.matches('input, textarea')) renderAvisoPreview();
  });
}

async function saveAviso() {
  const titulo = document.getElementById('aviso-titulo').value.trim();
  const desc   = document.getElementById('aviso-desc').value.trim();
  if (!titulo) { showToast('El título es obligatorio', 'error'); return; }
  const imgEl  = document.querySelector('#aviso-prev img');
  const datos  = {
    titulo, descripcion: desc, publicado: true,
    banner_color: '#F27A00', icono: '📢',
    fecha_inicio: document.getElementById('aviso-inicio').value || null,
    fecha_fin: document.getElementById('aviso-fin').value || null,
    // Siempre se manda (aunque sea null): el servidor solo toca las
    // columnas cuyo nombre llega en el body (array_key_exists en
    // contenido.php), así que omitirla cuando se quitó la imagen dejaba
    // la anterior guardada para siempre, aunque la vista previa ya
    // estuviera vacía.
    imagen: imgEl ? imgEl.src : null,
  };

  try {
    if (editingAvisoId !== null) {
      const updated = await apiActualizarCampana(editingAvisoId, datos);
      const idx = avisoData.findIndex(a => a.id === editingAvisoId);
      if (idx !== -1) avisoData[idx] = updated;
      editingAvisoId = null;
      document.getElementById('avisoSaveBtn').innerHTML = ICON_SEND + ' Publicar aviso';
      document.getElementById('avisoCancelBtn').style.display = 'none';
      showToast('Aviso actualizado correctamente', 'success');
    } else {
      const created = await apiCrearCampana(datos);
      avisoData.push(created);
      showToast('Aviso publicado correctamente', 'success');
    }
    renderAvisos();
    document.getElementById('aviso-titulo').value = '';
    document.getElementById('aviso-desc').value = '';
    document.getElementById('aviso-inicio').value = '';
    document.getElementById('aviso-fin').value = '';
    document.getElementById('aviso-prev').innerHTML = '';
    renderAvisoPreview();
  } catch (err) {
    showToast(`${err.message}`, 'error');
  }
}
function renderAvisos() {
  const list = document.getElementById('avisosList');
  list.innerHTML = avisoData.map(a => `
    <div style="background:white; border:1px solid var(--gray-4); border-radius:var(--radius); padding:14px;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
        <span>${a.icono || '📢'}</span>
        <div style="font-weight:700; font-size:.88rem;">${a.titulo}</div>
        <span class="badge badge-green" style="margin-left:auto; font-size:.65rem;">Publicado</span>
      </div>
      <div style="font-size:.78rem; color:var(--gray-2); margin-bottom:8px;">${(a.descripcion || '').substring(0,80)}</div>
      <div style="display:flex; gap:6px;">
        <button class="btn btn-ghost btn-sm" onclick="editAviso(${a.id})" style="font-size:.72rem; padding:4px 10px; display:inline-flex; align-items:center; gap:4px;">${ICON_PENCIL} Editar</button>
        <button class="btn btn-danger btn-sm" onclick="deleteAviso(${a.id})" style="font-size:.72rem; padding:4px 10px;" aria-label="Eliminar aviso">${ICON_TRASH}</button>
      </div>
    </div>`).join('');
}
function editAviso(id) {
  const a = avisoData.find(x => x.id === id);
  if (!a) return;
  editingAvisoId = id;
  // titulo/descripcion ya vienen escapados del servidor (clean()) — sin
  // unescapeHtmlEntities() el campo mostraba literalmente "&quot;" en vez
  // de la comilla, y empeoraba con cada edición (Falla 20).
  document.getElementById('aviso-titulo').value = unescapeHtmlEntities(a.titulo);
  document.getElementById('aviso-desc').value = unescapeHtmlEntities(a.descripcion || '');
  document.getElementById('aviso-inicio').value = a.fecha_inicio || '';
  document.getElementById('aviso-fin').value = a.fecha_fin || '';
  document.getElementById('aviso-prev').innerHTML = a.imagen ? htmlVistaPreviaRecorte(a.imagen, 'Vista previa del banner', 'aviso-prev') : '';
  document.getElementById('avisoSaveBtn').innerHTML = ICON_SAVE + ' Guardar cambios';
  document.getElementById('avisoCancelBtn').style.display = 'inline-flex';
  document.getElementById('aviso-titulo').scrollIntoView({ behavior: 'smooth', block: 'center' });
  renderAvisoPreview();
}
function cancelEditAviso() {
  editingAvisoId = null;
  document.getElementById('aviso-titulo').value = '';
  document.getElementById('aviso-desc').value = '';
  document.getElementById('aviso-inicio').value = '';
  document.getElementById('aviso-fin').value = '';
  document.getElementById('aviso-prev').innerHTML = '';
  document.getElementById('avisoSaveBtn').innerHTML = ICON_SEND + ' Publicar aviso';
  document.getElementById('avisoCancelBtn').style.display = 'none';
  renderAvisoPreview();
}
async function deleteAviso(id) {
  const a = avisoData.find(x => x.id === id);
  if (!(await confirmarAccion(`¿Eliminar el aviso "${a ? a.titulo : ''}"? Esta acción no se puede deshacer.`, { danger: true, textoAceptar: 'Eliminar' }))) return;
  try {
    await apiEliminarCampana(id);
    avisoData = avisoData.filter(a => a.id !== id);
    renderAvisos();
    showToast('Aviso eliminado', 'success');
  } catch (err) {
    showToast(`${err.message}`, 'error');
  }
}

/* ══════════════════════════════════════════════════ */
/*  EVENTOS                                           */
/* ══════════════════════════════════════════════════ */
let eventosData = [];
function saveEvento() {
  const titulo = document.getElementById('evt-titulo').value.trim();
  const fecha  = document.getElementById('evt-fecha').value;
  const hora   = document.getElementById('evt-hora').value;
  const lugar  = document.getElementById('evt-lugar').value.trim();
  const desc   = document.getElementById('evt-desc').value.trim();
  if (!titulo || !fecha) { showToast('Completa título y fecha', 'error'); return; }
  eventosData.push({ id: Date.now(), titulo, fecha, hora, lugar, descripcion: desc });
  renderEventos();
  persistEventos();
  document.getElementById('evt-titulo').value = '';
  document.getElementById('evt-fecha').value = '';
  document.getElementById('evt-hora').value = '';
  document.getElementById('evt-lugar').value = '';
  document.getElementById('evt-desc').value = '';
  showToast('Evento agregado', 'success');
}
function renderEventos() {
  const list = document.getElementById('eventosList');
  list.innerHTML = eventosData.map((e, i) => `
    <div style="background:white; border:1px solid var(--gray-4); border-radius:var(--radius); padding:14px; display:flex; gap:12px; align-items:center;">
      <div style="background:var(--orange-pale); border-radius:var(--radius-sm); padding:10px; text-align:center; flex-shrink:0; min-width:52px;">
        <div style="font-size:.68rem; font-weight:700; color:var(--orange-dark); text-transform:uppercase;">${e.fecha ? new Date(e.fecha+'T12:00:00').toLocaleString('es-MX', {month:'short'}).toUpperCase() : '—'}</div>
        <div style="font-size:1.3rem; font-weight:800; color:var(--orange-dark); font-family:'Outfit',sans-serif;">${e.fecha ? new Date(e.fecha+'T12:00:00').getDate() : '—'}</div>
      </div>
      <div style="flex:1;">
        <div style="font-weight:700; font-size:.88rem;">${escapeHtml(e.titulo)}</div>
        <div style="font-size:.75rem; color:var(--gray-2); display:flex; align-items:center; gap:4px; flex-wrap:wrap;"><svg class="icon-line" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></svg> ${escapeHtml(e.lugar) || '—'} · <svg class="icon-line" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg> ${escapeHtml(e.hora) || '—'}</div>
      </div>
      <button class="btn btn-danger btn-sm" onclick="deleteEvento(${i})" style="padding:4px 8px;" aria-label="Eliminar evento">${ICON_TRASH}</button>
    </div>`).join('');
}
async function deleteEvento(i) {
  const e = eventosData[i];
  // confirmarAccion() pinta el mensaje con textContent (admin-core.js), no
  // con innerHTML — ya es seguro tal cual, sin necesidad de escapeHtml().
  if (!(await confirmarAccion(`¿Eliminar el evento "${e ? e.titulo : ''}"? Esta acción no se puede deshacer.`, { danger: true, textoAceptar: 'Eliminar' }))) return;
  eventosData.splice(i, 1);
  renderEventos();
  persistEventos();
  showToast('Evento eliminado', 'success');
}
function persistEventos() {
  localStorage.setItem('padron_eventos', JSON.stringify(eventosData));
  pushConfigToServer('padron_eventos', eventosData);
}
function loadEventosFromServer() {
  const raw = localStorage.getItem('padron_eventos');
  if (!raw) return;
  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) { eventosData = saved; renderEventos(); }
  } catch (e) { /* ignore */ }
}

/* ══════════════════════════════════════════════════ */
/*  FAQ MANAGEMENT                                    */
/* ══════════════════════════════════════════════════ */
function renderFaqTable() {
  const tbody = document.getElementById('faqTableBody');
  tbody.innerHTML = faqData.map((f, i) => `
    <tr>
      <td style="max-width:160px; overflow-wrap:anywhere;">${escapeHtml(f.pregunta)}</td>
      <td style="max-width:200px; overflow-wrap:anywhere; color:var(--gray-1);">${escapeHtml(f.respuesta.substring(0, 60))}...</td>
      <td style="white-space:nowrap;">
        <button class="btn btn-ghost btn-sm" onclick="editFaq(${i})" style="padding:4px 8px;" title="Editar" aria-label="Editar pregunta frecuente">${ICON_PENCIL}</button>
        <button class="btn btn-danger btn-sm" onclick="deleteFaq(${i})" style="padding:4px 8px;" title="Eliminar" aria-label="Eliminar pregunta frecuente">${ICON_TRASH}</button>
      </td>
    </tr>`).join('');
}
// Guarda faqData completo en localStorage y lo sincroniza con el servidor,
// para que el FAQ público (index.html) refleje siempre lo último editado.
function persistFaq() {
  localStorage.setItem('padron_faq', JSON.stringify(faqData));
  pushConfigToServer('padron_faq', faqData);
}

// Si el servidor no tiene nada guardado (o guardó una lista vacía), el
// panel debe arrancar con las mismas 5 preguntas de fábrica que ya
// muestra el portal público (FAQS_DEFAULT, de js/faq-default.js) — si
// no, el panel se veía vacío mientras el público sí mostraba 5
// preguntas, y agregar una nueva aquí borraba esas 5 del portal.
function loadFaqFromServer() {
  const raw = localStorage.getItem('padron_faq');
  let saved = null;
  try { saved = raw ? JSON.parse(raw) : null; } catch (e) { /* ignore */ }
  faqData = (Array.isArray(saved) && saved.length) ? saved : FAQS_DEFAULT.map(f => ({ ...f }));
  renderFaqTable();
}

function saveFaq() {
  const pregunta  = document.getElementById('faq-pregunta').value.trim();
  const respuesta = document.getElementById('faq-respuesta').value.trim();
  if (!pregunta || !respuesta) { showToast('Completa pregunta y respuesta', 'error'); return; }
  if (editingFaqId !== null) {
    faqData[editingFaqId] = { ...faqData[editingFaqId], pregunta, respuesta };
    editingFaqId = null;
    document.getElementById('faqSaveBtn').textContent = '+ Agregar';
    document.getElementById('faqFormTitle').innerHTML = ICON_QUESTION + ' Preguntas';
    document.getElementById('faqCancelBtn').style.display = 'none';
    showToast('Pregunta actualizada y publicada', 'success');
  } else {
    faqData.push({ id: Date.now(), pregunta, respuesta });
    showToast('Pregunta agregada y publicada', 'success');
  }
  document.getElementById('faq-pregunta').value = '';
  document.getElementById('faq-respuesta').value = '';
  renderFaqTable();
  persistFaq();
}
function editFaq(i) {
  editingFaqId = i;
  document.getElementById('faq-pregunta').value = faqData[i].pregunta;
  document.getElementById('faq-respuesta').value = faqData[i].respuesta;
  document.getElementById('faqSaveBtn').innerHTML = ICON_SAVE + ' Guardar cambios';
  document.getElementById('faqFormTitle').innerHTML = ICON_PENCIL + ' Editar pregunta';
  document.getElementById('faqCancelBtn').style.display = 'inline-flex';
}
function cancelEditFaq() {
  editingFaqId = null;
  document.getElementById('faq-pregunta').value = '';
  document.getElementById('faq-respuesta').value = '';
  document.getElementById('faqSaveBtn').textContent = '+ Agregar';
  document.getElementById('faqFormTitle').innerHTML = ICON_QUESTION + ' Preguntas';
  document.getElementById('faqCancelBtn').style.display = 'none';
}
async function deleteFaq(i) {
  const f = faqData[i];
  if (!(await confirmarAccion(`¿Eliminar la pregunta "${f ? f.pregunta : ''}"? Esta acción no se puede deshacer.`, { danger: true, textoAceptar: 'Eliminar' }))) return;
  faqData.splice(i, 1);
  renderFaqTable();
  persistFaq();
  showToast('Pregunta eliminada', 'success');
}

