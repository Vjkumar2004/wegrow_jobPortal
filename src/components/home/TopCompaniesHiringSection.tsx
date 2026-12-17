"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { jobsService, PartnerLogoItem } from "@/services/jobs.service";
import { normalizeCompanyNameKey } from "@/lib/utils";

const LogoCard = ({ comp }: { comp: PartnerLogoItem }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="marquee-logo-item shrink-0">
      <Link
        href={`/jobs?search=${encodeURIComponent(comp.name)}`}
        title={comp.name}
        className="group flex items-center justify-center rounded-2xl bg-white p-3.5 sm:p-4 border border-slate-200/80 shadow-[0_2px_12px_rgba(11,31,75,0.06)] hover:shadow-[0_8px_24px_rgba(255,107,0,0.15)] hover:border-[#FF6B00]/30 transition-all duration-300 cursor-pointer w-[148px] sm:w-[172px] h-[94px] sm:h-[108px]"
      >
        <div className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105 overflow-hidden">
          {comp.logoUrl && !imgError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={comp.logoUrl}
              alt={comp.name}
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full max-h-[66px] sm:max-h-[78px] object-contain"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-[#E8F0FF] flex items-center justify-center text-[#1E5BE0] font-bold text-lg">
              {comp.name.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
      </Link>
    </div>
  );
};

export default function TopCompaniesHiringSection() {
  const [logos, setLogos] = useState<PartnerLogoItem[]>([]);
  const [scrollDistance, setScrollDistance] = useState(0);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    jobsService
      .getPartnerLogos()
      .then((items) => {
        if (!active) return;
        // Deduplicate strictly by normalized name and base image path
        const unique: PartnerLogoItem[] = [];
        const seenNames = new Set<string>();
        const seenLogoPaths = new Set<string>();

        for (const item of items) {
          const normName = normalizeCompanyNameKey(item.name);
          const baseLogoPath = item.logoUrl.split("?")[0].trim().toLowerCase();
          if (!normName || !baseLogoPath) continue;
          if (seenNames.has(normName) || seenLogoPaths.has(baseLogoPath)) continue;
          seenNames.add(normName);
          seenLogoPaths.add(baseLogoPath);
          unique.push(item);
        }
        setLogos(unique);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const measure = () => {
      const vp = viewportRef.current;
      const tr = trackRef.current;
      if (!vp || !tr) return;
      const dist = Math.max(0, tr.scrollWidth - vp.clientWidth);
      setScrollDistance(dist);
    };

    measure();
    const rafId = window.requestAnimationFrame(measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro) {
      if (viewportRef.current) ro.observe(viewportRef.current);
      if (trackRef.current) ro.observe(trackRef.current);
    }
    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [logos]);

  if (logos.length === 0) {
    return null;
  }

  return (
    <section
      id="top-companies"
      className="relative w-full py-8 sm:py-10 overflow-hidden bg-white select-none border-y border-slate-100"
    >
      <p className="text-center text-[11px] font-semibold text-slate-400 tracking-[0.18em] uppercase mb-5 sm:mb-6">
        Trusted by top companies hiring on WeGrow
      </p>

      <div ref={viewportRef} className="relative w-full max-w-[1440px] mx-auto overflow-hidden">
        {scrollDistance > 0 && (
          <>
            <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-10 sm:w-20 bg-gradient-to-r from-white to-transparent z-20" />
            <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 sm:w-20 bg-gradient-to-l from-white to-transparent z-20" />
          </>
        )}

        <div className="single-marquee-row overflow-hidden w-full">
          <div
            ref={trackRef}
            className={`flex flex-nowrap items-center gap-3 sm:gap-4 px-4 sm:px-8 w-max ${
              scrollDistance > 0 ? "single-marquee-track" : "mx-auto"
            }`}
            style={
              scrollDistance > 0
                ? ({
                    "--scroll-dist": `-${scrollDistance}px`,
                    "--marquee-duration": `${Math.max(18, Math.round((scrollDistance / 55) * 2))}s`,
                  } as React.CSSProperties)
                : undefined
            }
          >
            {logos.map((c) => (
              <LogoCard key={c.id} comp={c} />
            ))}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes singleMarqueePan {
          0%   { transform: translateX(0); }
          50%  { transform: translateX(var(--scroll-dist, 0px)); }
          100% { transform: translateX(0); }
        }
        .single-marquee-track {
          width: max-content;
          will-change: transform;
          animation: singleMarqueePan var(--marquee-duration, 24s) linear infinite;
        }
        .single-marquee-row:hover .single-marquee-track {
          animation-play-state: paused;
        }
        .marquee-logo-item {
          transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
        }
        .marquee-logo-item:hover {
          transform: translateY(-5px);
          z-index: 30;
        }
      `}</style>
    </section>
  );
}
