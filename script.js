// ==========================================
// TONAL - CAPA 1 & CAPA 2 (PLANEAR Y GUARDAR)
// ==========================================

const HORA_INICIO = 8;  // 08:00 (8 AM)
const HORA_FIN = 22;    // 22:00 (10 PM) - Último bloque cubre de 22:00 a 23:00
const STORAGE_KEY = 'tonal_actividades_v1';

let fechaActiva = new Date();
let horaSeleccionadaMinutos = null;

// Formatea un número entero a dos dígitos (ej. 8 -> "08")
function formatearDosDigitos(numero) {
  return String(numero).padStart(2, '0');
}

// Convierte una fecha Date a clave YYYY-MM-DD para agrupar actividades por día
function obtenerClaveFecha(fecha) {
  const anio = fecha.getFullYear();
  const mes = formatearDosDigitos(fecha.getMonth() + 1);
  const dia = formatearDosDigitos(fecha.getDate());
  return `${anio}-${mes}-${dia}`;
}

// Convierte minutos desde medianoche a formato HH:MM (ej. 540 -> "09:00")
function minutosAHoraStr(minutosTotales) {
  const horas = Math.floor(minutosTotales / 60);
  const mins = minutosTotales % 60;
  return `${formatearDosDigitos(horas)}:${formatearDosDigitos(mins)}`;
}

// Obtiene todas las actividades guardadas en localStorage
function obtenerTodasLasActividades() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Error al leer localStorage:', error);
    return {};
  }
}

// Guarda el diccionario completo de actividades en localStorage
function guardarTodasLasActividades(actividadesPorDia) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(actividadesPorDia));
}

// Obtiene la lista de actividades correspondientes a la fecha activa
function obtenerActividadesDelDia(fecha) {
  const todas = obtenerTodasLasActividades();
  const clave = obtenerClaveFecha(fecha);
  return todas[clave] || [];
}

// Actualiza el reloj en vivo en formato de 24 horas (HH:MM)
function actualizarReloj() {
  const relojEl = document.getElementById('live-clock');
  if (!relojEl) return;

  const ahora = new Date();
  const horas = formatearDosDigitos(ahora.getHours());
  const minutos = formatearDosDigitos(ahora.getMinutes());
  relojEl.textContent = `${horas}:${minutos}`;
}

// Muestra la fecha activa en español con formato "DíaSemana DD de Mes AAAA"
function actualizarFecha() {
  const fechaEl = document.getElementById('current-date');
  if (!fechaEl) return;

  const diasSemana = [
    'Domingo', 'Lunes', 'Martes', 'Miércoles',
    'Jueves', 'Viernes', 'Sábado'
  ];
  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const nombreDia = diasSemana[fechaActiva.getDay()];
  const numeroDia = fechaActiva.getDate();
  const nombreMes = meses[fechaActiva.getMonth()];
  const anio = fechaActiva.getFullYear();

  fechaEl.textContent = `${nombreDia} ${numeroDia} de ${nombreMes} ${anio}`;
}

// Calcula y actualiza la posición vertical de la línea roja según la hora actual
function actualizarLineaAhora() {
  const indicador = document.querySelector('.now-indicator');
  if (!indicador) return;

  const ahora = new Date();
  const esHoy = obtenerClaveFecha(ahora) === obtenerClaveFecha(fechaActiva);
  const horaDecimal = ahora.getHours() + (ahora.getMinutes() / 60);
  const totalHorasVisibles = (HORA_FIN - HORA_INICIO) + 1;

  // Ocultar la línea si no es el día de hoy o si está fuera del horario visible
  if (!esHoy || horaDecimal < HORA_INICIO || horaDecimal >= HORA_FIN + 1) {
    indicador.style.display = 'none';
    return;
  }

  const horasTranscurridas = horaDecimal - HORA_INICIO;
  const porcentajeTop = (horasTranscurridas / totalHorasVisibles) * 100;

  indicador.style.display = 'flex';
  indicador.style.top = `${porcentajeTop}%`;
}

// Verifica si un rango propuesto se empalma con actividades existentes o excede el día
function verificarTraslape(inicioMinutos, duracionMinutos, actividades) {
  const finMinutos = inicioMinutos + duracionMinutos;
  const limiteFinDia = (HORA_FIN + 1) * 60; // 23:00 (1380 min)

  if (finMinutos > limiteFinDia) {
    return `La actividad excede el horario límite del día (${minutosAHoraStr(limiteFinDia)}).`;
  }

  for (const act of actividades) {
    const actFin = act.inicioMinutos + act.duracion;
    // Existe traslape si inicioA < finB y finA > inicioB
    if (inicioMinutos < actFin && finMinutos > act.inicioMinutos) {
      return `Se encima con "${act.titulo}" (${minutosAHoraStr(act.inicioMinutos)} - ${minutosAHoraStr(actFin)}).`;
    }
  }

  return null;
}

// Muestra u oculta un mensaje de aviso dentro del modal emergente
function mostrarAvisoModal(mensaje) {
  const form = document.querySelector('#quick-modal .modal-form');
  if (!form) return;

  let alerta = form.querySelector('.modal-alert');
  if (!mensaje) {
    if (alerta) alerta.remove();
    return;
  }

  if (!alerta) {
    alerta = document.createElement('p');
    alerta.className = 'modal-alert';
    alerta.style.color = '#ff8080';
    alerta.style.fontSize = '0.78rem';
    alerta.style.marginTop = '-0.35rem';
    alerta.style.marginBottom = '0.5rem';
    const acciones = form.querySelector('.modal-actions');
    form.insertBefore(alerta, acciones);
  }

  alerta.textContent = mensaje;
}

// Dibuja la previsualización punteada sobre el horario libre seleccionado
function renderizarPrevisualizacion(inicioMinutos, duracionMinutos) {
  limpiarPrevisualizacion();
  if (inicioMinutos === null) return;

  const horaBloque = Math.floor(inicioMinutos / 60);
  const horaStr = `${formatearDosDigitos(horaBloque)}:00`;
  const row = document.querySelector(`.time-row[data-hour="${horaStr}"]`);
  if (!row) return;

  const slot = row.querySelector('.time-slot');
  if (!slot) return;

  const finMinutos = inicioMinutos + duracionMinutos;
  const alturaPorcentaje = (duracionMinutos / 60) * 100;

  slot.classList.add('is-previewing');
  const previewBox = document.createElement('div');
  previewBox.className = 'slot-preview-box';
  previewBox.style.position = 'relative';
  previewBox.style.zIndex = '5';
  previewBox.style.height = `calc(${alturaPorcentaje}% - 4px)`;
  previewBox.innerHTML = `<span>+ Nuevo bloque (${minutosAHoraStr(inicioMinutos)} - ${minutosAHoraStr(finMinutos)})</span>`;

  slot.appendChild(previewBox);
}

// Elimina cualquier previsualización visual activa en el calendario
function limpiarPrevisualizacion() {
  document.querySelectorAll('.time-slot.is-previewing').forEach((slot) => {
    slot.classList.remove('is-previewing');
    const box = slot.querySelector('.slot-preview-box');
    if (box) box.remove();
  });
}

// Abre el modal pequeño para definir título y duración sobre el horario tocado
function abrirModalPlaneacion(inicioMinutos) {
  const modal = document.getElementById('quick-modal');
  const badge = modal.querySelector('.modal-time-badge');
  const inputTitulo = document.getElementById('activity-name');
  const selectDuracion = document.getElementById('activity-duration');

  horaSeleccionadaMinutos = inicioMinutos;
  const duracionInicial = parseInt(selectDuracion.value, 10) || 60;

  badge.textContent = `${minutosAHoraStr(inicioMinutos)} hrs`;
  inputTitulo.value = '';
  mostrarAvisoModal('');

  renderizarPrevisualizacion(inicioMinutos, duracionInicial);
  modal.classList.add('is-open');
  inputTitulo.focus();
}

// Cierra el modal de planeación y limpia la previsualización
function cerrarModalPlaneacion() {
  const modal = document.getElementById('quick-modal');
  if (modal) modal.classList.remove('is-open');
  horaSeleccionadaMinutos = null;
  limpiarPrevisualizacion();
  mostrarAvisoModal('');
}

// Valida y guarda una nueva actividad en localStorage y redibuja el día
function guardarActividadDesdeModal() {
  if (horaSeleccionadaMinutos === null) return;

  const inputTitulo = document.getElementById('activity-name');
  const selectDuracion = document.getElementById('activity-duration');
  const titulo = inputTitulo.value.trim();
  const duracion = parseInt(selectDuracion.value, 10) || 60;

  // Regla: No se guarda sin título
  if (!titulo) {
    mostrarAvisoModal('Escribe un título para guardar la actividad.');
    inputTitulo.focus();
    return;
  }

  const actividadesHoy = obtenerActividadesDelDia(fechaActiva);

  // Regla: No se pueden encimar dos actividades en un mismo horario
  const errorTraslape = verificarTraslape(horaSeleccionadaMinutos, duracion, actividadesHoy);
  if (errorTraslape) {
    mostrarAvisoModal(errorTraslape);
    return;
  }

  const nuevaActividad = {
    id: Date.now().toString(),
    titulo,
    inicioMinutos: horaSeleccionadaMinutos,
    duracion,
    estatus: 'Pendiente'
  };

  const todas = obtenerTodasLasActividades();
  const claveDia = obtenerClaveFecha(fechaActiva);
  if (!todas[claveDia]) todas[claveDia] = [];

  todas[claveDia].push(nuevaActividad);
  todas[claveDia].sort((a, b) => a.inicioMinutos - b.inicioMinutos);
  guardarTodasLasActividades(todas);

  cerrarModalPlaneacion();
  dibujarDia();
}

// Renderiza cada actividad guardada en su renglón ocupando su altura proporcional
function renderizarActividades(actividades) {
  actividades.forEach((act) => {
    const horaBloque = Math.floor(act.inicioMinutos / 60);
    const offsetMinutos = act.inicioMinutos % 60;
    const horaStr = `${formatearDosDigitos(horaBloque)}:00`;

    const row = document.querySelector(`.time-row[data-hour="${horaStr}"]`);
    if (!row) return;

    const slot = row.querySelector('.time-slot');
    if (!slot) return;

    slot.classList.add('has-event');

    const finMinutos = act.inicioMinutos + act.duracion;
    const horarioTexto = `${minutosAHoraStr(act.inicioMinutos)} - ${minutosAHoraStr(finMinutos)}`;
    const topPorcentaje = (offsetMinutos / 60) * 100;
    const alturaPorcentaje = (act.duracion / 60) * 100;

    const card = document.createElement('article');
    card.className = `activity-card ${act.estatus === 'Terminada' ? 'status-completed' : 'status-pending'}`;
    card.style.position = 'absolute';
    card.style.left = '2px';
    card.style.right = '2px';
    card.style.top = `calc(${topPorcentaje}% + 2px)`;
    card.style.height = `calc(${alturaPorcentaje}% - 4px)`;
    card.style.minHeight = 'unset';

    const titleEl = document.createElement('h2');
    titleEl.className = 'activity-title';
    titleEl.textContent = act.titulo;

    const statusEl = document.createElement('span');
    statusEl.className = 'activity-status';
    statusEl.textContent = `${horarioTexto} · Estatus: ${act.estatus === 'Terminada' ? 'Terminada' : '-'}`;

    card.appendChild(titleEl);
    card.appendChild(statusEl);
    slot.appendChild(card);
  });
}

// Determina qué minuto exacto está libre dentro de una fila al tocarla
function calcularMinutoDisponibleEnFila(horaBloque, actividades) {
  const inicioHora = horaBloque * 60;
  const finHora = inicioHora + 60;

  // Si el inicio exacto de la hora (:00) está libre, usar :00
  const ocupadoEnPunto = actividades.some(
    (act) => inicioHora >= act.inicioMinutos && inicioHora < act.inicioMinutos + act.duracion
  );
  if (!ocupadoEnPunto) return inicioHora;

  // Si :00 está ocupado (ej. actividad previa de 30 min), revisar si :30 está libre
  const inicioMediaHora = inicioHora + 30;
  const ocupadoMediaHora = actividades.some(
    (act) => inicioMediaHora >= act.inicioMinutos && inicioMediaHora < act.inicioMinutos + act.duracion
  );
  if (!ocupadoMediaHora && inicioMediaHora < finHora) return inicioMediaHora;

  return null;
}

// Dibuja los renglones de horas (8 AM a 10 PM), actividades y línea actual
function dibujarDia() {
  const timelineGrid = document.getElementById('timeline-grid');
  if (!timelineGrid) return;

  let indicador = timelineGrid.querySelector('.now-indicator');
  if (!indicador) {
    indicador = document.createElement('div');
    indicador.className = 'now-indicator';
    indicador.setAttribute('aria-hidden', 'true');
    indicador.innerHTML = '<span class="now-dot"></span><div class="now-line"></div>';
  }

  timelineGrid.innerHTML = '';
  timelineGrid.appendChild(indicador);

  const actividadesHoy = obtenerActividadesDelDia(fechaActiva);

  for (let hora = HORA_INICIO; hora <= HORA_FIN; hora++) {
    const horaInicioStr = `${formatearDosDigitos(hora)}:00`;
    const horaFinStr = `${formatearDosDigitos(hora + 1)}:00`;

    const row = document.createElement('div');
    row.className = 'time-row';
    row.dataset.hour = horaInicioStr;

    const label = document.createElement('div');
    label.className = 'time-label';
    label.textContent = `${horaInicioStr} - ${horaFinStr}`;

    const slot = document.createElement('div');
    slot.className = 'time-slot';
    slot.tabIndex = 0;
    slot.setAttribute('role', 'button');
    slot.setAttribute('aria-label', `Reservar horario de ${horaInicioStr} a ${horaFinStr}`);

    const manejarSeleccionSlot = (evento) => {
      // Ignorar clics directos sobre una tarjeta ya existente
      if (evento.target.closest('.activity-card')) return;

      const minutoLibre = calcularMinutoDisponibleEnFila(hora, actividadesHoy);
      if (minutoLibre !== null) {
        abrirModalPlaneacion(minutoLibre);
      }
    };

    slot.addEventListener('click', manejarSeleccionSlot);
    slot.addEventListener('keydown', (evento) => {
      if (evento.key === 'Enter' || evento.key === ' ') {
        evento.preventDefault();
        manejarSeleccionSlot(evento);
      }
    });

    row.appendChild(label);
    row.appendChild(slot);
    timelineGrid.appendChild(row);
  }

  renderizarActividades(actividadesHoy);
  actualizarLineaAhora();
}

// Configura los eventos del modal rápido (guardar, cancelar y cambio de duración)
function configurarEventosModal() {
  const modal = document.getElementById('quick-modal');
  if (!modal) return;

  const form = modal.querySelector('.modal-form');
  const btnCancel = modal.querySelector('.btn-cancel');
  const selectDuracion = document.getElementById('activity-duration');
  const inputTitulo = document.getElementById('activity-name');

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    guardarActividadDesdeModal();
  });

  btnCancel.addEventListener('click', cerrarModalPlaneacion);

  // Actualizar previsualización en tiempo real al cambiar la duración en el selector
  selectDuracion.addEventListener('change', () => {
    if (horaSeleccionadaMinutos === null) return;
    const nuevaDuracion = parseInt(selectDuracion.value, 10) || 60;
    renderizarPrevisualizacion(horaSeleccionadaMinutos, nuevaDuracion);

    const actividadesHoy = obtenerActividadesDelDia(fechaActiva);
    const errorTraslape = verificarTraslape(horaSeleccionadaMinutos, nuevaDuracion, actividadesHoy);
    mostrarAvisoModal(errorTraslape || '');
  });

  // Limpiar aviso de error cuando el usuario empieza a escribir el título
  inputTitulo.addEventListener('input', () => {
    if (inputTitulo.value.trim()) {
      mostrarAvisoModal('');
    }
  });

  // Cerrar modal al hacer clic fuera de la tarjeta o presionar Escape
  modal.addEventListener('click', (evento) => {
    if (evento.target === modal) cerrarModalPlaneacion();
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && modal.classList.contains('is-open')) {
      cerrarModalPlaneacion();
    }
  });
}

// Inicializa los componentes visuales, eventos y reloj en tiempo real
function iniciarApp() {
  actualizarFecha();
  actualizarReloj();
  configurarEventosModal();
  dibujarDia();

  setInterval(() => {
    actualizarReloj();
    actualizarLineaAhora();
  }, 1000);
}

// Ejecutar cuando el DOM esté completamente cargado
document.addEventListener('DOMContentLoaded', iniciarApp);
