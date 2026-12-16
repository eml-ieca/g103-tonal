// ==========================================
// TONAL - CAPA 1, CAPA 2 & CAPA 3 (BOTÓN AUXILIAR)
// ==========================================

const HORA_INICIO = 8;  // 08:00 (8 AM)
const HORA_FIN = 22;    // 22:00 (10 PM) - Último bloque cubre de 22:00 a 23:00
const STORAGE_KEY = 'tonal_actividades_v1';

let fechaActiva = new Date();
let horaSeleccionadaMinutos = null;
let pilaPendientes = [];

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

// Convierte una clave YYYY-MM-DD a objeto Date a medianoche local
function claveAFechaLocal(clave) {
  const [anio, mes, dia] = clave.split('-').map(Number);
  return new Date(anio, mes - 1, dia, 0, 0, 0, 0);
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

// Formatea una clave YYYY-MM-DD a etiqueta legible (Hoy, Ayer o fecha corta)
function formatearEtiquetaDia(claveDia) {
  const hoy = new Date();
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);

  if (claveDia === obtenerClaveFecha(hoy)) return 'Hoy';
  if (claveDia === obtenerClaveFecha(ayer)) return 'Ayer';

  const fechaObj = claveAFechaLocal(claveDia);
  const mesesCortos = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${fechaObj.getDate()} ${mesesCortos[fechaObj.getMonth()]}`;
}

// Calcula y actualiza la posición vertical de la línea roja según la hora actual
function actualizarLineaAhora() {
  const indicador = document.querySelector('.now-indicator');
  if (!indicador) return;

  const ahora = new Date();
  const esHoy = obtenerClaveFecha(ahora) === obtenerClaveFecha(fechaActiva);
  const horaDecimal = ahora.getHours() + (ahora.getMinutes() / 60);
  const totalHorasVisibles = (HORA_FIN - HORA_INICIO) + 1;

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
  const limiteFinDia = (HORA_FIN + 1) * 60;

  if (finMinutos > limiteFinDia) {
    return `La actividad excede el horario límite del día (${minutosAHoraStr(limiteFinDia)}).`;
  }

  for (const act of actividades) {
    const actFin = act.inicioMinutos + act.duracion;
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

  if (!titulo) {
    mostrarAvisoModal('Escribe un título para guardar la actividad.');
    inputTitulo.focus();
    return;
  }

  const actividadesHoy = obtenerActividadesDelDia(fechaActiva);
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
    estatus: null
  };

  const todas = obtenerTodasLasActividades();
  const claveDia = obtenerClaveFecha(fechaActiva);
  if (!todas[claveDia]) todas[claveDia] = [];

  todas[claveDia].push(nuevaActividad);
  todas[claveDia].sort((a, b) => a.inicioMinutos - b.inicioMinutos);
  guardarTodasLasActividades(todas);

  cerrarModalPlaneacion();
  revisarPendientesYActualizar();
  dibujarDia();
}

// ==========================================
// CAPA 3: BOTÓN AUXILIAR Y PILA DE PENDIENTES
// ==========================================

// Determina si una actividad no tiene un estatus definitivo asignado
function estaSinEstatus(actividad) {
  return !actividad.estatus || actividad.estatus === 'Pendiente' || actividad.estatus === '-';
}

// Marca automáticamente como "Sin resolución" lo que quedó sin estatus antes de ayer
function expirarActividadesAnterioresAAyer() {
  const todas = obtenerTodasLasActividades();
  const hoy = new Date();
  const inicioAyer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1, 0, 0, 0, 0);
  let huboCambios = false;

  Object.keys(todas).forEach((claveDia) => {
    const fechaDia = claveAFechaLocal(claveDia);
    if (fechaDia < inicioAyer) {
      todas[claveDia].forEach((act) => {
        if (estaSinEstatus(act)) {
          act.estatus = 'Sin resolución';
          huboCambios = true;
        }
      });
    }
  });

  if (huboCambios) {
    guardarTodasLasActividades(todas);
  }
}

// Obtiene todas las actividades ya terminadas en horario pero sin estatus, ordenadas de la más reciente a la más antigua
function obtenerActividadesPendientesOrdenadas() {
  expirarActividadesAnterioresAAyer();

  const todas = obtenerTodasLasActividades();
  const ahora = new Date();
  const claveHoy = obtenerClaveFecha(ahora);
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const pendientes = [];

  Object.keys(todas).forEach((claveDia) => {
    const fechaDia = claveAFechaLocal(claveDia);

    todas[claveDia].forEach((act) => {
      if (!estaSinEstatus(act)) return;

      const finMinutos = act.inicioMinutos + act.duracion;
      let yaPasoHorario = false;

      if (claveDia < claveHoy) {
        yaPasoHorario = true;
      } else if (claveDia === claveHoy && finMinutos <= minutosAhora) {
        yaPasoHorario = true;
      }

      if (yaPasoHorario) {
        const timestampFin = fechaDia.getTime() + (finMinutos * 60000);
        pendientes.push({
          claveDia,
          actividad: act,
          timestampFin
        });
      }
    });
  });

  // Ordenar de la más reciente a la más antigua
  pendientes.sort((a, b) => b.timestampFin - a.timestampFin);
  return pendientes;
}

// Actualiza el contador numérico y el estado visual del botón flotante auxiliar
function actualizarBadgeBotonAuxiliar() {
  const fabBtn = document.querySelector('.fab-assistant');
  if (!fabBtn) return;

  const badge = fabBtn.querySelector('.fab-badge');
  pilaPendientes = obtenerActividadesPendientesOrdenadas();
  const total = pilaPendientes.length;

  if (badge) {
    badge.textContent = total;
    badge.style.display = total > 0 ? 'flex' : 'none';
  }

  fabBtn.setAttribute(
    'aria-label',
    total > 0
      ? `Atender ${total} ${total === 1 ? 'actividad pasada pendiente' : 'actividades pasadas pendientes'}`
      : 'No hay actividades pendientes por resolver'
  );
}

// Muestra una notificación flotante temporal (toast) en pantalla
function mostrarToast(mensaje) {
  const contenedor = document.querySelector('.app-container') || document.body;
  let toast = document.getElementById('tonal-toast');

  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'tonal-toast';
    Object.assign(toast.style, {
      position: 'absolute',
      bottom: '104px',
      left: '50%',
      transform: 'translateX(-50%) translateY(10px)',
      backgroundColor: '#16181c',
      color: '#f3f4f6',
      border: '1px solid #26787d',
      borderRadius: '6px',
      padding: '0.6rem 1rem',
      fontSize: '0.82rem',
      fontWeight: '500',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.75)',
      zIndex: '40',
      opacity: '0',
      pointerEvents: 'none',
      transition: 'opacity 0.2s ease, transform 0.2s ease',
      whiteSpace: 'nowrap',
      maxWidth: '90%',
      textOverflow: 'ellipsis',
      overflow: 'hidden'
    });
    contenedor.appendChild(toast);
  }

  toast.textContent = mensaje;
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
  });

  clearTimeout(toast._timerId);
  toast._timerId = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(10px)';
  }, 2600);
}

// Crea o devuelve el contenedor modal de la pila de tarjetas pendientes
function obtenerContenedorStack() {
  let backdrop = document.getElementById('pending-stack-modal');
  if (backdrop) return backdrop;

  const appContainer = document.querySelector('.app-container') || document.body;

  backdrop = document.createElement('div');
  backdrop.id = 'pending-stack-modal';
  backdrop.className = 'quick-modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Resolver actividades pendientes');

  backdrop.innerHTML = `
    <div class="quick-modal-card" style="max-width: 340px; position: relative;">
      <header class="modal-header" style="margin-bottom: 0.75rem;">
        <div>
          <h3 style="font-size: 0.95rem; font-weight: 600;">Actividades sin estatus</h3>
          <p id="stack-counter-label" style="font-size: 0.74rem; color: #9ca3af; margin-top: 2px;"></p>
        </div>
        <button type="button" id="stack-close-btn" class="btn-cancel" style="padding: 0.25rem 0.55rem; font-size: 0.78rem;" aria-label="Cerrar pila">✕</button>
      </header>
      <div id="stack-card-stage" style="position: relative; min-height: 195px; display: flex; flex-direction: column; justify-content: space-between;"></div>
    </div>
  `;

  appContainer.appendChild(backdrop);

  backdrop.querySelector('#stack-close-btn').addEventListener('click', cerrarStackPendientes);
  backdrop.addEventListener('click', (evento) => {
    if (evento.target === backdrop) cerrarStackPendientes();
  });

  return backdrop;
}

// Cierra el modal de la pila de tarjetas pendientes
function cerrarStackPendientes() {
  const backdrop = document.getElementById('pending-stack-modal');
  if (backdrop) backdrop.classList.remove('is-open');
}

// Guarda el estatus seleccionado para la tarjeta actual y avanza a la siguiente
function resolverActividadEnPila(claveDia, actividadId, nuevoEstatus) {
  const todas = obtenerTodasLasActividades();
  const listaDia = todas[claveDia];

  if (listaDia) {
    const objetivo = listaDia.find((item) => item.id === actividadId);
    if (objetivo) {
      objetivo.estatus = nuevoEstatus;
      guardarTodasLasActividades(todas);
    }
  }

  actualizarBadgeBotonAuxiliar();
  dibujarDia();

  if (pilaPendientes.length === 0) {
    cerrarStackPendientes();
    mostrarToast('¡Todo al día! No quedan actividades pendientes.');
  } else {
    renderizarTarjetaActualDePila();
  }
}

// Dibuja la tarjeta superior de la pila (la actividad pendiente más reciente)
function renderizarTarjetaActualDePila() {
  pilaPendientes = obtenerActividadesPendientesOrdenadas();

  if (pilaPendientes.length === 0) {
    cerrarStackPendientes();
    return;
  }

  const backdrop = obtenerContenedorStack();
  const stage = backdrop.querySelector('#stack-card-stage');
  const counterLabel = backdrop.querySelector('#stack-counter-label');

  const actual = pilaPendientes[0];
  const { claveDia, actividad } = actual;
  const finMinutos = actividad.inicioMinutos + actividad.duracion;
  const rangoHorario = `${minutosAHoraStr(actividad.inicioMinutos)} - ${minutosAHoraStr(finMinutos)}`;
  const etiquetaDia = formatearEtiquetaDia(claveDia);

  counterLabel.textContent = `Pendiente 1 de ${pilaPendientes.length} · Más reciente`;

  // Efecto visual de tarjetas apiladas detrás si hay más de 1 pendiente
  const sombraApilada = pilaPendientes.length > 1
    ? '0 6px 0 -2px #1e2228, 0 7px 0 -2px #33373d, 0 12px 0 -4px #14171b, 0 13px 0 -4px #2a2e33'
    : 'none';

  stage.innerHTML = `
    <div style="
      background: linear-gradient(180deg, #22262c 0%, #14161a 100%);
      border: 1px solid #68707a;
      border-radius: 6px;
      padding: 1rem;
      margin-bottom: 0.9rem;
      box-shadow: ${sombraApilada};
    ">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
        <span style="font-size: 0.72rem; font-weight: 600; color: #8ce0e5; background: rgba(20, 73, 76, 0.55); border: 1px solid #26787d; padding: 0.15rem 0.5rem; border-radius: 3px;">
          ${etiquetaDia} · ${rangoHorario}
        </span>
        <span style="font-size: 0.72rem; color: #9ca3af;">${actividad.duracion} min</span>
      </div>
      <h4 style="font-size: 1rem; font-weight: 600; color: #f3f4f6; line-height: 1.35;">
        ${actividad.titulo}
      </h4>
    </div>

    <div style="display: flex; flex-direction: column; gap: 0.45rem;">
      <button type="button" data-status="Terminada" style="
        width: 100%; padding: 0.55rem 0.75rem; border-radius: 4px; cursor: pointer;
        background: linear-gradient(180deg, #376123 0%, #233f16 100%);
        border: 1px solid #4d8532; color: #ffffff; font-size: 0.84rem; font-weight: 600; text-align: left;
      ">✓ Terminada</button>

      <button type="button" data-status="Requiere continuación" style="
        width: 100%; padding: 0.55rem 0.75rem; border-radius: 4px; cursor: pointer;
        background-color: #14494c;
        border: 1px solid #26787d; color: #ffffff; font-size: 0.84rem; font-weight: 600; text-align: left;
      ">↻ Requiere continuación</button>

      <button type="button" data-status="Cancelada" style="
        width: 100%; padding: 0.55rem 0.75rem; border-radius: 4px; cursor: pointer;
        background-color: #2b1d1d;
        border: 1px solid #a84444; color: #f3f4f6; font-size: 0.84rem; font-weight: 600; text-align: left;
      ">✕ Cancelada</button>
    </div>
  `;

  stage.querySelectorAll('button[data-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      resolverActividadEnPila(claveDia, actividad.id, btn.dataset.status);
    });
  });

  backdrop.classList.add('is-open');
}

// Abre la pila de tarjetas al tocar el botón auxiliar o muestra toast si está vacía
function manejarClickBotonAuxiliar() {
  pilaPendientes = obtenerActividadesPendientesOrdenadas();

  if (pilaPendientes.length === 0) {
    mostrarToast('No hay actividades pendientes por resolver.');
    return;
  }

  renderizarTarjetaActualDePila();
}

// Revisa pendientes, actualiza badge y refresca si la pila estaba abierta
function revisarPendientesYActualizar() {
  actualizarBadgeBotonAuxiliar();

  const backdrop = document.getElementById('pending-stack-modal');
  if (backdrop && backdrop.classList.contains('is-open')) {
    if (pilaPendientes.length === 0) {
      cerrarStackPendientes();
    } else {
      renderizarTarjetaActualDePila();
    }
  }
}

// Configura el evento del botón flotante auxiliar
function configurarBotonAuxiliar() {
  const fabBtn = document.querySelector('.fab-assistant');
  if (!fabBtn) return;

  fabBtn.addEventListener('click', manejarClickBotonAuxiliar);
}

// ==========================================
// RENDERIZADO DEL CALENDARIO DIARIO
// ==========================================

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

    const esTerminada = act.estatus === 'Terminada';
    const textoEstatus = estaSinEstatus(act) ? '-' : act.estatus;

    const card = document.createElement('article');
    card.className = `activity-card ${esTerminada ? 'status-completed' : 'status-pending'}`;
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
    statusEl.textContent = `${horarioTexto} · Estatus: ${textoEstatus}`;

    card.appendChild(titleEl);
    card.appendChild(statusEl);
    slot.appendChild(card);
  });
}

// Determina qué minuto exacto está libre dentro de una fila al tocarla
function calcularMinutoDisponibleEnFila(horaBloque, actividades) {
  const inicioHora = horaBloque * 60;
  const finHora = inicioHora + 60;

  const ocupadoEnPunto = actividades.some(
    (act) => inicioHora >= act.inicioMinutos && inicioHora < act.inicioMinutos + act.duracion
  );
  if (!ocupadoEnPunto) return inicioHora;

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

  selectDuracion.addEventListener('change', () => {
    if (horaSeleccionadaMinutos === null) return;
    const nuevaDuracion = parseInt(selectDuracion.value, 10) || 60;
    renderizarPrevisualizacion(horaSeleccionadaMinutos, nuevaDuracion);

    const actividadesHoy = obtenerActividadesDelDia(fechaActiva);
    const errorTraslape = verificarTraslape(horaSeleccionadaMinutos, nuevaDuracion, actividadesHoy);
    mostrarAvisoModal(errorTraslape || '');
  });

  inputTitulo.addEventListener('input', () => {
    if (inputTitulo.value.trim()) {
      mostrarAvisoModal('');
    }
  });

  modal.addEventListener('click', (evento) => {
    if (evento.target === modal) cerrarModalPlaneacion();
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') {
      if (modal.classList.contains('is-open')) cerrarModalPlaneacion();
      cerrarStackPendientes();
    }
  });
}

// Inicializa los componentes visuales, eventos y temporizadores en tiempo real
function iniciarApp() {
  actualizarFecha();
  actualizarReloj();
  configurarEventosModal();
  configurarBotonAuxiliar();
  revisarPendientesYActualizar();
  dibujarDia();

  // Actualizar reloj y línea roja cada segundo
  setInterval(() => {
    actualizarReloj();
    actualizarLineaAhora();
  }, 1000);

  // Regla: Revisar cada 30 segundos si hay actividades pendientes o expiradas
  setInterval(() => {
    revisarPendientesYActualizar();
    dibujarDia();
  }, 30000);
}

// Ejecutar cuando el DOM esté completamente cargado
document.addEventListener('DOMContentLoaded', iniciarApp);

// ==========================================
// CAPA 4: NAVEGACIÓN ENTRE DÍAS Y SOLO LECTURA
// ==========================================

// Devuelve una fecha normalizada a medianoche local (00:00:00)
function normalizarMedianoche(fecha) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), 0, 0, 0, 0);
}

// Verifica si la fecha consultada es anterior al día de hoy
function esDiaPasado(fecha) {
  const hoy = normalizarMedianoche(new Date());
  return normalizarMedianoche(fecha) < hoy;
}

// Verifica si la fecha alcanzó el límite máximo permitido (mañana = hoy + 1 día)
function alcanzoLimiteFuturo(fecha) {
  const manana = normalizarMedianoche(new Date());
  manana.setDate(manana.getDate() + 1);
  return normalizarMedianoche(fecha) >= manana;
}

// Sincroniza el estado de los botones de navegación y el modo solo lectura del tablero
function actualizarEstadoNavegacionDias() {
  const btnSiguiente = document.querySelector('.nav-arrow-btn[aria-label*="siguiente"]');
  const timelineGrid = document.getElementById('timeline-grid');

  if (btnSiguiente) {
    const bloquearSiguiente = alcanzoLimiteFuturo(fechaActiva);
    btnSiguiente.disabled = bloquearSiguiente;
    btnSiguiente.setAttribute('aria-disabled', String(bloquearSiguiente));
  }

  if (timelineGrid) {
    timelineGrid.classList.toggle('is-past-day', esDiaPasado(fechaActiva));
  }
}

// Desplaza la vista un día hacia atrás (-1) o hacia adelante (+1) respetando el límite
function navegarDias(delta) {
  const destino = normalizarMedianoche(fechaActiva);
  destino.setDate(destino.getDate() + delta);

  const limiteMaximo = normalizarMedianoche(new Date());
  limiteMaximo.setDate(limiteMaximo.getDate() + 1);

  if (destino > limiteMaximo) return;

  fechaActiva = destino;
  cerrarModalPlaneacion();
  actualizarFecha();
  dibujarDia();
  actualizarEstadoNavegacionDias();
}

// Regresa directamente al día actual al pulsar la pestaña "DÍA"
function navegarADiaActual() {
  fechaActiva = new Date();
  cerrarModalPlaneacion();
  actualizarFecha();
  dibujarDia();
  actualizarEstadoNavegacionDias();
}

// Configura los controles de navegación y bloquea la edición en días pasados
function configurarNavegacionTemporal() {
  const btnAnterior = document.querySelector('.nav-arrow-btn[aria-label*="anterior"]');
  const btnSiguiente = document.querySelector('.nav-arrow-btn[aria-label*="siguiente"]');
  const tabDia = Array.from(document.querySelectorAll('.tabs-nav .tab-btn'))
    .find((btn) => btn.textContent.trim().toUpperCase() === 'DÍA');
  const timelineGrid = document.getElementById('timeline-grid');

  if (btnAnterior) {
    btnAnterior.addEventListener('click', () => navegarDias(-1));
  }

  if (btnSiguiente) {
    btnSiguiente.addEventListener('click', () => navegarDias(1));
  }

  if (tabDia) {
    tabDia.addEventListener('click', navegarADiaActual);
  }

  // Intercepta clics y teclado en fase de captura para impedir planeación en el pasado
  if (timelineGrid) {
    const bloquearEdicionPasado = (evento) => {
      if (!esDiaPasado(fechaActiva)) return;
      if (evento.type === 'keydown' && evento.key !== 'Enter' && evento.key !== ' ') return;

      if (evento.target.closest('.time-slot')) {
        evento.stopImmediatePropagation();
        evento.preventDefault();
      }
    };

    timelineGrid.addEventListener('click', bloquearEdicionPasado, true);
    timelineGrid.addEventListener('keydown', bloquearEdicionPasado, true);
  }

  actualizarEstadoNavegacionDias();
  setInterval(actualizarEstadoNavegacionDias, 30000);
}

document.addEventListener('DOMContentLoaded', configurarNavegacionTemporal);

// ==========================================
// CAPA 5: INSTALABLE (PWA)
// ==========================================

// Registra el archivo sw.js, que guarda una copia de Tonal para abrir sin internet
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js');
  });
}
