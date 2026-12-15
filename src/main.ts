import { boot } from './engine/game';
import { byId } from './ui/dom';

boot().catch((error: unknown) => {
  console.error(error);
  byId('loading').textContent = '街区未能启动。请使用支持 WebGL 2 的浏览器，并启用硬件加速。';
});
