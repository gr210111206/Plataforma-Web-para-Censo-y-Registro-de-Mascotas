/* ══════════════════════════════════════════════════ */
/*  DRAG & DROP HELPERS                               */
/* ══════════════════════════════════════════════════ */
// Cada input de imagen con zona para arrastrar y soltar tiene su propio
// contenedor de vista previa, con un nombre que no sigue un patrón único
// (art-img → art-banner-prev, aviso-img → aviso-prev) — antes se adivinaba
// con .replace() encadenado y fallaba justo para el artículo (el segundo
// .replace() ya no encontraba "art-img" porque el primero ya lo había
// cambiado a "art-prev", un id que no existe: la imagen se recortaba en
// pantalla pero nunca llegaba al campo real que guarda el artículo).
const PREV_ID_POR_INPUT = { 'art-img': 'art-banner-prev', 'aviso-img': 'aviso-prev' };
const INPUT_ID_POR_PREV = Object.fromEntries(Object.entries(PREV_ID_POR_INPUT).map(([input, prev]) => [prev, input]));

// Botón "✕" sobre la vista previa (ver htmlVistaPreviaRecorte en
// admin-image-crop.js) — antes no había forma de quitar una imagen ya
// puesta: el input de archivo solo sirve para AGREGAR una, así que si la
// persona se arrepentía no le quedaba más que subir otra encima.
function quitarVistaPreviaImagen(prevId) {
  document.getElementById(prevId).innerHTML = '';
  const inputId = INPUT_ID_POR_PREV[prevId];
  if (inputId) document.getElementById(inputId).value = '';
  if (prevId === 'aviso-prev' && typeof renderAvisoPreview === 'function') renderAvisoPreview();
}

function handleDrop(e, inputId) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    const dt = new DataTransfer();
    dt.items.add(file);
    document.getElementById(inputId).files = dt.files;
    const prevId = PREV_ID_POR_INPUT[inputId] || inputId.replace('-img', '-prev');
    previewBanner({ files: dt.files }, prevId);
  }
}
function previewBanner(input, prevId) {
  const file = input.files ? input.files[0] : null;
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { showToast('La imagen no debe superar 5 MB', 'error'); return; }

  // Antes esto recortaba directo al centro (object-fit:cover) sin que la
  // persona pudiera elegir qué parte de la foto se ve — si lo importante
  // de la imagen no estaba justo en el centro, se cortaba. Ahora se abre
  // el recortador (arrastrar + zoom, ver admin-image-crop.js) y el
  // recorte final se escribe en el preview hasta que la persona confirma.
  const reader = new FileReader();
  reader.onload = e => openImageCropper(e.target.result, prevId);
  reader.onerror = () => showToast('No se pudo leer la imagen', 'error');
  reader.readAsDataURL(file);
}

/* ══════════════════════════════════════════════════ */
/*  EXPORT CSV                                        */
/* ══════════════════════════════════════════════════ */
// "allPets" solo tiene la PÁGINA actual de Seguimiento (la llena loadSeguimiento(),
// pensada para pintar la tabla, no para exportar) — exportar desde ahí descargaba
// como máximo PAGE_SIZE filas en vez de todo el padrón. Se vuelve a pedir al
// servidor sin paginar (misma búsqueda/filtro que esté activo en Seguimiento, si hay
// alguno) para traer de verdad todas las filas que corresponden.
async function exportCSV() {
  showToast('Preparando el CSV...', 'info');
  let pets;
  try {
    const params = {};
    if (seguimientoState.q)       params.q       = seguimientoState.q;
    if (seguimientoState.especie) params.especie = seguimientoState.especie;
    if (seguimientoState.estatus) params.estatus = seguimientoState.estatus;
    pets = await apiGetTodasMascotas(params); // sin "page": el servidor regresa el arreglo completo, sin paginar
  } catch (err) {
    showToast(`No se pudo exportar: ${err.message}`, 'error');
    return;
  }

  const header = ['Folio','Nombre','Especie','Raza','Edad','Sexo','Vacunado','Esterilizado','Estatus','Dueño','Colonia','Registro'];
  const rows = pets.map(m => [
    m.id, m.nombre, m.especie, m.raza||'', m.edad_label||m.edad||'',
    m.sexo||'', m.vacunado?'Sí':'No', m.esterilizado?'Sí':'No',
    m.estatus, m.persona||'', m.colonia||'', m.fecha_registro||m.created_at||'',
  ]);
  const csv = [header,...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob(['\uFEFF'+csv], {type:'text/csv;charset=utf-8;'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `padron_mascotas_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  showToast(`CSV descargado correctamente (${rows.length} mascotas)`, 'success');
}

/* ══════════════════════════════════════════════════ */
/*  TOAST                                             */
/* ══════════════════════════════════════════════════ */
/* Un solo ícono por tipo (éxito/error/info) en vez de un emoji distinto
   pegado a mano en cada llamada a showToast() — más fácil de mantener
   consistente y menos "ensalada de emoji" en el código. */
const ICON_TOAST = {
  success: '<svg class="icon-line" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--green);"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>',
  error:   '<svg class="icon-line" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--red);"><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></svg>',
  info:    '<svg class="icon-line" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--orange);"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>',
};

function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = ICON_TOAST[type] || ICON_TOAST.info;
  const texto = document.createElement('span');
  texto.textContent = msg;
  toast.appendChild(texto);
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

