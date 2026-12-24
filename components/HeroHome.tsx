"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { brandSlides } from "@/lib/catalog";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  SplitText,
  WP_EASE,
} from "@/lib/gsap";
import { KineticMarquee, Magnetic } from "@/components/gsap/MotionPrimitives";

export function HeroHome() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const heroRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const mediaDeckRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const slideCount = brandSlides.length;

  useEffect(() => {
    registerGsap();
    if (!heroRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      let split: SplitText | null = null;
      if (headlineRef.current) {
        split = new SplitText(headlineRef.current, { type: "lines,words" });
        gsap.from(split.words, {
          yPercent: 115,
          opacity: 0,
          rotate: 2,
          stagger: 0.05,
          duration: 0.95,
          ease: WP_EASE.expo,
          delay: 0.1,
        });
      }

      gsap.from("[data-hero-fade]", {
        y: 26,
        opacity: 0,
        stagger: 0.1,
        duration: 0.85,
        ease: WP_EASE.expo,
        delay: 0.35,
      });

      if (mediaDeckRef.current) {
        gsap.from(mediaDeckRef.current, {
          clipPath: "inset(14% 0% 0% 0% round 28px)",
          scale: 1.06,
          opacity: 0,
          duration: 1.15,
          ease: WP_EASE.expo,
          delay: 0.25,
        });

        gsap.to(mediaDeckRef.current, {
          yPercent: 10,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      gsap.to("[data-hero-orb]", {
        y: -28,
        x: 18,
        duration: 5.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      return () => {
        split?.revert();
      };
    }, heroRef);

    return () => ctx.revert();
  }, []);

  // Animate active slide transition via GSAP clip-path + scale
  useEffect(() => {
    registerGsap();
    const activeSlide = slideRefs.current[activeIndex];
    if (!activeSlide || prefersReducedMotion()) return;

    gsap.fromTo(
      activeSlide,
      { clipPath: "inset(0% 0% 0% 100%)", scale: 1.08, opacity: 0.9 },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        scale: 1,
        opacity: 1,
        duration: 0.85,
        ease: WP_EASE.expo,
      }
    );

    const caption = activeSlide.querySelector("[data-slide-caption]");
    if (caption) {
      gsap.fromTo(
        caption,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, delay: 0.25, ease: WP_EASE.expo }
      );
    }

    if (progressBarRef.current) {
      gsap.killTweensOf(progressBarRef.current);
      gsap.fromTo(
        progressBarRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: isPaused ? 0 : 5, ease: "none" }
      );
    }
  }, [activeIndex, isPaused]);

  useEffect(() => {
    if (isPaused || slideCount <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slideCount);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused, slideCount]);

  const slideNext = () => setActiveIndex((prev) => (prev + 1) % slideCount);
  const slidePrev = () =>
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);

  return (
    <div className="w-full overflow-hidden">
      <section
        ref={heroRef}
        className="relative bg-[#0b0b0c] text-[#f7f5f0] min-h-[100svh] pt-28 pb-16 px-5 sm:px-8 flex flex-col justify-between overflow-hidden"
      >
        {/* Ambient acid-lime / cobalt glow orbs */}
        <div
          data-hero-orb
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#c8ff00]/18 blur-[120px] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 -left-24 w-[380px] h-[380px] rounded-full bg-[#1f4dff]/22 blur-[130px] pointer-events-none"
        />

        <div className="relative z-10 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center my-auto">
          {/* Left Typographic Stage */}
          <div className="lg:col-span-6 space-y-7">
            <div
              data-hero-fade
              className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/5 text-[11px] font-brand-mono uppercase tracking-[0.2em]"
            >
              <span className="w-2 h-2 rounded-full bg-[#c8ff00]" />
              Autumn / Winter &rsquo;26 Runway
            </div>

            <h1
              ref={headlineRef}
              className="font-display font-black text-[clamp(2.8rem,6.5vw,5.4rem)] leading-[0.94] tracking-[-0.045em] overflow-hidden"
            >
              Redefine your everyday silhouette.
            </h1>

            <p
              data-hero-fade
              className="text-sm sm:text-base text-white/65 max-w-md leading-relaxed font-brand-mono"
            >
              Architectural court sneakers, heavyweight organic cotton tees, and
              tailored studio layers engineered for city motion.
            </p>

            <div data-hero-fade className="flex flex-wrap items-center gap-4 pt-2">
              <Magnetic>
                <Link href="/items/all-items" className="wp-button-acid">
                  Shop Collection &rarr;
                </Link>
              </Magnetic>
              <Magnetic strength={0.18}>
                <Link
                  href="/about"
                  className="wp-button-ghost border-white/25 text-white hover:bg-white hover:text-black"
                >
                  Our Manifesto
                </Link>
              </Magnetic>
            </div>

            <div
              data-hero-fade
              className="grid grid-cols-3 gap-6 pt-6 border-t border-white/12 max-w-md font-brand-mono"
            >
              <div>
                <p className="text-xl sm:text-2xl font-bold text-[#c8ff00]">12+</p>
                <p className="text-[10px] uppercase tracking-widest text-white/50">
                  Silhouettes
                </p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold">24h</p>
                <p className="text-[10px] uppercase tracking-widest text-white/50">
                  Dispatch
                </p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold">4.8★</p>
                <p className="text-[10px] uppercase tracking-widest text-white/50">
                  Rated Fit
                </p>
              </div>
            </div>
          </div>

          {/* Right Animated Media Deck */}
          <div className="lg:col-span-6">
            <div
              ref={mediaDeckRef}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              className="relative aspect-[4/5] sm:aspect-[16/11] lg:aspect-[4/5] w-full rounded-[28px] overflow-hidden border border-white/15 bg-neutral-900 shadow-2xl"
            >
              {brandSlides.map((slide, index) => (
                <div
                  key={slide.imgURL}
                  ref={(el) => {
                    slideRefs.current[index] = el;
                  }}
                  style={{
                    zIndex: index === activeIndex ? 2 : 1,
                    opacity: index === activeIndex ? 1 : 0,
                  }}
                  className="absolute inset-0 will-change-transform"
                >
                  <img
                    src={slide.imgURL}
                    alt={slide.imgAlt}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div
                    data-slide-caption
                    className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex items-end justify-between gap-4"
                  >
                    <div>
                      <span className="text-[10px] font-brand-mono uppercase tracking-[0.22em] text-[#c8ff00]">
                        0{index + 1} / 0{slideCount}
                      </span>
                      <p className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                        {slide.title}
                      </p>
                      <p className="font-brand-mono text-xs text-white/75 mt-1">
                        {slide.about}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

              {/* Autoplay bar */}
              <div className="absolute top-0 inset-x-0 h-1 bg-white/15 z-20">
                <div
                  ref={progressBarRef}
                  className="h-full w-full bg-[#c8ff00] origin-left scale-x-0"
                />
              </div>

              {/* Prev / Next Controls */}
              <div className="absolute top-5 right-5 z-20 flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={slidePrev}
                  className="w-10 h-10 rounded-full bg-black/50 hover:bg-[#c8ff00] hover:text-black text-white backdrop-blur-md border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  &larr;
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={slideNext}
                  className="w-10 h-10 rounded-full bg-black/50 hover:bg-[#c8ff00] hover:text-black text-white backdrop-blur-md border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dual-direction Kinetic Marquee Strip */}
      <div className="bg-[#c8ff00] text-[#0b0b0c] py-4 border-y border-black font-brand-mono text-xs sm:text-sm font-black uppercase tracking-[0.2em]">
        <KineticMarquee
          speed={22}
          items={[
            "New Season Drop 04",
            "Free Shipping Over ₹100",
            "Code: WELCOME10",
            "Heavyweight Organic Cotton",
            "Court Footwear Engineered",
          ]}
        />
      </div>
    </div>
  );
}
