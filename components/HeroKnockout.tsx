'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export default function HeroKnockout() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const maskGroupRef = useRef<SVGGElement>(null);
  const line1Ref = useRef<SVGTextElement>(null);
  const line2Ref = useRef<SVGTextElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ambientVideoRef = useRef<HTMLVideoElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const maskSvgRef = useRef<SVGSVGElement>(null);
  const goodIdeasRef = useRef<HTMLParagraphElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const videoActiveRef = useRef(false);

  const [isReduced, setIsReduced] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqMobile = window.matchMedia('(max-width: 768px)');
    const update = () => {
      setIsReduced(mqReduced.matches);
      setIsMobile(mqMobile.matches);
    };
    update();
    mqReduced.addEventListener('change', update);
    mqMobile.addEventListener('change', update);
    return () => {
      mqReduced.removeEventListener('change', update);
      mqMobile.removeEventListener('change', update);
    };
  }, []);

  // Keep both main and ambient videos paused at frame 0 on load; prime muted inline flags for iOS Safari.
  useEffect(() => {
    if (isReduced) return;
    const prime = (v: HTMLVideoElement | null) => {
      if (!v) return;
      v.defaultMuted = true;
      v.muted = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.pause();
      try {
        v.currentTime = 0;
      } catch {
        // Ignore if metadata isn't ready yet.
      }
    };
    const main = videoRef.current;
    const amb = ambientVideoRef.current;
    prime(main);
    prime(amb);
    if (!main || !amb) return;

    const syncTime = () => {
      if (Math.abs(amb.currentTime - main.currentTime) > 0.1) {
        try {
          amb.currentTime = main.currentTime;
        } catch {
          // Ignore seek errors before metadata is loaded.
        }
      }
    };
    const onPlay = () => {
      syncTime();
      const p = amb.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };
    const onPause = () => {
      amb.pause();
      syncTime();
    };
    const onSeeked = () => syncTime();

    main.addEventListener('play', onPlay);
    main.addEventListener('pause', onPause);
    main.addEventListener('seeked', onSeeked);
    main.addEventListener('timeupdate', syncTime);
    return () => {
      main.removeEventListener('play', onPlay);
      main.removeEventListener('pause', onPause);
      main.removeEventListener('seeked', onSeeked);
      main.removeEventListener('timeupdate', syncTime);
    };
  }, [isReduced, isMobile]);

  useEffect(() => {
    if (isReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    const maskGroup = maskGroupRef.current;
    const line2 = line2Ref.current;
    const videoWrap = videoWrapRef.current;
    const maskSvg = maskSvgRef.current;
    const goodIdeas = goodIdeasRef.current;
    const meta = metaRef.current;
    const cue = cueRef.current;

    if (!wrapper || !stage || !maskGroup || !line2 || !videoWrap || !maskSvg || !goodIdeas) return;

    const mm = gsap.matchMedia();

    const buildTimeline = (mobile: boolean) => {
      // Aim zoom squarely into the solid vertical bar of "I" in "MOTION" (char index 3)
      // so the cutout expands cleanly into 100% video with zero counter-hole islands.
      const vbW = mobile ? 430 : 1440;
      const vbH = mobile ? 844 : 900;
      let originX = vbW / 2;
      let originY = vbH / 2 + (mobile ? 46 : 70);
      try {
        const ext = line2.getExtentOfChar(3);
        originX = ext.x + ext.width / 2;
        originY = ext.y + ext.height / 2;
      } catch {
        // Fallback keeps origin centered inside the wordmark.
      }

      const initialShiftY = mobile ? 36 : 58;
      const zoomScale = mobile ? 76 : 68;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrapper,
          start: 'top top',
          end: 'bottom top',
          pin: stage,
          pinSpacing: false,
          scrub: 0.45,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const v = videoRef.current;
            const amb = ambientVideoRef.current;
            if (!v) return;
            // Start playing fresh from 0s right when GOOD IDEAS. fades out and GREAT MOTION centers.
            if (self.progress >= 0.12 && !videoActiveRef.current) {
              videoActiveRef.current = true;
              if (v.currentTime > 0.25 && v.paused) {
                v.currentTime = 0;
                if (amb) amb.currentTime = 0;
              }
              v.muted = true;
              if (amb) amb.muted = true;
              const p1 = v.play();
              if (p1 && typeof p1.catch === 'function') p1.catch(() => {});
              if (amb) {
                const p2 = amb.play();
                if (p2 && typeof p2.catch === 'function') p2.catch(() => {});
              }
            } else if (self.progress < 0.08 && videoActiveRef.current) {
              videoActiveRef.current = false;
              v.pause();
              if (amb) amb.pause();
              try {
                v.currentTime = 0;
                if (amb) amb.currentTime = 0;
              } catch {
                // Ignore if media metadata isn't ready yet.
              }
            }
          },
        },
      });

      // Set starting state explicitly so reversing back to scroll 0 is always pixel-exact.
      // Never apply GSAP scale/translate to stage, videoWrap, or the video elements themselves.
      gsap.set(goodIdeas, { opacity: 1, y: 0 });
      gsap.set([meta, cue], { opacity: 1, y: 0 });
      gsap.set(videoWrap, { opacity: 0 });
      gsap.set(maskSvg, { opacity: 1 });
      gsap.set(maskGroup, { y: initialShiftY, scale: 1, svgOrigin: `${originX} ${originY}` });

      // Beat 1 (0.00 -> 0.17):
      // "GOOD IDEAS." fades out completely, "GREAT MOTION" centers, and hero-bg.mp4 lights up inside the letters.
      tl.to(
        [meta, cue],
        { opacity: 0, y: -18, duration: 0.11, ease: 'power2.out' },
        0
      );
      tl.to(
        goodIdeas,
        { opacity: 0, y: -32, duration: 0.15, ease: 'power2.out' },
        0
      );
      tl.to(
        maskGroup,
        { y: 0, duration: 0.16, ease: 'power2.inOut' },
        0
      );
      tl.to(
        videoWrap,
        { opacity: 1, duration: 0.14, ease: 'power2.out' },
        0.02
      );

      // Beat 2 (0.17 -> 0.45):
      // Scale letters up until we pass cleanly through them into full-bleed sharp-cornered video.
      tl.to(
        maskGroup,
        {
          scale: zoomScale,
          svgOrigin: `${originX} ${originY}`,
          duration: 0.28,
          ease: 'power2.in',
        },
        0.17
      );
      tl.to(
        maskSvg,
        {
          opacity: 0,
          duration: 0.08,
          ease: 'power1.out',
        },
        0.38
      );

      // Beat 3 (0.45 -> 0.68): Full-bleed video hold (~0.5–0.7 screen of scroll, zero text/mask).
      // Beat 4 (0.68 -> 1.00): FeaturedPlayer ("In the spotlight / 01 Motion Reel / Made to move")
      // sits immediately below the wrapper and slides straight up OVER the still-pinned video!
      tl.to({}, { duration: 0.55 }, 0.45);
    };

    mm.add('(min-width: 769px)', () => buildTimeline(false));
    mm.add('(max-width: 768px)', () => buildTimeline(true));

    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 160);

    return () => {
      window.clearTimeout(refreshTimer);
      mm.revert();
    };
  }, [isReduced, isMobile]);

  // Only reduced-motion gets the simple static version.
  if (isReduced) {
    return (
      <section className="hero-ko-reduced" aria-label="Hero">
        <div className="hero-ko-meta mono">
          <span>INDEPENDENT MOTION DESIGNER</span>
          <span>WORKING WORLDWIDE</span>
        </div>
        <div className="hero-ko-reduced-body">
          <p className="hero-ko-kicker">GOOD IDEAS.</p>
          <h1 className="hero-ko-reduced-title">
            <span>GREAT</span>
            <span>MOTION</span>
          </h1>
          <p className="hero-ko-reduced-lead">
            I turn complex products and good stories into motion you can’t scroll past.
          </p>
          <Link className="button button-lime" href="/work">
            Explore my work <ArrowDown size={18} />
          </Link>
        </div>
      </section>
    );
  }

  const vbW = isMobile ? 430 : 1440;
  const vbH = isMobile ? 844 : 900;
  const line1Y = isMobile ? 392 : 418;
  const line2Y = isMobile ? 486 : 658;
  const svgClass = isMobile ? 'hero-ko-svg-text hero-ko-svg-text-mobile' : 'hero-ko-svg-text';
  const pad = 4000;

  return (
    <div ref={wrapperRef} className="hero-ko-wrapper">
      <section ref={stageRef} className="hero-ko-stage" aria-label="Hero">
        {/* Crisp white letter ink backing shown at t=0 before video fades in inside the letters */}
        <div className="hero-ko-ink-back" aria-hidden="true" />

        {/* Full-bleed muted video: synced blurred cover backdrop + uncropped contain foreground */}
        <div ref={videoWrapRef} className="hero-ko-video-wrap" aria-hidden="true">
          <video
            ref={ambientVideoRef}
            className="hero-ko-video-ambient"
            src="/hero-bg.mp4"
            poster="/clear-sky.webp"
            muted
            loop
            playsInline
            preload="auto"
          />
          <video
            ref={videoRef}
            className="hero-ko-video-main"
            src="/hero-bg.mp4"
            poster="/clear-sky.webp"
            muted
            loop
            playsInline
            preload="auto"
          />
        </div>

        {/* Near-black solid overlay with SVG text cutout mask */}
        <svg
          ref={maskSvgRef}
          className="hero-ko-mask-svg"
          viewBox={`0 0 ${vbW} ${vbH}`}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <mask
              id="hero-seq-mask"
              maskUnits="userSpaceOnUse"
              x={-pad}
              y={-pad}
              width={vbW + pad * 2}
              height={vbH + pad * 2}
            >
              <rect x={-pad} y={-pad} width={vbW + pad * 2} height={vbH + pad * 2} fill="white" />
              <g ref={maskGroupRef}>
                <text
                  ref={line1Ref}
                  x={vbW / 2}
                  y={line1Y}
                  textAnchor="middle"
                  fill="black"
                  className={svgClass}
                >
                  GREAT
                </text>
                <text
                  ref={line2Ref}
                  x={vbW / 2}
                  y={line2Y}
                  textAnchor="middle"
                  fill="black"
                  className={svgClass}
                >
                  MOTION
                </text>
              </g>
            </mask>
          </defs>
          <rect
            x={-pad}
            y={-pad}
            width={vbW + pad * 2}
            height={vbH + pad * 2}
            className="hero-ko-solid-dark"
            mask="url(#hero-seq-mask)"
          />
        </svg>

        <h1 className="sr-only">GOOD IDEAS. GREAT MOTION.</h1>

        <div ref={metaRef} className="hero-ko-meta mono">
          <span>INDEPENDENT MOTION DESIGNER</span>
          <span>WORKING WORLDWIDE</span>
        </div>

        <p ref={goodIdeasRef} className="hero-ko-good-ideas">
          GOOD IDEAS.
        </p>

        <div ref={cueRef} className="hero-ko-cue mono">
          <span>SCROLL TO ENTER</span>
          <ArrowDown size={14} />
        </div>
      </section>
    </div>
  );
}
