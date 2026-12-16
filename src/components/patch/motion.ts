/**
 * Where is something moving in front of the camera, and how much? Each small frame is compared with the one before:
 * no model to download, nothing leaves the device.
 */
export type Motion = { x: number; y: number; energy: number };

const W = 64;
const H = 48;

export function createMotion() {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  let before: Uint8Array | null = null;

  return (video: HTMLVideoElement): Motion | null => {
    if (video.readyState < 2) return null;
    // Mirrored, so your right hand is on the right of the screen.
    g.setTransform(-1, 0, 0, 1, W, 0);
    g.drawImage(video, 0, 0, W, H);
    const data = g.getImageData(0, 0, W, H).data;
    const now = new Uint8Array(W * H);
    for (let i = 0; i < now.length; i++) now[i] = (data[i * 4] * 3 + data[i * 4 + 1] * 6 + data[i * 4 + 2]) / 10;
    const last = before;
    before = now;
    if (!last) return null;
    let count = 0;
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < now.length; i++) {
      if (Math.abs(now[i] - last[i]) < 26) continue;
      count++;
      sx += i % W;
      sy += Math.floor(i / W);
    }
    // A few flickering pixels are the camera's own noise.
    if (count < 24) return { x: 0.5, y: 0.5, energy: 0 };
    return { x: sx / count / (W - 1), y: 1 - sy / count / (H - 1), energy: count / now.length };
  };
}
