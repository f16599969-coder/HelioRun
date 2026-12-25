"""Rebuild the hull impact. Uses 3 CC0 source recordings, mono, 48 kHz.
Run from the game root with Python 3.10+ and FFmpeg. Sources in 音效采样与混音.md.
"""
import array, math, os, glob, hashlib, shutil, subprocess as sp
from pathlib import Path
from urllib.request import Request, urlopen
root=Path('qa/foley/armor')
root.mkdir(parents=True,exist_ok=True)
ff=Path(os.environ.get('LOCALAPPDATA',''))/'SoundSkills'/'ffmpeg'/'bin'/'ffmpeg.exe'
ff=str(ff) if ff.is_file() else shutil.which('ffmpeg')
sr=48000
inputs=[
    ('138489_758593','9F6F0D3E00C24C3211341E87AEC9B87A333A6449AD1B3F5BA8D221016F234F0E'),
    ('48980_120830','7A798E55207D20DD301EB27074364F6F7024EB48205E68DDCE135D0FB6B4ECC4'),
    ('570853_12068810','9206903A53A564582A619A733B547057E262CD0D08CFC6D8DFA16D0063052A93')]
def call(*args,data=None):
    return sp.check_output([ff,'-v','error','-y',*args],input=data)
def recording(index):
    name,digest=inputs[index]
    sid=name.split('_')[0]
    src=next(root.glob('fs_'+sid+'_*mp3'),root/('fs_'+name+'.mp3'))
    if not src.is_file():
        url='https://cdn.freesound.org/previews/'+sid[:-3]+'/'+name+'-hq.mp3'
        data=urlopen(Request(url,headers={'User-Agent':'HelioRunAudio/1.0'}),timeout=22).read()
        if hashlib.sha256(data).hexdigest().upper()!=digest: raise ValueError(url)
        src.write_bytes(data)
    if hashlib.sha256(src.read_bytes()).hexdigest().upper()!=digest: raise ValueError(src)
    return src
paths=list(map(recording,range(len(inputs))))
def audio(path,filters='anull'):
    return array.array('f',call('-i',str(path),'-ac','1','-ar',str(sr),'-af','aresample=48000,'+filters,'-f','f32le','-'))
out=array.array('f',[0.0])*round(sr*.555)
def layer(index,start,speed,eq,delay,vol,fade,end,attack=.002):
    data=audio(paths[index],f'asetrate={round(sr*speed)},aresample={sr},'+eq)
    offset=round(sr*start/speed)
    dest=round(sr*delay)
    for j,v in enumerate(data[offset:offset+round(end*sr)]):
        t=j/sr
        if j+dest>=len(out): break
        weight=math.sin(math.pi*.5*min(1,t/attack,(end-t)/(end-fade)))**2
        out[j+dest]+=weight*v*vol
# Shear, the door's second latch, resonance of the door panel and the shield tail.
layer(0,0,.87,'highpass=f=510,lowpass=f=10300',.000,.48,.044,.101,.00055)
layer(1,.565,.81,'highpass=f=53,lowpass=f=3850',.001,.90,.057,.239)
layer(1,.076,.67,'highpass=f=44,lowpass=f=390,bass=g=3:f=146',.000,1.00,.09,.32,.006)
layer(2,.068,1.14,'highpass=f=220,lowpass=f=7250',.016,.57,.214,.537,.015)
peak=max(map(abs,out))
for i,v in enumerate(out): out[i]=.889*math.tanh(1.45*v/peak)/math.tanh(1.45)
target=Path('assets/armor-hit.mp3')
call('-f','f32le','-ar',str(sr),'-ac','1','-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a','160k',str(target),data=out.tobytes())
a=audio(target)
db=lambda x:round(20*math.log10(max(x,1.e-8)),1)
print(target,target.stat().st_size,len(a)/sr,'peak',db(max(map(abs,a))),'rms',db(math.sqrt(sum(x*x for x in a)/len(a))),'dBFS')
assert max(map(abs,a))<.999 and .52<len(a)/sr<.6 and max(map(abs,a[:960]))>.4
