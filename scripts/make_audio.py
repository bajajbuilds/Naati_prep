"""Makes the recordings. English and some languages use Kokoro (Apache 2.0), others use Piper voices through sherpa-onnx.

Usage: node scripts/dump-audio.mjs <code|en> jobs.json
       python scripts/make_audio.py jobs.json public/audio <folder with the models> [shard n]
Skips files that exist, so delete the MP3 of a changed line first. Voices are listed in scripts/voices.json.
"""
import json, os, subprocess, sys
import numpy as np
import onnxruntime as ort

jobs = json.load(open(sys.argv[1])); out = sys.argv[2]; models = sys.argv[3]
shard, n = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, 1)
cache = {}
def kokoro():
    if 'k' not in cache:
        from kokoro_onnx import Kokoro
        so = ort.SessionOptions(); so.intra_op_num_threads = 1 if n > 1 else 4
        cache['k'] = Kokoro.from_session(ort.InferenceSession(f'{models}/kokoro-v1.0.onnx', so), f'{models}/voices-v1.0.bin')
    return cache['k']
def sherpa(name):
    if name not in cache:
        import glob, sherpa_onnx as s
        d = f'{models}/{name}'; onnx = sorted(glob.glob(f'{d}/*.onnx'))[0]
        data = f'{d}/espeak-ng-data' if os.path.isdir(f'{d}/espeak-ng-data') else ''
        lex = f'{d}/lexicon.txt' if os.path.exists(f'{d}/lexicon.txt') else ''
        fst = ','.join(sorted(glob.glob(f'{d}/*.fst')))
        if name.startswith('kokoro-multi'):
            cfg = s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=onnx, voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt', data_dir=data, dict_dir=f'{d}/dict', lexicon=f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt'), num_threads=1 if n > 1 else 4)
            cache[name] = s.OfflineTts(s.OfflineTtsConfig(model=cfg, rule_fsts=','.join(f'{d}/{x}-zh.fst' for x in ('phone', 'date', 'number')))); return cache[name]
        cache[name] = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(vits=s.OfflineTtsVitsModelConfig(model=onnx, lexicon=lex, data_dir=data, tokens=f'{d}/tokens.txt'), num_threads=1 if n > 1 else 4), rule_fsts=fst))
    return cache[name]
for i, j in enumerate(jobs):
    path = os.path.join(out, j['file'])
    if i % n != shard or os.path.exists(path): continue
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if j['engine'] == 'kokoro': a, sr = kokoro().create(j['text'], voice=j['voice'], speed=(j.get('speed') or 1.0), lang=j['lang'])
    else:
        r = sherpa(j['voice']).generate(j['text'], sid=j.get('sid') or 0, speed=(j.get('speed') or 1.0)); a, sr = np.array(r.samples, dtype=np.float32), r.sample_rate
    assert sr and len(a) > sr, f'no sound for {j["file"]}'
    raw = (np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-18:TP=-2', '-ar', '24000', '-b:a', '40k', path], input=raw, check=True)
    print(j['file'], round(len(raw) / 2 / sr, 1), 's', flush=True)
