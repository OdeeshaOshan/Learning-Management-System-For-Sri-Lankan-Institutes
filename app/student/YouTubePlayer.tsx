"use client";

import { useEffect, useRef, useState } from "react";

type YouTubePlayerInstance = {
  destroy(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getIframe(): HTMLIFrameElement;
  getAvailablePlaybackRates(): number[];
  getPlaybackRate(): number;
  pauseVideo(): void;
  playVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setPlaybackRate(rate: number): void;
};

type YouTubePlayerStateEvent = {
  data: number;
  target: YouTubePlayerInstance;
};

type YouTubePlaybackRateEvent = {
  data: number;
};

type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: {
      height: number;
      width: number;
      videoId: string;
      host: string;
      playerVars: Record<string, number | string>;
      events: {
        onReady: (event: { target: YouTubePlayerInstance }) => void;
        onStateChange: (event: YouTubePlayerStateEvent) => void;
        onPlaybackRateChange: (event: YouTubePlaybackRateEvent) => void;
        onError: (event: { data: number }) => void;
      };
    },
  ) => YouTubePlayerInstance;
  PlayerState: {
    PLAYING: number;
  };
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    const onReady = () => {
      window.onYouTubeIframeAPIReady = previousReady;
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        youtubeApiPromise = null;
        reject(new Error("The YouTube player API did not initialize."));
      }
      previousReady?.();
    };

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    window.onYouTubeIframeAPIReady = onReady;
    script.onerror = () => {
      if (window.onYouTubeIframeAPIReady === onReady) {
        window.onYouTubeIframeAPIReady = previousReady;
      }
      youtubeApiPromise = null;
      reject(new Error("The YouTube player API could not be loaded."));
    };
    document.head.appendChild(script);
  });

  return youtubeApiPromise;
}

type YouTubePlayerProps = {
  link: string;
  title: string;
};

function getYouTubeVideoId(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }

  if (url.protocol !== "https:") return null;

  const host = url.hostname.toLowerCase();
  let videoId: string | null = null;

  if (host === "youtu.be" || host === "www.youtu.be") {
    videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (
    host === "youtube.com" ||
    host === "www.youtube.com" ||
    host === "m.youtube.com"
  ) {
    if (url.pathname === "/watch") {
      videoId = url.searchParams.get("v");
    } else {
      videoId = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)\/?$/)?.[1] ?? null;
    }
  }

  return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : null;
}

function formatTime(seconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  const paddedSeconds = String(remainingSeconds).padStart(2, "0");

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${paddedSeconds}`
    : `${minutes}:${paddedSeconds}`;
}

export function YouTubePlayer({ link, title }: YouTubePlayerProps) {
  const videoId = getYouTubeVideoId(link);
  const playerElement = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [availablePlaybackRates, setAvailablePlaybackRates] = useState<number[]>([]);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!videoId || !playerElement.current) return;

    let cancelled = false;
    let player: YouTubePlayerInstance | null = null;

    loadYouTubeApi()
      .then((youtube) => {
        const element = playerElement.current;
        if (cancelled || !element) return;

        player = new youtube.Player(element, {
          height: 360,
          width: 640,
          videoId,
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            controls: 0,
            disablekb: 1,
            enablejsapi: 1,
            fs: 0,
            origin: window.location.origin,
            playsinline: 1,
            rel: 0,
          },
          events: {
            onReady: ({ target }) => {
              const iframe = target.getIframe();
              iframe.tabIndex = -1;
              iframe.style.position = "absolute";
              iframe.style.inset = "0";
              iframe.style.width = "100%";
              iframe.style.height = "100%";
              iframe.style.pointerEvents = "none";
              playerRef.current = target;
              setDuration(target.getDuration());
              const rates = target.getAvailablePlaybackRates();
              setAvailablePlaybackRates(rates.length > 0 ? rates : [1]);
              setPlaybackRate(target.getPlaybackRate());
              setIsReady(true);
            },
            onStateChange: ({ data, target }) => {
              setIsPlaying(data === youtube.PlayerState.PLAYING);
              setCurrentTime(target.getCurrentTime());
              setDuration(target.getDuration());
            },
            onPlaybackRateChange: ({ data }) => {
              setPlaybackRate(data);
            },
            onError: ({ data }) => {
              setErrorMessage(`YouTube could not play this video (error ${data}).`);
            },
          },
        });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : "The YouTube player could not be loaded.",
          );
        }
      });

    return () => {
      cancelled = true;
      player?.destroy();
      playerRef.current = null;
    };
  }, [videoId]);

  useEffect(() => {
    if (!isReady) return;

    const intervalId = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;

      setDuration(player.getDuration());
      if (isPlaying) setCurrentTime(player.getCurrentTime());
    }, 500);

    return () => window.clearInterval(intervalId);
  }, [isPlaying, isReady]);

  if (!videoId) {
    return <p role="status">This lesson has an invalid YouTube link.</p>;
  }

  return (
    <div>
      <div className="relative aspect-video min-h-[200px] overflow-hidden rounded-xl bg-black">
        <div ref={playerElement} className="absolute inset-0" />
        <div aria-hidden="true" className="absolute inset-0 z-10" />
        {!isReady && !errorMessage && (
          <p className="absolute inset-0 grid place-items-center text-sm text-white">
            Loading video...
          </p>
        )}
        {errorMessage && (
          <p role="alert" className="absolute inset-0 z-20 grid place-items-center p-4 text-center text-sm text-white">
            {errorMessage}
          </p>
        )}
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={isPlaying ? "Pause video" : "Play video"}
            disabled={!isReady || Boolean(errorMessage)}
            onClick={() => {
              if (isPlaying) playerRef.current?.pauseVideo();
              else playerRef.current?.playVideo();
            }}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-pine text-white hover:bg-[#183e2e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPlaying ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-current">
                <path d="M7 5h4v14H7zm6 0h4v14h-4z" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-current">
                <path d="M7 4.8v14.4L19 12z" />
              </svg>
            )}
          </button>

          <span className="shrink-0 text-xs tabular-nums text-muted" aria-live="off">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <label className="ml-auto flex items-center gap-2 text-sm text-muted">
            Speed
            <select
              aria-label="Playback speed"
              value={playbackRate}
              disabled={!isReady || availablePlaybackRates.length < 2 || Boolean(errorMessage)}
              onChange={(event) => {
                const rate = Number(event.target.value);
                playerRef.current?.setPlaybackRate(rate);
                setPlaybackRate(rate);
              }}
              className="rounded-lg border border-[#cdd6c9] bg-white px-2 py-1.5 text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              {availablePlaybackRates.map((rate) => (
                <option key={rate} value={rate}>{rate}x</option>
              ))}
            </select>
          </label>
        </div>

        <input
          type="range"
          aria-label={`Seek in ${title}`}
          min={0}
          max={Math.max(duration, 1)}
          step={0.1}
          value={Math.min(currentTime, duration)}
          disabled={!isReady || duration <= 0 || Boolean(errorMessage)}
          onChange={(event) => {
            const time = Number(event.target.value);
            playerRef.current?.seekTo(time, true);
            setCurrentTime(time);
          }}
          className="h-2 w-full cursor-pointer accent-pine disabled:cursor-not-allowed"
        />
      </div>
    </div>
  );
}
