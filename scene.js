// Static SVG from the playground. Scope all references per mounted widget.
export function scene(root, prefix, seedMode) {
root.innerHTML = `<svg viewBox="0 0 420 288" aria-hidden="true">
<defs>
<linearGradient id="petal" x2="0" y2="1"><stop stop-color="#ffac96"/><stop offset="1" stop-color="#ed4934"/></linearGradient>
<filter id="grain"><feTurbulence baseFrequency=".6" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>
<g id="sun" transform="translate(358 150)">
<circle r="52" fill="#fff3aa" opacity=".24"/>
<circle r="40" fill="#fff3aa" opacity=".42"/>
<circle id="disc" r="30" fill="#ffcf70"/>
</g>
<g fill="#fff" opacity=".75"><path d="M22 79q3-13 21-13a23 23 0 0 1 44-5q18-4 25 18Z"/><path d="M317 96q9-15 26-11a18 18 0 0 1 34-4q17-1 23 15Z"/></g>
<path fill="#bfd891" d="M0 152Q100 146 223 222Q318 149 420 137V288H0"/>
<path fill="#83b578" d="M0 183Q130 154 420 245V288H0"/>
<path fill="#508f62" d="M0 267Q290 163 420 193V288H0"/>
<path fill="#306d50" d="M0 231Q213 195 420 260V288H0"/>
<g id="field"></g>
<ellipse cx="210" cy="239" rx="46" ry="6" fill="#174935" opacity=".55"/>
<g id="seed">
<g id="shell">
<path d="M211 189Q218 165 203 147" stroke="#205a39" stroke-width="5" fill="none"/>
<path fill="#388849" d="M212 166Q175 171 166 132Q209 128 212 166"/>
<path fill="#74ae37" d="M213 173Q217 132 259 140Q248 176 213 173"/>
<path d="M182 144Q198 151 211 166M239 150L214 172" stroke="#bde47d" stroke-width="2.5" fill="none"/>
<ellipse cx="210" cy="218" rx="41" ry="20" fill="#194b35" opacity=".3"/>
<g transform="rotate(-14 210 205)">
<ellipse cx="210" cy="205" rx="37" ry="30" fill="#659732"/>
<ellipse cx="210" cy="202" rx="36" ry="28" fill="#bbdf60"/>
<path d="M186 193Q194 184 205 184" stroke="#edffaf" stroke-width="6" stroke-linecap="round" fill="none"/>
</g>
<g fill="#213e25"><circle cx="197" cy="204" r="3"/><circle cx="223" cy="204" r="3"/></g>
<path d="M204 209Q210 217 216 209" stroke="#213e25" stroke-width="2.5" fill="none" stroke-linecap="round"/>
<path d="M159 178l-10-6m18-7-6-10m98 29 10-6" stroke="#fff9d1" stroke-width="4" stroke-linecap="round"/>
</g></g>
<g id="rain" fill="#42bde2" stroke="#197ba3" stroke-width="1.6"></g>
<g id="plant"><path d="M210 237 Q195 173 211 102" stroke="#19593e" stroke-width="7" fill="none" stroke-linecap="round"/>
<path fill="#297449" d="M205 205Q142 208 129 151Q195 151 205 205M205 184Q212 130 281 133Q262 188 205 184"/>
<path fill="none" stroke="#90bc6d" stroke-width="2" d="M151 167L204 204M257 147L205 184"/>
<g transform="translate(211 100)"><g id="flower"></g><g id="face"><circle r="21" fill="#ffcd54"/><path d="M-8 2Q0 13 8 2" fill="none" stroke="#603821" stroke-width="2"/><circle cx="-8" cy="-5" r="2"/><circle cx="8" cy="-5" r="2"/></g></g></g>
<g id="stars" fill="#fffbe0"></g>
<rect width="100%" height="100%" filter="url(#grain)" opacity=".105" style="mix-blend-mode:multiply"/>
</svg>`.replaceAll('id="','id="'+prefix).replaceAll('url(#','url(#'+prefix)
const get=id=>root.querySelector('[id="'+prefix+id+'"]')
function draw(id,n,fn){get(id).innerHTML=Array.from({length:n},(_,i)=>fn(i)).join('')}
draw('flower',11,i=>'<ellipse ry="38" rx="20" cy="-36" transform="rotate('+360*i/11+')" fill="url(#'+prefix+'petal)"/>')
draw('field',84,i=>{let x=i*163%420,y=222+i*37%66;if(x>156&&x<262)return '';return '<g transform="translate('+x+' '+y+') scale('+(0.4+i%5*.2)+')"><path d="M0 0q0-8 -4-14" stroke="#a5c979" fill="none"/><circle cx="-4" cy="-14" r="4" fill="'+['#fff5ce','#ffd159','#ff9875'][i%3]+'"/></g>'})
draw('stars',8,i=>'<path transform="translate('+(211+108*Math.cos(i*.785))+ ' '+(108+85*Math.sin(i*.785))+')" d="M0-11Q1 0 8 0Q0 1 0 11Q-1 0-8 0Q0-1 0-11"/>');
// Each droplet has a landing point, start time and scale. Progress drives
// both the fall and splash so releasing a hold clears the whole shower.
const drops = [[207,0,1],[162,.07,.85],[254,.14,1],[186,.22,.9],
               [286,.29,.8],[136,.35,1],[232,.42,.85],[268,.5,.95]]
draw('rain',drops.length,()=>`
  <g opacity="0">
    <g>
      <path d="M0-14C-2-8-8-3-8 2a8 8 0 0 0 16 0C8-3 2-8 0-14Z"/>
      <path d="M-4 0q-1 3 2 5" stroke="white" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    </g>
    <g stroke="#a7f1ff" stroke-linecap="round" stroke-width="4">
      <path d="M-6-3l-6-5M6-3l6-5"/>
    </g>
  </g>`)
const rain = get('rain')
function shower(p) {
  drops.forEach(([x,start,size],i)=>{
    const node = rain.children[i]
    const t = (p-start)/.28
    const visible = t>0 && t<1.25
    node.setAttribute('opacity',visible ? Math.min(1,t*6,(1.25-t)*4) : 0)
    if(!visible)return
    const fall = Math.min(1,t)
    const y = 48+178*fall*(.55+.45*fall)
    node.setAttribute('transform',`translate(${x+18*(1-fall)} ${y}) scale(${size})`)
    node.firstElementChild.setAttribute('display',t<1?'inline':'none')
    node.lastElementChild.setAttribute('transform',`scale(${Math.max(0,(t-1)*6)})`)
  })
}
function paint(p){

if(matchMedia('(prefers-reduced-motion:reduce)').matches&&p<1)p=0
// Follow the same progress as the plant, from the eastern hill to the western hill.
const t=!matchMedia('(prefers-reduced-motion:reduce)').matches ? p : null
const daylight=t===null ? 1 : 4*t*(1-t)
const x=t===null ? 329 : 358-296*t
const y=t===null ? 61 : 150+8*t-118*daylight
get('sun').setAttribute('transform',`translate(${x} ${y})`)
get('disc').setAttribute('fill',`rgb(255,${202+47*daylight},${100+109*daylight})`)
const seed=seedMode
get('seed').style.display=seed?'':'none'
const stage=(a,b)=>Math.max(0,Math.min(1,(p-a)/(b-a)))
shower(seed ? p : 0)
if(seed){
const size=1-stage(.22,.34), growth=stage(.28,.76)
get('shell').setAttribute('transform',`translate(210 232) rotate(${8*stage(.18,.28)*Math.sin(p*28)}) scale(${size}) translate(-210 -232)`)
get('plant').setAttribute('transform',`translate(210 237) scale(${growth}) translate(-210 -237)`)
get('flower').parentNode.setAttribute('transform',`translate(211 100) scale(${stage(.58,1)})`)
}else{
get('flower').parentNode.setAttribute('transform','translate(211 100)')
get('plant').setAttribute('transform','translate(0 '+(1-p)*52+') scale(1 '+(.78+.22*p)+')')
}
get('flower').setAttribute('transform','scale('+(.36+.64*p)+') rotate('+((p-1)*35)+')')
get('face').setAttribute('transform','scale(' + (.69+.31*p) + ')');get('stars').style.opacity=seed?stage(.8,1):p
}

paint(0)
return paint
}
