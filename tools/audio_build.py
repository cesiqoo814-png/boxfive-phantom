# Trim / clean / loudness-normalise the public-domain & CC recordings into web/audio/*.m4a
import subprocess, json, os, sys
SRC = os.path.expanduser('~/Documents/phantom/assets/raw/audio')
OUT = os.path.expanduser('~/Documents/phantom/web/audio')
FF = os.path.expanduser('~/.local/bin/ffmpeg')
jobs = [
  # name, file, start, dur, filters, loudness
  ('toccata', 'bach565_toccata-fugue_norbert-schenk_solms-albshausen_CCBY4.mp3', 0, 170, 'alimiter=limit=0.89', -16),
  ('jewel', 'faust_jewel-song_nellie-melba_1910_PD.ogg', 0, 175, 'highpass=f=90,lowpass=f=8500', -19),
  ('barcarolle', 'barcarolle_american-symphony-orch_1923_edison_PD-US.flac', 0, 249, 'adeclick,afftdn=nf=-30,highpass=f=70,lowpass=f=7500', -20),
  ('waltz', 'waltz_blue-danube_us-marine-band_PD-USGov.flac', 0, 300, '', -19),
  ('danse', 'danse-macabre_philadelphia-stokowski_1925_PD-US.ogg', 0, 150, 'highpass=f=60', -18),
  ('berceuse', 'organ_vierne-berceuse_wunderle-house-organ_CC0.wav', 0, 269, '', -21),
  ('chopin', 'chopin_waltz-op69-2_piano_CC0.oga', 0, 216, '', -20),
  ('tutti', 'organ_generaltutti-improv_wunderle_CC0.wav', 0, 38.3, '', -16),
  ('sfx_applause', 'sfx/sfx_applause-theatre_fs135191_makosan_CC0.ogg', 0, 30, '', -20),
  ('sfx_windup', 'sfx/sfx_musicbox-winding_fs116607_mrmccormack_CC0.ogg', 0, 6, '', -18),
  ('sfx_match', 'sfx/sfx_match-strike-light_fs248236_JarredGibb_CC0.ogg', 0, 6, '', -18),
  ('amb_lake', 'sfx/sfx_water-lake-lapping-boats_fs637945_kyles_CC0.ogg', 0, 120, 'lowpass=f=5000', -26),
  ('sfx_oars', 'sfx/sfx_oars-rowing_fs438846_craigsmith_CC0.ogg', 0, 30, '', -24),
  ('amb_wind', 'sfx/sfx_wind-howling-ambience_fs405601_DBlover_CC0.ogg', 0, 90, '', -26),
  ('sfx_shatter', 'sfx/sfx_chandelier-shattering_fs541601_matt_ratz_CC0.ogg', 0, 12, '', -14),
  ('sfx_fall', 'sfx/sfx_chandelier-fall_fs408611_miguelab1998_CC0.ogg', 0, 12, '', -14),
  ('amb_crowd', 'sfx/sfx_crowd-in-church_fs654533_Sindbad13_CC0.ogg', 0, 120, '', -28),
  ('sfx_thunder', 'sfx/sfx_thunder-heavy-strike-norain_fs446753_BlueDelta_CC0.ogg', 0, 12, '', -16),
  ('sfx_blowout', 'sfx/sfx_candle-flicker-blowout_fs204531_peridactyloptrix_CC0.ogg', 0, 6, '', -20),
  ('sfx_rattle', 'sfx/sfx_chandelier-glass-rattle_fs345745_PhilllChabbb_CC0.ogg', 0, 10, '', -20),
]
only = set(sys.argv[1:])
opening_seconds = {'toccata': 19, 'jewel': 32}
for name, f, ss, dur, flt, lufs in jobs:
  if only and name not in only: continue
  src = os.path.join(SRC, f)
  fade = f'afade=t=in:d=0.05,afade=t=out:st={max(0, dur-4)}:d=4'
  chain = ','.join(x for x in [flt, fade, f'loudnorm=I={lufs}:TP=-1.5:LRA=14'] if x)
  out = os.path.join(OUT, name + '.m4a')
  cmd = [FF, '-y', '-loglevel', 'error', '-ss', str(ss), '-t', str(dur), '-i', src, '-af', chain, '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', out]
  r = subprocess.run(cmd, capture_output=True, text=True)
  print(name, 'ok' if r.returncode == 0 else r.stderr[:300], os.path.getsize(out) // 1024 if os.path.exists(out) else '-', 'KB')
  if r.returncode == 0 and name in opening_seconds:
    # Copy the original AAC packets so the player can join the full recording at the same sample.
    opening = os.path.join(OUT, name + '-opening.m4a')
    subprocess.run([FF, '-y', '-loglevel', 'error', '-i', out, '-t', str(opening_seconds[name]),
                    '-c:a', 'copy', '-movflags', '+faststart', opening], check=True)
