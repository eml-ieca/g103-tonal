# Tonal

Diario-calendario personal de trabajo

**Sitio en vivo:** https://eml-ieca.github.io/g103-tonal/

- HTML, CSS, y JavaScript puro, sin librerías ni servidor.

## Flujo planear

```mermaid
flowchart LR
    A["PLANEAR MI DÍA"] --> B["TOCAR UN HORARIO LIBRE DEL CALENDARIO DEL DÍA"]
    B --> C["SE PREVISUALIZA COMO SE APARTA-RESERVA EL HORARIO"]
    C --> D["SE ABRE UN CUADRO PEQUEÑO PARA DEFINIR LA ACTIVIDAD (TITULO, DURACION)"]
    D --> E["GUARDAS Y SE REGISTRA"]
```

## Flujo para atender (botón auxiliar)

```mermaid
flowchart LR
    A["HAY ACTIVIDADES QUE YA PASARON SIN ESTATUS"] --> B["EL BOTÓN MUESTRA CUÁNTAS SON"]
    B --> C["TOCO EL BOTÓN"]
    C --> D["VEO UNA TARJETA: LA MÁS RECIENTE"]
    D --> E["ELIJO SU ESTATUS CON UN TOQUE"]
    E --> F["SE GUARDA Y APARECE LA SIGUIENTE"]
    F --> G["AL TERMINAR, LA PILA SE CIERRA"]
```

## Cómo se construyó

Por capas, cada una pedida a la IA con el mismo formato de prompt: **ROL, OBJETIVOS, REGLAS y OUTPUT**.

1. El día cobra vida: reloj, fecha, horas y línea de "ahora".
2. Planear y guardar.
3. Botón auxiliar con pila de tarjetas.
4. Ayer y mañana.
5. Instalable (PWA).

## Como instalar Tonal v1.0

Tonal es una aplicación web instalable (PWA): no está en ninguna tienda.

**Android (Chrome)**
1. Abre https://eml-ieca.github.io/g103-tonal/
2. Menú de tres puntos › **Instalar app** (o "Agregar a pantalla principal").

**iPhone (Safari)**
1. Abre la misma dirección en Safari.
2. Botón **Compartir** › **Agregar a inicio**.

Se abre desde su ícono, a pantalla completa, y funciona sin internet.
Tus actividades se guardan solo en ese dispositivo.
