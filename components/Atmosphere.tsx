'use client';

import {useEffect, useRef, useState} from 'react';
import {useReducedMotion} from 'framer-motion';
import {Pause, Play, Volume2, VolumeX} from 'lucide-react';

export function HeroAtmosphere(){
  const ref=useRef<HTMLDivElement>(null);
  const reduce=useReducedMotion();
  useEffect(()=>{
    const hero=ref.current?.closest<HTMLElement>('.hero');
    if(!hero || reduce || !matchMedia('(pointer:fine)').matches) return;
    let frame=0, x=0, y=0, tx=0, ty=0;
    const tick=()=>{
      x+=(tx-x)*.075; y+=(ty-y)*.075;
      hero.style.setProperty('--cloud-x',`${x*20}px`);
      hero.style.setProperty('--cloud-y',`${y*10}px`);
      hero.style.setProperty('--sky-x',`${x*5}px`);
      hero.style.setProperty('--sky-y',`${y*3}px`);
      if(Math.abs(tx-x)+Math.abs(ty-y)>.002) frame=requestAnimationFrame(tick); else frame=0;
    };
    const start=()=>{if(!frame)frame=requestAnimationFrame(tick)};
    const move=(e:PointerEvent)=>{const b=hero.getBoundingClientRect();tx=(e.clientX-b.left)/b.width*2-1;ty=(e.clientY-b.top)/b.height*2-1;start()};
    const reset=()=>{tx=0;ty=0;start()};
    hero.addEventListener('pointermove',move);hero.addEventListener('pointerleave',reset);
    return()=>{cancelAnimationFrame(frame);hero.removeEventListener('pointermove',move);hero.removeEventListener('pointerleave',reset);['--cloud-x','--cloud-y','--sky-x','--sky-y'].forEach(p=>hero.style.removeProperty(p))};
  },[reduce]);
  return <div ref={ref} className="night-sky" aria-hidden="true">{Array.from({length:62},(_,i)=><i key={i} className="sky-star" style={{left:`${(i*37.71+7)%100}%`,top:`${(i*19.37+3)%76}%`,width:i%9===0?3:1.5,height:i%9===0?3:1.5,animationDelay:`-${i%11}s`,animationDuration:`${5+i%5}s`}}/>)}<span className="shooting-star"/><span className="shooting-star second-shooting"/></div>;
}

export function HeroVideo(){
  const ref=useRef<HTMLVideoElement>(null);
  const reduce=useReducedMotion();
  const [muted,setMuted]=useState(true);
  const [paused,setPaused]=useState(false);

  useEffect(()=>{
    const v=ref.current;
    if(!v) return;
    // Set both DOM property and attribute so iOS Safari allows muted inline autoplay reliably.
    v.defaultMuted=true;
    v.muted=true;
    v.setAttribute('muted','');
    v.setAttribute('playsinline','');
    v.setAttribute('webkit-playsinline','');
    if(reduce){v.pause();setPaused(true);return;}
    const p=v.play();
    if(p&&typeof p.catch==='function') p.catch(()=>setPaused(true));
  },[reduce]);

  const toggleMute=()=>{
    const v=ref.current;
    if(!v) return;
    const next=!muted;
    v.muted=next;
    setMuted(next);
    if(paused){
      v.play().then(()=>setPaused(false)).catch(()=>{});
    }
  };

  const togglePlay=()=>{
    const v=ref.current;
    if(!v) return;
    if(v.paused){
      v.play().then(()=>setPaused(false)).catch(()=>{});
    }else{
      v.pause();
      setPaused(true);
    }
  };

  return (
    <>
      <div className="hero-video-bg" aria-hidden="true">
        {reduce ? (
          <img
            className="hero-still-frame"
            src="/clear-sky.webp"
            alt=""
            decoding="async"
          />
        ) : (
          <video
            ref={ref}
            src="/hero-bg.mp4"
            poster="/clear-sky.webp"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
        )}
        <span className="hero-video-scrim"/>
      </div>
      {!reduce && (
        <div className="hero-video-controls" role="group" aria-label="Background video controls">
          <button type="button" onClick={toggleMute} aria-label={muted?'Unmute background video':'Mute background video'} title={muted?'Turn sound on':'Mute'}>
            {muted?<VolumeX size={15}/>:<Volume2 size={15}/>}
            <span className="mono">{muted?'SOUND':'MUTE'}</span>
          </button>
          <button type="button" onClick={togglePlay} aria-label={paused?'Play background video':'Pause background video'} title={paused?'Play':'Pause'}>
            {paused?<Play size={15} fill="currentColor"/>:<Pause size={15}/>}
          </button>
        </div>
      )}
    </>
  );
}

export function EdgeBlur(){
  const [active,setActive]=useState(false);
  useEffect(()=>{let frame=0;const update=()=>{frame=0;setActive(window.scrollY>80 && window.scrollY+window.innerHeight<document.documentElement.scrollHeight-36)};const scroll=()=>{if(!frame)frame=requestAnimationFrame(update)};update();window.addEventListener('scroll',scroll,{passive:true});return()=>{window.removeEventListener('scroll',scroll);cancelAnimationFrame(frame)}},[]);
  return <div className={`edge-blur ${active?'is-active':''}`} aria-hidden="true">{[1,2,4,8,16].map((blur,i)=><div key={blur} style={{backdropFilter:`blur(${blur}px)`,WebkitBackdropFilter:`blur(${blur}px)`,maskImage:`linear-gradient(to bottom, transparent ${i*16}%, black ${i*16+20}%)`,WebkitMaskImage:`linear-gradient(to bottom, transparent ${i*16}%, black ${i*16+20}%)`}}/>)}</div>;
}
