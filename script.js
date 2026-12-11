// ==========================================
// CAPA 1: RELOJ, FECHA, GRID Y LÍNEA ACTUAL
// ==========================================

const HORA_INICIO = 8;  // 08:00 (8 AM)
const HORA_FIN = 22;    // 22:00 (10 PM) - El último bloque cubre de 22:00 a 23:00

// Formatea un número entero a dos dígitos (ej. 8 -> "08")
function formatearDosDigitos(numero) {
  return String(numero).padStart(2, '0');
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

// Muestra la fecha actual en español con formato "DíaSemana DD de Mes AAAA"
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

  const ahora = new Date();
  const nombreDia = diasSemana[ahora.getDay()];
  const numeroDia = ahora.getDate();
  const nombreMes = meses[ahora.getMonth()];
  const anio = ahora.getFullYear();

  fechaEl.textContent = `${nombreDia} ${numeroDia} de ${nombreMes} ${anio}`;
}

// Calcula y actualiza la posición vertical de la línea roja según la hora actual
function actualizarLineaAhora() {
  const indicador = document.querySelector('.now-indicator');
  if (!indicador) return;

  const ahora = new Date();
  const horaDecimal = ahora.getHours() + (ahora.getMinutes() / 60);
  const totalHorasVisibles = (HORA_FIN - HORA_INICIO) + 1; // 15 bloques (de 08:00 a 22:59)

  // Ocultar la línea si la hora actual está fuera del rango visible
  if (horaDecimal < HORA_INICIO || horaDecimal >= HORA_FIN + 1) {
    indicador.style.display = 'none';
    return;
  }

  const horasTranscurridas = horaDecimal - HORA_INICIO;
  const porcentajeTop = (horasTranscurridas / totalHorasVisibles) * 100;

  indicador.style.display = 'flex';
  indicador.style.top = `${porcentajeTop}%`;
}

// Dibuja los renglones de horas (8 AM a 10 PM) y posiciona el indicador actual
function dibujarDia() {
  const timelineGrid = document.getElementById('timeline-grid');
  if (!timelineGrid) return;

  // Conservar o recrear el indicador de hora actual antes de limpiar el grid
  let indicador = timelineGrid.querySelector('.now-indicator');
  if (!indicador) {
    indicador = document.createElement('div');
    indicador.className = 'now-indicator';
    indicador.setAttribute('aria-hidden', 'true');
    indicador.innerHTML = '<span class="now-dot"></span><div class="now-line"></div>';
  }

  // Limpiar contenido estático previo y reinsertar el indicador
  timelineGrid.innerHTML = '';
  timelineGrid.appendChild(indicador);

  // Generar un renglón por cada hora desde las 08:00 hasta las 22:00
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

    row.appendChild(label);
    row.appendChild(slot);
    timelineGrid.appendChild(row);
  }

  actualizarLineaAhora();
}

// Inicializa los componentes visuales y arranca los intervalos de actualización
function iniciarCapa1() {
  actualizarFecha();
  actualizarReloj();
  dibujarDia();

  // Actualizar reloj y línea roja cada segundo para mantener sincronía exacta
  setInterval(() => {
    actualizarReloj();
    actualizarLineaAhora();
  }, 1000);
}

// Ejecutar cuando el DOM esté completamente cargado
document.addEventListener('DOMContentLoaded', iniciarCapa1);
