"use client";

import { useEffect, useRef, useState } from "react";

type YouTubePlayerInstance = {
  destroy(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getIframe(): HTMLIFrameElement;
  getAvailableQualityLevels(): string[];
  getPlaybackQuality(): string;
  getAvailablePlaybackRates(): number[];
  getPlaybackRate(): number;
  getVolume(): number;
  isMuted(): boolean;
  mute(): void;
  pauseVideo(): void;
  playVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  setPlaybackRate(rate: number): void;
  setPlaybackQuality(quality: string): void;
  unMute(): void;
};

type YouTubePlayerStateEvent = {
  data: number;
  target: YouTubePlayerInstance;
};

type YouTubePlaybackRateEvent = {
  data: number;
};

type YouTubePlaybackQualityEvent = {
  data: string;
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
        onPlaybackQualityChange: (event: YouTubePlaybackQualityEvent) => void;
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

const qualityLabels: Record<string, string> = {
  highres: "4320p",
  hd4320: "4320p",
  hd2160: "2160p",
  hd1440: "1440p",
  hd1080: "1080p",
  hd720: "720p",
  large: "480p",
  medium: "360p",
  small: "240p",
  tiny: "144p",
};

export function YouTubePlayer({ link, title }: YouTubePlayerProps) {
  const videoId = getYouTubeVideoId(link);
  const fullscreenElement = useRef<HTMLDivElement>(null);
  const playerElement = useRef<HTMLDivElement>(null);
  const controlsElement = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const controlsTimeoutRef = useRef<number | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [areControlsVisible, setAreControlsVisible] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [availablePlaybackRates, setAvailablePlaybackRates] = useState<number[]>([]);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolumeLevel] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [availableQualityLevels, setAvailableQualityLevels] = useState<string[]>([]);
  const [playbackQuality, setPlaybackQuality] = useState("default");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);

  useEffect(() => {
    function updateFullscreenState() {
      setIsFullscreen(document.fullscreenElement === fullscreenElement.current);
    }

    document.addEventListener("fullscreenchange", updateFullscreenState);
    return () => document.removeEventListener("fullscreenchange", updateFullscreenState);
  }, []);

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
              setVolumeLevel(target.getVolume());
              setIsMuted(target.isMuted());
              const qualityLevels = target.getAvailableQualityLevels();
              setAvailableQualityLevels(qualityLevels);
              setPlaybackQuality(target.getPlaybackQuality() || "default");
              setIsReady(true);
            },
            onStateChange: ({ data, target }) => {
              const playing = data === youtube.PlayerState.PLAYING;
              setIsPlaying(playing);
              if (!playing) setAreControlsVisible(true);
              setCurrentTime(target.getCurrentTime());
              setDuration(target.getDuration());
              setAvailableQualityLevels(target.getAvailableQualityLevels());
            },
            onPlaybackRateChange: ({ data }) => {
              setPlaybackRate(data);
            },
            onPlaybackQualityChange: ({ data }) => {
              setPlaybackQuality(data);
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
      setAvailableQualityLevels(player.getAvailableQualityLevels());
      if (isPlaying) setCurrentTime(player.getCurrentTime());
    }, 500);

    return () => window.clearInterval(intervalId);
  }, [isPlaying, isReady]);

  useEffect(() => {
    if (!isPlaying) return;

    controlsTimeoutRef.current = window.setTimeout(() => {
      if (!controlsElement.current?.contains(document.activeElement)) {
        setAreControlsVisible(false);
      }
    }, 3000);

    return () => {
      if (controlsTimeoutRef.current !== null) {
        window.clearTimeout(controlsTimeoutRef.current);
        controlsTimeoutRef.current = null;
      }
    };
  }, [isPlaying]);

  function revealControls() {
    setAreControlsVisible(true);
    if (controlsTimeoutRef.current !== null) {
      window.clearTimeout(controlsTimeoutRef.current);
      controlsTimeoutRef.current = null;
    }
    if (isPlaying) {
      controlsTimeoutRef.current = window.setTimeout(() => {
        if (!controlsElement.current?.contains(document.activeElement)) {
          setAreControlsVisible(false);
        }
      }, 3000);
    }
  }

  async function toggleFullscreen() {
    const element = fullscreenElement.current;
    if (!element) return;

    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen();
      } else {
        await element.requestFullscreen();
      }
      setFullscreenError(null);
    } catch {
      setFullscreenError("Fullscreen could not be opened. Check your browser permissions.");
    }
  }

  if (!videoId) {
    return <p role="status">This lesson has an invalid YouTube link.</p>;
  }

  return (
    <div ref={fullscreenElement} className="youtube-player-shell">
      <div
        className="youtube-player-screen relative aspect-video w-full overflow-hidden rounded-xl bg-black"
        onPointerMove={revealControls}
        onPointerDown={revealControls}
        onKeyDown={revealControls}
      >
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
        <div
          ref={controlsElement}
          aria-hidden={!areControlsVisible}
          inert={!areControlsVisible}
          onBlurCapture={() => {
            if (isPlaying) revealControls();
          }}
          className={`pointer-events-none absolute inset-0 z-30 transition-opacity duration-200 ${
            areControlsVisible ? "opacity-100" : "invisible opacity-0"
          }`}
        >
          <button
            type="button"
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            onClick={() => void toggleFullscreen()}
            className="pointer-events-auto absolute top-3 right-3 grid size-10 cursor-pointer place-items-center rounded-lg border border-white/30 bg-black/65 text-white hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5 fill-none stroke-current"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {isFullscreen ? (
                <path d="M8 3v5H3m18 0h-5V3M3 16h5v5m13-5h-5v5" />
              ) : (
                <path d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4" />
              )}
            </svg>
          </button>

          <div className="youtube-player-controls pointer-events-auto absolute right-0 bottom-0 left-0 space-y-2 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-3 pt-10 pb-3 text-white sm:px-5 sm:pb-4">
            {fullscreenError && (
              <p role="alert" className="text-sm text-white">
                {fullscreenError}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                aria-label={isPlaying ? "Pause video" : "Play video"}
                disabled={!isReady || Boolean(errorMessage)}
                onClick={() => {
                  if (isPlaying) playerRef.current?.pauseVideo();
                  else playerRef.current?.playVideo();
                }}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-pine text-white hover:bg-[#861d32] disabled:cursor-not-allowed disabled:opacity-50"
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

              <span className="youtube-player-time shrink-0 text-xs tabular-nums text-white" aria-live="off">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={isMuted ? "Unmute video" : "Mute video"}
                  title={isMuted ? "Unmute video" : "Mute video"}
                  disabled={!isReady || Boolean(errorMessage)}
                  onClick={() => {
                    const player = playerRef.current;
                    if (!player) return;
                    if (player.isMuted()) player.unMute();
                    else player.mute();
                    setIsMuted(player.isMuted());
                  }}
                  className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-white hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5 fill-none stroke-current"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M11 5 6 9H3v6h3l5 4z" />
                    {isMuted || volume === 0 ? (
                      <path d="m16 9 5 6m0-6-5 6" />
                    ) : volume < 50 ? (
                      <path d="M15 9a5 5 0 0 1 0 6" />
                    ) : (
                      <>
                        <path d="M15 9a5 5 0 0 1 0 6" />
                        <path d="M18 6a9 9 0 0 1 0 12" />
                      </>
                    )}
                  </svg>
                </button>
                <input
                  type="range"
                  aria-label={`Volume for ${title}`}
                  min={0}
                  max={100}
                  step={1}
                  value={isMuted ? 0 : volume}
                  disabled={!isReady || Boolean(errorMessage)}
                  onChange={(event) => {
                    const nextVolume = Number(event.target.value);
                    const player = playerRef.current;
                    if (!player) return;
                    player.setVolume(nextVolume);
                    if (player.isMuted() && nextVolume > 0) player.unMute();
                    setVolumeLevel(nextVolume);
                    setIsMuted(player.isMuted());
                  }}
                  className="h-2 w-20 cursor-pointer accent-pine disabled:cursor-not-allowed sm:w-24"
                />
              </div>

              <label className="ml-auto flex items-center gap-2 text-sm text-white">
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
                  className="rounded-lg border border-line bg-white px-2 py-1.5 text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {availablePlaybackRates.map((rate) => (
                    <option key={rate} value={rate}>{rate}x</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm text-white">
                Quality
                <select
                  aria-label="Video quality"
                  value={playbackQuality}
                  disabled={!isReady || availableQualityLevels.length === 0 || Boolean(errorMessage)}
                  onChange={(event) => {
                    const quality = event.target.value;
                    playerRef.current?.setPlaybackQuality(quality);
                    setPlaybackQuality(quality);
                  }}
                  className="max-w-24 rounded-lg border border-line bg-white px-2 py-1.5 text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="default">Auto</option>
                  {availableQualityLevels.map((quality) => (
                    <option key={quality} value={quality}>
                      {qualityLabels[quality] ?? quality}
                    </option>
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
      </div>
    </div>
  );
}
