// Interface transitions use the very same springs and clock as the bundled Liquid Glass UI.
import {
  MORPH, QUICK, SPRINGS, clamp, getGlassEngine, lerp, smooth, stepSpring, tempoOf,
  type Spring,
} from './components/liquid-glass/engine';

export type PreviewMorph = { open: Spring; cross: Spring; calm: Spring };
export function newPreviewMorph(value = 0): PreviewMorph {
  const state = () => ({ x: value, v: 0 });
  return { open: state(), cross: state(), calm: state() };
}
export function stepPreviewMorph(state: PreviewMorph, goal: number, dt: number): boolean {
  // GlassPopup's native morph uses these three springs, including the soft close.
  if (tempoOf() === 'quick') dt *= goal ? QUICK.morph.open : QUICK.morph.close;
  const back = { omega: MORPH.closeSpeed, zeta: 1 };
  const a = stepSpring(state.open, goal, goal ? {omega:MORPH.openSpeed,zeta:MORPH.openDamping} : back, dt);
  const b = stepSpring(state.cross, goal, goal ? {omega:MORPH.crossSpeed,zeta:MORPH.crossDamping} : back, dt);
  const c = stepSpring(state.calm, goal, goal ? {omega:MORPH.calmSpeed,zeta:1} : back, dt);
  return a || b || c;
}
export function stepPreviewSlide(state: Spring, target: number, dt: number) {
  // GlassLens/GlassTabs' shared selection slide: the true spring, not an approximate easing.
  return stepSpring(state,target,SPRINGS.slide,dt);
}
export type GlassMotionHandle = { cancel():void; finish():void; finished:Promise<void> };
function driveMotion(step:(dt:number)=>boolean, finishState:()=>void): GlassMotionHandle {
  let active=true, stop=()=>{}, resolve!:()=>void;
  let timer:ReturnType<typeof setTimeout>|undefined;
  const started=performance.now();
  let lastTick=started;
  const finished=new Promise<void>(r=>{resolve=r});
  const end=()=>{if(active){active=false;clearTimeout(timer);stop();resolve()}};
  const finish=()=>{if(active){finishState();end()}};
  // The vendor engine caps its shared frame delta to 1/30 s. Our analytic springs
  // can safely use wall time: dropped shader frames must not stretch a transition.
  // A bounded finish also releases inert/clip state if a renderer is heavily loaded.
  const tick=(dt:number)=>{
    if(!active)return false;
    const now=performance.now();
    if(now-started>=1800){finish();return false}
    const elapsed=Math.max(dt,(now-lastTick)/1000);
    lastTick=now;
    const moving=step(elapsed);
    if(!moving)end();
    return moving;
  };
  timer=setTimeout(finish,1800);
  let engine=null;try{engine=getGlassEngine()}catch{/* same spring on the 2D fallback */}
  if(engine)stop=engine.drive(tick);
  else{
    let raf=0,last=0;
    const frame=(now:number)=>{
      const dt=last?Math.min((now-last)/1000,1/30):1/60;
      last=now;if(tick(dt))raf=requestAnimationFrame(frame);
    };
    raf=requestAnimationFrame(frame);stop=()=>cancelAnimationFrame(raf);
  }
  return {cancel:end,finish,finished};
}

function glassBox(host:HTMLElement|undefined,x:number,y:number,w:number,h:number,r:number,opacity:number){
  if(!host)return;
  // Once the gel is nearly gone, stop allocating/repainting its optical canvas.
  // A large page morph can outgrow a useful lens; cap only this transient glass
  // surface's area, not the preview or any of the vendor's ordinary widgets.
  if(opacity<=.01||w<=1||h<=1){
    if(host.style.display!=='none'){host.style.display='none';host.dispatchEvent(new Event('glass-measure'))}
    return;
  }
  const opticalScale=Math.min(1,Math.sqrt(85000/Math.max(1,w*h)));
  const width=w*opticalScale,height=h*opticalScale;
  Object.assign(host.style,{display:'block',left:(x+(w-width)/2)+'px',top:(y+(h-height)/2)+'px',
    width:Math.max(1,width)+'px',height:Math.max(1,height)+'px',borderRadius:Math.min(Math.max(0,r),width/2,height/2)+'px',opacity:String(clamp(opacity,0,1))});
  // The shared engine measures the real optical box before it draws the frame.
  host.dispatchEvent(new Event('glass-measure'));
}
export function animatePreviewSlide(previous:HTMLElement, incoming:HTMLElement, push:boolean,glass?:HTMLElement):GlassMotionHandle {
  const state={x:0,v:0};
  const paint=()=>{
    incoming.style.transform='translateX('+((push?100:-26)*(1-state.x))+'%)';
    previous.style.transform='translateX('+((push?-26:100)*state.x)+'%)';
    // The moving clear glass lens appears at the advancing edge and grows across the
    // clipped device. Its body is an actual GlassLayer, not a painted gradient.
    const p=clamp(state.x,0,1),w=Math.max(incoming.parentElement?.clientWidth||incoming.clientWidth,1);
    const h=Math.max(incoming.parentElement?.clientHeight||incoming.clientHeight,1);
    const width=lerp(w*.14,w*.86,smooth(0,.86,p));
    const top=h*.075*(1-p);
    glassBox(glass,push?w-width:0,top,width,h-top*2,lerp(Math.min(width/2,44),18,p),.82*(1-smooth(.50,.85,p)));
  };
  paint();
  return driveMotion(dt=>{const moving=stepPreviewSlide(state,1,dt);paint();return moving},()=>{state.x=1;state.v=0;paint()});
}

export type PreviewAnchor={x:number;y:number;width:number;height:number;radius:number};
export function animatePreviewMorph(view:HTMLElement, anchor:PreviewAnchor, state:PreviewMorph, entering:boolean,glass?:HTMLElement):GlassMotionHandle {
  const goal=entering?1:0;
  const paint=()=>{
    // The button's box grows into the actual full-screen surface, following the two
    // differently damped morph sides. The content follows the original calm spring.
    const w=Math.max(view.clientWidth,1),h=Math.max(view.clientHeight,1);
    const sx=Math.max(.001,lerp(anchor.width/w,1,state.cross.x));
    const sy=Math.max(.001,lerp(anchor.height/h,1,state.open.x));
    const x=lerp(anchor.x,0,state.cross.x),y=lerp(anchor.y,0,state.open.x);
    const calm=clamp(state.calm.x,0,1);
    view.style.transformOrigin='0 0';
    view.style.transform='translate('+x+'px,'+y+'px) scale('+sx+','+sy+')';
    view.style.opacity=String(smooth(0,MORPH.contentFade,calm));
    view.style.borderRadius=(anchor.radius*(1-smooth(MORPH.cornersFrom,1,calm)))+'px';
    view.style.overflow='hidden';
    // A real, independently measured physical glass surface grows out of the control
    // above the transitioning content and disappears into the opaque full-screen view.
    // It has true pixel dimensions (not a scaled WebGL canvas), so the rim refracts
    // what's behind it throughout the morph.
    const radius=anchor.radius*(1-smooth(MORPH.cornersFrom,1,calm));
    glassBox(glass,x,y,w*sx,h*sy,radius,.96*(1-smooth(.43,.76,calm)));
  };
  paint();
  return driveMotion(dt=>{const moving=stepPreviewMorph(state,goal,dt);paint();return moving},()=>{
    for(const spr of [state.open,state.cross,state.calm]){spr.x=goal;spr.v=0}paint();
  });
}
