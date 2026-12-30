// What the driver sees in the three mirrors. The driver's eye does not move, so each view is drawn once, from the
// eye's image behind the glass, and laid on the mirror; looking around afterwards costs nothing.
import * as THREE from 'three';

export function mirrors(renderer, scene, solids, eye) {
  const all = [], silver = new Set(Object.values(solids.plain).map(p => p.set.mirror));
  solids.root.traverse(o => { if (o.isMesh && silver.has(o.material)) all.push(o); });
  const made = all.map(mesh => {
    // where the glass is and which way it faces: its triangles, the large ones counting most, without the rounded rim
    mesh.updateWorldMatrix(true, false);const {position} = mesh.geometry.attributes, index = mesh.geometry.index, pts = [], n = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3(), T = [0, 1, 2].map(() => new THREE.Vector3());let sum = 0;
    for (let i = 0; i < index.count; i += 3) { T.forEach((q, k) => q.fromBufferAttribute(position, index.getX(i + k)).applyMatrix4(mesh.matrixWorld));v.copy(T[1]).sub(T[0]).cross(T[2].clone().sub(T[0]));const area = v.length();if (v.x < .8 * area || !area) continue;n.add(v);sum += area;for (const q of T) { c.addScaledVector(q, area / 3);pts.push(q.clone()); } }
    n.normalize();c.multiplyScalar(1 / sum);
    const camera = new THREE.PerspectiveCamera(30, 1, .05, 1200), away = c.clone().sub(eye);camera.position.copy(eye).addScaledVector(n, 2 * away.dot(n));camera.up.set(0, 1, 0).reflect(n);camera.lookAt(c);camera.updateMatrixWorld();
    let x = 0, y = 0;for (const p of pts) { v.copy(p).applyMatrix4(camera.matrixWorldInverse);x = Math.max(x, Math.abs(v.x / v.z));y = Math.max(y, Math.abs(v.y / v.z)); }
    camera.fov = 2 * Math.atan(y * 1.03) * 180 / Math.PI;camera.aspect = x / y;camera.updateProjectionMatrix();
    const place = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    // the near side of the picture is the mirror itself, so its own shell never blocks the view
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, c).applyMatrix4(camera.matrixWorldInverse), e = camera.projectionMatrix.elements, cut = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    cut.multiplyScalar(2 / cut.dot(new THREE.Vector4((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])));e[2] = cut.x;e[6] = cut.y;e[10] = cut.z + 1;e[14] = cut.w;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const picture = new THREE.FramebufferTexture(1, 1);picture.minFilter = picture.magFilter = THREE.LinearFilter;
    const glass = new THREE.ShaderMaterial({uniforms: {view: {value: picture}, place: {value: place}}, vertexShader: 'uniform mat4 place;varying vec4 at;void main() { vec4 w = modelMatrix * vec4(position, 1.);at = place * w;gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform sampler2D view;varying vec4 at;void main() { gl_FragColor = vec4(texture2DProj(view, at).rgb * vec3(.92, .94, .95), 1.); }'});
    return {mesh, camera, picture, glass, shape: y / x, plain: mesh.material};
  });
  return {
    /** Draws the three views again, after the light or the place has changed. They are drawn on the page's own canvas and
     *  copied off before anyone sees them: a separate target would make every material compile a second time. */
    draw(exposure) {
      const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(), was = renderer.toneMappingExposure;renderer.toneMappingExposure = exposure;for (const m of made) m.mesh.visible = false;
      for (const m of made) {
        const w = Math.floor(Math.min(size.x, size.y / m.shape, 1024 / ratio)), h = Math.floor(w * m.shape), W = Math.floor(w * ratio), H = Math.floor(h * ratio);
        if (m.picture.image.width !== W || m.picture.image.height !== H) { m.picture.dispose();Object.assign(m.picture.image, {width: W, height: H}); }
        renderer.setViewport(0, 0, w, h);renderer.clear();renderer.render(scene, m.camera);renderer.copyFramebufferToTexture(m.picture);
      }
      renderer.setViewport(0, 0, size.x, size.y);renderer.toneMappingExposure = was;for (const m of made) m.mesh.visible = true;
    },
    wear(on) { for (const m of made) m.mesh.material = on ? m.glass : m.plain; },
    count: made.length,
  };
}
