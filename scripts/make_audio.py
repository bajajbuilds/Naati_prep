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
def letters(name, text, sid):
    """Piper voices that were trained on letters, not on sounds. sherpa-onnx cannot run those."""
    if name not in cache:
        import glob
        o = glob.glob(f'{models}/{name}/*.onnx')[0]; cache[name] = (ort.InferenceSession(o), json.load(open(o + '.json')))
    net, c = cache[name]; m = c['phoneme_id_map']; ids = [m['^'][0], m['_'][0]]
    for ch in text.lower().replace('’', "'").replace('«', '').replace('»', ''): ids += [m[ch][0], m['_'][0]]
    ids.append(m['$'][0]); k = c['inference']
    a = net.run(None, {'input': np.array([ids], np.int64), 'input_lengths': np.array([len(ids)], np.int64), 'scales': np.array([k['noise_scale'], k['length_scale'], k['noise_w']], np.float32), 'sid': np.array([sid], np.int64)})[0]
    return a.squeeze().astype(np.float32), c['audio']['sample_rate']
for i, j in enumerate(jobs):
    path = os.path.join(out, j['file'])
    if i % n != shard or os.path.exists(path): continue
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if j['engine'] == 'kokoro': a, sr = kokoro().create(j['text'], voice=j['voice'], speed=(j.get('speed') or 1.0), lang=j['lang'])
    elif j['engine'] == 'letters': a, sr = letters(j['voice'], j['text'], j.get('sid') or 0)
    else:
        r = sherpa(j['voice']).generate(j['text'], sid=j.get('sid') or 0, speed=(j.get('speed') or 1.0)); a, sr = np.array(r.samples, dtype=np.float32), r.sample_rate
    assert sr and len(a) > sr, f'no sound for {j["file"]}'
    raw = (np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-18:TP=-2', '-ar', '24000', '-b:a', '40k', path], input=raw, check=True)
    print(j['file'], round(len(raw) / 2 / sr, 1), 's', flush=True)
