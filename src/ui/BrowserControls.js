export class BrowserControls {
  constructor({ button, status, orientationNotice }) {
    this.button = button;
    this.status = status;
    this.orientationNotice = orientationNotice;
    this.button.addEventListener('click', () => this.toggleFullscreen());
    document.addEventListener('fullscreenchange', () => this.updateFullscreenLabel());
    window.addEventListener('resize', () => this.updateOrientationNotice());
    screen.orientation?.addEventListener?.('change', () => this.updateOrientationNotice());
    this.updateFullscreenLabel();
    this.updateOrientationNotice();
  }

  async toggleFullscreen() {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
        screen.orientation?.unlock?.();
      } catch (error) {
        this.reportFullscreenError(error);
      }
      return;
    }
    if (!document.documentElement.requestFullscreen) {
      this.status.textContent = 'Este navegador no permite pantalla completa.';
      return;
    }
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      if (screen.orientation?.lock) {
        try {
          await screen.orientation.lock('landscape');
          this.status.textContent = 'Pantalla completa; orientación horizontal activada.';
        } catch {
          this.status.textContent = 'Pantalla completa activada. Gira el dispositivo a horizontal.';
        }
      }
    } catch (error) {
      this.reportFullscreenError(error);
    }
  }

  reportFullscreenError(error) {
    if (['NotAllowedError', 'SecurityError'].includes(error?.name)) {
      this.status.textContent = 'El navegador bloqueó pantalla completa. Actívala desde su menú.';
      return;
    }
    this.status.textContent = 'No se pudo cambiar el modo de pantalla.';
    console.error('Falló el cambio a pantalla completa.', error);
  }

  updateFullscreenLabel() {
    const fullscreen = Boolean(document.fullscreenElement);
    this.button.textContent = fullscreen ? 'SALIR DE PANTALLA COMPLETA' : 'PANTALLA COMPLETA';
    this.button.setAttribute('aria-pressed', String(fullscreen));
    if (!fullscreen) screen.orientation?.unlock?.();
  }

  updateOrientationNotice() {
    const mobilePortrait = matchMedia('(pointer: coarse)').matches && window.innerHeight > window.innerWidth;
    this.orientationNotice.classList.toggle('aviso-girar-visible', mobilePortrait);
    this.orientationNotice.setAttribute('aria-hidden', String(!mobilePortrait));
  }
}
