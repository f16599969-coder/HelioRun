from pathlib import Path
from urllib.request import urlopen,Request
from concurrent.futures import ThreadPoolExecutor as Pool
import re,hashlib,io,zipfile,struct,json
root=Path('qa/library')
root.mkdir(exist_ok=True)
def get(url):
    with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=62) as resp:return resp.read()
def model(name,c):
    url=f'https://grab3d.com/models/{c}/{name}/'
    data=get(url).decode()
    assert 'CC0' in data
    for kind in ['']:
       link=f"/dl/{name}/{name}{kind}.glb"
       if link not in data:print('no link',link);continue
       download('https://grab3d.com'+link,root/(name+kind+'.glb'))
def download(url,file):
    try:
        data=file.read_bytes() if file.is_file() else get(url)
        assert data[:4]==b'glTF',data[:4]
        n=struct.unpack_from('<I',data,12)[0]
        js=json.loads(data[20:20+n])
        print(file,len(data),js.get('extensionsUsed'),len(js.get('meshes',[])),[im.get('mimeType') for im in js.get('images',[])],hashlib.sha256(data).hexdigest()[:12],flush=True)
        file.write_bytes(data)
    except Exception as ex:print(file,ex,flush=True)
def mat(slug):
    try:
        html=get('https://livepbr.com/textures/'+slug+'/').decode()
        for k in ['1k']:
            address='https://cdn.livepbr.com/recipes/'+slug+'/'+slug+'_'+k+'_pbr.zip'
            if address not in html: print('skip',slug,k);continue
            folder=root/(slug+'-'+k)
            folder.mkdir(exist_ok=True)
            z=zipfile.ZipFile(io.BytesIO(get(address)))
            for name in z.namelist():
               if name.lower().endswith(('.png','.txt')):
                   (folder/Path(name).name).write_bytes(z.read(name))
            print(slug,k,[n.name for n in folder.iterdir()][:8],flush=True)
    except Exception as ex:print(slug,ex,flush=True)
with Pool(7) as p:
    j=[p.submit(model,'chinese-dragon','creatures'),p.submit(model,'humpback-whale','animals')]
    for slug in ['golden-sahara-wind-rippled-sand-dunes']:j.append(p.submit(mat,slug))
    for f in j:
        try:f.result()
        except Exception as e:print(e)
