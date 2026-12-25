"""Rebuild the in-game stereo cue sheet from licensed field recordings.
Python 3.10+, FFmpeg 6+, run from the game root. No third-party modules.
The shipped assets already contain the rendered mix. Never used at runtime.
"""
from pathlib import Path
import json, subprocess as sp, os, shutil, sys, re, math, array, hashlib
from urllib.request import urlopen,Request
root=Path("qa/foley")
root.mkdir(parents=True, exist_ok=True)
def exe(name):
    path=Path(os.environ.get('LOCALAPPDATA',''))/'SoundSkills'/'ffmpeg'/'bin'/(name+'.exe')
    return str(path) if path.is_file() else shutil.which(name)
ff=exe('ffmpeg')
rate=48000
listing=Path("qa/field-index.json")
library=json.loads(listing.read_text(encoding="utf8"))
used={}
for k,v in library.items():
    p=next(root.glob("fs_"+k+"_*.mp3"),root/("fs_"+k+"_source.mp3")) if k.isdigit() else root/(k+'.mp3')
    if not p.exists():
        if '--fetch' not in sys.argv:
            raise SystemExit('Missing '+str(p)+' (run with --fetch to download)')
        with urlopen(Request(v['file'],headers={'User-Agent':'HelioRun/4.0 field kit'}),timeout=50) as src: raw=src.read()
        assert hashlib.sha256(raw).hexdigest()==v['sha256'],k
        p.write_bytes(raw)
    assert hashlib.sha256(p.read_bytes()).hexdigest()==v['sha256'],k
    v['p']=p

def run(args):
    return sp.check_output([ff,'-hide_banner','-loglevel','error','-y',*map(str,args)])
def save(args,file):
    run([*args,'-ar',rate,'-ac',2,'-c:a','pcm_f32le',file])
cues={}; block=bytearray(); log=[]; gap=round(rate*.144)
def cue(key,length,parts,overlap=0):
    # Each stem is cropped in source seconds, zero-aligned, filtered and
    # padded before summing. Loops finish at their own crossfaded start.
    args=[]; fx=[]; labels=[]
    for i,(k,start,span,db,fade,tail,eq,delay) in enumerate(parts):
        k=str(k)
        assert k in library
        used.setdefault(k,[]).append(key)
        args+=['-i',library[k]['p']]
        chain=[f'atrim=start={start}:duration={span}','asetpts=PTS-STARTPTS']
        if eq:chain.append(eq)
        chain+=['aresample=48000','aformat=sample_fmts=fltp:channel_layouts=stereo',f'volume={db}dB']
        if fade:chain.append(f'afade=t=in:d={fade}')
        if tail:chain.append(f'afade=t=out:st={span-tail:.5f}:d={tail}')
        if delay:chain.append(f'adelay={round(delay*1000)}:all=1')
        chain+=['apad',f'atrim=end_sample={round(rate*(length+overlap))}']
        fx.append(f'[{i}:a]'+','.join(chain)+f'[p{i}]')
        labels.append(f'[p{i}]')
    fx.append(''.join(labels)+f'amix=inputs={len(parts)}:duration=longest:normalize=0[mix]')
    if overlap:
        n=round(rate*overlap)
        fx += ['[mix]asplit=2[body][head]',f'[body]atrim=start_sample={n},asetpts=PTS-STARTPTS[b]',
               f'[head]atrim=end_sample={n},asetpts=PTS-STARTPTS[h]',f'[b][h]acrossfade=ns={n}:c1=tri:c2=tri[out]']
    else:fx+=['[mix]anull[out]']
    file=root/(key+'.wav')
    save([*args,'-filter_complex',';'.join(fx),'-map','[out]'],file)
    data=run(['-i',file,'-f','f32le','-'])
    assert len(data)==round(length*rate)*8,(key,len(data)/8/rate)
    a=array.array('f',data);peak=max(map(abs,a));rms=math.sqrt(sum(x*x for x in a)/len(a))
    mono=math.sqrt(sum(((l+r)*.5)**2 for l,r in zip(a[0::2],a[1::2]))*2/len(a))
    log.append([key,*[round(20*math.log10(x),1) for x in (peak,rms,mono/rms)]])
    print('%-11s peak%6.1f dBFS  rms%6.1f  fold%5.1f'%tuple(log[-1]))
    block.extend(bytes(gap*8))
    cues[key]=[round(len(block)/8/rate,6),length]
    block.extend(data)

# key, usable seconds, [(item, start, span, gain dB, fade-in, fade-out, filters, offset)]
cue('foam',1.92,[(659001,38.67,1.92,-3,.042,.63,'highpass=f=82,lowpass=f=9460',0)])
cue('temple',2.62,[(397352,.215,2.62,-2,.012,.82,'highpass=f=91,equalizer=f=2870:t=q:w=1.18:g=-2',0)])
cue('rail',2.16,[(254778,3.13,2.16,-5,.45,.87,'highpass=f=72,lowpass=f=7490',0)])
cue('squall',3.24,[(840628,.522,3.24,-4.5,.02,.81,'highpass=f=40,lowpass=f=6700',0)])
cue('caldera',6.24,[(385098,3.66,7.2,1.6,0,0,'highpass=f=43,lowpass=f=1700',0)],.96)
cue('servo',1.16,[(557594,3.68,1.16,-4.2,.068,.15,'highpass=f=65,equalizer=f=2140:t=q:w=1.2:g=-2.7',0)])
cue('release',1.04,[(167913,.041,.873,-6.5,.018,.235,'highpass=f=305',.113),
                    (167917,.11,.95,-11.5,.008,.3,'highpass=f=212,lowpass=f=6200',0)])
cue('call',1.85,[('nps-call',.132,1.85,-1.5,.06,.226,'highpass=f=68,lowpass=f=1397:p=2,lowpass=f=1760:p=2',0)])
cue('answer',1.22,[('nps-call',2.612,1.22,-2,.067,.215,'highpass=f=60,lowpass=f=1510:p=2,lowpass=f=1930:p=2',0)])
cue('breach',2.14,[(442773,.024,2.14,-4,.004,.35,'highpass=f=47,equalizer=f=3410:t=q:w=1.5:g=-2.4',0)])
cue('sirocco',10.8,[(156414,8.49,12.3,9.4,0,0,'highpass=f=54,lowpass=f=6300',0)],1.5)
# The raw sand channels nearly cancel in mono. Build a centred granule
# layer from the cleaner left channel so it survives phone playback.
cue('grains',2.4,[(326304,.68,3.1,-.8,0,0,'pan=stereo|c0=c0|c1=c0,highpass=f=416,lowpass=f=8650',0)],.7)
cue('sail',1.47,[(244982,.012,.7,-3.6,.008,.16,'highpass=f=54',0),
                 (448975,8.926,1.32,-3,.035,.332,'highpass=f=68,lowpass=f=5460',.15)])
cue('roar',2.82,[(479380,.014,2.82,-4.8,.053,.636,'highpass=f=41,equalizer=f=2420:t=q:w=1.5:g=-2',0)])
cue('recoil',1.86,[(85568,.019,1.86,-2.1,.036,.47,'highpass=f=61,lowpass=f=8350',0)])
assert set(library)==set(used)
block.extend(bytes(gap*8))
assert max(e[1] for e in log)<-1.0
raw=root/'fieldwork.f32';raw.write_bytes(block)
target=Path('assets/fieldwork.mp3')
run(['-f','f32le','-ar',rate,'-ac',2,'-i',raw,'-map_metadata','-1','-codec:a','libmp3lame','-b:a','192k','-write_xing',1,target])
final=run(['-i',target,'-f','f32le','-'])
assert len(final)==len(block)
assert max(map(abs,array.array('f',final)))<.95
print('Audio atlas',len(block)/rate/8,'s',target.stat().st_size,'bytes')
Path('src/fieldwork.js').write_text("// Generated by qa/fieldmix.py. Times in seconds. One gapless MP3 decode.\nimport file from '../assets/fieldwork.mp3'\nimport armor from '../assets/armor-hit.mp3'\nexport const fieldwork={file,armor,cues:"+json.dumps(cues,indent=1)+"}\n",encoding='utf8')
(root/'mix.json').write_text(json.dumps(dict(used=used,cues=cues,levels=log),indent=2),encoding='utf8')
