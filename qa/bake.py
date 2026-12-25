# pip install numpy embreex
from pathlib import Path
import sys,os,time
sys.path.insert(0,str(Path(__file__).parent/'bake-tools'))
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
stem=sys.argv[1]
a=np.fromfile(stem+'.f32',dtype='f').reshape(-1,6)
p=a[:,:3].copy()
n=a[:,3:].copy()
scene=EmbreeScene()
# The optical canopy receives occlusion but transmits the sky to the cockpit.
mask=np.fromfile(stem+'.mask',dtype='u1')
mesh=TriangleMesh(scene,p.reshape(-1,3,3)[mask>0].copy())
# Move a small distance toward the centre of each face, avoiding ray leakage
# on chamfers and near coincident vertices.
mid=p.reshape(-1,3,3).mean(axis=1).repeat(3,0)
d=mid-p
p+=d*np.minimum(.042,.0018/(np.sqrt((d*d).sum(axis=1,keepdims=True))+.00001))
def solve(p,n,k):
    count=len(p)
    result=np.zeros((count,2),dtype='f')
    den=np.zeros_like(result)
    golden=(np.pi*(3-np.sqrt(5)))
    # Paired hemispheres. Both sides are needed for the curved inner sails.
    for i in range(k):
        h=np.float32(1.-(2*i+1)/k)
        r=np.sqrt(1-h*h)
        v=np.array([r*np.sin(i*golden),h,r*np.cos(i*golden)],dtype='f')
        dots=n[:,0]*v[0]+n[:,1]*v[1]+n[:,2]*v[2]
        dirs=np.broadcast_to(v,p.shape).copy()
        org=p+n*np.copysign(.0011,dots)[:,None]+dirs*.00038
        distances=scene.run(org,dirs,query='DISTANCE')
        visibility=1/(1+np.minimum(distances,2.5)*4.6)**1.58
        for j,val in enumerate([dots,-dots]):
            weight=np.maximum(0,val)
            result[:,j]+=visibility*weight
            den[:,j]+=weight
    return np.clip(1-result/np.maximum(den,.0001),0,1)
start=time.time()
k=int(os.environ.get('SAMPLES','256'))
occ=solve(p,n,k)
np.uint8(np.rint(np.rint(63*occ)*(255/63))).tofile(stem+'.ao')
print('Embree',len(p)*k,'rays',np.round(np.quantile(occ,[.1,.5,.9]),3),round(time.time()-start,2),'s')
