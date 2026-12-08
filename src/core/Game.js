import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.js';
import { ESTADOS } from '../data/states.js';
import { PUZZLES } from '../data/secrets.js';
import { PlayerController } from '../entities/PlayerController.js';
import { Reflejo } from '../entities/Reflejo.js';
import { NeighborNPC } from '../entities/NeighborNPC.js';
import { Battery } from '../systems/Battery.js';
import { BlackoutSystem } from '../systems/BlackoutSystem.js';
import { Cinematics } from '../systems/Cinematics.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { Director } from '../systems/Director.js';
import { Endings } from '../systems/Endings.js';
import { FlashlightSystem } from '../systems/FlashlightSystem.js';
import { Flags } from '../systems/Flags.js';
import { Quests } from '../systems/Quests.js';
import { PerformanceMonitor } from '../systems/PerformanceMonitor.js';
import { SettingsSystem } from '../systems/SettingsSystem.js';
import { createInitialProgress, SaveSystem } from '../systems/SaveSystem.js';
import { Triggers } from '../systems/Triggers.js';
import { WaterLevel } from '../systems/WaterLevel.js';
import { createTestScene } from '../world/TestScene.js';
import { MenuUI } from '../ui/MenuUI.js';
import { PWAInstallPrompt } from '../ui/PWAInstallPrompt.js';
import { BrowserControls } from '../ui/BrowserControls.js';
import { SubtitleSystem } from '../ui/SubtitleSystem.js';
import { EventBus } from './EventBus.js';
import { GameLoop } from './GameLoop.js';
import { Input } from './Input.js';
import { StateMachine } from './StateMachine.js';

const FLASHLIGHT_COLORS = ['default', 'cyan', 'amber', 'rose'];
const FLASHLIGHT_COLOR_VALUES = { default: '#d6eadc', cyan: '#83dff5', amber: '#ffd184', rose: '#ef9bb0' };
const DECISIONS = Object.freeze({
  bateria_compartida: {
    title: 'El herido necesita energía',
    text: 'Su linterna está apagada y oye algo en el túnel. Puedes compartir una batería o guardarla para el camino.',
    options: [{ label: 'Compartir una batería', value: 'compartir' }, { label: 'Reservarla', value: 'reservar' }],
  },
  radio: {
    title: 'La radio atrae algo',
    text: 'La señal se repite desde la cámara. Si la dejas encendida, quizá guíe a alguien... o a Los Reflejos.',
    options: [{ label: 'Apagar la radio', value: 'apagar' }, { label: 'Dejarla sonar', value: 'dejar_sonar' }],
  },
  vecino_herido: {
    title: 'Un vecino atrapado',
    text: 'El hombre pide ayuda para cruzar la sala inundada. Puedes acompañarlo o seguir hacia la salida.',
    options: [{ label: 'Ayudarlo a cruzar', value: 'ayudar' }, { label: 'Seguir adelante', value: 'seguir' }],
  },
});

export class Game {
  constructor() {
    this.eventBus = new EventBus();
    this.settings = new SettingsSystem();
    this.saveSystem = new SaveSystem(this.eventBus);
    this.progress = this.saveSystem.progress
      ? JSON.parse(JSON.stringify(this.saveSystem.progress))
      : createInitialProgress(this.settings.value);
    this.progress.statistics ??= { elapsedSeconds: 0, dissolvedReflectionIds: [] };
    this.sessionElapsed = this.progress.statistics.elapsedSeconds;
    this.flags = new Flags(this.eventBus, this.progress.flags);
    this.stateMachine = new StateMachine(ESTADOS.CARGANDO, this.eventBus);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    document.querySelector('#lienzo').appendChild(this.renderer.domElement);
    this.performance = new PerformanceMonitor((quality) => this.applyPerformance(quality));

    const world = createTestScene();
    this.world = world;
    this.scene = world.scene;
    this.camera = world.camera;
    this.collisionSystem = new CollisionSystem(world.colliders);
    this.input = new Input({
      camera: this.camera,
      settings: this.settings,
      eventBus: this.eventBus,
      joystick: document.querySelector('#joystick'),
      joystickPoint: document.querySelector('#joystick-punto'),
      lookZone: document.querySelector('#zona-mirar'),
      sprintButton: document.querySelector('#boton-correr-tactil'),
      crouchButton: document.querySelector('#boton-agacharse-tactil'),
      flashlightButton: document.querySelector('#boton-linterna-tactil'),
      focusButton: document.querySelector('#boton-haz-tactil'),
      interactButton: document.querySelector('#boton-interactuar-tactil'),
      journalButton: document.querySelector('#boton-diario-tactil'),
    });
    this.player = new PlayerController(this.camera, this.collisionSystem, this.input, this.eventBus, world.ventZones);
    this.battery = new Battery(this.eventBus);
    this.flashlight = new FlashlightSystem({
      camera: this.camera,
      rig: world.flashlightRig,
      spotlight: world.flashlight,
      beam: world.beam,
      battery: this.battery,
      input: this.input,
    });
    this.audio = new AudioManager(this.eventBus, this.settings.value.volumen);
    this.ui = new MenuUI(this.settings, {
      start: () => this.startNewGame(),
      continueGame: () => this.continueGame(),
      continue: () => this.enterGame(),
      resume: () => this.resumeGame(),
      returnToMenu: () => this.returnToMenu(),
      replay: () => this.replayGame(),
      closeFinalCredits: () => this.ui.showFinalCredits(false),
      closeNote: () => this.closeNote(),
      closeJournal: () => this.closeJournal(),
      saveGame: () => this.saveCurrentProgress('manual'),
      chooseDecision: (value) => this.chooseDecision(value),
      cycleFlashlightColor: () => this.cycleFlashlightColor(),
      settingsChanged: (settings) => this.applySettings(settings),
    });
    this.installPrompt = new PWAInstallPrompt({
      button: document.querySelector('#boton-descarga'),
      iosDialog: document.querySelector('#modal-instalar-ios'),
      status: document.querySelector('#estado-app'),
    });
    this.browserControls = new BrowserControls({
      button: document.querySelector('#boton-pantalla-completa'),
      status: document.querySelector('#estado-app'),
      orientationNotice: document.querySelector('#aviso-girar'),
    });
    this.endings = new Endings(this.eventBus);
    this.ui.setUnlockedEndings(this.endings.unlocked);
    this.subtitles = new SubtitleSystem(
      document.querySelector('#subtitulos'),
      document.querySelector('#pensamiento-mateo'),
    );
    this.quests = new Quests(this.eventBus, document.querySelector('#objetivo-actual'));
    this.dialogues = new DialogueSystem(this.eventBus, this.subtitles);
    this.cinematics = new Cinematics(
      this.camera,
      this.eventBus,
      document.querySelector('#barras-cinematica'),
    );
    this.neighbor = new NeighborNPC(this.scene, this.eventBus, world.neighborStart, world.neighborEnd);
    this.water = new WaterLevel(world.waterZones, this.eventBus);
    this.director = new Director(
      world.reflejos.map((entry) => new Reflejo({
        id: entry.id,
        scene: this.scene,
        mesh: entry.mesh,
        eventBus: this.eventBus,
        colliders: world.colliders,
        act: entry.act,
        triggerZ: entry.triggerZ,
      })),
      this.eventBus,
    );
    this.director.setSafeZones(world.finalSafeZones);
    this.reflejo = this.director.reflections[0];
    this.interactionRaycaster = new THREE.Raycaster();
    this.interactionBlockPoint = new THREE.Vector3();
    this.currentInteractable = null;
    this.interactionRefresh = 0;
    this.noteOpen = false;
    this.journalOpen = false;
    this.decisionOpen = false;
    this.pendingDecisionId = null;
    this.pendingDecisionTarget = null;
    this.currentMapRegion = null;
    this.neighborDialogueActive = false;
    this.radioDialoguePlayed = false;
    this.pointerLockAcquired = false;
    this.gateOpening = false;
    this.gateOpenHeight = 0;
    this.finalEncounter = false;
    this.finalAir = 100;
    this.finalGateOpening = false;
    this.endingPlayback = false;
    this.endingOutcome = null;
    this.endingDawnProgress = 0;
    this.electricityTimer = 0;
    this.blackout = new BlackoutSystem({
      eventBus: this.eventBus,
      lights: world.lights,
      audio: this.audio,
      subtitles: this.subtitles,
    });
    this.triggers = new Triggers(this.eventBus);
    this.triggers.addSphere({
      id: 'apagón-primer-túnel',
      position: new THREE.Vector3(0, 0, -5),
      radius: 2,
      eventName: 'trigger:apagón',
    });
    this.triggers.addSphere({
      id: 'investigar-tunel-central',
      position: new THREE.Vector3(0, 0, -31),
      radius: 4,
      eventName: 'quest:investigar',
      once: false,
    });
    this.triggers.addSphere({
      id: 'cabina-control-final',
      position: world.finalCabinPosition,
      radius: 5.5,
      eventName: 'final:cabina',
    });
    this.triggers.addSphere({
      id: 'campamentos-desaparecidos',
      position: new THREE.Vector3(0, 0, -87),
      radius: 5,
      eventName: 'quest:desaparecidos',
      once: false,
    });
    this.eventBus.on('trigger:apagón', () => this.eventBus.emit('mundo:apagón'));
    this.eventBus.on('apagón:fin', () => this.neighbor.activate());
    this.eventBus.on('vecino:llegó', () => {
      this.neighborDialogueActive = true;
      this.input.setCinematicLocked(true);
      this.currentInteractable = null;
      this.ui.setInteraction(null);
      this.cinematics.play({ target: () => this.neighbor.getLookPoint(), duration: 7 });
      this.dialogues.start('vecino_apagon');
    });
    this.eventBus.on('dialogo:fin', () => {
      if (!this.neighborDialogueActive) return;
      this.neighborDialogueActive = false;
      this.input.setCinematicLocked(false);
      this.quests.activate('investigar_vecino');
    });
    this.eventBus.on('quest:investigar', () => {
      if (!this.quests.complete('investigar_vecino')) return;
      this.triggers.deactivate('investigar-tunel-central');
      this.quests.activate('desaparecidos');
      this.subtitles.think('Los campamentos están demasiado silenciosos.', 3000);
    });
    this.eventBus.on('quest:desaparecidos', () => {
      if (!this.quests.complete('desaparecidos')) return;
      this.triggers.deactivate('campamentos-desaparecidos');
      this.quests.activate('seguir_radio');
      if (this.radioDialoguePlayed && this.quests.complete('seguir_radio')) {
        this.quests.activate('abrir_reja');
      }
      this.subtitles.think('Esa radio sigue funcionando. Tal vez alguien dejó una pista.', 3600);
    });
    this.eventBus.on('objetivo:activado', (objective) => {
      this.ui.setObjective(objective);
      this.progress.questId = objective.id;
      this.progress.act = objective.acto;
      if (objective.id === 'investigar_vecino') {
        this.ui.showTutorial('Acércate al vecino y pulsa E cuando aparezca el indicador. Sigue el objetivo del HUD.', 9000);
      } else if (objective.id === 'desaparecidos') {
        this.ui.showTutorial('Mira los objetos y puertas para ver su indicación. E interactúa; C te permite pasar por ductos.', 9000);
      }
      this.saveCurrentProgress('auto');
    });
    this.eventBus.on('objetivo:completado', () => {
      this.ui.setObjective(null);
      this.progress.questId = null;
      this.saveCurrentProgress('auto');
    });
    this.eventBus.on('entrada:interactuar', () => this.interact());
    this.eventBus.on('acto:cambio', (act) => {
      this.progress.act = act;
      this.saveCurrentProgress('auto');
      if (act === 2) this.subtitles.show('El agua ya cubre los túneles bajos.', 'subtitulo', 3200);
    });
    this.loop = new GameLoop((delta) => this.update(delta), () => this.renderer.render(this.scene, this.camera));
    this.bindEvents();
    this.ui.setContinueAvailable(this.saveSystem.hasSave);
    if (this.saveSystem.lastError) this.ui.showMessage(this.saveSystem.lastError);
    this.applySettings(this.settings.value);
    this.ui.setBattery(100);
    this.ui.setFlashlight(this.input.flashlightOn);
    this.bindResize();
    this.loop.start();
    this.beginLoading();
    this.ui.setAir(100, false);
    if (this.endings.lastError) this.ui.showMessage(this.endings.lastError);
  }

  bindEvents() {
    this.eventBus.on('estado:cambio', ({ currentState }) => this.ui.showState(currentState));
    this.eventBus.on('entrada:pausa', () => {
      if (this.journalOpen) {
        this.closeJournal();
        return;
      }
      if (this.noteOpen) {
        this.closeNote();
        return;
      }
      if (this.decisionOpen) return;
      if (this.stateMachine.current === ESTADOS.JUGANDO) this.pauseGame();
    });
    const pauseOnFocusLoss = () => {
      if (!this.noteOpen && !this.journalOpen && !this.decisionOpen
        && this.stateMachine.current === ESTADOS.JUGANDO) this.pauseGame();
    };
    window.addEventListener('blur', pauseOnFocusLoss);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseOnFocusLoss();
    });
    this.eventBus.on('entrada:error-raton', (message) => this.ui.showMessage(message));
    this.eventBus.on('entrada:bloqueo-raton', (locked) => {
      if (locked) {
        this.pointerLockAcquired = true;
        return;
      }
      const shouldPause = this.pointerLockAcquired
        && this.stateMachine.current === ESTADOS.JUGANDO
        && !this.isTouchDevice();
      this.pointerLockAcquired = false;
      if (shouldPause) this.pauseGame();
    });
    this.eventBus.on('audio:error', (message) => this.ui.showMessage(message));
    this.eventBus.on('entrada:linterna', (enabled) => this.onFlashlightToggle(enabled));
    this.eventBus.on('entrada:haz-concentrado', (focused) => {
      if (focused && this.battery.charge <= 0) {
        this.input.setFocused(false);
        this.subtitles.think('La batería está agotada.', 2200);
        return;
      }
      this.ui.setFocused(focused);
    });
    this.eventBus.on('bateria:cambio', ({ charge }) => this.ui.setBattery(charge));
    this.eventBus.on('bateria:baja', () => this.subtitles.think('La batería se está agotando...', 3200));
    this.eventBus.on('bateria:vacia', () => {
      this.input.flashlightOn = false;
      this.input.setFocused(false);
      this.ui.setFlashlight(false);
      this.subtitles.think('La linterna murió. Busca una batería.', 3600);
    });
    this.eventBus.on('jugador:paso', ({ surface, position }) => this.audio.playFootstep(surface, position));
    this.eventBus.on('jugador:ducto', (inside) => {
      if (inside) this.audio.playVentClank(this.player.position);
      this.ui.showMessage(inside ? 'El ducto se estrecha. Avanzas agachado.' : 'Sales del ducto.');
    });
    this.eventBus.on('reflejo:descubierto', () => {
      if (!this.settings.value.reducirSustos) this.audio.playStinger();
      this.subtitles.think('Eso no es un reflejo...', 3200);
    });
    this.eventBus.on('reflejo:disuelto', (id) => {
      if (id && !this.progress.statistics.dissolvedReflectionIds.includes(id)) {
        this.progress.statistics.dissolvedReflectionIds.push(id);
      }
      this.audio.playTone(160, 0.6, 'sine', 0.08, 36);
      this.subtitles.show('La sombra se disuelve en el agua.', 'subtitulo', 2600);
      this.saveCurrentProgress('auto');
    });
    this.eventBus.on('final:cabina', () => {
      if (!this.finalEncounter || this.quests.current?.id !== 'final_cabina') return;
      this.quests.complete('final_cabina');
      this.progress.finalStage = Math.max(this.progress.finalStage, 2);
      this.quests.activate('final_controls');
      this.audio.playCrowdVoices(this.world.survivorVoices.position);
      this.subtitles.show('SOBREVIVIENTES: ¡Aquí! ¡La cabina, Mateo!', 'subtitulo', 4200);
      this.saveCurrentProgress('auto');
    });
    this.eventBus.on('jugador:agachado', (crouched) => {
      this.ui.showMessage(crouched ? 'Te agachas. El túnel se estrecha.' : 'Te pones de pie.');
    });
    this.eventBus.on('entrada:diario', () => this.toggleJournal());
    this.eventBus.on('entrada:guardar', () => this.saveCurrentProgress('manual'));
    this.eventBus.on('save:error', (message) => this.ui.showMessage(message));
    this.eventBus.on('cinematica:fin', () => {
      if (this.endingPlayback) this.finishEnding();
    });
    this.eventBus.on('flag:cambio', ({ id, value }) => {
      this.progress.flags = { ...this.flags.values };
      if (id === 'radio' && value === 'dejar_sonar') {
        const position = this.pendingDecisionTarget?.position ?? this.player.position;
        this.audio.startRadio(position);
        this.director.radioAttractionUntil = performance.now() + 45000;
        this.subtitles.think('La estática sube de volumen. Algo respondió en el túnel.', 3800);
      }
      this.saveCurrentProgress('auto');
    });
  }

  bindResize() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.applyPixelRatio();
    });
  }

  applyPerformance({ mode, scale, shadows }) {
    const mobile = matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600;
    const pixelRatioLimit = mobile ? 1.5 : 2;
    const devicePixelRatio = window.devicePixelRatio || 1;
    const manualLimits = { baja: 1, media: 1.5, alta: 2 };
    const pixelRatio = mode === 'auto'
      ? Math.min(devicePixelRatio * scale, pixelRatioLimit)
      : Math.min(devicePixelRatio, manualLimits[mode]);
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  beginLoading() {
    this.ui.setLoading(22, 'Generando el túnel...');
    const tips = [
      'Consejo: sigue el objetivo discreto del HUD para no perder la ruta.',
      'Consejo: concentra la linterna solo cuando necesites revelar un Reflejo.',
      'Consejo: revisa el diario con TAB y guarda desde el diario o con F5.',
    ];
    this.ui.setLoadingTip(tips[Math.floor(Math.random() * tips.length)]);
    requestAnimationFrame(() => {
      this.ui.setLoading(68, 'Encendiendo las luces...');
      requestAnimationFrame(() => {
        this.ui.setLoading(100, 'Todo está en silencio.');
        window.setTimeout(() => this.stateMachine.change(ESTADOS.MENU), 950);
      });
    });
  }

  applyPixelRatio() {
    this.performance.apply();
  }

  applySettings(settings) {
    this.audio?.setVolume(settings.volumen);
    this.performance.setMode(settings.calidad);
    this.subtitles?.setEnabled(settings.subtitulos);
    this.blackout?.setReducedFlashes(settings.reducirSustos);
    document.documentElement.classList.toggle('texto-grande', settings.tamanoTexto === 'grande');
    document.documentElement.classList.toggle('modo-daltonico', settings.modoDaltonico);
    document.documentElement.classList.toggle('reducir-parpadeos', settings.reducirSustos);
  }

  startNewGame() {
    this.saveSystem.clear();
    this.progress = createInitialProgress(this.settings.value);
    this.sessionElapsed = 0;
    this.flags.reset();
    this.applyFlashlightColor(this.progress.flashlightColor);
    this.ui.setContinueAvailable(false);
    this.startIntro();
  }

  startIntro() {
    this.resetRunState();
    this.stateMachine.change(ESTADOS.CINEMATICA);
  }

  resetRunState() {
    this.cinematics.cancel();
    this.dialogues.cancel();
    this.quests.reset();
    this.neighbor.reset();
    this.neighborDialogueActive = false;
    this.radioDialoguePlayed = false;
    this.audio.stopRadio();
    this.director.reset();
    this.water.reset();
    this.player.reset();
    this.input.reset();
    this.battery.reset();
    this.triggers.reset();
    this.blackout.reset();
    this.currentInteractable = null;
    this.ui.setInteraction(null);
    this.ui.closeNote();
    this.ui.closeJournal();
    this.ui.closeDecision();
    this.noteOpen = false;
    this.journalOpen = false;
    this.decisionOpen = false;
    this.pendingDecisionId = null;
    this.pendingDecisionTarget = null;
    this.gateOpening = false;
    this.gateOpenHeight = 0;
    this.finalEncounter = false;
    this.finalAir = 100;
    this.finalGateOpening = false;
    this.endingPlayback = false;
    this.endingOutcome = null;
    this.endingDawnProgress = 0;
    this.electricityTimer = 0;
    this.world.exitGate.position.y = 0;
    this.world.exitGate.updateMatrixWorld(true);
    this.world.gateCollider.setFromObject(this.world.exitGate);
    if (!this.collisionSystem.colliders.includes(this.world.gateCollider)) {
      this.collisionSystem.colliders.push(this.world.gateCollider);
    }
    this.world.finalGate.position.y = 0;
    this.world.finalGate.updateMatrixWorld(true);
    this.world.finalGateCollider.setFromObject(this.world.finalGate);
    if (!this.collisionSystem.colliders.includes(this.world.finalGateCollider)) {
      this.collisionSystem.colliders.push(this.world.finalGateCollider);
    }
    this.world.generatorDoor.rotation.y = 0;
    if (!this.collisionSystem.colliders.includes(this.world.generatorDoorCollider)) {
      this.collisionSystem.colliders.push(this.world.generatorDoorCollider);
    }
    this.world.electricity.visible = false;
    this.world.electricityLight.intensity = 0;
    for (const line of this.world.electricityLines) line.material.opacity = 0;
    this.restoreEndingLighting();
    for (const entry of this.world.interactables) {
      if (entry.type === 'final-lever') entry.leverArm.rotation.z = -0.5;
    }
    for (const entry of this.world.interactables) {
      if (['chip', 'master-key', 'egg', 'nota'].includes(entry.type) && !entry.object.parent) this.scene.add(entry.object);
      if (entry.type === 'grate') {
        entry.object.rotation.set(0, 0, 0);
        entry.leak.intensity = 2.2;
        if (!this.collisionSystem.colliders.includes(entry.collider)) this.collisionSystem.colliders.push(entry.collider);
      }
    }
    for (const pickup of this.world.batteryPickups) {
      pickup.active = true;
      pickup.mesh.position.y = 0;
      if (!pickup.mesh.parent) this.scene.add(pickup.mesh);
    }
    this.ui.setFlashlight(true);
    this.ui.setFocused(false);
    this.ui.setAir(100, false);
    this.currentMapRegion = null;
  }

  continueGame() {
    if (!this.saveSystem.progress) {
      this.ui.showMessage('No hay una partida guardada para continuar.');
      return;
    }
    this.progress = JSON.parse(JSON.stringify(this.saveSystem.progress));
    this.sessionElapsed = this.progress.statistics.elapsedSeconds;
    this.flags.load(this.progress.flags);
    this.resetRunState();
    this.player.position.set(this.progress.checkpoint.x, 0, this.progress.checkpoint.z);
    this.camera.position.set(this.progress.checkpoint.x, 1.66, this.progress.checkpoint.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.progress.checkpoint.pitch, this.progress.checkpoint.yaw, 0);
    this.input.pitch = this.progress.checkpoint.pitch;
    this.restoreProgress();
    this.audio.startAmbient();
    if (this.flags.get('radio') === 'dejar_sonar') {
      const radio = this.world.interactables.find((entry) => entry.id === 'decision-radio');
      this.audio.startRadio(radio.position);
      this.director.radioAttractionUntil = performance.now() + 45000;
    }
    this.stateMachine.change(ESTADOS.JUGANDO);
    this.requestPointerLock();
  }

  restoreProgress() {
    const validQuests = new Set([
      'investigar_vecino',
      'desaparecidos',
      'seguir_radio',
      'abrir_reja',
      'final_cabina',
      'final_controls',
      'final_salida',
    ]);
    this.flags.load(this.progress.flags);
    this.battery.charge = this.progress.batteryCharge;
    this.battery.lastPublished = Math.ceil(this.battery.charge);
    this.eventBus.emit('bateria:cambio', { charge: this.battery.lastPublished });
    this.world.interactables.forEach((entry) => {
      const collected = (entry.type === 'chip' && this.progress.chips.includes(entry.collectibleId))
        || (entry.type === 'master-key' && this.progress.keys.includes(entry.keyId))
        || (entry.type === 'egg' && this.progress.eggs.includes(entry.eggId))
        || (entry.type === 'nota' && this.progress.notes.includes(entry.noteId));
      if (collected) this.scene.remove(entry.object);
      if (entry.type === 'final-lever' && this.progress.finalControls.includes(entry.controlId)) {
        entry.leverArm.rotation.z = Math.PI / 2;
      }
      if (entry.type === 'grate' && this.progress.openedGrates.includes(entry.id)) {
        const colliderIndex = this.collisionSystem.colliders.indexOf(entry.collider);
        if (colliderIndex !== -1) this.collisionSystem.colliders.splice(colliderIndex, 1);
        entry.object.rotation.y += Math.PI / 2;
        entry.leak.intensity = 0.6;
      }
    });
    this.gateOpenHeight = this.progress.gateOpenHeight;
    this.gateOpening = this.gateOpenHeight > 0 && this.gateOpenHeight < 4.6;
    this.world.exitGate.position.y = this.gateOpenHeight;
    this.world.exitGate.updateMatrixWorld(true);
    this.world.gateCollider.setFromObject(this.world.exitGate);
    const gateIndex = this.collisionSystem.colliders.indexOf(this.world.gateCollider);
    if (this.gateOpenHeight >= 4.6 && gateIndex !== -1) this.collisionSystem.colliders.splice(gateIndex, 1);
    if (this.gateOpenHeight < 4.6 && gateIndex === -1) this.collisionSystem.colliders.push(this.world.gateCollider);
    this.finalEncounter = this.progress.finalEncounter || this.progress.act === 3;
    this.finalAir = 100;
    this.finalGateOpening = this.progress.finalPanelActivated && this.progress.finalGateOpenHeight < this.world.finalGateMaxHeight;
    this.world.finalGate.position.y = this.progress.finalGateOpenHeight;
    this.world.finalGate.updateMatrixWorld(true);
    this.world.finalGateCollider.setFromObject(this.world.finalGate);
    const finalGateIndex = this.collisionSystem.colliders.indexOf(this.world.finalGateCollider);
    if (this.progress.finalGateOpenHeight >= this.world.finalGateMaxHeight && finalGateIndex !== -1) {
      this.collisionSystem.colliders.splice(finalGateIndex, 1);
    } else if (this.progress.finalGateOpenHeight < this.world.finalGateMaxHeight && finalGateIndex === -1) {
      this.collisionSystem.colliders.push(this.world.finalGateCollider);
    }
    if (this.progress.generatorRoomUnlocked) {
      this.world.generatorDoor.rotation.y = Math.PI / 2;
      const doorIndex = this.collisionSystem.colliders.indexOf(this.world.generatorDoorCollider);
      if (doorIndex !== -1) this.collisionSystem.colliders.splice(doorIndex, 1);
    }
    this.water.reset();
    this.director.reset();
    this.quests.reset();
    if (this.progress.questId && validQuests.has(this.progress.questId)) {
      this.quests.activate(this.progress.questId);
    } else if (this.progress.act >= 2) {
      this.eventBus.emit('acto:cambio', this.progress.act);
    }
    this.triggers.reset();
    if (this.progress.checkpoint.z <= -7) this.triggers.deactivate('apagón-primer-túnel');
    if (this.progress.checkpoint.z <= -35) this.triggers.deactivate('investigar-tunel-central');
    if (this.progress.checkpoint.z <= -92) this.triggers.deactivate('campamentos-desaparecidos');
    this.ui.setAir(100, this.finalEncounter);
    this.applyFlashlightColor(this.progress.flashlightColor);
    this.currentMapRegion = null;
    this.updateMapRegion();
  }

  saveCurrentProgress(kind = 'auto') {
    if (!this.progress) return false;
    this.progress.checkpoint = {
      x: this.player.position.x,
      z: this.player.position.z,
      yaw: this.camera.rotation.y,
      pitch: this.input.pitch,
    };
    this.progress.questId = this.quests.current?.id ?? this.progress.questId;
    this.progress.act = this.quests.current?.acto ?? this.progress.act;
    this.progress.gateOpenHeight = this.gateOpenHeight;
    this.progress.batteryCharge = this.battery.charge;
    this.progress.flags = { ...this.flags.values };
    this.progress.statistics.elapsedSeconds = this.sessionElapsed;
    const saved = this.saveSystem.save(this.progress, this.settings.value);
    this.ui.setContinueAvailable(saved || this.saveSystem.hasSave);
    if (saved && kind === 'manual') this.ui.showMessage('Partida guardada.');
    return saved;
  }

  updateMapRegion() {
    const region = this.world.mapRegions.find(({ bounds }) => (
      this.player.position.x >= bounds.minX
      && this.player.position.x <= bounds.maxX
      && this.player.position.z >= bounds.minZ
      && this.player.position.z <= bounds.maxZ
    ));
    if (!region || region.id === this.currentMapRegion) return;
    this.currentMapRegion = region.id;
    if (this.progress.exploredAreas.includes(region.id)) return;
    this.progress.exploredAreas.push(region.id);
    this.saveCurrentProgress('auto');
  }

  toggleJournal() {
    if (this.stateMachine.current !== ESTADOS.JUGANDO || this.noteOpen || this.decisionOpen) return;
    if (this.journalOpen) {
      this.closeJournal();
      return;
    }
    this.journalOpen = true;
    this.input.setCinematicLocked(true);
    this.ui.openJournal(this.progress);
  }

  closeJournal() {
    if (!this.journalOpen) return;
    this.journalOpen = false;
    this.ui.closeJournal();
    this.input.setCinematicLocked(false);
  }

  cycleFlashlightColor() {
    if (this.progress.chips.length < 10) return;
    const currentIndex = FLASHLIGHT_COLORS.indexOf(this.progress.flashlightColor);
    const nextColor = FLASHLIGHT_COLORS[(currentIndex + 1) % FLASHLIGHT_COLORS.length];
    this.progress.flashlightColor = nextColor;
    this.applyFlashlightColor(nextColor);
    this.ui.renderJournal();
    this.saveCurrentProgress('auto');
  }

  applyFlashlightColor(color) {
    this.world.flashlight.color.set(FLASHLIGHT_COLOR_VALUES[color] ?? FLASHLIGHT_COLOR_VALUES.default);
  }

  openDecision(decisionId, target) {
    const decision = DECISIONS[decisionId];
    if (!decision) throw new Error(`Decisión desconocida: ${decisionId}`);
    if (this.flags.get(decisionId)) {
      this.ui.showMessage('Ya tomaste esta decisión.');
      return;
    }
    this.pendingDecisionId = decisionId;
    this.pendingDecisionTarget = target;
    this.decisionOpen = true;
    this.input.setCinematicLocked(true);
    this.ui.showDecision(decision);
  }

  chooseDecision(value) {
    if (!this.pendingDecisionId) return;
    const id = this.pendingDecisionId;
    this.flags.choose(id, value);
    if (id === 'bateria_compartida' && value === 'compartir') {
      this.battery.charge = Math.max(0, this.battery.charge - 25);
      this.battery.lastPublished = Math.ceil(this.battery.charge);
      this.eventBus.emit('bateria:cambio', { charge: this.battery.lastPublished });
    }
    this.decisionOpen = false;
    this.pendingDecisionId = null;
    this.pendingDecisionTarget = null;
    this.ui.closeDecision();
    this.input.setCinematicLocked(false);
    this.ui.showMessage('La decisión queda registrada.');
  }

  recordNote(target) {
    if (this.progress.notes.includes(target.noteId)) return;
    this.progress.notes.push(target.noteId);
    this.progress.notes.sort();
    this.saveCurrentProgress('auto');
    this.ui.showMessage(`Nota registrada // ${this.progress.notes.length}/10`);
  }

  enterGame() {
    this.stateMachine.change(ESTADOS.JUGANDO);
    this.audio.startAmbient();
    this.ui.showTutorial('WASD para moverte · ratón para mirar · F linterna · E interactuar · TAB diario.', 9000);
    this.requestPointerLock();
  }

  resumeGame() {
    this.stateMachine.change(ESTADOS.JUGANDO);
    this.requestPointerLock();
  }

  requestPointerLock() {
    if (this.isTouchDevice()) return;
    const request = this.renderer.domElement.requestPointerLock?.();
    if (request?.catch) {
      request.catch((error) => {
        if (!['NotAllowedError', 'WrongDocumentError', 'SecurityError'].includes(error?.name)) {
          console.error('No se pudo capturar el ratón.', error);
        }
        this.ui.showMessage('No se pudo capturar el ratón. Puedes mirar arrastrando sobre la escena.');
      });
    }
  }

  isTouchDevice() {
    return window.matchMedia('(pointer: coarse)').matches;
  }

  pauseGame() {
    if (this.stateMachine.current !== ESTADOS.JUGANDO) return;
    this.saveCurrentProgress('auto');
    this.stateMachine.change(ESTADOS.PAUSA);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  returnToMenu() {
    const state = this.stateMachine.current;
    if (state === ESTADOS.PAUSA) this.stateMachine.change(ESTADOS.MENU);
    if (state === ESTADOS.CINEMATICA || state === ESTADOS.FINAL) this.stateMachine.change(ESTADOS.MENU);
    if (document.pointerLockElement) document.exitPointerLock();
    this.dialogues.cancel();
    this.cinematics.cancel();
    this.input.setCinematicLocked(false);
    this.audio.stopRadio();
    this.ui.closeNote();
    this.noteOpen = false;
    this.player.reset();
  }

  closeNote() {
    this.ui.closeNote();
    this.noteOpen = false;
    this.input.setCinematicLocked(false);
  }

  onFlashlightToggle(enabled) {
    if (enabled && this.battery.charge <= 0) {
      this.input.flashlightOn = false;
      this.subtitles.think('Sin batería, no puedo encenderla.', 2600);
      return;
    }
    this.ui.setFlashlight(enabled);
    this.ui.showMessage(enabled ? 'Linterna encendida.' : 'Linterna apagada.');
  }

  refreshInteraction() {
    this.camera.updateMatrixWorld(true);
    this.interactionRaycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    let best = null;
    let bestDistance = 3.4;
    for (const interactable of this.world.interactables) {
      if (!interactable.object.parent || (interactable.type === 'grate' && this.progress.openedGrates.includes(interactable.id))) continue;
      if (interactable.pickup && !interactable.pickup.active) continue;
      const centerDistance = this.camera.position.distanceTo(interactable.position);
      if (centerDistance > 4.2) continue;
      const hit = this.interactionRaycaster.intersectObject(interactable.object, true)[0];
      if (!hit || hit.distance > bestDistance || this.isInteractionBlocked(hit.distance, interactable)) continue;
      best = interactable;
      bestDistance = hit.distance;
    }
    this.currentInteractable = best;
    this.ui.setInteraction(best?.label ?? null);
  }

  isInteractionBlocked(hitDistance, interactable) {
    for (const collider of this.collisionSystem.colliders) {
      if (interactable.id === 'reja-salida' && collider === this.world.gateCollider) continue;
      const intersection = this.interactionRaycaster.ray.intersectBox(collider, this.interactionBlockPoint);
      if (intersection && this.interactionRaycaster.ray.origin.distanceTo(intersection) + 0.08 < hitDistance) return true;
    }
    return false;
  }

  interact() {
    const target = this.currentInteractable;
    if (!target || this.stateMachine.current !== ESTADOS.JUGANDO || this.input.cinematicLocked) return;
    if (target.type === 'final-entry') {
      if (this.gateOpenHeight < 4.2) {
        this.ui.showMessage('La reja de servicio todavía está cerrada.');
        return;
      }
      this.startFinalEncounter();
      return;
    }
    if (target.type === 'final-lever') {
      if (!this.finalEncounter || this.quests.current?.id !== 'final_controls') {
        this.ui.showMessage('La cabina de control aún no está lista.');
        return;
      }
      if (this.progress.finalControls.includes(target.controlId)) {
        this.ui.showMessage('La palanca ya está asegurada.');
        return;
      }
      this.progress.finalControls.push(target.controlId);
      target.leverArm.rotation.z = Math.PI / 2;
      this.progress.finalStage = Math.max(this.progress.finalStage, 2);
      this.audio.playTone(73, 0.8, 'sawtooth', 0.12, 42, target.position);
      this.ui.showMessage(`Palanca fijada // ${this.progress.finalControls.length}/2`);
      this.saveCurrentProgress('auto');
      return;
    }
    if (target.type === 'final-panel') {
      if (this.progress.finalPanelActivated) {
        this.ui.showMessage('El tablero ya está transmitiendo energía a la reja.');
        return;
      }
      if (this.progress.finalControls.length < 2) {
        this.ui.showMessage('Primero fija las dos palancas de presión.');
        return;
      }
      this.progress.finalPanelActivated = true;
      this.progress.finalStage = 3;
      if (this.quests.complete('final_controls')) this.quests.activate('final_salida');
      this.finalGateOpening = true;
      this.audio.playNoise(2.2, 0.24, { filter: 'lowpass', frequency: 190, position: target.position });
      this.audio.playTone(55, 2.8, 'sawtooth', 0.15, 23, target.position);
      this.subtitles.show('La reja de la superficie empieza a subir.', 'subtitulo', 3600);
      this.saveCurrentProgress('auto');
      return;
    }
    if (target.type === 'generator-entry') {
      if (this.progress.keys.length < 3) {
        this.ui.showMessage(`La cámara requiere tres llaves maestras // ${this.progress.keys.length}/3`);
        return;
      }
      if (!this.progress.finalEncounter) {
        this.ui.showMessage('La cámara de generadores está más allá de la reja de servicio.');
        return;
      }
      if (this.progress.generatorRoomUnlocked) {
        this.ui.showMessage('La cámara de generadores ya está abierta.');
        return;
      }
      this.progress.generatorRoomUnlocked = true;
      this.world.generatorDoor.rotation.y = Math.PI / 2;
      const doorIndex = this.collisionSystem.colliders.indexOf(this.world.generatorDoorCollider);
      if (doorIndex !== -1) this.collisionSystem.colliders.splice(doorIndex, 1);
      this.audio.playTone(92, 1.2, 'sawtooth', 0.12, 38, target.position);
      this.subtitles.show('Las tres llaves liberan el seguro de la cámara.', 'subtitulo', 3200);
      this.saveCurrentProgress('auto');
      return;
    }
    if (target.type === 'generator-panel') {
      if (!this.progress.generatorRoomUnlocked) {
        this.ui.showMessage('La consola está tras la puerta de seguridad.');
        return;
      }
      if (this.progress.generatorOverloaded) {
        this.ui.showMessage('El generador ya está sobrecargado. Corre hacia la salida.');
        return;
      }
      this.progress.generatorOverloaded = true;
      this.progress.finalStage = Math.max(this.progress.finalStage, 4);
      this.overloadFinalGenerator();
      this.saveCurrentProgress('auto');
      return;
    }
    if (target.type === 'final-exit') {
      if (this.progress.finalGateOpenHeight < this.world.finalGateMaxHeight) {
        this.ui.showMessage('La reja de la calle sigue bloqueada.');
        return;
      }
      this.beginEnding();
      return;
    }
    if (target.type === 'grate') {
      if (this.progress.act < 2) {
        this.ui.showMessage('La rejilla no cede todavía. Busca otra salida cuando suba el agua.');
        return;
      }
      if (this.progress.openedGrates.includes(target.id)) return;
      this.progress.openedGrates.push(target.id);
      const colliderIndex = this.collisionSystem.colliders.indexOf(target.collider);
      if (colliderIndex !== -1) this.collisionSystem.colliders.splice(colliderIndex, 1);
      target.object.rotation.y += Math.PI / 2;
      target.leak.intensity = 0.6;
      this.saveCurrentProgress('auto');
      this.ui.showMessage('La rejilla cede. Solo cabe avanzar agachado.');
      return;
    }
    if (target.type === 'decision') {
      this.openDecision(target.decisionId, target);
      return;
    }
    if (target.type === 'puzzle-switch') {
      if (this.progress.solvedPuzzles.includes(target.puzzleId)) {
        this.ui.showMessage('El panel ya está sincronizado.');
        return;
      }
      const sequence = PUZZLES[target.puzzleId].sequence;
      const step = this.progress.puzzleProgress[target.puzzleId] ?? 0;
      if (target.value !== sequence[step]) {
        this.progress.puzzleProgress[target.puzzleId] = target.value === sequence[0] ? 1 : 0;
        this.saveCurrentProgress('auto');
        this.ui.showMessage('El circuito rechaza la secuencia. Revisa la pista.');
        return;
      }
      const nextStep = step + 1;
      this.progress.puzzleProgress[target.puzzleId] = nextStep;
      if (nextStep === sequence.length) {
        this.progress.solvedPuzzles.push(target.puzzleId);
        this.ui.showMessage('El panel queda sincronizado. Algo se ha desbloqueado.');
      } else {
        this.ui.showMessage(`Fase correcta // ${nextStep}/${sequence.length}`);
      }
      this.saveCurrentProgress('auto');
      return;
    }
    if (target.type === 'chip') {
      if (this.progress.chips.includes(target.collectibleId)) return;
      this.progress.chips.push(target.collectibleId);
      this.scene.remove(target.object);
      this.saveCurrentProgress('auto');
      if (this.progress.chips.length === 10) this.ui.showMessage('10 fichas: desbloqueaste colores de linterna. Abre el diario.');
      else if (this.progress.chips.length === 20) this.ui.showMessage('20 fichas: galería de secretos desbloqueada en el diario.');
      else this.ui.showMessage(`Ficha antigua // ${this.progress.chips.length}/20`);
      return;
    }
    if (target.type === 'egg') {
      if (this.progress.eggs.includes(target.eggId)) return;
      this.progress.eggs.push(target.eggId);
      this.scene.remove(target.object);
      if (target.eggId === 'easter-01') this.audio.playTone(777, 0.55, 'square', 0.11, 777, target.position);
      if (target.eggId === 'easter-05') {
        this.audio.playRadioVoice(target.position);
        this.subtitles.show('...norte... siete luces... no abras la cámara...', 'subtitulo', 3600);
      }
      this.saveCurrentProgress('auto');
      this.ui.showMessage(`Secreto encontrado // ${this.progress.eggs.length}/8`);
      return;
    }
    if (target.type === 'master-key') {
      if (this.progress.keys.includes(target.keyId)) return;
      const { puzzle, reflection } = target.requirement;
      if (puzzle && !this.progress.solvedPuzzles.includes(puzzle)) {
        this.ui.showMessage('La llave sigue bajo seguro. Resuelve el panel cercano.');
        return;
      }
      if (reflection) {
        const guardian = this.director.reflections.find((entry) => entry.id === reflection);
        if (guardian && !guardian.gone) {
          this.ui.showMessage('El guardián de agua protege la llave. Alumbralo con el haz concentrado.');
          return;
        }
      }
      this.progress.keys.push(target.keyId);
      this.scene.remove(target.object);
      this.saveCurrentProgress('auto');
      this.ui.showMessage(`Llave maestra // ${this.progress.keys.length}/3`);
      return;
    }
    if (target.type === 'bateria') {
      if (!target.pickup.active) return;
      if (!this.battery.collect(target.pickup.amount)) {
        this.ui.showMessage('La batería todavía tiene carga suficiente.');
        return;
      }
      target.pickup.active = false;
      this.scene.remove(target.pickup.mesh);
      this.audio.playTone(680, 0.22, 'sine', 0.08, 940, target.position);
      this.subtitles.think('Una batería. Todavía puedo seguir.', 2800);
      this.currentInteractable = null;
      this.ui.setInteraction(null);
      return;
    }
    if (target.type === 'nota') {
      this.recordNote(target);
      this.noteOpen = true;
      this.ui.showNote(target);
      this.input.setCinematicLocked(true);
      return;
    }
    if (target.type === 'radio') {
      if (this.audio.radioActive) {
        this.audio.stopRadio(target.position);
        this.ui.showMessage('La radio vuelve a quedar en silencio.');
        return;
      }
      if (!this.audio.startRadio(target.position)) {
        this.ui.showMessage('La radio no consigue sintonizar.');
        return;
      }
      if (!this.radioDialoguePlayed) {
        this.radioDialoguePlayed = true;
        this.dialogues.start('radio_campamento');
      }
      if (this.quests.complete('seguir_radio')) this.quests.activate('abrir_reja');
      this.ui.showMessage('La música se pierde entre la estática.');
      return;
    }
    if (target.type === 'palanca') {
      if (this.quests.current?.id !== 'abrir_reja') {
        this.ui.showMessage('La palanca está trabada. La radio quizá guarda una pista.');
        return;
      }
      target.leverArm.rotation.z = Math.PI / 2;
      this.gateOpening = true;
      this.quests.complete('abrir_reja');
      this.audio.playNoise(1.2, 0.2, { filter: 'lowpass', frequency: 240, position: target.position });
      this.audio.playTone(68, 1.4, 'sawtooth', 0.12, 31, target.position);
      this.subtitles.show('La reja comienza a subir. ¡El agua no espera!', 'subtitulo', 3600);
      return;
    }
  }

  startFinalEncounter() {
    if (this.finalEncounter) return;
    this.finalEncounter = true;
    this.progress.finalEncounter = true;
    this.progress.finalStage = Math.max(this.progress.finalStage, 1);
    this.finalAir = 100;
    this.quests.activate('final_cabina');
    this.audio.playCrowdVoices(this.world.survivorVoices.position);
    this.subtitles.show('SOBREVIVIENTES: ¡Aquí! ¡La cabina, Mateo!', 'subtitulo', 4200);
    this.saveCurrentProgress('auto');
  }

  overloadFinalGenerator() {
    this.world.electricity.visible = true;
    this.electricityTimer = 5.2;
    this.world.electricityLight.intensity = 5;
    this.audio.playNoise(3.2, 0.28, { filter: 'bandpass', frequency: 860, position: this.world.electricityLight.position });
    this.audio.playTone(46, 3.5, 'sawtooth', 0.2, 17, this.world.electricityLight.position);
    this.subtitles.show('¡La corriente recorre el agua! Los Reflejos se están deshaciendo.', 'subtitulo', 4400);
    for (const reflection of this.director.reflections) {
      if (reflection.act === 3 && !reflection.active) reflection.activate();
      reflection.dissolve();
    }
  }

  beginEnding() {
    if (this.endingPlayback) return;
    this.endingOutcome = this.endings.resolve(this.progress);
    this.endingPlayback = true;
    this.input.setCinematicLocked(true);
    this.audio.stopRadio();
    this.audio.playEndingMusic(this.endingOutcome.id === 'secreto');
    this.quests.complete(this.quests.current?.id);
    this.progress.questId = null;
    this.ui.setInteraction(null);
    const fade = document.querySelector('#fundido-final');
    fade.classList.add('fundido-activo');
    window.setTimeout(() => {
      this.applyEndingLighting(this.endingOutcome.id);
      const shot = this.world.endingCameras[this.endingOutcome.id];
      this.cinematics.play({
        target: shot.target,
        endPosition: shot.position,
        duration: 9,
        restoreCamera: false,
      });
      window.setTimeout(() => fade.classList.remove('fundido-activo'), 300);
    }, 850);
  }

  applyEndingLighting(endingId) {
    if (endingId === 'secreto') {
      this.endingDawnProgress = 0.001;
      return;
    }
    this.world.streetLight.intensity = 1.8;
    this.world.skylineLights.forEach((light) => { light.intensity = 0.25; });
  }

  finishEnding() {
    this.endingPlayback = false;
    this.input.setCinematicLocked(false);
    this.endings.unlock(this.endingOutcome.id);
    this.ui.setUnlockedEndings(this.endings.unlocked);
    const statistics = this.endings.createStatistics(this.progress, this.endingOutcome);
    this.ui.showFinal(this.endingOutcome, statistics);
    this.saveCurrentProgress('auto');
    this.stateMachine.change(ESTADOS.FINAL);
  }

  replayGame() {
    if (this.stateMachine.current === ESTADOS.FINAL) this.returnToMenu();
    this.startNewGame();
  }

  restoreEndingLighting() {
    this.endingDawnProgress = 0;
    this.world.scene.background.set('#080a0b');
    this.world.scene.fog.color.set('#080a0b');
    this.world.lights.ambient.color.set('#a2afb0');
    this.world.lights.ambient.intensity = 0.7;
    this.world.lights.moonlight.color.set('#b7c8c0');
    this.world.lights.moonlight.intensity = 0.42;
    this.world.skylineLights.forEach((light) => { light.intensity = 0.15; });
    this.world.streetLight.intensity = 0.15;
  }

  updateEndingLighting(delta) {
    if (this.endingDawnProgress <= 0) return;
    this.endingDawnProgress = Math.min(1, this.endingDawnProgress + delta / 8.5);
    const progress = this.endingDawnProgress;
    this.world.scene.background.copy(new THREE.Color('#080a0b').lerp(new THREE.Color('#d79772'), progress));
    this.world.scene.fog.color.copy(new THREE.Color('#080a0b').lerp(new THREE.Color('#e6b487'), progress));
    this.world.lights.ambient.color.copy(new THREE.Color('#a2afb0').lerp(new THREE.Color('#ffe2bb'), progress));
    this.world.lights.ambient.intensity = 0.7 + progress * 1.05;
    this.world.lights.moonlight.color.copy(new THREE.Color('#b7c8c0').lerp(new THREE.Color('#ffd19c'), progress));
    this.world.lights.moonlight.intensity = 0.42 + progress * 0.82;
    this.world.skylineLights.forEach((light) => { light.intensity = 0.15 + progress * 2.1; });
    this.world.streetLight.intensity = 0.15 + progress * 2.2;
  }

  updateFinalGate(delta) {
    if (!this.finalGateOpening) return;
    const height = this.world.finalGateMaxHeight;
    this.progress.finalGateOpenHeight = Math.min(height, this.progress.finalGateOpenHeight + delta * 1.15);
    this.world.finalGate.position.y = this.progress.finalGateOpenHeight;
    this.world.finalGate.updateMatrixWorld(true);
    this.world.finalGateCollider.setFromObject(this.world.finalGate);
    if (this.progress.finalGateOpenHeight >= height) {
      this.finalGateOpening = false;
      const index = this.collisionSystem.colliders.indexOf(this.world.finalGateCollider);
      if (index !== -1) this.collisionSystem.colliders.splice(index, 1);
      this.progress.finalStage = 4;
      this.ui.showMessage('La reja de la calle se abre. ¡Corre!');
      this.saveCurrentProgress('auto');
    }
  }

  updateFinalEffects(delta) {
    const time = performance.now() * 0.001;
    for (const survivor of this.world.finalSurvivors) {
      survivor.arms[0].rotation.x = Math.sin(time * 4 + survivor.phase) * 0.75;
      survivor.arms[1].rotation.x = -Math.sin(time * 4 + survivor.phase) * 0.75;
    }
    if (this.electricityTimer > 0) {
      this.electricityTimer = Math.max(0, this.electricityTimer - delta);
      const pulse = 0.45 + Math.abs(Math.sin(time * 13)) * 0.55;
      for (const line of this.world.electricityLines) line.material.opacity = pulse;
      this.world.electricityLight.intensity = 3 + pulse * 10;
      if (this.electricityTimer === 0) {
        this.world.electricity.visible = false;
        this.world.electricityLight.intensity = 0;
        for (const line of this.world.electricityLines) line.material.opacity = 0;
      }
    }
  }

  updateFinalAir(delta, waterState) {
    if (!this.finalEncounter || this.endingPlayback) {
      this.ui.setAir(100, false);
      return;
    }
    const safe = this.isInAirPocket(this.player.position);
    if (waterState.zone === 'drenaje-principal' && waterState.depth > 1.2 && !safe) {
      this.finalAir = Math.max(0, this.finalAir - delta * 1.15);
    } else {
      this.finalAir = Math.min(100, this.finalAir + delta * 14);
    }
    this.ui.setAir(this.finalAir, true);
    if (this.finalAir <= 0) this.returnToFinalCheckpoint();
  }

  isInAirPocket(position) {
    return this.world.airPockets.some((zone) => (
      position.x >= zone.minX
      && position.x <= zone.maxX
      && position.z >= zone.minZ
      && position.z <= zone.maxZ
    ));
  }

  returnToFinalCheckpoint() {
    const checkpoint = this.progress.checkpoint;
    this.player.position.set(checkpoint.x, 0, checkpoint.z);
    this.camera.position.set(checkpoint.x, 1.66, checkpoint.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(checkpoint.pitch, checkpoint.yaw, 0);
    this.input.pitch = checkpoint.pitch;
    this.finalAir = 100;
    this.ui.setAir(this.finalAir, true);
    this.ui.showMessage('Te quedaste sin aire. Has vuelto al último punto de control.');
  }

  updateGate(delta) {
    if (!this.gateOpening) return;
    this.gateOpenHeight = Math.min(4.6, this.gateOpenHeight + delta * 1.5);
    this.world.exitGate.position.y = this.gateOpenHeight;
    this.world.exitGate.updateMatrixWorld(true);
    this.world.gateCollider.setFromObject(this.world.exitGate);
    if (this.gateOpenHeight >= 4.6) {
      this.gateOpening = false;
      this.progress.gateOpenHeight = 4.6;
      const colliderIndex = this.collisionSystem.colliders.indexOf(this.world.gateCollider);
      if (colliderIndex !== -1) this.collisionSystem.colliders.splice(colliderIndex, 1);
      this.ui.showMessage('La salida está abierta. Los sobrevivientes pueden escapar.');
      this.saveCurrentProgress('auto');
    }
  }

  update(delta) {
    this.performance.sample(delta);
    if (this.stateMachine.current !== ESTADOS.JUGANDO) return;
    this.sessionElapsed += delta;
    this.progress.statistics.elapsedSeconds = this.sessionElapsed;
    const waterState = this.water.update(delta, this.player.position);
    this.player.setWaterState(waterState);
    this.player.setAirPocket(this.isInAirPocket(this.player.position));
    if (!this.cinematics.active) this.player.update(delta);
    this.updateFinalAir(delta, waterState);
    this.updateMapRegion();
    this.triggers.update(this.player.position);
    this.blackout.update(delta);
    this.neighbor.update(delta);
    this.cinematics.update(delta);
    this.dialogues.update(delta);

    for (const item of this.world.floatingItems) {
      const zone = this.world.waterZones[item.zone];
      item.mesh.position.y = zone.level + item.offset + Math.sin(performance.now() * 0.0014 + item.phase) * item.amplitude;
      item.mesh.rotation.z = Math.sin(performance.now() * 0.0007 + item.phase) * 0.025;
    }
    for (const item of this.world.collectibleMeshes) item.rotation.y += delta * 0.85;

    for (const pickup of this.world.batteryPickups) {
      if (!pickup.active) continue;
      pickup.mesh.rotation.y += delta * 1.5;
      pickup.mesh.position.y = 0.08 + Math.sin(performance.now() * 0.002 + pickup.position.z) * 0.08;
    }

    const lightOn = this.input.flashlightOn && this.battery.charge > 0;
    this.battery.update(delta, lightOn, this.input.focused);
    this.flashlight.update(delta);
    this.director.update(this.player.position, this.camera);
    const inSafeZone = this.world.finalSafeZones.some((zone) => zone.contains(this.player.position));
    let danger = 0;
    for (const reflection of this.director.reflections) {
      if (!inSafeZone) reflection.update(delta, this.camera, this.input.focused, lightOn);
      if (!inSafeZone && reflection.active && !reflection.gone) {
        const distance = this.camera.position.distanceTo(reflection.mesh.position);
        danger = Math.max(danger, Math.max(0, 1 - distance / 16));
      }
    }
    this.updateEndingLighting(delta);
    this.updateFinalEffects(delta);
    this.audio.setWaterDepth(waterState.depth);
    this.audio.update(delta, danger, this.camera);
    this.updateGate(delta);
    this.updateFinalGate(delta);
    this.interactionRefresh -= delta;
    if (this.interactionRefresh <= 0) {
      this.interactionRefresh = 0.12;
      this.refreshInteraction();
    }
  }
}
