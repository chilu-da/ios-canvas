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
  const finished=new Promise<void>(r=>{resolve=r});
  const end=()=>{if(active){active=false;stop();resolve()}};
  const tick=(dt:number)=>{if(!active)return false;const moving=step(dt);if(!moving)end();return moving};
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
  return {cancel:end,finish:()=>{if(active){finishState();end()}},finished};
}

export function animatePreviewSlide(previous:HTMLElement, incoming:HTMLElement, push:boolean):GlassMotionHandle {
  const state={x:0,v:0};
  const paint=()=>{
    incoming.style.transform='translateX('+((push?100:-26)*(1-state.x))+'%)';
    previous.style.transform='translateX('+((push?-26:100)*state.x)+'%)';
  };
  paint();
  return driveMotion(dt=>{const moving=stepPreviewSlide(state,1,dt);paint();return moving},()=>{state.x=1;state.v=0;paint()});
}

export type PreviewAnchor={x:number;y:number;width:number;height:number;radius:number};
export function animatePreviewMorph(view:HTMLElement, anchor:PreviewAnchor, state:PreviewMorph, entering:boolean):GlassMotionHandle {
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
  };
  paint();
  return driveMotion(dt=>{const moving=stepPreviewMorph(state,goal,dt);paint();return moving},()=>{
    for(const spr of [state.open,state.cross,state.calm]){spr.x=goal;spr.v=0}paint();
  });
}
