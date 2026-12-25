# Per-vertex ambient visibility from the original, high resolution CC0 mesh.
from pathlib import Path
import sys,time,zlib,struct,json
sys.path.insert(0,str(Path(__file__).parent/'bake-tools'))
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
for animal,stem in [('chinese-dragon','long'),('humpback-whale','fluke')]:
    start=time.time()
    src=Path('qa/library/'+animal+'.glb').read_bytes()
    jslen=struct.unpack_from('<I',src,12)[0]
    doc=json.loads(src[20:20+jslen])
    def view(i,t):
        v=doc['bufferViews'][i]
        return np.frombuffer(src,dtype=t,offset=28+jslen+v['byteOffset'],count=v['byteLength']//4)
    points=view(3,'f').reshape(-1,8)
    idx=view(4,'u4').reshape(-1,3)
    raw=zlib.decompress(Path('assets/'+stem+'.bin').read_bytes())
    n=struct.unpack_from('<I',raw,0)[0]
    planes=np.frombuffer(raw,dtype='u1',count=n*13,offset=8).reshape(13,n)
    p=(np.stack([planes[2*i].astype('f')+256.*planes[2*i+1].view('i1') for i in range(3)],-1)/4096).astype('f')
    normal=planes[6:9].view('i1').T.copy().astype('f')/127
    scene=EmbreeScene()
    mesh=TriangleMesh(scene,points[:,:3][idx].copy())
    base=p+normal*.0023
    oc=np.zeros(n,'f')
    den=np.zeros_like(oc)
    samples=336
    for i in range(samples):
        y=1.-(2*i+1)/samples
        s=np.sqrt(1-y*y)
        a=i*2.39996323
        L=np.array([s*np.sin(a),y,s*np.cos(a)],dtype='f')
        w=np.maximum((normal*L).sum(axis=1),0.)
        active=w>0.
        dirs=np.broadcast_to(L,(int(active.sum()),3)).copy()
        d=scene.run(base[active],dirs,query='DISTANCE')
        oc[active]+=w[active]/(1.+np.minimum(d,5)*2.93)**1.18
        den+=w
    ao=np.clip(1.-oc/np.maximum(.001,den),0,1)
    np.uint8(np.rint(ao*255.)).tofile('qa/'+stem+'.ao')
    print(stem, 'vertices',n, 'ao',np.quantile(ao,[.1,.5,.9]),round(time.time()-start,1),'s',flush=True)
