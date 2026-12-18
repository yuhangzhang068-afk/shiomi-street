// 借用 Poly Haven CC0 HDRI 作为环境反射（湿路面、河面与金属），失败时保持程序化天空。
import * as THREE from 'three';

export function loadEnvironment(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void {
  const pmrem = new THREE.PMREMGenerator(renderer);
  void import('three/examples/jsm/loaders/RGBELoader.js')
    .then(({ RGBELoader }) => new RGBELoader().loadAsync('./assets/polyhaven/kloppenheim_02_puresky_1k.hdr'))
    .then((texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(texture).texture;
      scene.environment = env;
      scene.environmentIntensity = 0.26;
      texture.dispose();
      pmrem.dispose();
    })
    .catch(() => {
      pmrem.dispose();
    });
}
