/*! Placecard — © 2026. All rights reserved. Proprietary.
 * This is a minified build delivered only to run the application in your browser.
 * Copying, redistribution, or reverse engineering of this bundle is not permitted. */
import{c as e,i as t,n,o as r,r as i}from"./pages-BtFRlV4G.js";var a=.1,o=1.25,s=64,c=40,l=220,u=.5,d=e=>Math.min(4,Math.max(a,e)),f=e=>e instanceof HTMLElement&&(e.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)),p=`
:host {
  --canvas-bg: #eef0f3;
  --canvas-dot: #c9ced6;
  --canvas-ink: #1d2733;
  --canvas-muted: #5b6673;
  --canvas-panel: #ffffff;
  --canvas-line: #d5dae1;
  --canvas-focus: #2563eb;
  --canvas-live: #15803d;
  display: block;
  position: relative;
  overflow: hidden;
  contain: strict;
  color: var(--canvas-ink);
  font: 13px/1.4 system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :host {
    --canvas-bg: #14181d;
    --canvas-dot: #2c333c;
    --canvas-ink: #e4e8ee;
    --canvas-muted: #9aa5b1;
    --canvas-panel: #1f252c;
    --canvas-line: #353d47;
    --canvas-focus: #7aa7ff;
    --canvas-live: #4ade80;
  }
}
.viewport {
  position: absolute;
  inset: 0;
  outline: none;
  touch-action: none;
  cursor: default;
  background-color: var(--canvas-bg);
  background-image: radial-gradient(circle, var(--canvas-dot) 1px, transparent 1.5px);
  background-size: var(--grid) var(--grid);
  background-position: var(--grid-x) var(--grid-y);
}
.viewport:focus-visible {
  box-shadow: inset 0 0 0 2px var(--canvas-focus);
}
.layer {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  will-change: transform;
}
.item {
  position: absolute;
}
.label {
  position: absolute;
  left: 0;
  bottom: 100%;
  padding-bottom: 16px;
  white-space: nowrap;
  color: var(--canvas-muted);
  font-weight: 500;
  user-select: none;
}
.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: 8px;
  padding: 0 6px;
  border: 1px solid var(--canvas-line);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.badge[data-live] {
  border-color: currentColor;
  color: var(--canvas-live);
}
.badge[data-live]::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.overlay {
  position: absolute;
  inset: 0;
  display: none;
  cursor: grab;
}
:host([panning]) .overlay,
:host([pan-ready]) .overlay {
  display: block;
}
:host([panning]) .overlay,
:host([panning]) .viewport {
  cursor: grabbing;
}
.controls {
  position: absolute;
  right: 16px;
  bottom: 16px;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border: 1px solid var(--canvas-line);
  border-radius: 10px;
  background: var(--canvas-panel);
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.08);
}
.controls button {
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.controls button:hover {
  background: var(--canvas-line);
}
.controls button:focus-visible {
  outline: 2px solid var(--canvas-focus);
  outline-offset: 1px;
}
.controls output {
  min-width: 48px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.hint {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
`,m=class extends HTMLElement{#e={x:0,y:0,zoom:1};#t=new Map;#n;#r;#i;#a;#o=0;#s=0;#c=!1;#l=!1;#u=new Map;#d=null;#f=null;#p=1;#m=new Set;#h={width:0,height:0};#g=new ResizeObserver(()=>{this.#h={width:this.clientWidth,height:this.clientHeight},this.#c||!this.#h.width||!this.#h.height||!this.#t.size?this.#w(this.#e):(this.#c=!0,this.#C(this.#v()))});constructor(){super();let e=this.attachShadow({mode:`open`});e.innerHTML=`<style>${p}</style>
<div class="viewport" part="viewport" tabindex="0" role="application" aria-roledescription="canvas" aria-label="Canvas" aria-describedby="hint">
  <div class="layer" part="layer"></div>
  <div class="overlay"></div>
</div>
<p class="hint" id="hint">Drag the background, or hold Space and drag, to pan. Scroll to pan, Control or Command with scroll to zoom. Arrow keys pan, plus and minus zoom, 0 resets, 1 fits all items.</p>
<div class="controls" role="toolbar" aria-label="Zoom">
  <button type="button" data-action="out" aria-label="Zoom out">−</button>
  <output aria-label="Zoom level" aria-live="polite">100%</output>
  <button type="button" data-action="in" aria-label="Zoom in">+</button>
  <button type="button" data-action="fit" aria-label="Fit all items">Fit</button>
</div>`,this.#n=e.querySelector(`.viewport`),this.#r=e.querySelector(`.layer`),this.#i=e.querySelector(`.overlay`),this.#a=e.querySelector(`output`),e.querySelector(`.controls`).addEventListener(`click`,e=>{let t=e.target.closest(`button`)?.dataset.action;t===`in`?this.zoomBy(o):t===`out`?this.zoomBy(1/o):t===`fit`&&this.fit()}),this.#n.addEventListener(`pointerdown`,this.#k),this.#n.addEventListener(`pointermove`,this.#j),this.#n.addEventListener(`pointerup`,this.#M),this.#n.addEventListener(`pointercancel`,this.#M),this.#n.addEventListener(`auxclick`,e=>e.button===1&&e.preventDefault()),this.#n.addEventListener(`wheel`,this.#N,{passive:!1}),this.#n.addEventListener(`keydown`,this.#I),this.#n.addEventListener(`gesturestart`,this.#P),this.#n.addEventListener(`gesturechange`,this.#F)}connectedCallback(){window.addEventListener(`keydown`,this.#L),window.addEventListener(`keyup`,this.#R),window.addEventListener(`blur`,this.#z),this.#g.observe(this),this.#T()}disconnectedCallback(){window.removeEventListener(`keydown`,this.#L),window.removeEventListener(`keyup`,this.#R),window.removeEventListener(`blur`,this.#z),this.#g.disconnect(),cancelAnimationFrame(this.#o),cancelAnimationFrame(this.#s)}get view(){return{...this.#e}}get items(){return[...this.#t.values()].map(e=>e.item)}get near(){return[...this.#m]}show(e){this.#c=!0,this.#C(e)}add(e){this.removeItem(e.id);let t=document.createElement(`div`);if(t.className=`item`,t.dataset.id=e.id,t.style.left=`${e.x}px`,t.style.top=`${e.y}px`,t.style.width=`${e.width}px`,t.style.height=`${e.height}px`,e.label){let n=document.createElement(`div`);n.className=`label`,n.textContent=e.label,t.append(n)}return t.append(e.content),this.#r.append(t),this.#t.set(e.id,{item:e,el:t}),this.#w(this.#e),t}mark(e,t,n=!1){let r=this.#t.get(e)?.el.querySelector(`.label`);if(!r)return;let i=r.querySelector(`.badge`);t?(i||(i=document.createElement(`span`),i.className=`badge`,r.append(i)),i.textContent=t,i.toggleAttribute(`data-live`,n)):i?.remove()}removeItem(e){this.#t.get(e)?.el.remove(),this.#t.delete(e),this.#m.delete(e)}panBy(e,t){this.#C({...this.#e,x:this.#e.x+e,y:this.#e.y+t})}zoomBy(e,t){this.#S(this.#y(this.#x().zoom*e,t,this.#x()))}zoomTo(e,t){this.#S(this.#y(e,t,this.#x()))}reset(){let e=this.#v(),t=this.clientWidth/2,n=this.clientHeight/2,r=(t-e.x)/e.zoom,i=(n-e.y)/e.zoom;this.#S({zoom:1,x:t-r,y:n-i})}fit(e=!1){this.#c=!0,e?this.#C(this.#v()):this.#S(this.#v())}#_(){let e=this.items;if(!e.length)return{x:0,y:0,width:0,height:0};let t=Math.min(...e.map(e=>e.x)),n=Math.min(...e.map(e=>e.y-(e.label?c:0))),r=Math.max(...e.map(e=>e.x+e.width)),i=Math.max(...e.map(e=>e.y+e.height));return{x:t,y:n,width:r-t,height:i-n}}#v(){let e=this.#_(),t=this.clientWidth,n=this.clientHeight;if(!e.width||!e.height||!t||!n)return{x:t/2,y:n/2,zoom:1};let r=d(Math.min(1,(t-96)/e.width,(n-96)/e.height));return{zoom:r,x:(t-e.width*r)/2-e.x*r,y:(n-e.height*r)/2-e.y*r}}#y(e,t,n){let r=d(e),i=t??{x:this.clientWidth/2,y:this.clientHeight/2},a=r/n.zoom;return{zoom:r,x:i.x-(i.x-n.x)*a,y:i.y-(i.y-n.y)*a}}#b=null;#x=()=>this.#b??this.#e;#S(e){if(cancelAnimationFrame(this.#s),matchMedia(`(prefers-reduced-motion: reduce)`).matches)return this.#C(e);let t={...this.#e};this.#b=e;let n,r=i=>{n??=i;let a=Math.min(1,(i-n)/l),o=1-(1-a)**3,s=Math.exp(Math.log(t.zoom)+(Math.log(e.zoom)-Math.log(t.zoom))*o),c=t.zoom===e.zoom?o:(s-t.zoom)/(e.zoom-t.zoom);this.#w({zoom:s,x:t.x+(e.x-t.x)*c,y:t.y+(e.y-t.y)*c}),a<1?this.#s=requestAnimationFrame(r):this.#b=null};this.#s=requestAnimationFrame(r)}#C(e){cancelAnimationFrame(this.#s),this.#b=null,this.#w(e)}#w(e){this.#e={...e,zoom:d(e.zoom)},this.#o||=requestAnimationFrame(()=>this.#T())}#T(){this.#o=0;let{x:e,y:t,zoom:n}=this.#e;this.#r.style.transform=`translate(${e}px, ${t}px) scale(${n})`;let r=24*n;this.#n.style.setProperty(`--grid`,`${r}px`),this.#n.style.setProperty(`--grid-x`,`${e%r}px`),this.#n.style.setProperty(`--grid-y`,`${t%r}px`);let i=`${Math.round(n*100)}%`;this.#a.value!==i&&(this.#a.value=i),this.dispatchEvent(new CustomEvent(`canvas-view`,{detail:this.view})),this.#E()}#E(){let{width:e,height:t}=this.#h;if(!e||!t)return;let{x:n,y:r,zoom:i}=this.#e,a=(-e*u-n)/i,o=(-t*u-r)/i,s=(e*1.5-n)/i,l=(t*1.5-r)/i,d=[],f=new Set(this.#m);for(let[e,{item:t}]of this.#t)t.x<s&&t.x+t.width>a&&t.y-c<l&&t.y+t.height>o&&(f.delete(e),this.#m.has(e)||(this.#m.add(e),d.push(e)));for(let e of f)this.#m.delete(e);if(!d.length&&!f.size)return;let p={entered:d,left:[...f],zoom:i};this.dispatchEvent(new CustomEvent(`canvas-near`,{detail:p}))}#D(e){let t=this.getBoundingClientRect();return{x:e.clientX-t.left,y:e.clientY-t.top}}#O(e){let t=e.composedPath()[0];return t===this.#n||t===this.#r||t===this.#i}#k=e=>{let t=e.button===1;(t||e.button===0)&&(t||this.#l||this.#O(e))&&(e.preventDefault(),this.#n.focus({preventScroll:!0}),this.#n.setPointerCapture(e.pointerId),this.#u.set(e.pointerId,this.#D(e)),cancelAnimationFrame(this.#s),this.#b=null,this.#u.size===2?(this.#d=null,this.#f=this.#A()):this.#d={id:e.pointerId,...this.#D(e)},this.toggleAttribute(`panning`,!0))};#A(){let[e,t]=[...this.#u.values()];return{distance:Math.hypot(e.x-t.x,e.y-t.y)||1,x:(e.x+t.x)/2,y:(e.y+t.y)/2}}#j=e=>{if(!this.#u.has(e.pointerId))return;let t=this.#D(e);if(this.#u.set(e.pointerId,t),this.#f&&this.#u.size>=2){let e=this.#A(),t=this.#y(this.#e.zoom*(e.distance/this.#f.distance),e,this.#e);this.#w({...t,x:t.x+e.x-this.#f.x,y:t.y+e.y-this.#f.y}),this.#f=e}else this.#d&&this.#d.id===e.pointerId&&(this.#w({...this.#e,x:this.#e.x+t.x-this.#d.x,y:this.#e.y+t.y-this.#d.y}),this.#d={id:e.pointerId,...t})};#M=e=>{if(!this.#u.delete(e.pointerId))return;this.#n.hasPointerCapture(e.pointerId)&&this.#n.releasePointerCapture(e.pointerId),this.#f=null;let[t]=[...this.#u];this.#d=t?{id:t[0],...t[1]}:null,this.#u.size||this.toggleAttribute(`panning`,!1)};#N=e=>{e.preventDefault();let t=e.deltaMode===1?16:e.deltaMode===2?this.clientHeight:1;if(e.ctrlKey||e.metaKey){let n=Math.exp(-e.deltaY*t/300);this.#C(this.#y(this.#e.zoom*n,this.#D(e),this.#e));return}let n=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX,r=e.shiftKey&&!e.deltaX?0:e.deltaY;this.#C({...this.#e,x:this.#e.x-n*t,y:this.#e.y-r*t})};#P=e=>{e.preventDefault(),this.#p=1};#F=e=>{let t=e;e.preventDefault();let n=t.scale/this.#p;this.#p=t.scale,this.#C(this.#y(this.#e.zoom*n,this.#D(t),this.#e))};#I=e=>{if(e.target!==this.#n||e.altKey||e.ctrlKey||e.metaKey)return;let t=e.shiftKey?256:s,n={ArrowLeft:[t,0],ArrowRight:[-t,0],ArrowUp:[0,t],ArrowDown:[0,-t]}[e.key];if(n){let e=this.#x();this.#S({...e,x:e.x+n[0],y:e.y+n[1]})}else if(e.key===`+`||e.key===`=`)this.zoomBy(o);else if(e.key===`-`||e.key===`_`)this.zoomBy(1/o);else if(e.key===`0`)this.reset();else if(e.key===`1`)this.fit();else return;e.preventDefault()};#L=e=>{e.code!==`Space`||f(e.composedPath()[0]??null)||e.composedPath()[0]instanceof HTMLButtonElement||(e.preventDefault(),this.#l||(this.#l=!0,this.toggleAttribute(`pan-ready`,!0)))};#R=e=>{e.code===`Space`&&(this.#l=!1,this.toggleAttribute(`pan-ready`,!1))};#z=()=>{this.#l=!1,this.toggleAttribute(`pan-ready`,!1)}};customElements.get(`explode-canvas`)||customElements.define(`explode-canvas`,m);var h=`/pass/`,g=`mock-runner:explode-view`,_=.55,v=.45,y=8,b=document.querySelector(`explode-canvas`),x=new URLSearchParams(location.search).get(`as`),S=matchMedia(`(prefers-color-scheme: dark)`),C=()=>S.matches?`dark`:`light`,w=()=>new Promise(e=>requestAnimationFrame(()=>e())),T=new Map,E=`2x`;function D(e,t){let n=document.createElement(`div`);return n.tabIndex=0,n.setAttribute(`role`,`group`),n.setAttribute(`aria-label`,`Dashboard at ${e} by ${t}`),Object.assign(n.style,{position:`relative`,width:`100%`,height:`100%`,overflow:`hidden`,borderRadius:`28px`,background:`#000`,boxShadow:`0 0 0 8px #1b1f24, 0 0 0 9px #3a4048, 0 24px 48px rgb(0 0 0 / 0.25)`}),n}var O=(e,t)=>{let n=e[C()][t];return`${h}${i}/${n.file}?v=${n.hash}`};async function k(t){for(;;){let n=t.contentDocument;if(n&&n.URL!==`about:blank`&&e(n))return;await w()}}function A(e){return e.live??=(async()=>{let{frame:n}=e;b.mark(n.id,`Loading`);let i=document.createElement(`iframe`);i.src=`${h}${t}/${r(n.route,n.as??x,n.open)}`,i.title=`Dashboard at ${n.width} by ${n.height}, signed in`,i.width=String(n.width),i.height=String(n.height),Object.assign(i.style,{display:`block`,width:`100%`,height:`100%`,border:`0`,background:`#fff`}),e.phone.prepend(i),await k(i),e.image?.remove(),e.image=null,b.mark(n.id,`Live`,!0)})(),e.live}function j(e){let{shots:t}=e.frame;if(e.live||!t)return;if(!e.image){let t=document.createElement(`img`);t.alt=`Still of the dashboard at ${e.frame.width} by ${e.frame.height}`,t.width=e.frame.width,t.height=e.frame.height,t.draggable=!1,t.decoding=`async`,Object.assign(t.style,{position:`absolute`,inset:`0`,display:`block`,width:`100%`,height:`100%`}),e.image=t,e.phone.append(t)}let n=O(t,E),r=e.image;if(r.dataset.want===n)return;if(r.dataset.want=n,!r.getAttribute(`src`)){r.src=n;return}let i=new Image;i.src=n,i.decode().catch(()=>void 0).then(()=>{r.dataset.want===n&&(r.src=n)})}function M(e){e.image?.remove(),e.image=null}var N=[],P=null;function F(){let e=b.near.map(e=>T.get(e)).filter(e=>!!e).filter(e=>!e.frame.shots&&!e.live),t=[...T.values()].filter(e=>e.live&&!e.woken).length,n=Math.max(0,y-t-N.length),{x:r,y:i,zoom:a}=b.view,o=b.clientWidth/2,s=b.clientHeight/2,c=e=>Math.hypot(r+(e.frame.x+e.frame.width/2)*a-o,i+(e.frame.y+e.frame.height/2)*a-s);for(let t of e.sort((e,t)=>c(e)-c(t)).slice(0,n))N.includes(t)||(b.mark(t.frame.id,`Queued`),N.push(t));P??=(async()=>{for(let e=N.shift();e;e=N.shift())await A(e);P=null})()}function I(e){let t=D(e.width,e.height),n={frame:e,phone:t,image:null,live:null,woken:!1},r=()=>{n.woken=!0,A(n)};t.addEventListener(`pointermove`,e=>{(e.movementX||e.movementY)&&r()}),t.addEventListener(`focusin`,r),T.set(e.id,n),b.add({id:e.id,x:e.x,y:e.y,width:e.width,height:e.height,label:e.label,content:t})}function L(e){let t=new Set(e.frames.map(e=>e.id));for(let[e]of T)t.has(e)||(b.removeItem(e),T.delete(e));for(let t of e.frames){let e=T.get(t.id),n=e&&(e.frame.x!==t.x||e.frame.y!==t.y||e.frame.width!==t.width||e.frame.height!==t.height||e.frame.route!==t.route);!e||n?(e&&b.removeItem(t.id),I(t)):e.frame=t}let n=new Set(b.near);for(let[e,t]of T)n.has(e)&&j(t);F()}async function R(){let e=await fetch(`${h}${n}`,{cache:`no-cache`}).catch(()=>null);return!e?.ok||!e.headers.get(`content-type`)?.includes(`json`)?null:await e.json().catch(()=>null)}function z(){try{let e=sessionStorage.getItem(g);return sessionStorage.removeItem(g),e?JSON.parse(e):null}catch{return null}}var B=e=>e>_?`2x`:e<v?`1x`:E;b.addEventListener(`canvas-near`,e=>{let{entered:t,left:n}=e.detail;for(let e of n){let t=T.get(e);t&&M(t)}for(let e of t){let t=T.get(e);t&&j(t)}t.length&&F()}),b.addEventListener(`canvas-view`,e=>{let{zoom:t}=e.detail,n=B(t);if(n!==E){E=n;for(let e of b.near){let t=T.get(e);t?.image&&j(t)}}}),S.addEventListener(`change`,()=>{for(let e of T.values())e.image&&j(e)});var V=z();V&&b.show(V);var H=await R();H&&L(H),!V&&b.clientWidth&&b.clientHeight&&b.fit(!0);