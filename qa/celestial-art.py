from pathlib import Path
from urllib.request import urlopen,Request
from concurrent.futures import ThreadPoolExecutor as Pool
import hashlib,struct,json
root=Path('qa/library')
root.mkdir(exist_ok=True)
def get(url):
    with urlopen(Request(url,headers={'User-Agent':'HelioRun art pipeline/1.0'}),timeout=62) as resp:
        return resp.read()
def model(name,c):
    file=root/(name+'.glb')
    if file.is_file():
        data=file.read_bytes()
    else:
        page=get(f'https://grab3d.com/models/{c}/{name}/').decode()
        link=f"/dl/{name}/{name}.glb"
        if 'CC0' not in page or link not in page:
            raise ValueError('Check the current license and download of '+name)
        data=get('https://grab3d.com'+link)
    if data[:4]!=b'glTF':
        raise ValueError('Expected glTF '+name)
    n=struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:20+n])
    if doc['nodes'][0]['extras']['license']!='CC0-1.0':
        raise ValueError('Model license changed for '+name)
    if not file.exists():
        file.write_bytes(data)
    print(file,len(data),hashlib.sha256(data).hexdigest()[:12],flush=True)
def material(name):
    meta=json.loads(get('https://api.polyhaven.com/files/'+name))
    for layer in ['Diffuse','nor_gl','Rough']:
        if layer not in meta:continue
        res='2k' if layer=='Diffuse' else '1k'
        data=meta[layer][res]['jpg']
        dest=root/(name+'_'+layer+'.jpg')
        buf=dest.read_bytes() if dest.exists() else get(data['url'])
        assert hashlib.md5(buf).hexdigest()==data['md5']
        dest.write_bytes(buf)
        print(dest,len(buf),flush=True)
if __name__=='__main__':
    with Pool(6) as p:
        for f in [p.submit(material,s) for s in ['moon_04','coral_mud_01','white_marble']]+[p.submit(model,n,c) for n,c in [('scorpion','animals'),('jellyfish','animals'),('phoenix','creatures')]]:
            f.result()
