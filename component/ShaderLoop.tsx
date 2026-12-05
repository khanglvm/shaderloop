'use client';

import {
  useEffect,
  useRef,
  useState,
  version as reactVersion,
  type CSSProperties,
  type ReactNode,
} from 'react';

export type ShaderLoopScrim = 'none' | 'light' | 'dark';

export interface ShaderLoopProps {
  /** VP9 WebM loop. Listed first, so browsers that play WebM pick it. */
  webmSrc?: string;
  /** H.264 MP4 loop for browsers without WebM support. */
  mp4Src?: string;
  /** Still frame shown before the video plays, and the only layer under reduced motion. */
  posterSrc: string;
  /** Gradient laid over the loop to hold text contrast: `light` for dark text, `dark` for white text. */
  scrim?: ShaderLoopScrim;
  className?: string;
  style?: CSSProperties;
  /** Content drawn above the loop, such as a hero headline and buttons. */
  children?: ReactNode;
  /** Use on the first screen: loads the poster eagerly with high fetch priority. */
  priority?: boolean;
  /** Alt text for the poster. Leave empty when the loop is decoration. */
  alt?: string;
  /** Fraction of the element that must be visible before the loop plays. */
  threshold?: number;
}

const fill: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  pointerEvents: 'none',
};

const scrims: Record<Exclude<ShaderLoopScrim, 'none'>, string> = {
  light:
    'linear-gradient(180deg, rgba(245,243,238,0.78) 0%, rgba(245,243,238,0.42) 55%, rgba(245,243,238,0.12) 100%)',
  dark: 'linear-gradient(180deg, rgba(12,13,15,0.66) 0%, rgba(12,13,15,0.34) 55%, rgba(12,13,15,0.10) 100%)',
};

// React 19 knows `fetchPriority`; React 18 passes the lowercase attribute through untouched.
const fetchPriorityAttr = (priority: boolean): Record<string, string> =>
  priority
    ? Number.parseInt(reactVersion, 10) >= 19
      ? { fetchPriority: 'high' }
      : { fetchpriority: 'high' }
    : {};

function usePrefersReducedMotion(): boolean | null {
  // null until mounted: the server and the first client render show only the poster,
  // so a reduced-motion visitor never downloads or sees the video.
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

export function ShaderLoop({
  webmSrc,
  mp4Src,
  posterSrc,
  scrim = 'none',
  className,
  style,
  children,
  priority = false,
  alt = '',
  threshold = 0.1,
}: ShaderLoopProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();
  const [playing, setPlaying] = useState(false);
  const showVideo = reduced === false && Boolean(webmSrc || mp4Src);

  useEffect(() => {
    const root = rootRef.current;
    const video = videoRef.current;
    if (!showVideo || !root || !video) return;

    let visible = false;
    const sync = () => {
      if (visible && document.visibilityState === 'visible') {
        // Autoplay can still be refused (data saver, low power); the poster stays up then.
        video.play().catch(() => setPlaying(false));
      } else {
        video.pause();
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        sync();
      },
      { threshold },
    );
    observer.observe(root);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, [showVideo, threshold, webmSrc, mp4Src]);

  return (
    <div
      ref={rootRef}
      className={className}
      style={{ position: 'relative', overflow: 'hidden', isolation: 'isolate', ...style }}
    >
      <img
        src={posterSrc}
        alt={alt}
        aria-hidden={alt ? undefined : true}
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
        {...fetchPriorityAttr(priority)}
        style={fill}
      />
      {showVideo && (
        <video
          key={`${webmSrc ?? ''}|${mp4Src ?? ''}`}
          ref={videoRef}
          poster={posterSrc}
          muted
          loop
          playsInline
          autoPlay
          preload={priority ? 'auto' : 'metadata'}
          disablePictureInPicture
          aria-hidden
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          style={{ ...fill, opacity: playing ? 1 : 0, transition: 'opacity 400ms ease' }}
        >
          {webmSrc && <source src={webmSrc} type="video/webm" />}
          {mp4Src && <source src={mp4Src} type="video/mp4" />}
        </video>
      )}
      {scrim !== 'none' && <div aria-hidden style={{ ...fill, background: scrims[scrim] }} />}
      {children !== undefined && <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>}
    </div>
  );
}

export default ShaderLoop;
