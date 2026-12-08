# LOS REFLEJOS

Videojuego de terror 3D en primera persona para navegador, ambientado en los túneles de drenaje bajo los casinos de Las Vegas. Incluye los actos 1–3, rutas secretas, coleccionables, decisiones, guardado local y dos finales. Es una PWA instalable configurada para jugar sin conexión después de la primera carga completa.

El escenario, sus texturas y la iluminación se generan por código. No se requieren assets externos.

## Desarrollo

```bash
npm install
npm run dev
```

## Controles del prototipo

- **W A S D** o **flechas:** moverse.
- **Ratón:** mirar (Pointer Lock en ordenador; arrastrar como alternativa).
- **Shift:** correr.
- **C:** agacharse.
- **F** o **clic derecho:** encender/apagar la linterna.
- **Clic izquierdo mantenido:** concentrar el haz (consume más batería y puede disolver al Reflejo).
- **E:** interactuar con baterías, notas, radios, palancas y la salida.
- **Tab:** abrir el diario, inventario, mapa y recompensas.
- **F5:** guardar manualmente.
- **Esc:** pausar o liberar el ratón.
- **PANTALLA COMPLETA:** menú principal; en móviles solicita orientación horizontal cuando el navegador lo permite.
- **Pantalla táctil:** joystick izquierdo, zona derecha para mirar y botones de correr, agacharse, linterna, haz e interacción.
- **Gamepad:** palanca izquierda para moverse y botón A para correr.

La linterna normal consume batería lentamente; el haz concentrado la gasta deprisa. Las baterías se recogen con **E**. Tras el apagón inicial, el vecino llega al campamento y activa el primer objetivo. Explora el campamento oeste, lee sus notas, escucha la radio y avanza por los túneles hasta la sala de máquinas este; el agua sube al cambiar de acto y Los Reflejos se activan según el avance. El recorrido incluye subtítulos, pensamientos, cinemáticas breves y audio generado con Web Audio. Encuentra las rejillas cuando se abran las rutas del acto 2, agáchate para atravesar los ductos y busca fichas, notas, llaves y secretos. El progreso se guarda automáticamente y puede guardarse con **F5** o desde el diario; usa **CONTINUAR PARTIDA** en el menú para retomarlo.

Para probar el recorrido, inicia el juego y avanza con **W**. Después del diálogo, sigue los objetivos del HUD; apunta al objeto y pulsa **E** para recoger o interactuar. La palanca de la sala de máquinas abre la reja del extremo del túnel.

Las opciones de volumen, sensibilidad, calidad gráfica automática/manual y accesibilidad se guardan en el navegador. Accesibilidad incluye subtítulos, texto grande, alto contraste para daltonismo y reducción de parpadeos/sustos. El juego pausa y guarda al perder el foco.

## Instalar y jugar sin conexión

1. Abre la publicación HTTPS o sirve el proyecto compilado por localhost; la PWA no se puede instalar desde `file://`.
2. En un navegador compatible, usa **DESCARGAR JUEGO** cuando aparezca en el menú.
3. En iPhone/iPad, abre el sitio con Safari y usa **Compartir → Añadir a pantalla de inicio**.
4. Después de cargar la aplicación y el service worker una vez, vuelve a abrirla sin conexión. El service worker almacena el HTML, el código, estilos, iconos y manifest; las partidas siguen en el almacenamiento local de ese navegador.

La aplicación pide pantalla completa y orientación horizontal desde el botón del menú. Si el navegador no permite bloquear la orientación, muestra un aviso para girar el dispositivo manualmente.

## Compilar para publicar

```bash
npm run build
```

La carpeta `dist/` resultante se puede publicar como sitio estático en GitHub Pages. Vite está configurado con `base: './'` para que las rutas funcionen desde el subdirectorio del repositorio.

GitHub Actions compila y publica cada push a `main`. En el repositorio, configura **Settings → Pages → Build and deployment → Source: GitHub Actions**. Los iconos se generan antes del build con `npm run generate:icons`.

## Checklist de QA manual

- [ ] **Acto 1:** entrada, apagón, llegada y diálogo del vecino, objetivo, interacción con E, linterna, batería y subtítulos.
- [ ] **Acto 2:** agua progresiva, radio, palanca y reja; decisiones; probar cada ducto agachado; diario, guardado y continuación.
- [ ] **Secretos:** recorrer los caminos alternos y comprobar fichas, notas, tres llaves, easter eggs, mapa y recompensas.
- [ ] **Acto 3:** alcanzar la cabina, controlar el aire/respiradero, activar dos palancas y tablero, cruzar la reja y llegar a la salida.
- [ ] **Final estándar:** completarlo sin sobrecargar el generador; validar consecuencias, créditos, estadísticas y desbloqueo.
- [ ] **Final secreto:** completar los requisitos de llaves y generador; validar descarga, amanecer y segundo final desbloqueado.
- [ ] **PWA/publicación:** instalar desde HTTPS, iniciar offline, actualizar después de otro deploy y comprobar rutas/assets en `https://<usuario>.github.io/<repositorio>/`.
- [ ] **Móvil/accesibilidad:** pantalla completa/orientación, aviso vertical, pausa al cambiar de app, táctil, subtítulos/texto grande, alto contraste y reducción de sustos.
- [ ] **Rendimiento:** probar calidad automática en PC y móvil de gama media; observar FPS, resolución y sombras al cambiar de carga.

La duración objetivo y la partida completa de principio a fin todavía necesitan esta pasada manual. Consulta la [historia y reglas](./docs/HISTORIA.md) y el [progreso](./docs/PROGRESO.md).
