// Tải mô hình .glb, kể cả bản đã nén gzip (nhận ra bằng hai byte đầu). Rớt mạng thì thử lại vài lần.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export async function glb(url, priority = 'high', tries = 3) {
  for (let i = 1; ; i++) try {
    const r = await fetch(url, { priority }); if (!r.ok) throw new Error(url + ': ' + r.status); let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2);
    if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return await new GLTFLoader().parseAsync(b, '');
  } catch (e) { if (i >= tries) throw e; await new Promise(r => setTimeout(r, 800 * i)); }
}
