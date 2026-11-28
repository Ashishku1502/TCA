import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Play, Pause, Volume2, VolumeX, Eye } from 'lucide-react';

interface VideoInterstitialProps {
  isOpen: boolean;
  onClose: () => void;
}

const SCENES = [
  { id: 1, title: 'Scene 01 // Raw Form', time: 0 },
  { id: 2, title: 'Scene 02 // Silhouette Fall', time: 5 },
  { id: 3, title: 'Scene 03 // Textile Motion', time: 10 },
];

export function VideoInterstitial({ isOpen, onClose }: VideoInterstitialProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [activeScene, setActiveScene] = useState(1);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Sync state with HTML video player
  useEffect(() => {
    if (!videoRef.current) return;
    if (isOpen) {
      if (isPlaying) {
        videoRef.current.play().catch(() => setIsPlaying(false));
      } else {
        videoRef.current.pause();
      }
    }
  }, [isPlaying, isOpen]);

  // Video time progress tracker
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const current = videoRef.current.currentTime;
    const duration = videoRef.current.duration || 15;
    setProgress((current / duration) * 100);

    // Track active scene based on playback timestamp
    if (current >= 10) setActiveScene(3);
    else if (current >= 5) setActiveScene(2);
    else setActiveScene(1);
  };

  const togglePlay = () => setIsPlaying(!isPlaying);
  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const jumpToTime = (seconds: number, sceneId: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      setActiveScene(sceneId);
      setIsPlaying(true);
      videoRef.current.play().catch(() => {});
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[250] bg-black overflow-hidden flex flex-col justify-between">
          
          {/* GRAIN TEXTURE OVERLAY */}
          

          {/* BACKGROUND FULLSCREEN VIDEO PLAYER */}
          <div className="absolute inset-0 z-0 bg-black">
            <video
              ref={videoRef}
              src="https://player.vimeo.com/external/371433846.sd.mp4?s=236da2f3c022f4d19c3c0ef22f29e1c015b6d5c6&profile_id=139&oauth2_token_id=57447761"
              loop
              autoPlay
              muted={isMuted}
              playsInline
              onTimeUpdate={handleTimeUpdate}
              className="w-full h-full object-cover grayscale"
            />
            {/* Ambient shading layer */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80 pointer-events-none" />
          </div>

          {/* TOP HEADER */}
          <div className="relative z-10 w-full px-6 md:px-12 py-8 flex justify-between items-center">
            <div className="flex flex-col gap-1">
              <span 
                className="text-[9px] uppercase tracking-[0.4em] font-bold text-white/50"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                TCA CINEMATICS REGISTER
              </span>
              <h2 
                className="text-xs uppercase tracking-[0.2em] font-extrabold text-white flex items-center gap-2"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                <Eye className="w-3.5 h-3.5 animate-pulse text-red-500" />
                SERIES 01 // FILM LOOKBOOK
              </h2>
            </div>
            
            {/* CLOSE BUTTON */}
            <button
              onClick={onClose}
              className="w-12 h-12 border border-white/20 hover:border-white bg-black/40 backdrop-blur-md flex items-center justify-center hover:bg-white hover:text-black transition-all duration-300 rounded-none"
              id="video-close-btn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* CENTER DISPLAY FOR AUDIO WAVE (IF PLAYING) */}
          <div className="relative z-10 flex-1 flex flex-col justify-center items-center pointer-events-none">
            {isPlaying && !isMuted && (
              <div className="flex items-end gap-1.5 h-8 opacity-30">
                {[1, 2, 3, 4, 5, 4, 3, 2, 1].map((bar, i) => (
                  <motion.div
                    key={i}
                    animate={{ height: ['4px', '28px', '4px'] }}
                    transition={{
                      repeat: Infinity,
                      duration: 0.8 + i * 0.1,
                      ease: 'easeInOut',
                    }}
                    className="w-0.5 bg-white"
                  />
                ))}
              </div>
            )}
          </div>

          {/* BOTTOM CONTROLS & TIMELINE PANEL */}
          <div className="relative z-10 w-full px-6 md:px-12 pb-12 pt-8 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col gap-6">
            
            {/* SCENE INDICATORS SELECTOR */}
            <div className="flex flex-wrap gap-4 border-b border-white/10 pb-6">
              {SCENES.map((scene) => {
                const isActive = activeScene === scene.id;
                return (
                  <button
                    key={scene.id}
                    onClick={() => jumpToTime(scene.time, scene.id)}
                    className={`text-[9px] uppercase tracking-widest font-bold border py-2.5 px-4 transition-all duration-300 ${isActive ? 'bg-white text-black border-white' : 'border-white/10 bg-black/40 text-white/40 hover:text-white hover:border-white/40'}`}
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  >
                    {scene.title}
                  </button>
                );
              })}
            </div>

            {/* TIMELINE PROGRESS BAR */}
            <div className="relative w-full h-[2px] bg-white/15">
              <div 
                className="absolute left-0 top-0 bottom-0 bg-white transition-all duration-200" 
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* LOWER CONTROLS ROW */}
            <div className="flex justify-between items-center text-xs">
              
              {/* PLAY / PAUSE */}
              <div className="flex items-center gap-6">
                <button
                  onClick={togglePlay}
                  className="flex items-center gap-2 hover:opacity-75 uppercase tracking-[0.2em] font-semibold text-white/70 hover:text-white transition-all"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                  id="video-play-toggle"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4.5 h-4.5" />
                      <span>Pause Reel</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4.5 h-4.5" />
                      <span>Play Reel</span>
                    </>
                  )}
                </button>

                {/* VOLUME CONTROLLER */}
                <button
                  onClick={toggleMute}
                  className="flex items-center gap-2 hover:opacity-75 uppercase tracking-[0.2em] font-semibold text-white/70 hover:text-white transition-all"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                  id="video-volume-toggle"
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="w-4.5 h-4.5 text-red-500" />
                      <span>Mute Active</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4.5 h-4.5" />
                      <span>Audio Active</span>
                    </>
                  )}
                </button>
              </div>

              {/* LOCATION / META INFO */}
              <div 
                className="hidden sm:flex flex-col text-right text-[8px] uppercase tracking-[0.25em] text-white/40 font-semibold"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                <span>Format: 1080p // 24fps</span>
                <span>Source: Series 01 Campaign Footage</span>
              </div>

            </div>

          </div>

        </div>
      )}
    </AnimatePresence>
  );
}
