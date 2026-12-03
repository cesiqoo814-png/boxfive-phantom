// Assemble the film: clips in order → overlay → sound. usage: node build.mjs <name> [preview]
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const R = '/Users/rentamac/Documents/boxfive-trailer/', FF = process.env.HOME + '/.local/bin/ffmpeg';
export const EDL = [['a01', 40], ['a02', 32], ['a03', 30], ['a04', 82], ['a05', 39], ['a06', 32], ['a07', 268], ['b01', 152], ['b02', 151], ['b03', 75], ['b04', 127], ['b05', 96],
  ['c01', 73], ['c02', 83], ['c03', 127], ['c04', 108], ['c05', 114], ['c06', 126], ['c07', 92], ['d01', 133], ['d02', 79], ['d03', 154], ['d04', 59], ['d05', 75], ['blk116', 116],
  ['e01', 70], ['e02', 142], ['e03', 130], ['e04', 180], ['e05', 141], ['e06', 189]];
const total = EDL.reduce((a, c) => a + c[1], 0);
if (process.argv[1].endsWith('build.mjs')) {
  const [, , name = 'cut', mode = 'final'] = process.argv;
  if (!existsSync(R + 'out/blk116.mp4')) spawnSync(FF, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=black:s=1920x1080:r=30', '-frames:v', '116', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', R + 'out/blk116.mp4']);
  const ins = []; EDL.forEach(([id]) => ins.push('-i', R + `out/${id}.mp4`));
  const n = EDL.length, ov = existsSync(R + 'out/overlay.mov'), au = existsSync(R + 'audio/mix.wav');
  if (ov) ins.push('-i', R + 'out/overlay.mov'); if (au) ins.push('-i', R + 'audio/mix.wav');
  // each clip is trimmed to its exact length, so one long take can never push the cuts off the beat
  let fc = EDL.map(([, fr], i) => `[${i}:v]trim=end_frame=${fr},setpts=PTS-STARTPTS,fps=30,format=yuv420p[v${i}]`).join(';') + ';' + EDL.map((_, i) => `[v${i}]`).join('') + `concat=n=${n}:v=1:a=0[base]`;
  fc += ov ? `;[base][${n}:v]overlay=format=auto:shortest=0[vo]` : ';[base]null[vo]';
  const prev = mode === 'preview';
  fc += prev ? ';[vo]hqdn3d=3:2.5:5:4,scale=1280:720:flags=lanczos[v]' : ';[vo]null[v]';
  const a = [ '-v', 'error', '-stats', '-y', ...ins, '-filter_complex', fc, '-map', '[v]'];
  if (au) a.push('-map', `${n + (ov ? 1 : 0)}:a`, '-af', 'volume=-1.2dB', '-c:a', 'aac', '-b:a', prev ? '128k' : '256k');
  a.push('-c:v', 'libx264', '-preset', prev ? 'medium' : 'slow', ...(prev ? ['-b:v', '960k', '-maxrate', '1500k', '-bufsize', '3000k'] : ['-crf', '18']), '-pix_fmt', 'yuv420p', '-r', '30', '-t', String(total / 30), '-movflags', '+faststart', R + `out/${name}.mp4`);
  const r = spawnSync(FF, a, { stdio: 'inherit' }); console.log(name, total, 'frames', (total / 30).toFixed(2) + 's', 'exit', r.status);
}
