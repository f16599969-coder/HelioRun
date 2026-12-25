import * as T from 'three'

// At 4096² a single decoded surface occupies 64 MiB before mipmaps.
// Feed modest horizontal bands to the GPU, generating mipmaps once, at
// completion. No resampling, additional canvas or data texture is involved.
export function *uploadSurface(renderer,tex,file){
 const image=tex.image,{width,height}=image
 if(!file||typeof createImageBitmap!=='function'||width*height<=1800000||Math.max(width,height)>renderer.capabilities.maxTextureSize||
    !(image instanceof HTMLImageElement)||!tex.source.dataReady||!tex.mipmapsAutoUpdate){
   renderer.initTexture(tex)
   yield
   return
 }
 const src=new T.Texture(),box=new T.Box2(),offset=new T.Vector2()
 const rows=Math.max(1,Math.floor(786432/width))
 let complete=false,bitmap=null,failed=false,closed=false
 try{
   createImageBitmap(file,{imageOrientation:tex.flipY?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'})
     .then(im=>{if(closed)im.close();else bitmap=im},()=>{failed=true})
   while(!bitmap&&!failed)yield
   if(failed){renderer.initTexture(tex);complete=true;return}
   src.image=bitmap
   tex.source.dataReady=false
   tex.mipmapsAutoUpdate=false
   renderer.initTexture(tex)
   tex.source.dataReady=true
   yield
   for(let y=0;y<height;y+=rows){
     const end=Math.min(height,y+rows)
     box.min.set(0,y);box.max.set(width,end)
     offset.set(0,y)
     tex.mipmapsAutoUpdate=end===height
     renderer.copyTextureToTexture(src,tex,box,offset)
     complete=end===height
     yield
   }
 }finally{
   closed=true
   bitmap?.close()
   tex.mipmapsAutoUpdate=true
   tex.source.dataReady=true
   // If a different chapter is selected or the gate arrives early, the
   // next regular draw must see all texels, never an unfinished strip.
   if(!complete)tex.needsUpdate=true
 }
}
