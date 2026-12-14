import * as THREE from './vendor/three.module.js';

// Text stays in local canvas textures; no remote fonts or assets are requested.
export async function createSpatialWorkspace({ container, onSelect, onBack, onPin, onPageChange, onRecenter } = {}) {
  if (!container) throw new Error('Chybí kontejner prostorového přehledu.');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0b1525);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
  renderer.domElement.setAttribute('aria-label', 'Prostorový přehled projektu. Panely lze vybírat myší nebo VR ovladačem.');
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 100);
  const rig = new THREE.Group(); scene.add(rig); rig.add(camera);
  camera.position.set(0, 1.6, 0.6);
  const boards = new THREE.Group(); scene.add(boards);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshBasicMaterial({ color: 0x142238 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; scene.add(floor);
  const grid = new THREE.GridHelper(24, 24, 0x263e58, 0x1a2c41); scene.add(grid);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const rotation = new THREE.Matrix4();
  let panels = [], targets = [], disposed = false, drag = null, hovered = null;
  const pages = new Map();
  const readers = new Map();
  let pendingCenter = false;
  const statusLabels = { done: 'Hotovo', complete: 'Hotovo', completed: 'Hotovo', pending: 'Čeká', planned: 'Plánováno', active: 'Probíhá', progress: 'Probíhá', missing: 'Chybí', in_progress: 'Probíhá', blocked: 'Blokováno', risk: 'Riziko', open: 'Otevřeno', todo: 'K řešení', confirmed: 'Potvrzeno', unconfirmed: 'Nepotvrzeno' };
  const statusText = value => statusLabels[value] || String(value || '').replaceAll('_', ' ');
  const WIDTH = 1600, HEIGHT = 1280;
  const controllers = [0, 1].map(index => {
    const controller = renderer.xr.getController(index);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0x65d4ff }));
    line.scale.z = 8; controller.add(line); rig.add(controller);
    const select = () => { controllerRay(controller); activate(intersection()); };
    controller.addEventListener('selectstart', select);
    return { controller, line, select, previous: [] };
  });

  function wrapped(ctx, value, maxWidth) {
    const words = String(value ?? '').replace(/\s+/g, ' ').trim().split(' ');
    const output = []; let line = '';
    for (let word of words) {
      // Split even unusually long identifiers so they cannot escape the panel.
      while (ctx.measureText(word).width > maxWidth && word.length > 1) {
        let length = word.length - 1;
        while (length > 1 && ctx.measureText(word.slice(0, length)).width > maxWidth) length--;
        if (line) { output.push(line); line = ''; }
        output.push(word.slice(0, length)); word = word.slice(length);
      }
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) { output.push(line); line = word; } else line = next;
    }
    if (line) output.push(line);
    return output;
  }
  function lines(ctx, value, x, y, maxWidth, lineHeight, maxLines = 2) {
    const output = wrapped(ctx, value, maxWidth);
    output.slice(0, maxLines).forEach((text, index) => {
      if (index === maxLines - 1 && output.length > maxLines) {
        while (text && ctx.measureText(`${text}…`).width > maxWidth) text = text.slice(0, -1);
        text += '…';
      }
      ctx.fillText(text, x, y + index * lineHeight);
    });
  }
  function clearBoards() {
    for (const mesh of [...boards.children]) {
      mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); boards.remove(mesh);
    }
    targets = [];
  }
  function renderBoards() {
    clearBoards();
    panels.slice(0, 3).forEach((panel, index) => {
      const canvas = document.createElement('canvas'); canvas.width = WIDTH; canvas.height = HEIGHT;
      const ctx = canvas.getContext('2d');
      const regions = [];
      const region = (x, y, w, h, action) => regions.push({ x, y, w, h, action });
      ctx.fillStyle = '#14253c'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.strokeStyle = '#426688'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, WIDTH - 6, HEIGHT - 6);
      ctx.fillStyle = '#f3f8ff'; ctx.font = 'bold 57px system-ui, sans-serif'; lines(ctx, panel.title, 64, 86, 1472, 65, 2);
      ctx.fillStyle = '#bed0e4'; ctx.font = '30px system-ui, sans-serif'; lines(ctx, panel.subtitle, 64, 207, 1472, 38, 2);
      const reader = readers.get(panel.id);
      const gantt = reader ? null : panel.gantt;
      if (gantt) {
        const first = Date.parse(gantt.start), last = Date.parse(gantt.end) + 86400000 - 1;
        if (Number.isFinite(first) && last > first) {
          ctx.fillStyle = '#afc8df'; ctx.font = '22px system-ui, sans-serif';
          const week = 7 * 86400000;
          const weeks = Math.ceil((last - first) / week);
          const step = Math.max(1, Math.ceil(weeks / 7));
          for (let n = 0; n <= weeks; n += step) {
            const date = new Date(Math.min(last, first + n * week));
            const x = 570 + (date.getTime() - first) / (last - first) * 935;
            ctx.fillText(`${date.getUTCDate()}.${date.getUTCMonth() + 1}.`, Math.min(x, 1460), 275);
          }
        }
      }
      const items = gantt ? (gantt.rows || []).map(row => ({ ...row, label: row.title, detail: `${row.start} – ${row.end}` })) : (panel.items || []).filter(item => !['__home', '__back', '__pin', '__recenter'].includes(item.id));
      ctx.font = '36px system-ui, sans-serif';
      const readerLines = reader ? wrapped(ctx, [reader.item.label, reader.item.detail, statusText(reader.item.status)].filter(Boolean).join('\n\n'), 1450) : [];
      const count = Math.max(1, Math.ceil(reader ? readerLines.length / 15 : items.length / 5));
      const page = Math.min(reader ? reader.page : pages.get(panel.id) || 0, count - 1);
      if (reader) {
        reader.page = page;
        ctx.fillStyle = '#f5f9ff';
        readerLines.slice(page * 15, page * 15 + 15).forEach((text, row) => ctx.fillText(text, 66, 325 + row * 48));
      } else pages.set(panel.id, page);
      (reader ? [] : items.slice(page * 5, page * 5 + 5)).forEach((item, row) => {
        const y = 288 + row * 157;
        ctx.fillStyle = '#213a56'; ctx.fillRect(42, y, 1516, 145);
        ctx.fillStyle = '#f5f9ff'; ctx.font = 'bold 35px system-ui, sans-serif'; lines(ctx, item.label, 66, y + 44, 1450, 41, 1);
        ctx.fillStyle = '#c9d9e8'; ctx.font = '28px system-ui, sans-serif'; lines(ctx, item.detail, 66, y + 83, 1450, 33, 1);
        if (gantt) {
          const first = Date.parse(gantt.start), last = Date.parse(gantt.end) + 86400000 - 1;
          if (Number.isFinite(first) && last > first) {
            const left = 570, width = 935;
            const at = value => left + Math.max(0, Math.min(1, (Date.parse(value) - first) / (last - first))) * width;
            ctx.fillStyle = '#102339'; ctx.fillRect(left, y + 102, width, 29);
            ctx.fillStyle = ({done:'#50c7aa',progress:'#d5b475',todo:'#809bb8',blocked:'#e58f85'})[item.status] || '#60c9e6';
            const start = at(item.start), end = at(item.end);
            if (Number.isFinite(start) && Number.isFinite(end)) ctx.fillRect(start, y + 104, Math.max(7, end - start), 25);
            [[gantt.today, '#ffffff'], [gantt.evidenceDate, '#a2a9ff'], [gantt.internalDeadline, '#ffcb75'], [gantt.officialDeadline, '#ff8798']].forEach(([date, color]) => {
              if (!date || Date.parse(date) < first || Date.parse(date) > last) return; const x = at(date); if (!Number.isFinite(x)) return;
              ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 95); ctx.lineTo(x, y + 137); ctx.stroke();
            });
          }
        }
        ctx.fillStyle = '#8ed9f3'; ctx.font = '25px system-ui, sans-serif'; lines(ctx, statusText(item.status), 66, y + 122, gantt ? 480 : 1450, 29, 1);
        region(42, y, 1516, 145, () => {
          if (item.target || String(item.id).startsWith('__')) onSelect?.(item, panel);
          else { readers.set(panel.id, { item, page: 0 }); renderBoards(); }
        });
      });
      const button = (text, x, w, callback) => {
        ctx.fillStyle = '#315575'; ctx.fillRect(x, 1094, w, 69);
        ctx.fillStyle = '#fff'; ctx.font = '30px system-ui, sans-serif'; ctx.fillText(text, x + 20, 1139);
        region(x, 1094, w, 69, callback);
      };
      button('Zpět', 42, 150, () => { if (readers.delete(panel.id)) renderBoards(); else onBack?.(panel); });
      button('Domů', 205, 155, () => { readers.clear(); onSelect?.({ id: '__home' }, panel); });
      button('Připnout', 373, 205, () => onPin?.(panel));
      if (page > 0) button('←', 745, 95, () => changePage(panel, page - 1));
      ctx.fillStyle = '#fff'; ctx.font = '29px system-ui, sans-serif'; ctx.fillText(`${page + 1} / ${count}`, 870, 1139);
      if (page < count - 1) button('→', 1020, 95, () => changePage(panel, page + 1));
      button('Vycentrovat', 1160, 398, recenter);
      ctx.fillStyle = '#a9bfd5'; ctx.font = '25px system-ui, sans-serif'; lines(ctx, panel.footer || (gantt ? `${gantt.start} → ${gantt.end} · bílá: dnes · fialová: důkaz · oranžová: interní · růžová: oficiální` : 'Vyber položku paprskem a stiskni spoušť.'), 64, 1214, 1472, 30, 1);
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.92), new THREE.MeshBasicMaterial({ map: texture }));
      const slot = panels.length === 1 ? 1 : index;
      mesh.position.set([-2.7, 0, 2.7][slot], 1.6, [-2, -2.8, -2][slot]);
      mesh.lookAt(0, 1.6, 0.6); mesh.userData.regions = regions;
      boards.add(mesh); targets.push(mesh);
    });
  }
  function changePage(panel, page) { const reader = readers.get(panel.id); if (reader) reader.page = page; else pages.set(panel.id, page); renderBoards(); if (!reader) onPageChange?.(panel, page); }
  function intersection() { return raycaster.intersectObjects(targets, false)[0]; }
  function activate(hit) {
    if (!hit?.uv) return;
    const x = hit.uv.x * WIDTH, y = (1 - hit.uv.y) * HEIGHT;
    hit.object.userData.regions.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)?.action();
  }
  function mouseRay(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }
  function controllerRay(controller) {
    controller.updateWorldMatrix(true, false); rotation.identity().extractRotation(controller.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(rotation);
  }
  function down(event) { if (event.button !== 0) return; drag = { x: event.clientX, y: event.clientY, yaw: camera.rotation.y, moved: false }; renderer.domElement.setPointerCapture(event.pointerId); }
  function move(event) {
    if (drag && !renderer.xr.isPresenting) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 6) drag.moved = true;
      if (drag.moved) { camera.rotation.order = 'YXZ'; camera.rotation.y = drag.yaw - (event.clientX - drag.x) * 0.003; }
    }
    mouseRay(event); hovered = intersection(); renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
  }
  function up(event) { if (drag && !drag.moved) { mouseRay(event); activate(intersection()); } drag = null; }
  function cancel() { drag = null; }
  const handlers = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel, lostpointercapture: cancel };
  Object.entries(handlers).forEach(([name, fn]) => renderer.domElement.addEventListener(name, fn));
  function recenter() {
    if (renderer.xr.isPresenting) {
      renderer.xr.updateCamera(camera);
      const head = renderer.xr.getCamera();
      const position = new THREE.Vector3(); head.getWorldPosition(position);
      const direction = new THREE.Vector3(); head.getWorldDirection(direction);
      boards.position.set(position.x, position.y - 1.6, position.z);
      boards.rotation.y = Math.atan2(-direction.x, -direction.z);
    } else { camera.position.set(0, 1.6, 0.6); camera.rotation.set(0, 0, 0); boards.position.set(0, 0, 0); boards.rotation.set(0, 0, 0); }
    onRecenter?.();
  }
  function resize() { const width = Math.max(container.clientWidth, 1), height = Math.max(container.clientHeight, 1); camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false); }
  const observer = new ResizeObserver(resize); observer.observe(container); resize();
  renderer.setAnimationLoop((time, frame) => {
    if (disposed) return;
    if (pendingCenter && frame?.getViewerPose(renderer.xr.getReferenceSpace())) {
      recenter(); pendingCenter = false;
    }
    for (const entry of controllers) {
      if (renderer.xr.isPresenting) {
        controllerRay(entry.controller); const hit = intersection(); entry.line.scale.z = hit?.distance || 8;
        entry.line.material.color.set(hit ? 0x97ffbb : 0x65d4ff);
        const source = renderer.xr.getSession()?.inputSources;
        const gamepad = source && Array.from(source).find(s => s.targetRayMode === 'tracked-pointer' && renderer.xr.getController(Array.from(source).indexOf(s)) === entry.controller)?.gamepad;
        if (gamepad) {
          [1, 3].forEach(index => { const pressed = !!gamepad.buttons[index]?.pressed; if (pressed && !entry.previous[index]) { if (index === 1) { if (readers.size) { readers.clear(); renderBoards(); } else onBack?.(); } else recenter(); } entry.previous[index] = pressed; });
        }
      }
    }
    renderer.render(scene, camera);
  });
  return {
    renderer,
    setPanels(value) { if (disposed) return; readers.clear(); panels = Array.isArray(value) ? value.slice(0, 3) : []; renderBoards(); },
    async enterVR() {
      if (renderer.xr.isPresenting) return;
      if (!navigator.xr || !await navigator.xr.isSessionSupported('immersive-vr')) throw new Error('Tento prohlížeč nebo zařízení nepodporuje WebXR VR.');
      const session = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] });
      try { await renderer.xr.setSession(session); pendingCenter = true; } catch (error) { await session.end(); throw error; }
    },
    recenter,
    dispose() {
      if (disposed) return; disposed = true; renderer.setAnimationLoop(null); observer.disconnect();
      renderer.xr.getSession()?.end().catch(() => {});
      Object.entries(handlers).forEach(([name, fn]) => renderer.domElement.removeEventListener(name, fn));
      controllers.forEach(({ controller, line, select }) => { controller.removeEventListener('selectstart', select); line.geometry.dispose(); line.material.dispose(); });
      clearBoards(); floor.geometry.dispose(); floor.material.dispose(); grid.geometry.dispose();
      (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach(material => material.dispose());
      renderer.dispose(); renderer.domElement.remove();
    }
  };
}
