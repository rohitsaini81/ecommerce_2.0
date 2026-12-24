"use client";

import { useEffect, useRef, useState } from "react";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

export interface NewsPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  publishedAt: string;
}

export function NewsstandView({ articles }: { articles: NewsPost[] }) {
  const [activePost, setActivePost] = useState<NewsPost | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerGsap();
    if (!rootRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-news-rule]", {
        scaleX: 0,
        transformOrigin: "left",
        duration: 1.0,
        ease: WP_EASE.expo,
      });

      gsap.from("[data-news-hero]", {
        y: 36,
        opacity: 0,
        duration: 0.9,
        ease: WP_EASE.expo,
      });

      gsap.from("[data-news-card]", {
        clipPath: "inset(16% 0% 0% 0% round 20px)",
        y: 40,
        opacity: 0,
        stagger: 0.1,
        duration: 0.85,
        ease: WP_EASE.expo,
        scrollTrigger: {
          trigger: "[data-news-grid]",
          start: "top 82%",
          once: true,
        },
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!activePost || !modalRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      modalRef.current,
      { y: 40, opacity: 0, scale: 0.97 },
      { y: 0, opacity: 1, scale: 1, duration: 0.45, ease: WP_EASE.expo }
    );
  }, [activePost]);

  const [lead, ...rest] = articles;

  return (
    <main
      ref={rootRef}
      className="min-h-screen bg-[#f9f6ee] text-[#171614] pt-28 pb-24 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto">
        {/* Broadsheet Masthead */}
        <header className="mb-12">
          <div className="flex items-center justify-between text-[10px] font-brand-mono uppercase tracking-[0.25em] text-neutral-500 pb-3">
            <span>Issue No. 04</span>
            <span>World Peace Editorial</span>
            <span>Autumn / Winter &rsquo;26</span>
          </div>
          <div data-news-rule className="h-[2px] bg-[#171614] w-full" />
          <h1
            data-news-hero
            className="font-display font-black uppercase text-[clamp(3.2rem,9vw,7.5rem)] leading-[0.88] tracking-[-0.05em] text-center py-6"
          >
            Newstand
          </h1>
          <div data-news-rule className="h-[1px] bg-[#171614]/40 w-full" />
        </header>

        {/* Featured Lead Story */}
        {lead && (
          <article
            data-news-hero
            onClick={() => setActivePost(lead)}
            className="group grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-16 pb-16 border-b border-black/15 cursor-pointer"
          >
            <div className="lg:col-span-7 aspect-[16/10] rounded-3xl overflow-hidden bg-neutral-200 border border-black/10">
              <img
                src={lead.imageUrl}
                alt={lead.title}
                className="w-full h-full object-cover wp-img-zoom"
              />
            </div>
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-[#171614] text-[#c8ff00] text-[10px] font-brand-mono uppercase tracking-[0.2em] font-bold">
                Cover Story
              </span>
              <time className="block text-xs font-brand-mono text-neutral-500 uppercase tracking-widest">
                {new Date(lead.publishedAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
              <h2 className="font-display text-3xl sm:text-4xl font-black leading-[1.05] group-hover:text-[#1f4dff] transition-colors">
                {lead.title}
              </h2>
              <p className="text-neutral-600 leading-relaxed">{lead.excerpt}</p>
              <span className="inline-flex items-center gap-2 font-brand-mono text-xs font-bold uppercase tracking-widest border-b-2 border-[#171614] pb-1">
                Read Dispatch &rarr;
              </span>
            </div>
          </article>
        )}

        {/* Secondary Stories */}
        <div
          data-news-grid
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {rest.map((post) => (
            <article
              key={post.id}
              data-news-card
              onClick={() => setActivePost(post)}
              className="group bg-white rounded-3xl overflow-hidden border border-black/10 hover:border-black/30 transition-all cursor-pointer flex flex-col shadow-sm"
            >
              <div className="aspect-[16/11] w-full overflow-hidden bg-neutral-200">
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="w-full h-full object-cover wp-img-zoom"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <time className="text-[10px] font-brand-mono text-neutral-500 uppercase tracking-[0.2em]">
                    {new Date(post.publishedAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </time>
                  <h2 className="font-display text-2xl font-bold mt-2 leading-tight group-hover:text-[#1f4dff] transition-colors">
                    {post.title}
                  </h2>
                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>
                <span className="text-[11px] font-brand-mono uppercase tracking-widest font-bold text-[#171614]">
                  Read More &nearr;
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Story Reader Modal */}
      {activePost && (
        <div
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePost(null)}
        >
          <div
            ref={modalRef}
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full max-h-[88vh] overflow-y-auto bg-[#f9f6ee] rounded-[28px] shadow-2xl border border-black/15"
          >
            <div className="relative aspect-[16/9] overflow-hidden">
              <img
                src={activePost.imageUrl}
                alt={activePost.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                aria-label="Close reader"
                onClick={() => setActivePost(null)}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/75 text-white font-bold flex items-center justify-center cursor-pointer hover:bg-[#c8ff00] hover:text-black"
              >
                ✕
              </button>
            </div>
            <div className="p-7 sm:p-9 space-y-4">
              <time className="text-[11px] font-brand-mono uppercase tracking-[0.2em] text-neutral-500">
                {new Date(activePost.publishedAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
              <h2 className="font-display text-3xl font-black leading-tight">
                {activePost.title}
              </h2>
              <p className="text-neutral-700 font-medium">{activePost.excerpt}</p>
              <p className="text-neutral-600 leading-relaxed pt-2 border-t border-black/10">
                {activePost.content}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
