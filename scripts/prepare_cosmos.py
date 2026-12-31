"""Prepare the supplied Cosmos HTML for the scroll-linked studio scene."""
from pathlib import Path
import sys

source = Path(sys.argv[1])
destination = Path(__file__).resolve().parents[1] / "public" / "cosmos.html"
html = source.read_text(encoding="utf-8-sig")

def replace(old, new):
    global html
    if html.count(old) != 1:
        raise ValueError("Expected one matching Cosmos fragment: " + old[:80])
    html = html.replace(old, new)

replace(
    "const scrollBy=k=>{progGoal=cl(progGoal+k)};",
    """const embedded=window.parent!==window;
const send=(type,value)=>window.parent.postMessage({type,value},location.origin);
const scrollBy=k=>{if(embedded)send('cosmos-step',k);else progGoal=cl(progGoal+k)};"""
)
replace(
    "if(ptr.size===2){const[a,b]=[...ptr.values()]",
    """if(embedded&&ptr.size===1){
  if(e.pointerType==='touch'&&Math.abs(dy)>=Math.abs(dx))send('cosmos-scroll',-dy);
 }
 if(ptr.size===2){const[a,b]=[...ptr.values()]"""
)
replace(
    "c.addEventListener('wheel',e=>{e.preventDefault();scrollBy(e.deltaY*.0005)},{passive:false});",
    """c.addEventListener('wheel',e=>{e.preventDefault();
 if(embedded)send('cosmos-scroll',e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1));
 else scrollBy(e.deltaY*.0005)},{passive:false});"""
)
replace(
    "addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='PageDown'||e.key===' ')scrollBy(.12);if(e.key==='ArrowUp'||e.key==='PageUp')scrollBy(-.12)});",
    """addEventListener('keydown',e=>{
 if(['ArrowDown','PageDown',' '].includes(e.key)){e.preventDefault();scrollBy(.12)}
 if(['ArrowUp','PageUp'].includes(e.key)){e.preventDefault();scrollBy(-.12)}
});"""
)
replace("renderer.render(scene,cam);requestAnimationFrame(frame)",
        "if(window.__cosmosVisible!==false)renderer.render(scene,cam);requestAnimationFrame(frame)")
replace("</body></html>", """<script>
addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||!e.data)return;
 if(e.data.type==='cosmos-progress'){
  progGoal=cl(e.data.progress);
  window.__cosmosVisible=e.data.visible;
  window.__cosmosExit=cl(e.data.exit||0);
 }
});
if(parent!==window)parent.postMessage({type:'cosmos-ready'},location.origin);
</script>
</body></html>""")
replace('cam.position.copy(dirv).multiplyScalar(d).add(target);cam.lookAt(target);',
        """cam.position.copy(dirv).multiplyScalar(d).add(target);cam.lookAt(target);
 // leaving Earth: slide the view down the globe until its bottom edge shows
 exNow+=((window.__cosmosExit||0)-exNow)*(still?1:.12);
 if(exNow>.001){const R=earth.mesh.geometry.parameters.radius,
   rp=innerHeight/2*Math.tan(Math.asin(Math.min(.99,R/d)))/Math.tan(cam.fov*Math.PI/360);
  cam.setViewOffset(innerWidth,innerHeight,0,sm(cl(exNow))*Math.max(0,rp-innerHeight*.14),innerWidth,innerHeight)}
 else if(cam.view&&cam.view.enabled)cam.clearViewOffset();""")
replace("let last=performance.now();", "let last=performance.now(),exNow=0;")
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(html, encoding="utf-8")
print("Prepared", destination)
