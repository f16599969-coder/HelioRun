"""Four independent, gesture-synchronous, original 48 kHz one-shots.
Render with the SoundSkills python if installed. No VSTs or recorded samples.
"""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter,sosfilt
import sys
sys.path.insert(0,str(Path.home()/".agents/skills/procedural-audio/scripts"))
import audio_kit as ak

root=Path(__file__).parents[1]
sr=ak.SR
def pair(duration,base,rise,pan,slow,timbre=1):
    t=np.arange(int(sr*duration))/sr
    u=t/duration
    hz=base*np.exp(np.log(rise/base)*u**slow)
    theta=np.cumsum(hz)*(2*np.pi/sr)
    wobble=np.sin(theta*.497+.18*np.sin(11.3*t))
    a=np.sin(theta+wobble*timbre*(.37+u*u))+.161*np.sin(theta*2.004)+.086*np.sin(theta*3.011)
    p=.5+.417*np.sin(pan+np.pi*u)
    return np.array([np.sqrt(1-p)*a,np.sqrt(p)*a])
def aurora(n=5):
    L=ak.timeline(1.52)
    for i in range(n):
        a=.018+i*.083
        o=pair(1.14-a,48.99*2**(.498*i),246.94*2**(.498*i),i*2.33,1.48)
        o*=np.linspace(0,1,o.shape[1])**1.63
        ak.place(L,ak.fade(o,fade_out=.115),a,-17.86-i*.9)
    ak.place(L,ak.noise_sweep(.681,243,5180,seed=76),.238,-8.91)
    ak.place(L,ak.reverse(ak.sub_drop(.861)),.063,-9.7)
    ak.place(L,ak.noise_sweep(.53,7667,321,seed=4),.938,-16.4)
    ak.place(L,ak.sub_drop(.481,135,47),.968,-5.4)
    return ak.fade(L,fade_in=.012,fade_out=.146)
def collapse():
    L=ak.timeline(1.922)
    ak.place(L,ak.sub_drop(1.21,143,40,.28,.487,2.96),0,-2.8)
    ak.place(L,ak.noise_sweep(.81,5200,167,seed=218),.003,-6.1)
    ak.place(L,ak.noise_sweep(1.86,1501,137,width_oct=1.72,seed=55),.021,-9.61)
    for i,r in enumerate([146.83,220.,329.63,586.8,659.27,880.]):
        a=.009+(.018*i)**1.2
        layer=pair(1.648,r*1.54,r/2,2*i, .136,1.5)
        t=np.arange(layer.shape[1])/sr
        layer*=np.exp(-t*(2.089+.57*i))
        ak.place(L,ak.fade(layer,fade_in=.008,fade_out=.34),a,-10.8-i*1.65)
    return ak.fade(L,fade_in=.002,fade_out=.298)
def riposte():
    L=ak.timeline(.814)
    for i,f in enumerate([880.,1318.51,1760.,2637.02]):
        a=.046*i
        t=np.arange(int(.64*sr))/sr
        q=2*np.pi*f*t+.029*np.cos(5*i+t*14.713)
        o=np.array([np.sin(q+.017*j)+.122*np.sin(q*2.71+j*.34)+.036*np.sin(q*4.763) for j in (0,1)])
        o*=np.exp(-np.arange(o.shape[1])/sr*6.47)
        ak.place(L,ak.fade(o,fade_in=.0056,fade_out=.22),a,-10.21-i*2.63)
    ak.place(L,ak.noise_sweep(.146,10663,2130,seed=7),0,-16.31)
    return ak.fade(L,fade_out=.088)
def fold():
    """An expanding interval falls into unison at the MAX crest of the drive."""
    beat=60/190
    L=ak.timeline(4.5*beat)
    t=np.arange(round(sr*beat))/sr
    u=t/beat
    # Pairs converge in frequency AND stereo position, leaving a short
    # gap immediately before the pressure click at the first downbeat.
    for j in (-1,1):
        for i,f in enumerate((146.83,220.,440.,659.255)):
            pitch=f*np.exp(j*(.661+.088*i)*(1-u)**1.36)
            theta=2*np.pi*np.cumsum(pitch)/sr
            x=(np.sin(theta+.16*np.sin(2*theta))+.136*np.sin(theta*3.))*u**1.34
            pan=.5+j*.45*(1-u**1.7)
            stereo=x*np.stack([np.sqrt(1-pan),np.sqrt(pan)])
            ak.place(L,ak.fade(stereo,fade_in=.018,fade_out=.046),0,-8.-1.57*i)
    ak.place(L,ak.noise_sweep(.94*beat,185,6120,seed=13),.001,-10.5)
    # An implosion, followed by suspended harmonic after-images of the glass.
    ak.place(L,ak.fade(ak.sub_drop(1.91*beat,f0=178,f1=44,glide=.283,decay=.173),fade_in=.002,fade_out=.19),beat,-2.4)
    ak.place(L,ak.noise_sweep(.64*beat,4100,178,seed=171),beat,-6.7)
    for k,hz in enumerate((220.,440.,659.255,1174.66,1760.)):
        start=beat*(1+.053*k)
        t=np.arange(int(2.91*beat*sr))/sr
        drift=hz*(1+.21*np.exp(-t*34))
        phase=np.cumsum(drift)*2*np.pi/sr
        tone=np.array([np.sin(phase+.226*j*np.sin(t*9.4+k*.739)) for j in (-1,1)])
        tone*=np.exp(-t*(4.85+1.1*k))
        ak.place(L,ak.fade(tone,fade_in=.006,fade_out=.156),start,-4.9-1.59*k)
    return ak.fade(L,fade_out=.217)
if __name__=='__main__':
    pack=ak.timeline(6.10)
    for tag,fn,a in [('tear',aurora,0.),('implode',collapse,1.641),('riposte',riposte,3.73),('fold',fold,4.64)]:
        out=fn()
        out=sosfilt(butter(2,28,btype='highpass',fs=sr,output='sos'),out,axis=1)
        out=ak.master(out/np.abs(out).max()*.866,peak_db=-5.65,limiter_drive_db=0.)
        print(tag,a,round(float(ak.kweighted_db(out)),2))
        if tag=='fold':sf.write(root/'qa'/'fold.wav',out.T,sr,subtype='PCM_24')
        ak.place(pack,out,a,0)
    sf.write(root/'qa'/'singularity.wav',pack.T,sr,subtype='PCM_24')
    sf.write(root/'assets'/'singularity.mp3',pack.T,sr,format='MP3',subtype='MPEG_LAYER_III',compression_level=.45)
