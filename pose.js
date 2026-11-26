// pose.js — on-device pose tracking (MediaPipe Pose Landmarker, WASM). Video never leaves the device.
// Exposes window.POSE: start(videoEl, onFrame) / stop() / angles() — and mirrors landmarks onto the 3D rig.
(function () {
  const LM = { nose: 0, lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16, lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28 };
  const S = { landmarker: null, running: false, video: null, cb: null, lastTs: 0, landmarks: null };
  function ang(a, b, c) { // angle at b, degrees
    const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
    const d = Math.hypot(...v1) * Math.hypot(...v2) || 1;
    return Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))) * 180 / Math.PI;
  }
  function angles(lm) {
    return {
      kneeL: ang(lm[LM.lHip], lm[LM.lKnee], lm[LM.lAnkle]),
      kneeR: ang(lm[LM.rHip], lm[LM.rKnee], lm[LM.rAnkle]),
      hipL: ang(lm[LM.lShoulder], lm[LM.lHip], lm[LM.lKnee]),
      hipR: ang(lm[LM.rShoulder], lm[LM.rHip], lm[LM.rKnee]),
      elbowL: ang(lm[LM.lShoulder], lm[LM.lElbow], lm[LM.lWrist]),
      elbowR: ang(lm[LM.rShoulder], lm[LM.rElbow], lm[LM.rWrist]),
      shoulderAbdL: ang(lm[LM.rShoulder], lm[LM.lShoulder], lm[LM.lElbow]),
    };
  }
  // image coords (x right, y down) -> rig bone local angles (deg, x-axis sagittal). Assumes side view, user facing +x.
  function rigAngles(lm) {
    const flex = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y; return Math.atan2(dx, -dy) * 180 / Math.PI; }; // + = forward flexion
    const hipL = (lm[LM.lHip].x + lm[LM.rHip].x) / 2, hipY = (lm[LM.lHip].y + lm[LM.rHip].y) / 2;
    const shX = (lm[LM.lShoulder].x + lm[LM.rShoulder].x) / 2, shY = (lm[LM.lShoulder].y + lm[LM.rShoulder].y) / 2;
    const thighFlex = flex({ x: hipL, y: hipY }, lm[LM.lKnee]);
    const shinFlex = flex(lm[LM.lKnee], lm[LM.lAnkle]);
    const spineLean = flex({ x: hipL, y: hipY }, { x: shX, y: shY });
    const armFlex = flex(lm[LM.lShoulder], lm[LM.lElbow]);
    return { thighFlex, shinFlex, spineLean, armFlex };
  }
  async function start(videoEl, onFrame) {
    if (S.running) return true;
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const fileset = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      S.landmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate: 'GPU' },
        runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5,
      });
    } catch (e) { console.warn('pose model unavailable', e); return false; }
    S.video = videoEl; S.cb = onFrame; S.running = true;
    const loop = () => {
      if (!S.running) return;
      if (S.video.readyState >= 2) {
        const ts = performance.now();
        if (ts - S.lastTs > 33) { S.lastTs = ts; S.landmarker.detectForVideo(S.video, ts, res => {
          S.landmarks = res.landmarks && res.landmarks[0] || null;
          if (S.cb) S.cb(S.landmarks, S.landmarks ? angles(S.landmarks) : null, S.landmarks ? rigAngles(S.landmarks) : null);
        }); }
      }
      requestAnimationFrame(loop);
    };
    loop();
    return true;
  }
  function stop() { S.running = false; }
  window.POSE = {
    start, stop, angles,
    get landmarks() { return S.landmarks; },
    get running() { return S.running; },
    LM,
  };
})();
