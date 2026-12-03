# Phantom voice-over (English, deep): VoiceDesign makes a reference clip per voice, Base clones it for every line,
# each line checked with Whisper (up to 3 takes). Every line is the game's own English copy (web/js/content*.js).
# usage: HF_HUB_OFFLINE=1 ~/.local/share/ai-models/qwen-tts-venv/bin/python -I make_vo.py [voices, e.g. AB]
import json, re, difflib, pathlib, sys
import torch, soundfile as sf, mlx_whisper
from qwen_tts import Qwen3TTSModel
out = pathlib.Path('/Users/rentamac/Documents/boxfive-trailer/vo'); dev, dt = 'mps', torch.bfloat16
MODELS = '/Users/rentamac/.local/share/ai-models/qwen3-tts/Qwen3-TTS-12Hz-1.7B-'
LINES = {
  'warn': 'Last night you sat in my seat, and sat there comfortably. Do remember: the chandelier is very heavy.',  # T.warn
  'heavy': 'Do remember: the chandelier is very heavy.',                                                        # T.warn (second sentence)
  'mine': 'Box Five is mine. It was mine before you were born.',                                                # letters.l1
  'seat': 'You are sitting in my seat. Tonight, I allow it. Listen to her.',                                    # letters.l2
  'water': 'Few have crossed this water. Fewer have gone back.',                                                # letters.l4
  'score': 'I have spent years on this score, for one voice.',                                                  # letters.l5
  'mask': 'Did you think a mask would hide you from me?',                                                       # letters.l7
  'danger': 'You are in no danger, so long as you do not touch the mask.',                                      # lair.warn (Leroux)
  'face': 'You have seen my face. And still you come?',                                                         # masquerade.rdYou
  'kept': 'Tonight, Box Five is kept for you.',                                                                 # ui.gateTag
  'yours': 'Box Five is yours.',                                                                                # finale.stay2
}
REF_TXT = 'I have lived beneath this house for longer than you have been alive. Be still, and you will hear me.'
DESIGNS = {
  'A': 'A very deep, low, resonant bass male voice, around fifty years old, British accent. He speaks slowly and quietly, close to the microphone, dark and velvety, with restrained menace and a trace of sorrow. Unhurried, with deliberate pauses. Not theatrical, not shouting.',
  'B': 'An extremely low, gravelly bass-baritone male voice, a mysterious older gentleman with a refined English accent. Hushed, intimate and commanding, almost a whisper, slow and measured, cold and elegant.',
}
voices = list(sys.argv[1]) if len(sys.argv) > 1 else list(DESIGNS)
WM = 'mlx-community/whisper-large-v3-turbo'
norm = lambda s: re.sub(r"[^a-z' ]+", ' ', s.lower()).split()
def score(path, text):
    r = mlx_whisper.transcribe(str(path), path_or_hf_repo=WM, language='en')
    return difflib.SequenceMatcher(None, norm(text), norm(r['text'])).ratio(), r['text'].strip()
need = [k for k in voices if not (out / f'ref_{k}.wav').exists()]
if need:
    d = Qwen3TTSModel.from_pretrained(MODELS + 'VoiceDesign', device_map=dev, dtype=dt)
    for k in need:
        w, sr = d.generate_voice_design(text=REF_TXT, language='English', instruct=DESIGNS[k])
        sf.write(out / f'ref_{k}.wav', w[0], sr); print('designed', k, flush=True)
    del d
m = Qwen3TTSModel.from_pretrained(MODELS + 'Base', device_map=dev, dtype=dt)
rp = out / 'report.json'; report = json.load(open(rp)) if rp.exists() else {}
for k in voices:
    prompt = m.create_voice_clone_prompt(ref_audio=str(out / f'ref_{k}.wav'), ref_text=REF_TXT)
    for lid, text in LINES.items():
        dst = out / f'{k}_{lid}.wav'
        if dst.exists() and report.get(f'{k}_{lid}', {}).get('text') == text: continue
        best, heard, tries = -1, '', 0
        while tries < 3:
            w, sr = m.generate_voice_clone(text=text, language='English', voice_clone_prompt=prompt)
            tmp = out / f'{k}_{lid}_t{tries}.wav'; sf.write(tmp, w[0], sr); s, h = score(tmp, text); tries += 1
            if s > best: best, heard = s, h; tmp.replace(dst)
            else: tmp.unlink()
            if best >= 0.95: break
        report[f'{k}_{lid}'] = {'text': text, 'dur': round(sf.info(dst).duration, 2), 'score': round(best, 3), 'takes': tries, 'heard': heard}
        print(k, lid, report[f'{k}_{lid}'], flush=True)
        json.dump(report, open(rp, 'w'), indent=1)
print('DONE', flush=True)
