# Progreso del desarrollo

## Paso 1 — Base del proyecto

- [x] Inicialización con Vite, JavaScript ES modules y Three.js instalado por npm.
- [x] Configuración de Vite con `base: './'` y archivos de proyecto para GitHub Pages.
- [x] Historia, reglas y pilares guardados en `docs/HISTORIA.md`.
- [x] Arquitectura modular inicial: núcleo, mundo, entidad, sistemas, interfaz, audio y datos.
- [x] Estados definidos: CARGANDO, MENU, JUGANDO, PAUSA, CINEMATICA y FINAL.
- [x] Bucle con delta time, máquina de estados y bus de eventos.
- [x] Renderer con sombras, tone mapping ACES, ajuste al tamaño de ventana y límite de pixel ratio según calidad.
- [x] Escena 3D procedural de prueba con túnel, agua, cajas, luces de neón y linterna.
- [x] Controles de primera persona: WASD/flechas, ratón, correr, agacharse, cabeceo y colisión con cajas.
- [x] Controles táctiles y soporte básico de gamepad.
- [x] Menú de terror/neón, opciones, créditos, pausa, introducción y barra de carga.
- [x] Volumen, sensibilidad y calidad guardados en localStorage.
- [x] Menú y opciones iniciales, ampliados con instalación PWA y accesibilidad en el Paso 8.
- [x] Verificación final con `npm run build` (compilación correcta).
- [x] Prueba de interfaz en navegador: menú, opciones persistentes, introducción, pausa y controles táctiles.
- [x] Respaldo de cámara por arrastre si el navegador no concede Pointer Lock (por ejemplo, dentro de un marco embebido).

## Paso 3 — Linterna, batería y audio

- [x] Linterna SpotLight con sombras, cono volumétrico aditivo, retardo de giro y parpadeo con batería baja.
- [x] Alternar la linterna con F/clic derecho y concentrar el haz manteniendo clic izquierdo o el botón táctil.
- [x] Batería con consumo normal/concentrado, aviso de carga baja y baterías recogibles.
- [x] Un Reflejo de prueba solo recibe daño bajo el haz concentrado; HUD diegético sin barras de vida.
- [x] Audio procedural con buses, lluvia filtrada, goteos con reverb, drone, pasos por superficie, respiración, latidos y stinger.
- [x] Audio posicional Web Audio y volumen maestro conectado a Opciones.
- [x] Triggers reutilizables y apagón de prueba: parpadeo, oscuridad de 4,5 s y luces débiles al regresar.
- [x] Sistema de subtítulos y pensamientos de Mateo.
- [x] Verificación final con `npm run build` (24 módulos transformados; salida de producción correcta).
- [x] Pruebas focalizadas de batería, carga, agotamiento, activación única de triggers, duración del apagón y daño solo con haz concentrado.

## Paso 5 — Actos 1 y 2

- [x] Objetivos de investigación con HUD contextual y transiciones entre actos.
- [x] Vecino procedural que llega corriendo después del apagón; diálogo data-driven, subtítulos y cámara dirigida con barras cinematográficas.
- [x] Agua dinámica por zona y acto, corrientes que empujan, movimiento ralentizado/nado y filtro de audio bajo el agua.
- [x] Campamento abandonado con tiendas, fotos, pertenencias flotantes, fogata apagada y sala de máquinas procedural.
- [x] Radio interactuable con melodía sintetizada, variación de afinación, estática, voz procedural y audio posicional.
- [x] Interacciones contextuales con E y controles táctiles: recoger baterías, leer notas, escuchar la radio, accionar la palanca y abrir la salida.
- [x] Mapa ramificado de túneles, campamento oeste, sala de máquinas este y apariciones de Los Reflejos dirigidas por el Director.
- [x] Prueba de inicio en navegador: menú, apagón, llegada y diálogo del vecino, HUD de objetivos y paso al objetivo de los desaparecidos.
- [x] Si Pointer Lock no está disponible, el juego permanece activo y permite mirar arrastrando; solo se pausa al perder un bloqueo que sí se había adquirido.
- [x] Las cinemáticas devuelven posición y orientación de cámara al terminar; las fogatas permanecen apagadas tras el apagón y vuelven a su estado inicial al reiniciar.
- [x] `npm run build` correcto. Vite muestra únicamente el aviso de tamaño del bundle de Three.js.
- [ ] La duración objetivo de 15–20 minutos y el balance completo del recorrido todavía requieren pruebas de juego; las cinemáticas finales se completarán en un paso posterior.

## Paso 6 — Mapa abierto y secretos

- [x] Dos rutas laterales de ventilación con rejillas, pistas visuales, techos bajos, cámara y movimiento agachados, pasos y sonidos metálicos.
- [x] Salas ocultas con generadores, tableros, tuberías, logo de casino, cables brillantes y agua resplandeciente.
- [x] 20 fichas de casino, 10 notas narrativas en orden, 3 llaves maestras con acertijos o guardián y 8 easter eggs.
- [x] Diario con pestañas de notas, inventario, mapa que revela rutas al explorar y recompensas; 10 fichas desbloquean colores de linterna y 20 la galería.
- [x] Guardado automático y manual en `localStorage`, checkpoints, restauración de coleccionables, puzles, rejillas, batería, decisiones y botón «Continuar partida».
- [x] Tres decisiones persistentes con consecuencias en el desenlace; dejar la radio encendida atrae a Los Reflejos.
- [x] `npm run build` correcto. Vite conserva únicamente el aviso de tamaño del bundle.
- [x] Prueba de navegador: diario, pestañas de inventario/mapa, guardado manual, recarga y continuación de partida; avance del diálogo del vecino y del objetivo de los desaparecidos.
- [x] Corregida la transición de estado MENU → JUGANDO para restaurar partidas guardadas.
- [ ] La ruta completa de 15–20 minutos, accesibilidad de todos los secretos y balance aún requieren una partida de prueba manual.

## Paso 7 — Acto final y finales

- [x] Drenaje principal inundado con reja a la superficie, cabina de control, sobrevivientes, zonas seguras, presión de agua y aire limitado con checkpoints.
- [x] Dos palancas y tablero eléctrico que abren la reja; las oleadas de Los Reflejos las coordina el Director.
- [x] Final estándar y final secreto al reunir las tres llaves maestras y sobrecargar los generadores; las decisiones modifican sobrevivientes y epílogos.
- [x] Cinemáticas finales, música procedural, fundidos, transición al amanecer, créditos, estadísticas, finales desbloqueados y opción de volver a jugar.
- [x] Guardado y restauración del progreso final; corregido el orden de restauración para que reactivar un objetivo no sobrescriba el estado de la reja de servicio.
- [x] `npm run build` correcto. Vite conserva únicamente el aviso de tamaño del bundle.
- [x] Prueba de navegador desde checkpoints de acto final: entrada con la reja abierta, consumo de aire, palancas, tablero, apertura de la reja exterior, finales estándar y secreto, estadísticas, créditos, finales desbloqueados y volver a jugar.
- [ ] Una partida completa desde el inicio y el balance/duración del recorrido todavía requieren playtest manual.

## Paso 8 — Pulido, PWA y publicación

- [x] PWA instalable con manifest, iconos PNG 180/192/512 y maskable generados con `sharp`, service worker Workbox que precachea el juego y actualización automática.
- [x] Botón de instalación condicionado a disponibilidad; muestra estado instalado y guía visual de Safari para iOS.
- [x] Pantalla completa, petición de orientación horizontal y aviso para girar el móvil; pausa y guardado automático al perder el foco.
- [x] Calidad automática con medición de FPS, ajuste dinámico de resolución/sombras y opciones manuales.
- [x] Tutorial contextual inicial, consejos de carga, favicon y opciones de subtítulos, tamaño de texto, alto contraste y reducción de sustos/parpadeos.
- [x] Workflow de GitHub Actions para compilar y desplegar a Pages en push a `main`; las rutas de HTML, manifest, iconos, JS, CSS y service worker responden bajo una subruta simulada `/repo/`.
- [x] README con instalación, ejecución, despliegue y checklist manual de QA por acto y final.
- [x] `npm run build` correcto; Workbox precachea los archivos compilados. `npm audit` sin vulnerabilidades.
- [ ] Confirmar que el service worker queda activo y que una segunda carga funciona sin conexión; el navegador automatizado de este entorno mostró el registro sin worker activo.
- [ ] Completar una partida manual desde el inicio hasta ambos finales, medir rendimiento sostenido en PC/móvil y verificar un deploy real a GitHub Pages. Los finales y sistemas de instalación se probaron por separado.

## Estado final

Los pasos 1, 3 y 5–8 están implementados. Los pasos 2 y 4 no tienen secciones registradas en este historial. El proyecto compila y está preparado para Pages; siguen pendientes el checklist manual integral, la comprobación offline en un navegador con service workers activos y la publicación real.

### Cómo probar el Paso 5

1. Ejecuta `npm run dev` y abre la dirección local que indique Vite.
2. Pulsa **JUGAR** y luego **ENTRAR AL DRENAJE**. En escritorio usa WASD, Shift para correr, C para agacharte, F para la linterna, clic izquierdo mantenido para concentrar el haz y E para interactuar. Si el navegador no permite capturar el ratón, arrastra sobre la escena para mirar.
3. Avanza por el túnel central: el apagón activa la llegada del vecino y su diálogo. Sigue los objetivos del HUD; el agua del acto 2 sube al avanzar la historia, no por un temporizador.
4. Explora el campamento oeste y usa E en la radio; busca la sala de máquinas al este para accionar la palanca y vuelve a la reja de salida.
5. En móvil, usa el joystick y los botones táctiles; el botón **INTERACTUAR** ejecuta la misma acción que E.

### Cómo probar el Paso 6

1. Inicia una partida y sigue el objetivo hasta encontrar a los desaparecidos; al comenzar el acto 2, vuelve a las rejillas señaladas con luz y graffiti y ábrelas con E.
2. Agáchate con C para recorrer los ductos. Busca fichas, notas, llaves, easter eggs y las pistas para los tableros; pulsa **TAB** para revisar el diario, el inventario, el mapa y los extras.
3. Prueba las tres decisiones en sus encuentros. Sus resultados se conservan en la partida y modifican el texto del desenlace.
4. Guarda con **F5** o con **GUARDAR AHORA** en el diario. Recarga la página y usa **CONTINUAR PARTIDA** para comprobar la restauración.

### Cómo probar el Paso 7

1. Continúa la partida hasta abrir la reja de servicio y pulsa **E** en la entrada al drenaje principal.
2. Nada hasta la cabina siguiendo la luz y las voces de los sobrevivientes; vigila el aire y usa el respiradero seguro si lo necesitas.
3. En la cabina, acciona ambas palancas con **E** y después el tablero. Cruza la reja exterior cuando termine de abrirse y alcanza la salida.
4. Para el final secreto, conserva las tres llaves maestras de los caminos alternos, abre con ellas la cámara de generadores y sobrecarga el tablero antes de salir.
5. Revisa las consecuencias de las decisiones, estadísticas y finales desbloqueados; abre **VER CRÉDITOS** y prueba **VOLVER A JUGAR**.

La secuencia final se verificó en navegador desde checkpoints de prueba; no se completó una partida integral desde el inicio ni se balanceó la duración total.
