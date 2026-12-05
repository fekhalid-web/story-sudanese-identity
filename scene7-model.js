(function () {
  const section = document.querySelector('#scene-7');
  const canvas = document.querySelector('#scene-7-model canvas');
  const status = document.querySelector('#scene-7-model-status');
  const picker = document.querySelector('#scene-7-model-picker');
  const fileInput = document.querySelector('#scene-7-model-files');
  if (!section || !canvas || !status || !picker || !fileInput) return;

  const modelPath = '3d_video/sudanbride-optimized.glb';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;
  let camera;
  let model;
  let modelPivot;
  let modelCenter;
  let modelLargestSide = 1;
  let isNearScene = false;
  let isLoading = false;
  let motionFrame = 0;
  let temporaryUrl = '';

  function showError(message, allowFileSelection) {
    console.error(message);
    status.textContent = message;
    picker.hidden = !allowFileSelection;
  }

  function initializeRenderer() {
    if (renderer) return true;
    const THREE = window.THREE;
    if (!THREE || !THREE.GLTFLoader) {
      showError('The 3D viewer could not load. Check your internet connection.', false);
      return false;
    }

    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);

      const world = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 0, 5);
      world.add(new THREE.AmbientLight(0xffffff, 1.25));

      const keyLight = new THREE.DirectionalLight(0xffedc5, 2);
      keyLight.position.set(4, 5, 6);
      world.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0x8db7aa, 1.1);
      fillLight.position.set(-5, 1, -3);
      world.add(fillLight);

      renderer.userData = { world: world };
      resizeRenderer();
      return true;
    } catch (error) {
      console.error(error);
      showError('Your browser could not start the 3D viewer.', false);
      return false;
    }
  }

  function resizeRenderer() {
    if (!renderer || !camera) return;
    const bounds = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(1, bounds.width);
    const height = Math.max(1, bounds.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    positionModel();
    render();
  }

  function positionModel() {
    if (!model || !modelCenter || !camera) return;
    const narrow = window.matchMedia('(max-width: 760px)').matches || camera.aspect < 0.85;
    const scale = (narrow ? 1.15 : 2.1) / modelLargestSide;
    model.scale.setScalar(scale);
    model.position.set(-modelCenter.x * scale, -modelCenter.y * scale, -modelCenter.z * scale);
    modelPivot.position.set(narrow ? 0 : -1.15, 0.35, 0);
  }

  function normalizeModel(object) {
    const THREE = window.THREE;
    const bounds = new THREE.Box3().setFromObject(object);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const largestSide = Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(largestSide) || largestSide === 0) {
      showError('The selected GLB file does not contain a usable 3D model.', true);
      return false;
    }

    modelCenter = center.clone();
    modelLargestSide = largestSide;
    model = object;
    modelPivot = new THREE.Group();
    modelPivot.add(model);
    positionModel();
    renderer.userData.world.add(modelPivot);
    render();
    canvas.parentElement.classList.add('is-loaded');
    status.textContent = '';
    picker.hidden = true;
    syncModelMotion();
    return true;
  }

  function loadModel(url) {
    if (isLoading || model || !initializeRenderer()) return;
    isLoading = true;
    status.textContent = 'Loading the Sudanese bride model. This file may take a little while.';

    const loader = new window.THREE.GLTFLoader();
    loader.load(
      url || modelPath,
      function (gltf) {
        isLoading = false;
        normalizeModel(gltf.scene);
        if (temporaryUrl) {
          URL.revokeObjectURL(temporaryUrl);
          temporaryUrl = '';
        }
      },
      function (event) {
        if (event.lengthComputable) {
          const percent = Math.round(event.loaded / event.total * 100);
          status.textContent = 'Loading the Sudanese bride model: ' + percent + '%';
        }
      },
      function (error) {
        isLoading = false;
        console.error(error);
        const message = temporaryUrl
          ? 'Could not load that file. Choose sudanbride-optimized.glb.'
          : window.location.protocol === 'file:'
            ? 'Your browser blocked the local GLB. Choose the model file below, or open the story through a local web server.'
            : 'Could not load the GLB. Choose the model file below.';
        showError(message, true);
        if (temporaryUrl) {
          URL.revokeObjectURL(temporaryUrl);
          temporaryUrl = '';
        }
      }
    );
  }

  function render() {
    if (!renderer || !model) return;
    renderer.render(renderer.userData.world, camera);
  }

  function shouldAnimateModel() {
    return modelPivot && isNearScene &&
      !document.documentElement.classList.contains('paused') &&
      !reducedMotion.matches;
  }

  function animateModel(time) {
    motionFrame = 0;
    if (!shouldAnimateModel()) return;

    const seconds = time / 1000;
    modelPivot.rotation.y = Math.sin(seconds * 0.45) * 0.22;
    modelPivot.position.y = 0.35 + Math.sin(seconds * 0.8) * 0.045;
    render();
    motionFrame = window.requestAnimationFrame(animateModel);
  }

  function syncModelMotion() {
    if (shouldAnimateModel()) {
      if (!motionFrame) motionFrame = window.requestAnimationFrame(animateModel);
    } else if (motionFrame) {
      window.cancelAnimationFrame(motionFrame);
      motionFrame = 0;
    }
  }

  const sceneObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      isNearScene = entry.isIntersecting;
      if (isNearScene && !model && !isLoading) {
        if (window.location.protocol === 'file:') {
          status.textContent = 'Your browser blocks automatic loading of local 3D files. Choose 3d_video/sudanbride-optimized.glb below, or open this story through a local web server.';
          picker.hidden = false;
        } else {
          loadModel();
        }
      }
      syncModelMotion();
    });
  }, { threshold: 0.35 });

  sceneObserver.observe(section);
  new ResizeObserver(resizeRenderer).observe(section);
  new MutationObserver(syncModelMotion).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class']
  });
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', syncModelMotion);
  else reducedMotion.addListener(syncModelMotion);

  fileInput.addEventListener('change', function () {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.glb')) {
      showError('Choose a GLB file to display the Sudanese bride model.', true);
      return;
    }
    if (temporaryUrl) URL.revokeObjectURL(temporaryUrl);
    temporaryUrl = URL.createObjectURL(file);
    isLoading = false;
    loadModel(temporaryUrl);
  });
})();
