let tareas = [];
let idContador = 1;

// ── CARGAR DESDE tareas.json ───────────────────────────────────────────────

async function cargarJSON() {
  try {
    const respuesta = await fetch('tareas.json');
    const datos = await respuesta.json();
    tareas = datos.tareas || [];
    idContador = datos.idContador || (tareas.length + 1);
  } catch (error) {
    console.warn('No se pudo leer tareas.json, iniciando vacío.');
    tareas = [];
    idContador = 1;
  }
  renderizar();
}

// ── EXPORTAR A ARCHIVO .json ───────────────────────────────────────────────

function exportarJSON() {
  const datos = {
    idContador: idContador,
    tareas: tareas
  };
  const contenido = JSON.stringify(datos, null, 2);
  const blob = new Blob([contenido], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tareas.json';
  a.click();
  URL.revokeObjectURL(url);
}

// ── IMPORTAR DESDE ARCHIVO .json ──────────────────────────────────────────

function importarJSON(event) {
  const archivo = event.target.files[0];
  if (!archivo) return;

  const lector = new FileReader();
  lector.onload = function(e) {
    try {
      const datos = JSON.parse(e.target.result);
      if (datos.tareas && Array.isArray(datos.tareas)) {
        tareas = datos.tareas;
        idContador = datos.idContador || (tareas.length + 1);
        renderizar();
        alert('✅ Tareas importadas correctamente.');
      } else {
        alert('❌ El archivo JSON no tiene el formato correcto.');
      }
    } catch (err) {
      alert('❌ Error al leer el archivo JSON.');
    }
  };
  lector.readAsText(archivo);
  event.target.value = '';
}

// ── LIMPIAR TODO ──────────────────────────────────────────────────────────

function limpiarDatos() {
  if (confirm('¿Seguro que quieres eliminar todas las tareas?')) {
    tareas = [];
    idContador = 1;
    renderizar();
  }
}

// ── LÓGICA PRINCIPAL ──────────────────────────────────────────────────────

function calcularDias(fechaLimite) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const limite = new Date(fechaLimite);
  limite.setHours(0, 0, 0, 0);
  return Math.round((limite - hoy) / (1000 * 60 * 60 * 24));
}

function crearTarjetaHTML(tarea) {
  const dias = calcularDias(tarea.fecha);
  let clasesDias = '', textoDias = '';

  if (dias < 0) {
    clasesDias = 'dias-urgente';
    textoDias = `Venció hace ${Math.abs(dias)} día(s)`;
  } else if (dias === 0) {
    clasesDias = 'dias-urgente';
    textoDias = '¡Vence hoy!';
  } else if (dias <= 3) {
    clasesDias = 'dias-cerca';
    textoDias = `${dias} día(s) restante(s)`;
  } else {
    clasesDias = 'dias-ok';
    textoDias = `${dias} día(s) restante(s)`;
  }

  let botonesHTML = '';
  if (tarea.columna !== 'porhacer')
    botonesHTML += `<button class="btn-mover" onclick="moverTarea(${tarea.id}, 'porhacer')">⬅ Por hacer</button>`;
  if (tarea.columna !== 'enproceso')
    botonesHTML += `<button class="btn-mover" onclick="moverTarea(${tarea.id}, 'enproceso')">🔄 En proceso</button>`;
  if (tarea.columna !== 'terminado')
    botonesHTML += `<button class="btn-mover" onclick="moverTarea(${tarea.id}, 'terminado')">✅ Terminado</button>`;

  return `
    <div class="tarjeta" id="tarjeta-${tarea.id}">
      <div class="tarjeta-titulo">${tarea.nombre}</div>
      <div class="tarjeta-meta">
        <span class="tag tag-materia">${tarea.materia}</span>
        <span class="tag tag-prioridad-${tarea.prioridad}">
          ${tarea.prioridad.charAt(0).toUpperCase() + tarea.prioridad.slice(1)}
        </span>
      </div>
      <div class="dias-restantes ${clasesDias}">📅 <span>${textoDias}</span></div>
      <div class="tarjeta-botones">
        ${botonesHTML}
        <button class="btn-eliminar" onclick="eliminarTarea(${tarea.id})">🗑</button>
      </div>
    </div>
  `;
}

function renderizar() {
  const filtroMateria = document.getElementById('filtro-materia').value;
  const filtroOrden = document.getElementById('filtro-orden').value;

  let tareasFiltradas = tareas.filter(t => !filtroMateria || t.materia === filtroMateria);

  if (filtroOrden === 'urgente') {
    tareasFiltradas.sort((a, b) => calcularDias(a.fecha) - calcularDias(b.fecha));
  } else if (filtroOrden === 'prioridad') {
    const orden = { alta: 0, media: 1, baja: 2 };
    tareasFiltradas.sort((a, b) => orden[a.prioridad] - orden[b.prioridad]);
  }

  ['porhacer', 'enproceso', 'terminado'].forEach(col => {
    const contenedor = document.getElementById(`col-${col}`);
    const contador = document.getElementById(`cnt-${col}`);
    const tareasCol = tareasFiltradas.filter(t => t.columna === col);
    contador.textContent = tareasCol.length;
    contenedor.innerHTML = tareasCol.length === 0
      ? '<div class="vacia">Sin tareas aquí</div>'
      : tareasCol.map(crearTarjetaHTML).join('');
  });

  actualizarFiltroMaterias();
}

function agregarTarea() {
  const nombre = document.getElementById('input-nombre').value.trim();
  const materia = document.getElementById('input-materia').value.trim();
  const fecha = document.getElementById('input-fecha').value;
  const prioridad = document.getElementById('input-prioridad').value;

  if (!nombre || !materia || !fecha) {
    alert('Por favor llena todos los campos.');
    return;
  }

  tareas.push({ id: idContador++, nombre, materia, fecha, prioridad, columna: 'porhacer' });

  document.getElementById('input-nombre').value = '';
  document.getElementById('input-materia').value = '';
  document.getElementById('input-fecha').value = '';
  document.getElementById('input-prioridad').value = 'media';

  renderizar();
}

function moverTarea(id, nuevaColumna) {
  const tarea = tareas.find(t => t.id === id);
  if (tarea) {
    tarea.columna = nuevaColumna;
    renderizar();
  }
}

function eliminarTarea(id) {
  tareas = tareas.filter(t => t.id !== id);
  renderizar();
}

function actualizarFiltroMaterias() {
  const select = document.getElementById('filtro-materia');
  const valorActual = select.value;
  const materias = [...new Set(tareas.map(t => t.materia))];
  select.innerHTML = '<option value="">Todas las materias</option>';
  materias.forEach(m => {
    const op = document.createElement('option');
    op.value = m;
    op.textContent = m;
    if (m === valorActual) op.selected = true;
    select.appendChild(op);
  });
}

document.getElementById('filtro-materia').addEventListener('change', renderizar);
document.getElementById('filtro-orden').addEventListener('change', renderizar);

// Que al hacer clic en cualquier parte del campo de fecha se abra el calendario
const inputFecha = document.getElementById('input-fecha');
inputFecha.addEventListener('click', () => {
  if (inputFecha.showPicker) inputFecha.showPicker();
});

cargarJSON();