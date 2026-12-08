export class PWAInstallPrompt {
  constructor({ button, iosDialog, status }) {
    this.button = button;
    this.iosDialog = iosDialog;
    this.status = status;
    this.installPrompt = null;
    this.isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    this.isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || navigator.standalone === true;
    this.bindEvents();
    this.updateButton();
  }

  bindEvents() {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.installPrompt = event;
      this.updateButton();
    });
    window.addEventListener('appinstalled', () => {
      this.isStandalone = true;
      this.installPrompt = null;
      this.updateButton();
      this.status.textContent = 'LOS REFLEJOS ya está instalado.';
    });
    this.button.addEventListener('click', () => this.install());
    this.iosDialog.addEventListener('pointerdown', (event) => {
      if (event.target === this.iosDialog) this.closeIOSInstructions();
    });
    for (const button of this.iosDialog.querySelectorAll('[data-cerrar-instalar]')) {
      button.addEventListener('click', () => this.closeIOSInstructions());
    }
  }

  updateButton() {
    const show = this.isStandalone || this.isIOS || Boolean(this.installPrompt);
    this.button.classList.toggle('pantalla-oculta', !show);
    this.button.disabled = this.isStandalone;
    this.button.textContent = this.isStandalone
      ? 'JUEGO INSTALADO ✓'
      : this.isIOS ? 'CÓMO INSTALAR EN iOS' : 'DESCARGAR JUEGO';
  }

  async install() {
    if (this.isStandalone) return;
    if (this.isIOS) {
      this.iosDialog.classList.remove('pantalla-oculta');
      return;
    }
    if (!this.installPrompt) return;
    const prompt = this.installPrompt;
    this.installPrompt = null;
    this.updateButton();
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === 'accepted') {
        this.isStandalone = true;
        this.status.textContent = 'Instalación iniciada.';
      }
    } catch (error) {
      this.status.textContent = 'No se pudo iniciar la instalación. Comprueba el menú del navegador.';
      console.error('Falló la instalación de la PWA.', error);
    }
    this.updateButton();
  }

  closeIOSInstructions() {
    this.iosDialog.classList.add('pantalla-oculta');
  }
}
