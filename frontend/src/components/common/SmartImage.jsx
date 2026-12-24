import React, { useEffect, useRef, useState } from "react";
import { Bike } from "lucide-react";
import { warmImageCache } from "../../utils/imagePipeline";

export default function SmartImage({
  src,
  alt,
  className = "",
  wrapperClassName = "",
  priority = false,
  onLoad,
  ...rest
}) {
  const wrapperRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(priority);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setErrored(false);
    setShouldLoad(Boolean(priority));
  }, [src, priority]);

  useEffect(() => {
    if (!src || !priority) {
      return;
    }

    warmImageCache([src], { highPriorityCount: 1 });
  }, [src, priority]);

  useEffect(() => {
    if (priority || shouldLoad) {
      return;
    }

    const node = wrapperRef.current;
    if (!node) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: "240px",
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [priority, shouldLoad]);

  return (
    <div ref={wrapperRef} className={`smart-image-shell ${wrapperClassName}`}>
      {!loaded && !errored ? <div className="smart-image-shimmer" /> : null}

      {errored ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-slate-900/90 via-slate-950 to-slate-900/90 p-4 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-slate-700/50 bg-slate-900/80 text-orange-400 shadow-inner">
            <Bike className="h-6 w-6 stroke-[1.6]" />
          </div>
          <span className="line-clamp-1 max-w-[85%] text-[11px] font-medium tracking-wide text-slate-400">
            {alt || "Motorcycle Preview"}
          </span>
          <span className="rounded-full border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] text-slate-500">
            MotoHub Visual
          </span>
        </div>
      ) : (
        <img
          src={shouldLoad ? src : undefined}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          className={`smart-image ${loaded ? "is-loaded" : ""} ${className}`}
          onLoad={(event) => {
            setLoaded(true);
            if (typeof onLoad === "function") {
              onLoad(event);
            }
          }}
          onError={() => {
            setErrored(true);
            setLoaded(true);
          }}
          {...rest}
        />
      )}
    </div>
  );
}
