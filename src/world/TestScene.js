import * as THREE from 'three';
import { EASTER_EGGS, NOTAS } from '../data/secrets.js';

function createWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#303638';
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 1800; i += 1) {
    const shade = Math.floor(35 + Math.random() * 65);
    context.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 2}, ${Math.random() * 0.18})`;
    context.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 4);
  }
  context.strokeStyle = 'rgba(10, 13, 14, .42)';
  context.lineWidth = 3;
  for (let y = 52; y < 256; y += 64) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(256, y);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

function createNeonTexture(label, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#101214';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.shadowColor = color;
  context.shadowBlur = 22;
  context.fillStyle = color;
  context.font = `bold ${label.length > 18 ? 31 : 56}px Arial, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(label, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPhotoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 110;
  const context = canvas.getContext('2d');
  context.fillStyle = '#b8a78c';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#526266';
  context.fillRect(0, 0, canvas.width, 72);
  context.fillStyle = '#e3b978';
  context.beginPath();
  context.arc(122, 24, 15, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#423b36';
  context.fillRect(0, 55, 160, 20);
  for (const [x, color] of [[48, '#5a4940'], [83, '#444a48'], [112, '#79614d']]) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, 58, 8, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x - 9, 65, 18, 30);
  }
  context.fillStyle = '#d5c7a6';
  context.fillRect(0, 76, 160, 34);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createNoteTexture(lines) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 240;
  const context = canvas.getContext('2d');
  context.fillStyle = '#d5c7a6';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#4d4740';
  context.font = 'bold 19px monospace';
  context.fillText(lines[0], 20, 34);
  context.font = '15px monospace';
  for (const [index, line] of lines.slice(1).entries()) context.fillText(line, 20, 76 + index * 28);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addCollider(mesh, colliders) {
  mesh.updateMatrixWorld(true);
  colliders.push(new THREE.Box3().setFromObject(mesh));
}

export function createTestScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#080a0b');
  scene.fog = new THREE.FogExp2('#080a0b', 0.033);

  const ambient = new THREE.HemisphereLight('#a2afb0', '#131719', 0.7);
  scene.add(ambient);
  const moonlight = new THREE.DirectionalLight('#b7c8c0', 0.42);
  moonlight.position.set(-5, 12, 4);
  moonlight.castShadow = true;
  scene.add(moonlight);

  const colliders = [];
  const interactables = [];
  const floatingItems = [];
  const finalSurvivors = [];
  const finalSafeZones = [
    {
      minX: -27,
      maxX: -16,
      minZ: -154,
      maxZ: -144,
      contains: (point) => point.x >= -27 && point.x <= -16 && point.z >= -154 && point.z <= -144,
    },
    {
      minX: 13,
      maxX: 27,
      minZ: -166,
      maxZ: -151,
      contains: (point) => point.x >= 13 && point.x <= 27 && point.z >= -166 && point.z <= -151,
    },
  ];
  const airPockets = [
    { minX: -27, maxX: -16, minZ: -154, maxZ: -144 },
  ];
  const wallTexture = createWallTexture();
  const wallMaterial = new THREE.MeshStandardMaterial({ map: wallTexture, color: '#b3b3a8', roughness: 0.95 });
  const floorMaterial = new THREE.MeshStandardMaterial({ color: '#182022', roughness: 0.25, metalness: 0.3 });
  const ceilingMaterial = new THREE.MeshStandardMaterial({ color: '#151818', roughness: 1 });
  const waterMaterial = new THREE.MeshPhysicalMaterial({
    color: '#14282a',
    roughness: 0.16,
    metalness: 0.55,
    transparent: true,
    opacity: 0.38,
    clearcoat: 0.8,
  });
  const zones = [
    { id: 'campamento', width: 12, x: 0, start: 7, end: -32, level1: 0.06, level2: 0.12, current: [0, 0, -0.02] },
    { id: 'tunel-central', width: 32, x: 0, start: -32, end: -56, level1: 0.12, level2: 0.26, current: [0.05, 0, -0.1] },
    { id: 'tunel-profundo', width: 12, x: 0, start: -56, end: -88, level1: 0.28, level2: 0.92, current: [0.1, 0, -0.38] },
    { id: 'sala-inundada', width: 32, x: 0, start: -88, end: -110, level1: 0.5, level2: 1.28, current: [-0.08, 0, -0.56] },
    { id: 'salida-superficie', width: 12, x: 0, start: -110, end: -140, level1: 0.72, level2: 1.62, level3: 1.62, current: [0, 0, -0.72] },
    { id: 'drenaje-principal', width: 72, x: 0, start: -140, end: -194, level1: 0.72, level2: 1.72, level3: 2.35, current: [0.12, 0, -0.35] },
  ];
  const waterZones = [];
  for (const zone of zones) {
    const length = zone.start - zone.end;
    const centerZ = (zone.start + zone.end) / 2;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(zone.width, length), floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(zone.x, 0, centerZ);
    floor.receiveShadow = true;
    scene.add(floor);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(zone.width + 0.4, 0.35, length), ceilingMaterial);
    ceiling.position.set(zone.x, 5.2, centerZ);
    scene.add(ceiling);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(zone.width, length), waterMaterial.clone());
    water.rotation.x = -Math.PI / 2;
    water.position.set(zone.x, zone.level1, centerZ);
    scene.add(water);
    waterZones.push({
      id: zone.id,
      bounds: {
        minX: zone.x - zone.width / 2,
        maxX: zone.x + zone.width / 2,
        minZ: zone.end,
        maxZ: zone.start,
      },
      levels: { 1: zone.level1, 2: zone.level2, 3: zone.level3 ?? zone.level2 },
      baseLevel: zone.level1,
      level: zone.level1,
      targetLevel: zone.level1,
      current: new THREE.Vector3(...zone.current),
      meshes: [water],
    });
  }

  const wallAtX = (x, start, end) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5, start - end), wallMaterial);
    wall.position.set(x, 2.5, (start + end) / 2);
    wall.receiveShadow = true;
    wall.castShadow = true;
    scene.add(wall);
    addCollider(wall, colliders);
  };
  const wallAtZ = (x, z, width) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, 5, 0.6), wallMaterial);
    wall.position.set(x, 2.5, z);
    wall.receiveShadow = true;
    wall.castShadow = true;
    scene.add(wall);
    addCollider(wall, colliders);
  };

  for (const x of [-6.2, 6.2]) wallAtX(x, 7, -32);
  wallAtX(16.2, -32, -56);
  wallAtX(-16.2, -32, -40);
  wallAtX(-16.2, -48, -56);
  wallAtX(-6.2, -56, -88);
  wallAtX(6.2, -56, -62.8);
  wallAtX(6.2, -67.2, -88);
  wallAtX(-16.2, -88, -110);
  wallAtX(16.2, -88, -94);
  wallAtX(16.2, -104, -110);
  for (const x of [-6.2, 6.2]) wallAtX(x, -110, -140);

  const addWing = (side, z) => {
    const sign = side === 'oeste' ? -1 : 1;
    const connectorCenter = sign * 26;
    const roomCenter = sign * 51;
    const connector = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), floorMaterial);
    connector.rotation.x = -Math.PI / 2;
    connector.position.set(connectorCenter, 0, z);
    connector.receiveShadow = true;
    scene.add(connector);
    const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), floorMaterial);
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.set(roomCenter, 0, z);
    roomFloor.receiveShadow = true;
    scene.add(roomFloor);
    const wingCeiling = new THREE.Mesh(new THREE.BoxGeometry(54, 0.35, 22), ceilingMaterial);
    wingCeiling.position.set(sign * 41, 5.2, z);
    scene.add(wingCeiling);
    const nearWall = new THREE.Mesh(new THREE.BoxGeometry(20, 5, 0.45), wallMaterial);
    nearWall.position.set(connectorCenter, 2.5, z + 4.2);
    scene.add(nearWall);
    addCollider(nearWall, colliders);
    const farWall = new THREE.Mesh(new THREE.BoxGeometry(30, 5, 0.45), wallMaterial);
    farWall.position.set(roomCenter, 2.5, z + 11.2);
    scene.add(farWall);
    addCollider(farWall, colliders);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(30, 5, 0.45), wallMaterial);
    backWall.position.set(roomCenter, 2.5, z - 11.2);
    scene.add(backWall);
    addCollider(backWall, colliders);
    if (side === 'oeste') {
      for (const offset of [-6.8, 6.8]) {
        const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5, 8.4), wallMaterial);
        endWall.position.set(sign * 66.2, 2.5, z + offset);
        scene.add(endWall);
        addCollider(endWall, colliders);
      }
    } else {
      const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5, 22), wallMaterial);
      endWall.position.set(sign * 66.2, 2.5, z);
      scene.add(endWall);
      addCollider(endWall, colliders);
    }
    const connectorBack = new THREE.Mesh(new THREE.BoxGeometry(20, 5, 0.45), wallMaterial);
    connectorBack.position.set(connectorCenter, 2.5, z - 4.2);
    scene.add(connectorBack);
    addCollider(connectorBack, colliders);
    return { x: roomCenter, z, side };
  };
  const westCamp = addWing('oeste', -44);
  const eastMachineRoom = addWing('este', -99);
  for (const wing of [westCamp, eastMachineRoom]) {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), waterMaterial.clone());
    water.rotation.x = -Math.PI / 2;
    water.position.set(wing.x, 0.18, wing.z);
    scene.add(water);
    const zone = wing.side === 'oeste' ? waterZones[1] : waterZones[3];
    zone.meshes.push(water);
  }
  waterZones[1].bounds.minX = -66.5;
  waterZones[3].bounds.maxX = 66.5;

  const ventZones = [
    { id: 'vent-oeste', bounds: { minX: -87.5, maxX: -65.8, minZ: -46.4, maxZ: -41.6 } },
    { id: 'vent-central', bounds: { minX: 6, maxX: 27, minZ: -67.6, maxZ: -62.4 } },
  ];
  waterZones[1].bounds.minX = -108;
  waterZones[2].bounds.maxX = 45;
  const addVent = (centerX, z, length) => {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(length, 4.8), floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(centerX, 0, z);
    floor.receiveShadow = true;
    scene.add(floor);
    for (const sideZ of [z - 2.55, z + 2.55]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(length, 1.38, 0.24), wallMaterial);
      side.position.set(centerX, 0.69, sideZ);
      side.castShadow = true;
      scene.add(side);
      addCollider(side, colliders);
    }
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(length, 0.2, 5.2), ceilingMaterial);
    ceiling.position.set(centerX, 1.52, z);
    scene.add(ceiling);
    addCollider(ceiling, colliders);
  };
  addVent(-76.5, -44, 21);
  addVent(16.5, -65, 21);
  const addRoom = (centerX, centerZ, width, depth, openings = []) => {
    const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), floorMaterial);
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.set(centerX, 0, centerZ);
    roomFloor.receiveShadow = true;
    scene.add(roomFloor);
    const halfWidth = width / 2;
    const halfDepth = depth / 2;
    const walls = [
      { axis: 'x', x: centerX - halfWidth, z: centerZ, length: depth },
      { axis: 'x', x: centerX + halfWidth, z: centerZ, length: depth },
      { axis: 'z', x: centerX, z: centerZ - halfDepth, length: width },
      { axis: 'z', x: centerX, z: centerZ + halfDepth, length: width },
    ];
    for (const wall of walls) {
      const opening = openings.find((entry) => entry.axis === wall.axis
        && Math.abs(entry.position - (wall.axis === 'x' ? wall.x : wall.z)) < 0.1);
      if (opening) {
        const remaining = (wall.length - opening.width) / 2;
        const centerOffset = (opening.width + remaining) / 2;
        for (const direction of [-1, 1]) {
          const mesh = wall.axis === 'x'
            ? new THREE.Mesh(new THREE.BoxGeometry(0.45, 5, remaining), wallMaterial)
            : new THREE.Mesh(new THREE.BoxGeometry(remaining, 5, 0.45), wallMaterial);
          mesh.position.set(
            wall.axis === 'x' ? wall.x : wall.x + direction * centerOffset,
            2.5,
            wall.axis === 'x' ? wall.z + direction * centerOffset : wall.z,
          );
          scene.add(mesh);
          addCollider(mesh, colliders);
        }
      } else {
        const mesh = wall.axis === 'x'
          ? new THREE.Mesh(new THREE.BoxGeometry(0.45, 5, wall.length), wallMaterial)
          : new THREE.Mesh(new THREE.BoxGeometry(wall.length, 5, 0.45), wallMaterial);
        mesh.position.set(wall.x, 2.5, wall.z);
        scene.add(mesh);
        addCollider(mesh, colliders);
      }
    }
  };
  addRoom(-97, -44, 20, 20, [{ axis: 'x', position: -87, width: 5 }]);
  addRoom(35, -65, 18, 18, [{ axis: 'x', position: 26, width: 5 }]);
  for (const [centerX, centerZ, width, depth, zoneIndex] of [
    [-97, -44, 20, 20, 1],
    [35, -65, 18, 18, 2],
  ]) {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), waterMaterial.clone());
    water.rotation.x = -Math.PI / 2;
    water.position.set(centerX, 0.18, centerZ);
    scene.add(water);
    waterZones[zoneIndex].meshes.push(water);
  }
  waterZones[1].bounds.minX = -108;
  waterZones[2].bounds.maxX = 44;
  const grateMaterial = new THREE.MeshStandardMaterial({ color: '#66716d', metalness: 0.8, roughness: 0.38 });
  const createGrate = (id, x, z, rotationY, clue) => {
    const grate = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 4.8), grateMaterial);
    grate.add(frame);
    for (let barZ = -2; barZ <= 2; barZ += 1) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.21, 1.52, 0.1), grateMaterial);
      bar.position.z = barZ;
      grate.add(bar);
    }
    grate.position.set(x, 0.75, z);
    grate.rotation.y = rotationY;
    scene.add(grate);
    const collider = new THREE.Box3().setFromObject(grate);
    colliders.push(collider);
    const mainSide = x < 0 ? 1 : -1;
    const leak = new THREE.PointLight('#83e4c4', 2.2, 7, 2);
    leak.position.set(x + mainSide, 0.7, z);
    scene.add(leak);
    const graffiti = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.45),
      new THREE.MeshBasicMaterial({ map: createNeonTexture('→ AIRE', '#a8d7b4'), side: THREE.DoubleSide }),
    );
    graffiti.position.set(x + mainSide * 0.5, 1.8, z);
    scene.add(graffiti);
    interactables.push({
      id,
      object: grate,
      label: clue,
      type: 'grate',
      position: grate.position,
      collider,
      leak,
    });
  };
  createGrate('rejilla-vent-oeste', -66.2, -44, 0, 'Abrir rejilla floja');
  createGrate('rejilla-vent-central', 6.2, -65, 0, 'Abrir rejilla floja');

  const mapRegions = [
    { id: 'campamento', bounds: { minX: -6, maxX: 6, minZ: -32, maxZ: 7 } },
    { id: 'tunel-central', bounds: { minX: -16, maxX: 16, minZ: -56, maxZ: -32 } },
    { id: 'campamento-oeste', bounds: { minX: -66, maxX: -36, minZ: -56, maxZ: -32 } },
    { id: 'laboratorio', bounds: { minX: -108, maxX: -87, minZ: -54, maxZ: -34 } },
    { id: 'vent-oeste', bounds: { minX: -108, maxX: -65, minZ: -56, maxZ: -32 } },
    { id: 'tunel-profundo', bounds: { minX: -6, maxX: 6, minZ: -88, maxZ: -56 } },
    { id: 'archivo', bounds: { minX: 26, maxX: 44, minZ: -74, maxZ: -56 } },
    { id: 'vent-central', bounds: { minX: 6, maxX: 44, minZ: -76, maxZ: -56 } },
    { id: 'sala-maquinas', bounds: { minX: 36, maxX: 66, minZ: -110, maxZ: -88 } },
    { id: 'salida', bounds: { minX: -6, maxX: 6, minZ: -140, maxZ: -110 } },
    { id: 'drenaje-principal', bounds: { minX: -36, maxX: 36, minZ: -194, maxZ: -140 } },
  ];

  const exitGate = new THREE.Group();
  const gateMaterial = new THREE.MeshStandardMaterial({ color: '#485354', roughness: 0.46, metalness: 0.8 });
  const gateHorizontal = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.16, 0.25), gateMaterial);
  gateHorizontal.position.y = 4.02;
  exitGate.add(gateHorizontal);
  const gateBottom = gateHorizontal.clone();
  gateBottom.position.y = 0.08;
  exitGate.add(gateBottom);
  const gateSide = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.1, 0.25), gateMaterial);
  for (const x of [-5.65, 5.65]) {
    const side = gateSide.clone();
    side.position.x = x;
    side.position.y = 2.05;
    exitGate.add(side);
  }
  exitGate.position.set(0, 0, -136.6);
  for (let x = -5; x <= 5; x += 1) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.1, 0.18), gateMaterial);
    bar.position.set(x, 2.05, 0);
    exitGate.add(bar);
  }
  scene.add(exitGate);
  const gateCollider = new THREE.Box3().setFromObject(exitGate);
  colliders.push(gateCollider);
  const exitMarker = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.72),
    new THREE.MeshBasicMaterial({ map: createNeonTexture('SALIDA', '#75d9bd'), side: THREE.DoubleSide }),
  );
  exitMarker.position.set(0, 1.45, -139.55);
  scene.add(exitMarker);
  const finalGateFrameMaterial = new THREE.MeshStandardMaterial({ color: '#66726d', metalness: 0.8, roughness: 0.4 });
  for (const x of [-14.2, 14.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.2, 0.5), finalGateFrameMaterial);
    post.position.set(x, 3.1, -193.6);
    scene.add(post);
    addCollider(post, colliders);
  }
  const finalGateHeader = new THREE.Mesh(new THREE.BoxGeometry(28.8, 0.5, 0.5), finalGateFrameMaterial);
  finalGateHeader.position.set(0, 6.05, -193.6);
  scene.add(finalGateHeader);
  addCollider(finalGateHeader, colliders);
  const finalGate = new THREE.Group();
  const finalGateMaterial = new THREE.MeshStandardMaterial({ color: '#34403e', metalness: 0.86, roughness: 0.34 });
  for (let x = -13; x <= 13; x += 1) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.7, 0.24), finalGateMaterial);
    bar.position.set(x, 2.85, 0);
    finalGate.add(bar);
  }
  for (const y of [0.08, 5.6]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(27, 0.2, 0.24), finalGateMaterial);
    rail.position.set(0, y, 0);
    finalGate.add(rail);
  }
  finalGate.position.set(0, 0, -193.6);
  scene.add(finalGate);
  finalGate.updateMatrixWorld(true);
  const finalGateCollider = new THREE.Box3().setFromObject(finalGate);
  colliders.push(finalGateCollider);

  const chamberWallMaterial = new THREE.MeshStandardMaterial({ color: '#313b3a', roughness: 0.9, metalness: 0.28 });
  for (const x of [-36, 36]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6.3, 54), chamberWallMaterial);
    wall.position.set(x, 3.15, -167);
    scene.add(wall);
    addCollider(wall, colliders);
  }
  for (const [x, width] of [[-25, 22], [25, 22]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, 6.3, 0.8), chamberWallMaterial);
    wall.position.set(x, 3.15, -194);
    scene.add(wall);
    addCollider(wall, colliders);
  }
  for (const [x, z] of [[-29, -151], [29, -151], [-29, -181], [29, -181]]) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.95, 6.5, 10),
      new THREE.MeshStandardMaterial({ color: '#465150', roughness: 0.84, metalness: 0.48 }),
    );
    pillar.position.set(x, 3.25, z);
    scene.add(pillar);
    addCollider(pillar, colliders);
  }
  const cabinMaterial = new THREE.MeshStandardMaterial({ color: '#46514c', roughness: 0.78, metalness: 0.62 });
  const cabinWalls = [
    { size: [0.55, 4.7, 16], position: [12, 2.35, -159] },
    { size: [0.55, 4.7, 5], position: [28, 2.35, -164.5] },
    { size: [0.55, 4.7, 6], position: [28, 2.35, -154] },
    { size: [16, 4.7, 0.55], position: [20, 2.35, -167] },
    { size: [4, 4.7, 0.55], position: [14, 2.35, -151] },
    { size: [4, 4.7, 0.55], position: [26, 2.35, -151] },
    { size: [16.5, 0.4, 16.5], position: [20, 5, -159] },
  ];
  for (const wall of cabinWalls) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...wall.size), cabinMaterial);
    mesh.position.set(...wall.position);
    scene.add(mesh);
    if (wall.position[1] < 4) addCollider(mesh, colliders);
  }
  for (const wall of [
    { size: [0.55, 4.7, 16], position: [35.5, 2.35, -159] },
    { size: [8, 4.7, 0.55], position: [32, 2.35, -167] },
    { size: [8, 4.7, 0.55], position: [32, 2.35, -151] },
  ]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...wall.size), cabinMaterial);
    mesh.position.set(...wall.position);
    scene.add(mesh);
    addCollider(mesh, colliders);
  }
  const cabinLight = new THREE.PointLight('#80d8ca', 2.1, 15, 2);
  cabinLight.position.set(20, 4.2, -158);
  scene.add(cabinLight);
  const airVent = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.48, 3.2, 10),
    new THREE.MeshStandardMaterial({ color: '#596660', metalness: 0.78, roughness: 0.4 }),
  );
  airVent.position.set(-21.5, 3.9, -149);
  scene.add(airVent);
  const airRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.07, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#81e8d0', transparent: true, opacity: 0.65 }),
  );
  airRing.rotation.x = Math.PI / 2;
  airRing.position.set(-21.5, 2.38, -149);
  scene.add(airRing);
  const airPocketLight = new THREE.PointLight('#91ead7', 2.6, 12, 2);
  airPocketLight.position.set(-21.5, 3.5, -149);
  scene.add(airPocketLight);

  const addControlLever = (id, x, z, title) => {
    const control = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.9, 0.34),
      new THREE.MeshStandardMaterial({ color: '#4d5a56', metalness: 0.8, roughness: 0.42 }),
    );
    base.position.y = 1.05;
    control.add(base);
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.09, 0.82, 8),
      new THREE.MeshStandardMaterial({ color: '#d47162', metalness: 0.55, roughness: 0.38 }),
    );
    arm.position.set(0, 1.65, 0.1);
    arm.rotation.z = -0.5;
    control.add(arm);
    const handle = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 7),
      new THREE.MeshStandardMaterial({ color: '#edb478', emissive: '#5d2c20', emissiveIntensity: 0.3 }),
    );
    handle.position.set(-0.2, 2.05, 0.1);
    control.add(handle);
    control.position.set(x, 0, z);
    scene.add(control);
    interactables.push({
      id,
      object: control,
      position: control.position,
      type: 'final-lever',
      controlId: id,
      leverArm: arm,
      label: title,
    });
  };
  addControlLever('cabina-palanca-1', 17, -154, 'Accionar la palanca de presión');
  addControlLever('cabina-palanca-2', 23, -154, 'Accionar la palanca de retorno');

  const finalPanel = new THREE.Group();
  const panelBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.35, 0.4),
    new THREE.MeshStandardMaterial({ color: '#263432', metalness: 0.74, roughness: 0.38, emissive: '#102d29', emissiveIntensity: 0.25 }),
  );
  panelBody.position.y = 1.45;
  finalPanel.add(panelBody);
  for (let index = 0; index < 3; index += 1) {
    const indicator = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshBasicMaterial({ color: ['#e59b5e', '#e3d56f', '#72e0c3'][index] }),
    );
    indicator.position.set(-0.42 + index * 0.42, 1.65, 0.23);
    finalPanel.add(indicator);
  }
  finalPanel.position.set(20, 0, -161.5);
  scene.add(finalPanel);
  interactables.push({
    id: 'tablero-cabina',
    object: finalPanel,
    position: finalPanel.position,
    type: 'final-panel',
    label: 'Operar el tablero eléctrico',
  });

  const generatorDoor = new THREE.Group();
  const generatorDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 3.1, 3.4),
    new THREE.MeshStandardMaterial({ color: '#33413e', metalness: 0.82, roughness: 0.34, emissive: '#12312a', emissiveIntensity: 0.2 }),
  );
  generatorDoorMesh.position.y = 1.55;
  generatorDoor.add(generatorDoorMesh);
  generatorDoor.position.set(28, 0, -159);
  scene.add(generatorDoor);
  const generatorDoorCollider = new THREE.Box3().setFromObject(generatorDoor);
  colliders.push(generatorDoorCollider);
  interactables.push({
    id: 'puerta-generadores',
    object: generatorDoor,
    position: generatorDoor.position,
    type: 'generator-entry',
    label: 'Abrir la cámara de generadores',
  });
  const generatorPanel = new THREE.Group();
  const generatorConsole = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.1, 0.45),
    new THREE.MeshStandardMaterial({ color: '#202b29', metalness: 0.82, roughness: 0.32, emissive: '#1e7054', emissiveIntensity: 0.55 }),
  );
  generatorConsole.position.y = 1.2;
  generatorPanel.add(generatorConsole);
  generatorPanel.position.set(32, 0, -164);
  scene.add(generatorPanel);
  interactables.push({
    id: 'tablero-generador-final',
    object: generatorPanel,
    position: generatorPanel.position,
    type: 'generator-panel',
    label: 'Sobrecargar los generadores con el agua',
  });

  const survivorMaterial = new THREE.MeshStandardMaterial({ color: '#101617', roughness: 1 });
  for (const x of [-7, -3.5, 0, 3.5, 7]) {
    const survivor = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.2, 7), survivorMaterial);
    body.position.y = 0.85;
    survivor.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 7), survivorMaterial);
    head.position.y = 1.65;
    survivor.add(head);
    const arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.34, 1.3, 0);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.82, 6), survivorMaterial);
      mesh.position.y = -0.32;
      arm.add(mesh);
      survivor.add(arm);
      arms.push(arm);
    }
    survivor.position.set(x, 0, -196);
    scene.add(survivor);
    finalSurvivors.push({ group: survivor, arms, phase: x * 0.1 });
  }
  const survivorVoices = new THREE.PointLight('#b7e5cd', 1.4, 14, 2);
  survivorVoices.position.set(0, 2, -191);
  scene.add(survivorVoices);

  const electricity = new THREE.Group();
  const electricityLines = [];
  for (let index = 0; index < 11; index += 1) {
    const x = -24 + index * 4.8;
    const points = [
      new THREE.Vector3(x, 0.17, -146 - (index % 3) * 2),
      new THREE.Vector3(x + (index % 2 ? 1.2 : -1.2), 0.24, -157),
      new THREE.Vector3(x - (index % 2 ? 0.8 : -0.8), 0.15, -174),
      new THREE.Vector3(x * 0.48, 0.2, -190),
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: index % 2 ? '#78eaff' : '#c8fff0', transparent: true, opacity: 0 });
    const line = new THREE.Line(geometry, material);
    electricity.add(line);
    electricityLines.push(line);
  }
  scene.add(electricity);
  electricity.visible = false;
  const electricityLight = new THREE.PointLight('#72eaff', 0, 45, 1.3);
  electricityLight.position.set(0, 1.2, -171);
  scene.add(electricityLight);

  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 62),
    new THREE.MeshStandardMaterial({ color: '#20282a', roughness: 0.22, metalness: 0.42 }),
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, -0.06, -225);
  scene.add(street);
  const skylineLights = [];
  for (const side of [-1, 1]) {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(18, 30, 18),
      new THREE.MeshStandardMaterial({ color: '#15191b', roughness: 0.82, metalness: 0.18 }),
    );
    building.position.set(side * 33, 15, -223);
    scene.add(building);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 3),
      new THREE.MeshBasicMaterial({ map: createNeonTexture(side < 0 ? 'LAS VEGAS' : 'CASINO', side < 0 ? '#e15c86' : '#52d8c0'), side: THREE.DoubleSide }),
    );
    sign.position.set(side * 33, 19, -213.7);
    scene.add(sign);
    const light = new THREE.PointLight(side < 0 ? '#e15c86' : '#52d8c0', 0.15, 40, 2);
    light.position.set(side * 25, 7, -204);
    scene.add(light);
    skylineLights.push(light);
  }
  const streetLight = new THREE.PointLight('#c4cbd0', 0.15, 65, 1.5);
  streetLight.position.set(0, 13, -211);
  scene.add(streetLight);
  const endingCameras = {
    estandar: { position: new THREE.Vector3(7, 8, -214), target: new THREE.Vector3(0, 1, -196) },
    secreto: { position: new THREE.Vector3(-8, 8, -211), target: new THREE.Vector3(0, 8, -230) },
  };
  const finalExitMarker = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.9),
    new THREE.MeshBasicMaterial({ map: createNeonTexture('CALLE', '#a8efd1'), side: THREE.DoubleSide }),
  );
  finalExitMarker.position.set(0, 1.4, -197.8);
  scene.add(finalExitMarker);
  interactables.push({
    id: 'salida-final',
    object: finalExitMarker,
    position: finalExitMarker.position,
    type: 'final-exit',
    label: 'Alcanzar la superficie',
  });
  interactables.push({
    id: 'entrada-drenaje-principal',
    object: exitMarker,
    label: 'Entrar al drenaje principal',
    type: 'final-entry',
    position: exitMarker.position,
  });

  const puddleMaterial = new THREE.MeshPhysicalMaterial({
    color: '#253d3b',
    roughness: 0.08,
    metalness: 0.7,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1,
  });
  for (const [x, z, radius] of [[-2.2, -5, 1.3], [2.4, -17, 1.8], [-1.4, -31, 1.5], [2.1, -48, 2], [-2.6, -63, 1.6]]) {
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), puddleMaterial);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(x, 0.04, z);
    scene.add(puddle);
  }

  const hazardMaterial = new THREE.MeshStandardMaterial({ color: '#38322b', roughness: 0.87, metalness: 0.2 });
  const obstacles = [
    [-3.8, -8, 1.4, 1.7, 1.5],
    [3.7, -13, 1.2, 2.2, 1.5],
    [-3.6, -23, 1.8, 1.6, 1.6],
    [3.8, -33, 1.4, 2.5, 1.8],
    [-3.7, -43, 2.2, 1.8, 1.7],
    [3.7, -55, 1.6, 2.4, 1.6],
    [-3.5, -68, 1.8, 2, 1.7],
  ];
  for (const [x, z, width, height, depth] of obstacles) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), hazardMaterial);
    crate.position.set(x, height / 2, z);
    crate.castShadow = true;
    crate.receiveShadow = true;
    scene.add(crate);
    addCollider(crate, colliders);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.82, 0.08, depth * 1.01),
      new THREE.MeshStandardMaterial({ color: '#756338', emissive: '#352810', emissiveIntensity: 0.35 }),
    );
    stripe.position.set(x, height * 0.64, z);
    scene.add(stripe);
  }

  const neons = [];
  for (const z of [-8, -23, -38, -53, -68, -82, -96, -112, -128]) {
    const lamp = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.7),
      new THREE.MeshBasicMaterial({ map: createNeonTexture('VEGAS', '#da4268'), side: THREE.DoubleSide }),
    );
    lamp.position.set(0, 4.92, z);
    scene.add(lamp);
    const light = new THREE.PointLight('#d73f69', 18, 12, 2);
    light.position.set(0, 4.35, z);
    scene.add(light);
    neons.push({ light, intensity: light.intensity, mesh: lamp });
  }

  const cyanLight = new THREE.PointLight('#49b8a5', 9, 15, 2);
  cyanLight.position.set(-4.8, 2.8, -30);
  scene.add(cyanLight);
  const redLight = new THREE.PointLight('#9c3947', 7, 13, 2);
  redLight.position.set(4.5, 2.5, -56);
  scene.add(redLight);

  const fireGroup = new THREE.Group();
  fireGroup.position.set(-4.6, 0.05, -5.4);
  const fireMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.27, 0.72, 7),
    new THREE.MeshStandardMaterial({ color: '#b84b29', emissive: '#e35b22', emissiveIntensity: 0.32, roughness: 0.8 }),
  );
  fireMesh.position.y = 0.42;
  fireGroup.add(fireMesh);
  scene.add(fireGroup);
  const fire = new THREE.PointLight('#f17939', 0.6, 7, 2);
  fire.position.set(-4.6, 0.72, -5.4);
  scene.add(fire);

  const batteryPickups = [];
  for (const [x, z] of [[2.3, -17], [-2.4, -38], [-53, -49], [2.4, -70], [53, -97]]) {
    const pickup = new THREE.Group();
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.55, 10),
      new THREE.MeshStandardMaterial({ color: '#73e2c6', emissive: '#31c8a7', emissiveIntensity: 1.6, metalness: 0.52, roughness: 0.25 }),
    );
    cell.position.y = 0.55;
    pickup.add(cell);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: '#d8eee4', emissive: '#79e9cb', emissiveIntensity: 1.2 }),
    );
    cap.position.y = 0.87;
    pickup.add(cap);
    pickup.position.set(x, 0, z);
    scene.add(pickup);
    const batteryPickup = { mesh: pickup, position: pickup.position, amount: 35, active: true };
    batteryPickups.push(batteryPickup);
    interactables.push({
      id: `bateria-${batteryPickups.length}`,
      object: pickup,
      label: 'Recoger batería',
      type: 'bateria',
      position: pickup.position,
      pickup: batteryPickup,
    });
  }

  const tentMaterial = new THREE.MeshStandardMaterial({ color: '#574942', roughness: 0.98, side: THREE.DoubleSide });
  for (const [x, z, scale] of [[-56, -47, 1], [-47, -38, 0.84], [-43, -49, 0.72]]) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(1.65 * scale, 2.45 * scale, 4), tentMaterial);
    tent.position.set(x, 1.2 * scale, z);
    tent.rotation.y = Math.PI / 4;
    tent.castShadow = true;
    scene.add(tent);
    const tear = new THREE.Mesh(
      new THREE.BoxGeometry(0.9 * scale, 0.08, 0.08),
      new THREE.MeshStandardMaterial({ color: '#171a19', roughness: 1 }),
    );
    tear.position.set(x + 0.4, 1.2 * scale, z + 0.75 * scale);
    scene.add(tear);
  }

  const cot = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.18, 0.85),
    new THREE.MeshStandardMaterial({ color: '#625753', roughness: 0.9 }),
  );
  cot.position.set(-49, 0.45, -49);
  scene.add(cot);
  const toy = new THREE.Group();
  const toyFur = new THREE.MeshStandardMaterial({ color: '#806448', roughness: 1 });
  const toyBody = new THREE.Mesh(new THREE.SphereGeometry(0.23, 8, 7), toyFur);
  toyBody.position.y = 0.35;
  toy.add(toyBody);
  const toyHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 7), toyFur);
  toyHead.position.set(0, 0.59, 0.04);
  toy.add(toyHead);
  for (const x of [-0.12, 0.12]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), toyFur);
    ear.position.set(x, 0.72, 0.04);
    toy.add(ear);
  }
  toy.position.set(-49, 0.06, -46);
  scene.add(toy);
  floatingItems.push({ mesh: toy, zone: 1, offset: 0.24, amplitude: 0.06, phase: 1.2 });

  const bag = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.62, 0.42),
    new THREE.MeshStandardMaterial({ color: '#4b5a4d', roughness: 0.96 }),
  );
  bag.position.set(-43, 0.05, -39);
  scene.add(bag);
  floatingItems.push({ mesh: bag, zone: 1, offset: 0.18, amplitude: 0.045, phase: 2.1 });

  const frameMaterial = new THREE.MeshStandardMaterial({ color: '#5d4d40', roughness: 0.88 });
  const photoTexture = createPhotoTexture();
  for (const [x, z] of [[-57, -54.86], [-50, -54.86]]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.07), frameMaterial);
    frame.position.set(x, 2.25, z);
    scene.add(frame);
    const photo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.55),
      new THREE.MeshBasicMaterial({ map: photoTexture, side: THREE.DoubleSide }),
    );
    photo.position.set(x, 2.25, z + 0.045);
    scene.add(photo);
  }

  const radio = new THREE.Group();
  const radioBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.58, 0.55),
    new THREE.MeshStandardMaterial({ color: '#3e413b', roughness: 0.72, metalness: 0.48 }),
  );
  radioBody.position.y = 0.64;
  radio.add(radioBody);
  const speaker = new THREE.Mesh(
    new THREE.CircleGeometry(0.19, 16),
    new THREE.MeshStandardMaterial({ color: '#171918', roughness: 0.95 }),
  );
  speaker.position.set(-0.2, 0.65, 0.286);
  radio.add(speaker);
  const radioKnobMaterial = new THREE.MeshStandardMaterial({ color: '#b28a5b', metalness: 0.7, roughness: 0.35 });
  for (const x of [0.2, 0.37]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.055, 8), radioKnobMaterial);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(x, 0.67, 0.3);
    radio.add(knob);
  }
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.025, 0.72, 5),
    new THREE.MeshStandardMaterial({ color: '#a3a99f', metalness: 0.8, roughness: 0.25 }),
  );
  antenna.position.set(0.37, 1.25, -0.15);
  antenna.rotation.z = -0.35;
  radio.add(antenna);
  radio.position.set(-45, 0, -42);
  scene.add(radio);
  interactables.push({
    id: 'radio-campamento',
    object: radio,
    label: 'Escuchar la radio',
    type: 'radio',
    position: radio.position,
  });

  const note = new THREE.Group();
  const noteBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.86),
    new THREE.MeshBasicMaterial({
      map: createNoteTexture([
        'PARTE DE MANTENIMIENTO',
        'La lluvia arrastra',
        'olor a aceite del casino.',
        'Revisar el drenaje',
        'antes del turno noche.',
      ]),
      side: THREE.DoubleSide,
    }),
  );
  noteBoard.rotation.y = 0;
  note.add(noteBoard);
  note.position.set(-57, 2.15, -54.7);
  scene.add(note);
  interactables.push({
    id: 'nota-01',
    object: note,
    label: 'Leer la nota',
    type: 'nota',
    position: note.position,
    titulo: NOTAS[0].titulo,
    texto: NOTAS[0].texto,
    noteId: NOTAS[0].id,
    order: 1,
  });

  const originNote = new THREE.Group();
  const originNoteBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.86),
    new THREE.MeshBasicMaterial({
      map: createNoteTexture([
        'ORDEN DE ENSAYO 09-B',
        'Prueba breve del',
        'generador bajo casino.',
        'No conectar el circuito',
        'al agua de lluvia.',
      ]),
      side: THREE.DoubleSide,
    }),
  );
  originNoteBoard.rotation.y = Math.PI / 2;
  originNote.add(originNoteBoard);
  originNote.position.set(65.76, 2.15, -99);
  scene.add(originNote);
  interactables.push({
    id: 'nota-02',
    object: originNote,
    label: 'Leer el informe',
    type: 'nota',
    position: originNote.position,
    titulo: NOTAS[1].titulo,
    texto: NOTAS[1].texto,
    noteId: NOTAS[1].id,
    order: 2,
  });

  const addNote = (noteData, position, rotationY = 0) => {
    const words = noteData.texto.split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      if (`${line} ${word}`.trim().length > 31) {
        lines.push(line);
        line = word;
      } else {
        line = `${line} ${word}`.trim();
      }
    }
    if (line) lines.push(line);
    const group = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.82),
      new THREE.MeshBasicMaterial({
        map: createNoteTexture([noteData.titulo.toUpperCase().slice(0, 27), ...lines.slice(0, 5)]),
        side: THREE.DoubleSide,
      }),
    );
    board.rotation.y = rotationY;
    group.add(board);
    group.position.copy(position);
    scene.add(group);
    interactables.push({
      id: noteData.id,
      object: group,
      label: 'Leer nota',
      type: 'nota',
      position: group.position,
      titulo: noteData.titulo,
      texto: noteData.texto,
      noteId: noteData.id,
      order: Number(noteData.id.slice(-2)),
    });
  };
  addNote(NOTAS[2], new THREE.Vector3(-97, 2.1, -53.7));
  addNote(NOTAS[3], new THREE.Vector3(43.7, 2.1, -70), Math.PI / 2);
  addNote(NOTAS[4], new THREE.Vector3(-48, 2.1, -54.7));
  addNote(NOTAS[5], new THREE.Vector3(65.7, 2.1, -103), Math.PI / 2);
  addNote(NOTAS[6], new THREE.Vector3(-105.7, 2.1, -52), -Math.PI / 2);
  addNote(NOTAS[7], new THREE.Vector3(35, 2.1, -73.7));
  addNote(NOTAS[8], new THREE.Vector3(-50, 2.1, -33.7), Math.PI);
  addNote(NOTAS[9], new THREE.Vector3(40, 2.1, -88.3));

  for (const [centerX, centerZ, width, depth] of [[-97, -44, 20, 20], [35, -65, 18, 18]]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, depth), ceilingMaterial);
    roof.position.set(centerX, 5.2, centerZ);
    scene.add(roof);
  }
  const addGenerator = (x, z, scale = 1) => {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(2.4 * scale, 1.8 * scale, 1.4 * scale),
      new THREE.MeshStandardMaterial({ color: '#323b39', metalness: 0.76, roughness: 0.5 }),
    );
    housing.position.set(x, 0.9 * scale, z);
    housing.castShadow = true;
    scene.add(housing);
    addCollider(housing, colliders);
    const cylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35 * scale, 0.35 * scale, 1.6 * scale, 10),
      new THREE.MeshStandardMaterial({ color: '#59635d', metalness: 0.88, roughness: 0.32 }),
    );
    cylinder.rotation.z = Math.PI / 2;
    cylinder.position.set(x, 2.05 * scale, z);
    scene.add(cylinder);
  };
  addGenerator(-97, -47, 1);
  addGenerator(39, -61, 0.8);
  addGenerator(53, -101, 0.8);
  const casinoLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.35),
    new THREE.MeshBasicMaterial({ map: createNeonTexture('LUCKY 7 // CASINO', '#deaa60'), side: THREE.DoubleSide }),
  );
  casinoLogo.position.set(-97, 3.1, -34.35);
  scene.add(casinoLogo);
  for (let index = 0; index < 4; index += 1) {
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 6, 6),
      new THREE.MeshStandardMaterial({ color: '#78d8ac', emissive: '#26a872', emissiveIntensity: 1.8 }),
    );
    cable.rotation.z = Math.PI / 2;
    cable.position.set(-101 + index * 2.5, 0.18, -41.5);
    scene.add(cable);
  }
  const glowingPool = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 32),
    new THREE.MeshBasicMaterial({ color: '#357d61', transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
  );
  glowingPool.rotation.x = -Math.PI / 2;
  glowingPool.position.set(-92.5, 0.08, -48.5);
  scene.add(glowingPool);
  const experimentLight = new THREE.PointLight('#4edba0', 4.5, 13, 2);
  experimentLight.position.set(-96, 1.2, -44);
  scene.add(experimentLight);

  const addPuzzleSwitches = (puzzleId, switches, z, rotation = 0) => {
    for (const { value, x, z: switchZ = z, label } of switches) {
      const control = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.7, 0.22),
        new THREE.MeshStandardMaterial({ color: '#59625d', metalness: 0.8, roughness: 0.42 }),
      );
      base.position.y = 1.15;
      control.add(base);
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.06, 0.55, 7),
        new THREE.MeshStandardMaterial({ color: '#d8a85b', metalness: 0.6, roughness: 0.36 }),
      );
      handle.position.set(0, 1.65, 0.12);
      handle.rotation.z = -0.42;
      control.add(handle);
      control.position.set(x, 0, switchZ);
      control.rotation.y = rotation;
      scene.add(control);
      interactables.push({
        id: `${puzzleId}-${value}`,
        object: control,
        label: `Activar fase ${label}`,
        type: 'puzzle-switch',
        position: control.position,
        puzzleId,
        value,
      });
    }
  };
  addPuzzleSwitches('tablero_fases', [
    { value: 1, x: -105.4, z: -42, label: 'baja' },
    { value: 2, x: -105.4, z: -44, label: 'media' },
    { value: 3, x: -105.4, z: -46, label: 'alta' },
  ], -40.5, Math.PI / 2);
  addPuzzleSwitches('tablero_respaldo', [
    { value: 1, x: 43, label: 'principal' },
    { value: 2, x: 47, label: 'respaldo' },
    { value: 3, x: 51, label: 'retorno' },
  ], -109.3, 0);

  const addMasterKey = (id, x, z, requirement) => {
    const key = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.055, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#e5c27b', metalness: 0.86, roughness: 0.26, emissive: '#8b6425', emissiveIntensity: 0.35 }),
    );
    ring.position.y = 0.95;
    key.add(ring);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 0.72, 8),
      ring.material,
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.38, 0.95, 0);
    key.add(shaft);
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), ring.material);
    tooth.position.set(0.63, 0.77, 0);
    key.add(tooth);
    key.position.set(x, 0, z);
    scene.add(key);
    const keyId = `llave-maestra-${id}`;
    interactables.push({
      id: keyId,
      object: key,
      label: 'Recoger llave maestra',
      type: 'master-key',
      position: key.position,
      keyId,
      requirement,
    });
  };
  addMasterKey('01', -97, -39, { puzzle: 'tablero_fases' });
  addMasterKey('02', 39, -67, { reflection: 'reflejo_archivo' });
  addMasterKey('03', 56, -96, { puzzle: 'tablero_respaldo' });

  const collectibleMeshes = [];
  const addCasinoChip = (index, x, z) => {
    const chip = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
      color: '#d8b15e',
      metalness: 0.88,
      roughness: 0.24,
      emissive: '#6f4a16',
      emissiveIntensity: 0.42,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 20), material);
    body.rotation.x = Math.PI / 2;
    chip.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.025, 6, 20), new THREE.MeshBasicMaterial({ color: '#fff0bd' }));
    ring.position.z = 0.06;
    chip.add(ring);
    chip.position.set(x, 0.8, z);
    scene.add(chip);
    const id = `ficha-${String(index).padStart(2, '0')}`;
    collectibleMeshes.push(chip);
    interactables.push({
      id,
      object: chip,
      label: 'Recoger ficha antigua',
      type: 'chip',
      position: chip.position,
      collectibleId: id,
    });
  };
  [
    [0, -12], [2, -19], [-2, -27], [0, -36], [3, -50],
    [-2, -60], [2, -75], [-3, -90], [0, -118], [0, -129],
    [-44, -40], [-53, -52], [-95, -48], [-101, -40], [38, -94],
    [57, -104], [33, -65], [41, -61], [-58, -42], [-90, -51],
  ].forEach(([x, z], index) => addCasinoChip(index + 1, x, z));

  const addEasterEgg = (id, title, x, z, kind) => {
    const egg = new THREE.Group();
    const baseMaterial = new THREE.MeshStandardMaterial({ color: '#43433c', metalness: 0.45, roughness: 0.6 });
    if (kind === 'tragamonedas') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.65, 0.7), baseMaterial);
      body.position.y = 0.85;
      egg.add(body);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.5),
        new THREE.MeshBasicMaterial({ map: createNeonTexture('777', '#f3bd55'), side: THREE.DoubleSide }),
      );
      screen.position.set(0, 1.15, 0.36);
      egg.add(screen);
    } else if (kind === 'letrero') {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.5, 1),
        new THREE.MeshBasicMaterial({ map: createNeonTexture('WELCOME TO FABULOUS LAS VEGAS', '#e3b46d'), side: THREE.DoubleSide }),
      );
      sign.position.y = 2.35;
      egg.add(sign);
    } else if (kind === 'dados') {
      for (const offset of [-0.25, 0.25]) {
        const die = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: '#e8dfc7', roughness: 0.7 }));
        die.position.set(offset, 0.28, 0);
        egg.add(die);
      }
    } else if (kind === 'gato') {
      const fur = new THREE.MeshStandardMaterial({ color: '#b57843', roughness: 0.95 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 9, 8), fur);
      body.position.y = 0.38;
      egg.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 9, 8), fur);
      head.position.set(0, 0.78, 0.2);
      egg.add(head);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 5), fur);
        ear.position.set(side * 0.16, 1.02, 0.2);
        egg.add(ear);
      }
    } else if (kind === 'radio') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.48), baseMaterial);
      body.position.y = 0.36;
      egg.add(body);
      const aerial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.65, 5), grateMaterial);
      aerial.position.set(0.28, 0.92, -0.12);
      aerial.rotation.z = -0.35;
      egg.add(aerial);
    } else if (kind === 'carta') {
      const card = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.9),
        new THREE.MeshBasicMaterial({ map: createNeonTexture('AS ♠', '#e6d9bb'), side: THREE.DoubleSide }),
      );
      card.position.y = 0.56;
      egg.add(card);
    } else if (kind === 'dolar') {
      const coin = new THREE.Mesh(
        new THREE.TorusGeometry(0.4, 0.08, 8, 24),
        new THREE.MeshStandardMaterial({ color: '#e5c27b', metalness: 0.9, roughness: 0.22, emissive: '#9a6b22', emissiveIntensity: 0.5 }),
      );
      coin.position.y = 0.5;
      egg.add(coin);
    } else {
      const charm = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), new THREE.MeshStandardMaterial({
        color: '#c14e66',
        metalness: 0.62,
        roughness: 0.28,
        emissive: '#671d32',
        emissiveIntensity: 0.5,
      }));
      charm.position.y = 0.42;
      egg.add(charm);
    }
    egg.position.set(x, 0, z);
    scene.add(egg);
    interactables.push({
      id,
      object: egg,
      label: `Inspeccionar ${title.toLowerCase()}`,
      type: 'egg',
      position: egg.position,
      eggId: id,
      title,
      sound: kind === 'tragamonedas' || kind === 'radio',
    });
  };
  EASTER_EGGS.forEach((egg) => addEasterEgg(egg.id, egg.title, egg.x, egg.z, egg.kind));

  const addSurvivor = (decisionId, position, label) => {
    const survivor = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.3, 0.8, 7),
      new THREE.MeshStandardMaterial({ color: '#554b45', roughness: 0.95 }),
    );
    body.position.y = 0.55;
    survivor.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 7),
      new THREE.MeshStandardMaterial({ color: '#886657', roughness: 0.95 }),
    );
    head.position.y = 1.1;
    survivor.add(head);
    survivor.position.copy(position);
    scene.add(survivor);
    interactables.push({
      id: `decision-${decisionId}`,
      object: survivor,
      label,
      type: 'decision',
      position: survivor.position,
      decisionId,
    });
  };
  addSurvivor('bateria_compartida', new THREE.Vector3(-60, 0, -50), 'Hablar con el herido');
  addSurvivor('vecino_herido', new THREE.Vector3(59, 0, -103), 'Ayudar al vecino atrapado');
  const secretRadio = new THREE.Group();
  const secretRadioBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.5, 0.48),
    new THREE.MeshStandardMaterial({ color: '#43433c', metalness: 0.45, roughness: 0.6 }),
  );
  secretRadioBody.position.y = 0.48;
  secretRadio.add(secretRadioBody);
  secretRadio.position.set(40, 0, -69);
  scene.add(secretRadio);
  interactables.push({
    id: 'decision-radio',
    object: secretRadio,
    label: 'Decidir qué hacer con la radio',
    type: 'decision',
    position: secretRadio.position,
    decisionId: 'radio',
  });

  const machineLever = new THREE.Group();
  const leverBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.7, 0.24),
    new THREE.MeshStandardMaterial({ color: '#59605e', metalness: 0.82, roughness: 0.44 }),
  );
  leverBase.position.y = 1.15;
  machineLever.add(leverBase);
  const leverArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.075, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: '#b34b4c', metalness: 0.5, roughness: 0.4 }),
  );
  leverArm.position.set(0, 1.88, 0.06);
  leverArm.rotation.z = -0.42;
  machineLever.add(leverArm);
  const leverHandle = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 8, 7),
    new THREE.MeshStandardMaterial({ color: '#d16a54', emissive: '#68251c', emissiveIntensity: 0.4 }),
  );
  leverHandle.position.set(-0.18, 2.3, 0.06);
  machineLever.add(leverHandle);
  machineLever.position.set(41, 0, -98);
  scene.add(machineLever);
  interactables.push({
    id: 'palanca-reja',
    object: machineLever,
    label: 'Accionar la palanca',
    type: 'palanca',
    position: machineLever.position,
    leverArm,
  });

  const pipeMaterial = new THREE.MeshStandardMaterial({ color: '#394344', metalness: 0.84, roughness: 0.39 });
  for (const x of [38, 45, 59, 64]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 18, 10), pipeMaterial);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x, 4.35, -99);
    scene.add(pipe);
  }
  const burntFire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.56, 0.12, 9),
    new THREE.MeshStandardMaterial({ color: '#211c18', roughness: 1 }),
  );
  burntFire.position.set(57, 0.08, -105);
  scene.add(burntFire);
  const floatingShoe = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.22, 0.3),
    new THREE.MeshStandardMaterial({ color: '#453938', roughness: 0.92 }),
  );
  floatingShoe.position.set(51, 0.1, -104);
  scene.add(floatingShoe);
  floatingItems.push({ mesh: floatingShoe, zone: 3, offset: 0.2, amplitude: 0.045, phase: 0.4 });

  const markerMaterial = new THREE.MeshBasicMaterial({ color: '#39a99c' });
  for (const [x, z] of [[-2.6, -30], [2.6, -58], [-2.6, -88], [2.6, -111]]) {
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.12), markerMaterial);
    marker.position.set(x, 2.8, z);
    scene.add(marker);
  }

  const reflejo = new THREE.Group();
  const liquidGeometry = new THREE.IcosahedronGeometry(0.7, 3);
  const liquidPositions = liquidGeometry.attributes.position;
  for (let i = 0; i < liquidPositions.count; i += 1) {
    const x = liquidPositions.getX(i);
    const y = liquidPositions.getY(i);
    const z = liquidPositions.getZ(i);
    const ripple = 1 + Math.sin(x * 13 + y * 8) * 0.11 + Math.cos(z * 12 - y * 9) * 0.07;
    liquidPositions.setXYZ(i, x * ripple * 0.78, y * ripple * 1.55, z * ripple * 0.66);
  }
  liquidGeometry.computeVertexNormals();
  const liquidBody = new THREE.Mesh(
    liquidGeometry,
    new THREE.MeshStandardMaterial({
      color: '#030606',
      roughness: 0.12,
      metalness: 0.85,
      emissive: '#020504',
      emissiveIntensity: 0.08,
      transparent: true,
      side: THREE.DoubleSide,
    }),
  );
  liquidBody.position.y = 1.05;
  liquidBody.castShadow = true;
  reflejo.add(liquidBody);
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: '#eafff8' });
  for (const x of [-0.17, 0.17]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMaterial);
    eye.position.set(x, 1.55, 0.48);
    reflejo.add(eye);
  }
  reflejo.position.set(0.4, 0, -23);
  reflejo.visible = false;
  scene.add(reflejo);
  const reflejoProfundo = reflejo.clone(true);
  reflejoProfundo.traverse((object) => {
    if (object.isMesh) object.material = object.material.clone();
  });
  reflejoProfundo.position.set(-0.2, 0, -78);
  reflejoProfundo.visible = false;
  scene.add(reflejoProfundo);
  const reflejoArchivo = reflejo.clone(true);
  reflejoArchivo.traverse((object) => {
    if (object.isMesh) object.material = object.material.clone();
  });
  reflejoArchivo.position.set(33, 0, -66);
  reflejoArchivo.visible = false;
  scene.add(reflejoArchivo);
  const createFinalReflection = (id, x, z, triggerZ) => {
    const mesh = reflejo.clone(true);
    mesh.traverse((object) => {
      if (object.isMesh) object.material = object.material.clone();
    });
    mesh.position.set(x, 0, z);
    mesh.visible = false;
    scene.add(mesh);
    return { id, mesh, act: 3, triggerZ };
  };
  const finalReflections = [
    createFinalReflection('reflejo-final-1', 13, 0, -151),
    createFinalReflection('reflejo-final-2', -4, 0, -166),
    createFinalReflection('reflejo-final-3', 9, 0, -181),
  ];

  const camera = new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, 0.08, 100);
  camera.position.set(0, 1.66, 0);
  scene.add(camera);
  const flashlightRig = new THREE.Group();
  flashlightRig.position.set(0.16, -0.12, -0.12);
  camera.add(flashlightRig);
  const flashlight = new THREE.SpotLight('#d6eadc', 54, 29, Math.PI / 7, 0.48, 1.15);
  flashlight.position.set(0, 0, 0);
  flashlight.castShadow = true;
  flashlight.shadow.mapSize.set(512, 512);
  flashlightRig.add(flashlight);
  const flashlightTarget = new THREE.Object3D();
  flashlightTarget.position.set(0, 0, -1);
  flashlightRig.add(flashlightTarget);
  flashlight.target = flashlightTarget;

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 3.2, 24, 32, 1, true),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#d7f4df') }, uOpacity: { value: 0.052 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float edge = 1.0 - smoothstep(0.12, 0.5, abs(vUv.x - 0.5));
          float fade = sin(vUv.y * 3.14159265);
          float alpha = edge * fade * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.rotation.x = Math.PI / 2;
  beam.position.z = -12;
  beam.renderOrder = 2;
  flashlightRig.add(beam);

  const accents = [
    { light: cyanLight, intensity: cyanLight.intensity },
    { light: redLight, intensity: redLight.intensity },
  ];
  return {
    scene,
    camera,
    colliders,
    flashlight,
    flashlightRig,
    beam,
    reflejo,
    reflejos: [
      { id: 'reflejo-inicial', mesh: reflejo, act: 1, triggerZ: -19 },
      { id: 'reflejo-profundo', mesh: reflejoProfundo, act: 2, triggerZ: -71 },
      { id: 'reflejo_archivo', mesh: reflejoArchivo, act: 2, triggerZ: -62 },
      ...finalReflections,
    ],
    batteryPickups,
    interactables,
    floatingItems,
    collectibleMeshes,
    ventZones,
    mapRegions,
    waterZones,
    exitGate,
    gateCollider,
    finalGate,
    finalGateCollider,
    finalGateMaxHeight: 6,
    finalSurvivors,
    finalSafeZones,
    airPockets,
    finalCabinPosition: new THREE.Vector3(20, 0, -159),
    finalAirPocket: { minX: -27, maxX: -16, minZ: -154, maxZ: -144 },
    finalExitMarker,
    generatorDoor,
    generatorDoorCollider,
    electricity,
    electricityLines,
    electricityLight,
    endingCameras,
    skylineLights,
    streetLight,
    cabinLight,
    survivorVoices,
    westCamp,
    eastMachineRoom,
    neighborStart: new THREE.Vector3(-3.2, 0, -24),
    neighborEnd: new THREE.Vector3(-1.6, 0, -9),
    lights: { ambient, moonlight, neons, accents, fire, fireMesh },
  };
}
