// Main orchestrator
// Requires THREE to be globally available
import { createSceneAndRenderer, createStars, createSun, createPlanet, planetData, createAsteroidBelt } from './solar-system.js';
import { bindInfoPanel, setupLoadingScreen, bindMusicControl } from './ui-controls.js';

(function init() {
  setupLoadingScreen();
  bindInfoPanel();
  bindMusicControl();

  const loadingManager = new THREE.LoadingManager();
  const textureLoader = new THREE.TextureLoader(loadingManager);
  const ASSET_BASE = './assets/planet_texture';

  const { scene, camera, renderer } = createSceneAndRenderer();
  document.getElementById('scene-container').appendChild(renderer.domElement);

  camera.position.set(0, 30, 50);
  camera.lookAt(0, 0, 0);

  const starField = createStars(scene);
  const sun = createSun(textureLoader, scene);

  const textures = {
    Mercury: textureLoader.load(`${ASSET_BASE}/mercury.jpg`),
    Venus: textureLoader.load(`${ASSET_BASE}/venus_surface.jpg`),
    Earth: textureLoader.load(`${ASSET_BASE}/earth_surface.jpg`),
    Mars: textureLoader.load(`${ASSET_BASE}/mars.jpg`),
    Jupiter: textureLoader.load(`${ASSET_BASE}/jupiter.jpg`),
    Saturn: textureLoader.load(`${ASSET_BASE}/saturn.jpg`),
    Uranus: textureLoader.load(`${ASSET_BASE}/uranus.jpg`),
    Neptune: textureLoader.load(`${ASSET_BASE}/neptune.jpg`)
  };

  const planets = [];
  const nameToPlanet = {};
  planetData.forEach(data => {
    const planet = createPlanet(textureLoader, scene, data.radius, data.color, data.distance, data.speed, data.rotationSpeed, data.name, data.info, !!data.hasRing, textures[data.name] || null, { eccentricity: data.eccentricity, ringInnerScale: 1.4, ringOuterScale: 2.2 });
    scene.add(planet.mesh);
    planets.push(planet);
    nameToPlanet[data.name] = planet;
  });

  // Moon
  const earth = nameToPlanet['Earth'];
  if (earth) {
    const moonTexture = textureLoader.load(`${ASSET_BASE}/moon.jpg`);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 24), new THREE.MeshPhongMaterial({ map: moonTexture }));
    const moonGroup = new THREE.Group();
    moon.position.x = 3.5; moonGroup.add(moon); // Increased orbit radius to avoid clashing
    earth.planet.add(moonGroup);
    earth.moon = { mesh: moon, group: moonGroup, theta: 0, speed: 0.03 };
  }

  const asteroidBelt = createAsteroidBelt(scene);

  // Lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.33);
  scene.add(ambientLight);
  const directionalLight = new THREE.PointLight(0xffffff, 2, 0, 2);
  directionalLight.position.set(0, 0, 0);
  scene.add(directionalLight);

  // Solar flares
  const flareCount = 200;
  const flarePositions = new Float32Array(flareCount * 3);
  const flareVelocities = new Float32Array(flareCount * 3);
  for (let i = 0; i < flareCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 5.5 + Math.random() * 0.5;
    flarePositions[i * 3] = Math.cos(a) * r;
    flarePositions[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
    flarePositions[i * 3 + 2] = Math.sin(a) * r;
    flareVelocities[i * 3] = (Math.random() - 0.5) * 0.02;
    flareVelocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
    flareVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
  }
  const solarFlares = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffaa00, size: 0.08, blending: THREE.AdditiveBlending }));
  solarFlares.geometry.setAttribute('position', new THREE.BufferAttribute(flarePositions, 3));
  scene.add(solarFlares);

  // Interactions
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let selectedPlanet = null;
  let hoveredPlanet = null;

  function showPlanetInfo(planet) {
    selectedPlanet = planet;
    const pd = planetData.find(p => p.name === planet.name);
    document.getElementById('planetName').textContent = planet.name;
    document.getElementById('planetInfo').textContent = planet.info;
    document.getElementById('planetDistance').textContent = `Distance from Sun: ${planet.distance} AU`;
    document.getElementById('planetPeriod').textContent = `Orbital Period: ${(1/planet.speed).toFixed(2)} Earth years`;
    if (pd && pd.facts && pd.facts.length) {
      const randomFact = pd.facts[Math.floor(Math.random() * pd.facts.length)];
      document.getElementById('planetFact').textContent = `Did you know: ${randomFact}`;
    }
    document.getElementById('infoPanel').classList.add('visible');
  }

  window.addEventListener('click', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(planets.map(p => p.planet));
    if (intersects.length > 0) {
      const planet = planets.find(p => p.planet === intersects[0].object);
      showPlanetInfo(planet);
    }
  });

  window.addEventListener('mousemove', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(planets.map(p => p.planet));
    hoveredPlanet = intersects.length > 0 ? planets.find(p => p.planet === intersects[0].object) : null;
  });

  // Camera controls
  let isDragging = false;
  let previousMousePosition = { x: 0, y: 0 };
  let theta = Math.PI / 2;
  let phi = Math.PI / 4;
  let radius = 50;
  const minRadius = 10, maxRadius = 200;

  renderer.domElement.addEventListener('mousedown', () => { isDragging = true; });
  window.addEventListener('mousemove', (e) => {
    if (isDragging) {
      const deltaMove = { x: e.clientX - previousMousePosition.x, y: e.clientY - previousMousePosition.y };
      const rotationSpeed = 0.005;
      theta -= deltaMove.x * rotationSpeed;
      phi -= deltaMove.y * rotationSpeed;
      phi = Math.max(0.1, Math.min(Math.PI - 0.1, phi));
      updateCameraPosition();
    }
    previousMousePosition = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('mouseup', () => { isDragging = false; });
  window.addEventListener('wheel', (e) => { radius = Math.max(minRadius, Math.min(maxRadius, radius + e.deltaY * 0.05)); updateCameraPosition(); });

  let cameraMode = 'free';
  let landingTarget = null;
  let landingDistance = 2.5;
  function updateCameraPosition() {
    if (cameraMode === 'land' && landingTarget) {
      const worldPos = new THREE.Vector3(); landingTarget.planet.getWorldPosition(worldPos);
      const normal = worldPos.clone().sub(new THREE.Vector3(0,0,0)).normalize();
      const dist = (landingTarget.baseRadius * landingDistance);
      const targetPos = worldPos.clone().add(normal.multiplyScalar(dist));
      camera.position.lerp(targetPos, 0.1);
      camera.lookAt(worldPos);
    } else {
      camera.position.x = radius * Math.sin(phi) * Math.sin(theta);
      camera.position.y = radius * Math.cos(phi);
      camera.position.z = radius * Math.sin(phi) * Math.cos(theta);
      camera.lookAt(0, 0, 0);
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const speedControl = document.getElementById('speedControl');
  let simulationSpeed = 1;
  speedControl.addEventListener('input', (e) => { simulationSpeed = parseFloat(e.target.value); });

  const scaleModeEl = document.getElementById('scaleMode');
  let distanceScale = 1;
  function applyScaleMode() {
    const mode = scaleModeEl.value;
    if (mode === 'compressed') distanceScale = 1; else if (mode === 'semi') distanceScale = 1.5; else distanceScale = 2.25;
    planets.forEach(p => {
      p.distanceScaled = p.distance * distanceScale;
      const pos = p.orbitLine.geometry.attributes.position.array;
      for (let i = 0; i < 360; i++) {
        const a = THREE.MathUtils.degToRad(i);
        pos[i*3] = p.distanceScaled * Math.cos(a);
        pos[i*3+1] = 0;
        pos[i*3+2] = p.distanceScaled * Math.sin(a);
      }
      p.orbitLine.geometry.attributes.position.needsUpdate = true;
    });
  }
  scaleModeEl.addEventListener('change', applyScaleMode);
  const toggleOrbits = document.getElementById('toggleOrbits');
  const toggleTrails = document.getElementById('toggleTrails');
  toggleOrbits.addEventListener('change', ()=> planets.forEach(p => p.orbitLine.visible = toggleOrbits.checked));
  toggleTrails.addEventListener('change', ()=> planets.forEach(p => p.trail.line.visible = toggleTrails.checked));

  document.getElementById('viewFree').onclick = ()=>{};
  document.getElementById('viewTop').onclick = ()=>{ theta = 0; phi = 0.0001; updateCameraPosition(); };
  document.getElementById('viewSide').onclick = ()=>{ theta = Math.PI/2; phi = Math.PI/2.5; updateCameraPosition(); };

  // Time travel
  const earthData = planetData.find(p=>p.name==='Earth');
  const earthSpeed = earthData ? earthData.speed : 0.01;
  function jumpYears(y){ planets.forEach(p => { p.theta += (p.speed/earthSpeed) * Math.PI*2 * y; }); }
  document.querySelectorAll('.jumpYears').forEach(btn=> btn.addEventListener('click', ()=> jumpYears(parseFloat(btn.dataset.years))));
  document.getElementById('jumpNow').addEventListener('click', ()=>{ planets.forEach(p=> p.theta = 0); });

  const nightToggle = document.getElementById('toggleNight');
  nightToggle.addEventListener('change', ()=>{
    const makeNight = nightToggle.checked;
    if (starField) {
      const mat = starField.material;
      mat.size = makeNight ? 1.1 : 0.7;
      mat.opacity = makeNight ? 1.0 : 0.8;
      mat.needsUpdate = true;
    }
    ambientLight.intensity = makeNight ? 0.25 : 0.33;
  });

  document.getElementById('toggleAR').onclick = ()=> alert('AR mode requires a compatible device and HTTPS hosting. This is a placeholder.');

  const compareModal = document.getElementById('compareModal');
  const compareContent = document.getElementById('compareContent');
  document.getElementById('openCompare').onclick = ()=>{
    compareContent.innerHTML = '';
    const maxRadius = Math.max(...planets.map(p=>p.baseRadius));
    planets.forEach(p=>{
      const scale = (p.baseRadius / maxRadius) * 120 + 20;
      const el = document.createElement('div');
      el.style.display = 'flex';
      el.style.flexDirection = 'column';
      el.style.alignItems = 'center';
      el.innerHTML = `<div style="width:${scale}px;height:${scale}px;border-radius:50%;background:linear-gradient(145deg, rgba(255,255,255,0.1), rgba(0,0,0,0.6)); border:1px solid #555; display:flex; align-items:center; justify-content:center; font-size:12px;">${p.name}</div>`;
      compareContent.appendChild(el);
    });
    compareModal.style.display = 'flex';
  };
  document.getElementById('closeCompare').onclick = ()=> compareModal.style.display = 'none';

  const constellationLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x88aaff, transparent: true, opacity: 0.5 }));
  (function buildConstellations(){
    const pts = [];
    function addStarChain(cx, cy, cz, r){
      for (let i=0;i<6;i++){
        const a1 = Math.random()*Math.PI*2;
        const a2 = Math.random()*Math.PI*2;
        pts.push(cx + Math.cos(a1)*r, cy + (Math.random()-0.5)*r*0.2, cz + Math.sin(a1)*r);
        pts.push(cx + Math.cos(a2)*r, cy + (Math.random()-0.5)*r*0.2, cz + Math.sin(a2)*r);
      }
    }
    addStarChain(200,50,-300,80);
    addStarChain(-250,-20,200,90);
    addStarChain(100,80,250,70);
    const arr = new Float32Array(pts);
    constellationLines.geometry.setAttribute('position', new THREE.BufferAttribute(arr,3));
    constellationLines.visible = false;
    scene.add(constellationLines);
  })();
  document.getElementById('toggleConstellations').addEventListener('change', (e)=> constellationLines.visible = e.target.checked);

  // Mission trajectories visibility toggle removed
  // function createTrajectory(from, to, height){ /* removed */ }
  // function getPlanetWorldPos(p){ /* deprecated */ }
  // let trajectories = [];
  // let trajectoryLabels = [];
  // function labelAt(point, text){ /* removed */ }

  const comets = [];
  function createComet(aDistance, eccentricity, speed){
    const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const tailCount = 120; const tailPos = new Float32Array(tailCount*3);
    
    // Initialize tail positions to prevent NaN
    for (let i = 0; i < tailCount; i++) {
      tailPos[i*3] = 0;     // x
      tailPos[i*3+1] = 0;   // y  
      tailPos[i*3+2] = 0;   // z
    }
    
    const tailGeom = new THREE.BufferGeometry(); tailGeom.setAttribute('position', new THREE.BufferAttribute(tailPos,3));
    const tailMat = new THREE.PointsMaterial({ color: 0x88ccff, size: 0.12, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
    const tail = new THREE.Points(tailGeom, tailMat);
    scene.add(nucleus); scene.add(tail);
    return { nucleus, tail, tailPos, theta: Math.random()*Math.PI*2, aDistance, eccentricity, speed };
  }
  comets.push(createComet(70, 0.8, 0.002));
  comets.push(createComet(50, 0.7, 0.003));

  // Buttons: land/leave
  const landBtn = document.getElementById('landHere');
  const leaveBtn = document.getElementById('leaveSurface');
  landBtn.onclick = ()=>{ if (!selectedPlanet) return; landingTarget = selectedPlanet; cameraMode = 'land'; leaveBtn.style.display = 'inline-block'; };
  leaveBtn.onclick = ()=>{ cameraMode = 'free'; landingTarget = null; leaveBtn.style.display = 'none'; };

  function animate(){
    requestAnimationFrame(animate);
    sun.rotation.y += 0.002 * simulationSpeed;

    planets.forEach(planet => {
      const a = (planet.distanceScaled || planet.distance);
      const e = planet.eccentricity || 0;
      const b = a * Math.sqrt(1 - e*e);
      const rtheta = planet.theta || 0;
      const x = a * Math.cos(rtheta);
      const z = b * Math.sin(rtheta);
      const r = Math.sqrt(x*x + z*z);
      const keplerFactor = 1 / Math.max(0.001, (r*r));
      planet.theta = (rtheta + planet.speed * simulationSpeed * keplerFactor);
      planet.planet.position.set(x, 0, z);

      planet.planet.rotation.y += planet.rotationSpeed * simulationSpeed;
      if (planet.planet.userData && planet.planet.userData.clouds) {
        planet.planet.userData.clouds.rotation.y += planet.rotationSpeed * 1.5 * simulationSpeed;
      }

      if (hoveredPlanet === planet || selectedPlanet === planet) {
        const s = 1 + 0.05 * Math.sin(Date.now() * 0.005);
        planet.planet.scale.set(s, s, s);
        planet.planet.material.emissive = new THREE.Color(0x222222);
      } else {
        planet.planet.scale.set(1,1,1);
        planet.planet.material.emissive = new THREE.Color(0x000000);
      }

      const vector = new THREE.Vector3();
      planet.planet.getWorldPosition(vector);
      // Use world coordinates for label projection and trail separately
      const screenV = vector.clone().project(camera);
      const x2 = (screenV.x * 0.5 + 0.5) * window.innerWidth;
      const y2 = (-screenV.y * 0.5 + 0.5) * window.innerHeight;
      planet.label.style.left = `${x2}px`;
      planet.label.style.top = `${y2}px`;
      planet.label.style.display = (selectedPlanet === planet) ? 'block' : 'none';

      const tp = planet.trail.positions; tp.copyWithin(3, 0);
      tp[0] = vector.x; tp[1] = vector.y; tp[2] = vector.z;
      planet.trail.line.geometry.attributes.position.needsUpdate = true;

      if (planet.moon) { planet.moon.theta += planet.moon.speed * simulationSpeed; planet.moon.group.position.set( Math.cos(planet.moon.theta)*3.5, 0, Math.sin(planet.moon.theta)*3.5 ); } // Updated moon orbit radius
    });

    asteroidBelt.rotation.y += 0.001 * simulationSpeed;

    // Lens flare removed per user request

    // Missions removed per user request

    comets.forEach(c => {
      const a = c.aDistance; const e = c.eccentricity; const b = a * Math.sqrt(1 - e*e);
      const x = a * Math.cos(c.theta); const z = b * Math.sin(c.theta);
      c.nucleus.position.set(x, 0, z);
      const sunDir = new THREE.Vector3(x,0,z).normalize();
      for (let i=0;i<c.tailPos.length/3;i++){
        const t = i/ (c.tailPos.length/3);
        c.tailPos[i*3] = x + sunDir.x * (-t*3);
        c.tailPos[i*3+1] = (Math.random()-0.5)*0.1;
        c.tailPos[i*3+2] = z + sunDir.z * (-t*3);
      }
      c.tail.geometry.attributes.position.needsUpdate = true;
      const r = Math.sqrt(x*x + z*z); const k = 1 / Math.max(0.001, r*r); c.theta += c.speed * simulationSpeed * k * 2.5;
    });

    // Solar flare motion
    const fp = solarFlares.geometry.attributes.position.array;
    for (let i=0;i<flareCount;i++){
      fp[i*3] += flareVelocities[i*3]; fp[i*3+1] += flareVelocities[i*3+1]; fp[i*3+2] += flareVelocities[i*3+2];
      const vx = fp[i*3]; const vy = fp[i*3+1]; const vz = fp[i*3+2];
      const dist = Math.sqrt(vx*vx+vy*vy+vz*vz);
      if (dist > 8) {
        const a2 = Math.random()*Math.PI*2; const r2 = 5.5 + Math.random()*0.5;
        fp[i*3] = Math.cos(a2)*r2; fp[i*3+1] = (Math.random()-0.5)*0.5; fp[i*3+2] = Math.sin(a2)*r2;
      }
    }
    solarFlares.geometry.attributes.position.needsUpdate = true;

    if (selectedPlanet) {
      const earthP = nameToPlanet['Earth'];
      if (earthP) {
        const v1 = new THREE.Vector3(); const v2 = new THREE.Vector3();
        selectedPlanet.planet.getWorldPosition(v1); earthP.planet.getWorldPosition(v2);
        const d = v1.distanceTo(v2);
        document.getElementById('planetToEarth').textContent = `Distance to Earth: ${d.toFixed(2)} AU*`;
      }
      const isEarth = selectedPlanet.name === 'Earth';
      document.getElementById('seasonInfo').style.display = isEarth ? 'block' : 'none';
      document.getElementById('moonPhaseInfo').style.display = isEarth ? 'block' : 'none';
      if (isEarth && earth && earth.moon) {
        const t = earth.theta % (Math.PI*2);
        let season = 'Spring';
        if (t>=0 && t<Math.PI/2) season = 'Spring'; else if (t<Math.PI) season = 'Summer'; else if (t<3*Math.PI/2) season = 'Autumn'; else season = 'Winter';
        document.getElementById('seasonInfo').textContent = `Season (N. Hemisphere): ${season}`;
        const sunVec = new THREE.Vector3(0,0,0); const earthVec = new THREE.Vector3(); earth.planet.getWorldPosition(earthVec); const moonVec = new THREE.Vector3(); earth.moon.mesh.getWorldPosition(moonVec);
        const vSE = earthVec.clone().sub(sunVec).normalize(); const vEM = moonVec.clone().sub(earthVec).normalize();
        const cosang = vSE.dot(vEM); let phase = 'First Quarter';
        if (cosang > 0.95) phase = 'New'; else if (cosang > 0.3) phase = 'Waxing Crescent'; else if (cosang > -0.3) phase = 'First Quarter'; else if (cosang > -0.95) phase = 'Waxing Gibbous'; else phase = 'Full';
        if (vEM.cross(vSE).y < 0) { if (phase==='Waxing Crescent') phase='Waning Crescent'; if (phase==='First Quarter') phase='Last Quarter'; if (phase==='Waxing Gibbous') phase='Waning Gibbous'; }
        document.getElementById('moonPhaseInfo').textContent = `Moon phase: ${phase}`;
      }
    }

    renderer.render(scene, camera);
  }

  const earthData2 = planetData.find(p=>p.name==='Earth');
  document.querySelectorAll('.jumpYears'); // ensure DOM exists

  applyScaleMode();
  animate();

  // Expose a few for debugging
  window.__solaris = { scene, camera, renderer, planets, nameToPlanet };
})();