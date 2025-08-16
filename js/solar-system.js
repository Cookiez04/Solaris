// Core solar system creation and objects
// Depends on THREE and a provided textureLoader

export function createSceneAndRenderer() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 3000);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  return { scene, camera, renderer };
}

export function createStars(scene) {
  const starsGeometry = new THREE.BufferGeometry();
  const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, transparent: true, opacity: 0.8 });
  const starsVertices = [];
  for (let i = 0; i < 15000; i++) {
    const x = (Math.random() - 0.5) * 3000;
    const y = (Math.random() - 0.5) * 3000;
    const z = (Math.random() - 0.5) * 3000;
    starsVertices.push(x, y, z);
  }
  starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
  const starField = new THREE.Points(starsGeometry, starsMaterial);
  scene.add(starField);
  return starField;
}

export function createSun(textureLoader, scene) {
  const ASSET_BASE = './assets/planet_texture';
  const sunTexture = textureLoader.load(`${ASSET_BASE}/sun.jpg`);
  const sunGeometry = new THREE.SphereGeometry(5, 64, 64);
  const sunMaterial = new THREE.MeshBasicMaterial({ map: sunTexture });
  const sun = new THREE.Mesh(sunGeometry, sunMaterial);

  const glowMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0.3, depthWrite: false });
  const glowGeometry = new THREE.SphereGeometry(5.5, 32, 32);
  const glow = new THREE.Mesh(glowGeometry, glowMaterial);
  sun.add(glow);

  scene.add(sun);
  return sun;
}

export function createLensFlare(textureLoader, sun, scene) {
  // Lens flare functionality removed per user request
  return null;
}

export function createPlanet(textureLoader, scene, radius, color, distance, speed, rotationSpeed, name, info, hasRing = false, texture = null, options = {}) {
  const geometry = new THREE.SphereGeometry(radius, 32, 32);
  let material;
  if (texture) {
    material = new THREE.MeshPhongMaterial({ map: texture, shininess: 5 });
  } else {
    material = new THREE.MeshPhongMaterial({ color: color, shininess: 30 });
  }
  const planet = new THREE.Mesh(geometry, material);
  planet.castShadow = true;
  planet.receiveShadow = true;

  const planetGroup = new THREE.Group();
  const orbitGroup = new THREE.Group();
  orbitGroup.add(planet);
  planetGroup.add(orbitGroup);

  planet.position.x = distance;
  planet.name = name;

  // Only add rings for gas/ice giants when hasRing flag is true
  if (hasRing && ['Jupiter','Saturn','Uranus','Neptune'].includes(name)) {
    // Create procedural particle rings instead of texture-based
    const ringGroup = new THREE.Group();
    
    // Saturn gets the most prominent rings; others are very subtle
    const ringCount = name === 'Saturn' ? 8000 : (name === 'Jupiter' ? 1200 : 700);
    const innerRadius = radius * (name === 'Saturn' ? 1.2 : 1.35);
    const outerRadius = radius * (name === 'Saturn' ? 2.8 : 2.1);
    const opacity = name === 'Saturn' ? 0.8 : 0.07;
    const particleSize = name === 'Saturn' ? 0.022 : 0.006;
    
    // Determine a tasteful base tilt for each planet
    let tiltDeg = 0;
    if (name === 'Saturn') tiltDeg = 27; // iconic but not extreme
    else if (name === 'Jupiter') tiltDeg = 3;
    else if (name === 'Uranus') tiltDeg = 10; // keep subtle despite real 98°
    else if (name === 'Neptune') tiltDeg = 5;
    
    // Create multiple ring layers for Saturn, fewer for others
    const layers = name === 'Saturn' ? 4 : 2;
    
    for (let layer = 0; layer < layers; layer++) {
      const ringGeometry = new THREE.BufferGeometry();
      const positions = new Float32Array(ringCount * 3);
      
      for (let i = 0; i < ringCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const layerOffset = layer / layers;
        const distance = innerRadius + (outerRadius - innerRadius) * (Math.random() * 0.2 + layerOffset * 0.8);
        
        // Keep base ring in XZ plane with tiny thickness
        const height = (Math.random() - 0.5) * radius * 0.02;
        
        positions[i * 3] = Math.cos(angle) * distance;
        positions[i * 3 + 1] = height;
        positions[i * 3 + 2] = Math.sin(angle) * distance;
      }
      
      ringGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      
      // Subtle color tint per planet
      let ringColor = 0xcccccc;
      if (name === 'Saturn') ringColor = 0xffeedd;
      else if (name === 'Jupiter') ringColor = 0xd0c0b0;
      else if (name === 'Uranus') ringColor = 0xcfe8e8;
      else if (name === 'Neptune') ringColor = 0xcfd4f2;
      
      const ringMaterial = new THREE.PointsMaterial({
        color: ringColor,
        size: particleSize,
        transparent: true,
        opacity: Math.max(0, opacity * (1 - layer * 0.12)),
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      
      const ringParticles = new THREE.Points(ringGeometry, ringMaterial);
      
      // Apply tasteful tilt and tiny random variation for non-Saturn
      ringParticles.rotation.x = THREE.MathUtils.degToRad(tiltDeg);
      if (name !== 'Saturn') {
        ringParticles.rotation.x += (Math.random() - 0.5) * 0.05;
        ringParticles.rotation.z += (Math.random() - 0.5) * 0.04;
      }
      
      ringGroup.add(ringParticles);
    }
    
    planet.add(ringGroup);
    planet.userData.rings = ringGroup; // Store reference for potential animation
  }

  if (['Jupiter', 'Saturn', 'Uranus', 'Neptune'].includes(name)) {
    const glowMaterial = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false });
    const glowGeometry = new THREE.SphereGeometry(radius * 1.1, 32, 32);
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    planet.add(glow);
  }

  if (name === 'Earth') {
    // Add clouds layer for Earth
    const cloudsTexture = textureLoader.load('./assets/planet_texture/earth_clouds.jpg');
    const cloudsMaterial = new THREE.MeshPhongMaterial({ 
      map: cloudsTexture, 
      transparent: true, 
      opacity: 0.8,
      depthWrite: false
    });
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.02, 32, 32), cloudsMaterial);
    planet.add(clouds);
    planet.userData.clouds = clouds; // Store reference for rotation
    
    const atmoMaterial = new THREE.MeshBasicMaterial({ color: 0x3fa9f5, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false });
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.05, 32, 32), atmoMaterial);
    planet.add(atmo);
    planet.rotation.z = THREE.MathUtils.degToRad(23.5);
  }

  const label = document.createElement('div');
  label.className = 'planet-label';
  label.innerText = name;
  label.style.display = 'none';
  document.body.appendChild(label);

  const orbitPoints = new THREE.BufferGeometry();
  const points = new Float32Array(360 * 3);
  for (let i = 0; i < 360; i++) {
    const angle = THREE.MathUtils.degToRad(i);
    const x = distance * Math.cos(angle);
    const z = distance * Math.sin(angle);
    points[i * 3] = x;
    points[i * 3 + 1] = 0;
    points[i * 3 + 2] = z;
  }
  orbitPoints.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const orbitLine = new THREE.LineLoop(orbitPoints, new THREE.LineBasicMaterial({ color: 0x444444 }));
  orbitLine.visible = true;
  scene.add(orbitLine);

  const trailMax = 150;
  const trailGeometry = new THREE.BufferGeometry();
  const trailPositions = new Float32Array(trailMax * 3);
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trailLine = new THREE.Line(trailGeometry, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
  trailLine.visible = true;
  scene.add(trailLine);

  return {
    mesh: planetGroup,
    orbitGroup: orbitGroup,
    planet: planet,
    distance: distance,
    speed: speed,
    rotationSpeed: rotationSpeed,
    name: name,
    info: info,
    label: label,
    orbitLine: orbitLine,
    trail: { line: trailLine, positions: trailPositions, head: 0 },
    theta: Math.random() * Math.PI * 2,
    eccentricity: options.eccentricity || 0,
    baseRadius: radius
  };
}

export const planetData = [
  { name: 'Mercury', radius: 0.4, color: 0xA9A9A9, distance: 10, speed: 0.02, rotationSpeed: 0.004, info: 'Closest planet to the Sun. Extremely hot days and cold nights.', eccentricity: 0.206, facts: ['A day on Mercury lasts 59 Earth days','It has no atmosphere to retain heat','Mercury has a large iron core'], hasRing: false },
  { name: 'Venus', radius: 0.9, color: 0xFFA500, distance: 15, speed: 0.015, rotationSpeed: 0.002, info: 'Hottest planet with a thick, toxic atmosphere.', eccentricity: 0.007, facts: ['Venus rotates backwards compared to other planets','Its atmosphere is 96% carbon dioxide','It\'s the brightest planet in our sky'], hasRing: false },
  { name: 'Earth', radius: 1, color: 0x0000FF, distance: 20, speed: 0.01, rotationSpeed: 0.01, info: 'Our home planet. The only known planet with life.', eccentricity: 0.017, facts: ['Earth is the only planet not named after a god','71% of Earth\'s surface is covered in water','It has one natural satellite: the Moon'], hasRing: false },
  { name: 'Mars', radius: 0.5, color: 0xB22222, distance: 25, speed: 0.008, rotationSpeed: 0.009, info: 'The red planet. Has the largest volcano in the solar system.', eccentricity: 0.093, facts: ['Mars has the largest volcano in the solar system','It has two moons: Phobos and Deimos','Liquid water once flowed on Mars'], hasRing: false },
  { name: 'Jupiter', radius: 2, color: 0xD2B48C, distance: 35, speed: 0.005, rotationSpeed: 0.02, info: 'Largest planet in our solar system. Has a giant storm called the Great Red Spot.', eccentricity: 0.049, facts: ["Jupiter's Great Red Spot is a 400-year-old storm","It's a gas giant with no solid surface","Jupiter has at least 79 moons"], hasRing: true },
  { name: 'Saturn', radius: 1.7, color: 0xE6D8AD, distance: 45, speed: 0.003, rotationSpeed: 0.018, info: 'Known for its spectacular ring system made of ice and rock.', eccentricity: 0.057, facts: ['Saturn\'s rings are made of ice and rock particles','It\'s less dense than water','Saturn has 82 confirmed moons'], hasRing: true },
  { name: 'Uranus', radius: 1.2, color: 0x7FFFD4, distance: 55, speed: 0.002, rotationSpeed: 0.015, info: 'An ice giant that rotates on its side.', eccentricity: 0.046, facts: ['Uranus rotates on its side (98 degrees tilt)','It\'s the coldest planet in our solar system','It was the first planet discovered with a telescope'], hasRing: true },
  { name: 'Neptune', radius: 1.2, color: 0x4169E1, distance: 65, speed: 0.001, rotationSpeed: 0.016, info: 'The windiest planet with speeds up to 2,100 km/h.', eccentricity: 0.011, facts: ['Neptune has the strongest winds in the solar system','It\'s the only planet not visible to the naked eye','It takes 165 Earth years to orbit the Sun'], hasRing: true }
];

export function createAsteroidBelt(scene) {
  const asteroidGroup = new THREE.Group();
  const asteroidGeometry = new THREE.SphereGeometry(0.1, 8, 8);
  const asteroidMaterial = new THREE.MeshPhongMaterial({ color: 0x888888 });
  for (let i = 0; i < 500; i++) {
    const asteroid = new THREE.Mesh(asteroidGeometry, asteroidMaterial);
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 3;
    const height = (Math.random() - 0.5) * 2;
    asteroid.position.set(Math.cos(angle) * distance, height, Math.sin(angle) * distance);
    asteroid.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    asteroidGroup.add(asteroid);
  }
  scene.add(asteroidGroup);
  return asteroidGroup;
}