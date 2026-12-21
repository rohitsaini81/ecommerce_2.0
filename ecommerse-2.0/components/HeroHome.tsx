"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { brandSlides } from "@/lib/catalog";

interface HeroTemplateProps {
  text1: string;
  text2: string;
  buttonLabel?: string;
  buttonHref?: string;
  marginTop?: number;
}

function HeroTemplate({
  text1,
  text2,
  buttonLabel,
  buttonHref = "/items/all-items",
  marginTop = 0,
}: HeroTemplateProps) {
  return (
    <section
      className="flex flex-col items-center justify-center text-center px-6 py-12 gap-3"
      style={{ marginTop }}
    >
      <h1 className="font-brand-mono text-xl sm:text-3xl font-semibold text-neutral-900 max-w-2xl leading-snug">
        {text1}
      </h1>
      <p className="font-brand-mono text-sm sm:text-base text-neutral-600 max-w-xl">
        {text2}
      </p>
      {buttonLabel ? (
        <Link href={buttonHref} className="wp-button mt-3">
          {buttonLabel}
        </Link>
      ) : (
        <hr className="w-24 border-t border-neutral-300 mt-4" />
      )}
    </section>
  );
}

export function HeroHome() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slideCount = brandSlides.length;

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
    <div className="flex flex-col w-full pt-4">
      <HeroTemplate
        text1="Shop the Latest Trends and Redefine Your Style Today."
        text2="Browse Our Shop"
      />

      <div
        className="container__slider wp-box-shadow"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {brandSlides.map((slide) => (
          <div
            key={slide.imgURL}
            className="slider__item"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            <img src={slide.imgURL} alt={slide.imgAlt} />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent p-6 sm:p-10 text-left">
              <p className="font-brand-mono text-white text-lg sm:text-2xl font-bold">
                {slide.title}
              </p>
              <p className="font-brand-mono text-white/85 text-xs sm:text-sm mt-1">
                {slide.about}
              </p>
            </div>
          </div>
        ))}

        <div className="container__slider__links">
          {brandSlides.map((slide, index) => (
            <button
              key={slide.imgURL}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => setActiveIndex(index)}
              className={
                activeIndex === index
                  ? "container__slider__links-small container__slider__links-small-active"
                  : "container__slider__links-small"
              }
            />
          ))}
        </div>

        <button
          type="button"
          aria-label="Previous slide"
          onClick={slidePrev}
          className="slider__btn slider__btn-prev"
        >
          &lt;
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={slideNext}
          className="slider__btn slider__btn-next"
        >
          &gt;
        </button>
      </div>

      <HeroTemplate
        marginTop={24}
        text1="Share your passion for The Peace."
        text2="Explore best sellers and classic favorites."
        buttonLabel="SHOP NOW"
        buttonHref="/items/all-items"
      />
    </div>
  );
}
