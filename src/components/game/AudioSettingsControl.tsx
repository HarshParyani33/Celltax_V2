import React, { useEffect, useState } from 'react';
import { Music, Sliders, Volume2, VolumeX, X } from 'lucide-react';
import { soundFx } from '../../utils/audio';
import { MUSIC_TRACK_CATALOG, type MusicSceneId } from '../../data/musicCatalog';

interface AudioSettingsControlProps {
  currentSceneId: MusicSceneId;
  compact?: boolean;
}

export const AudioSettingsControl: React.FC<AudioSettingsControlProps> = ({
  currentSceneId,
  compact = false,
}) => {
  const [muted, setMuted] = useState(() => soundFx.getMuted());
  const [bgmVol, setBgmVol] = useState(() => soundFx.getBgmVolume());
  const [sfxVol, setSfxVol] = useState(() => soundFx.getSfxVolume());
  const [openMixer, setOpenMixer] = useState(false);

  useEffect(() => {
    const unsub = soundFx.subscribe(() => {
      setMuted(soundFx.getMuted());
      setBgmVol(soundFx.getBgmVolume());
      setSfxVol(soundFx.getSfxVolume());
    });
    return unsub;
  }, []);

  const track = MUSIC_TRACK_CATALOG[currentSceneId];

  const handleToggle = () => {
    const nextMuted = soundFx.toggleMute();
    if (!nextMuted) {
      soundFx.playKeypress();
    }
  };

  if (compact) {
    return (
      <div className="p-4 rounded-2xl bg-[#f5ede2] border border-[#e4d8c8] space-y-3 text-xs font-mono text-[#38261e]">
        <div className="flex items-center justify-between">
          <span className="flex items-center space-x-1.5 font-bold text-[#8b3a2b]">
            <Music className="w-3.5 h-3.5" />
            <span>NOW PLAYING: {track.title}</span>
          </span>
          <span className="text-[10px] text-[#6d5b52] uppercase">{currentSceneId.replace(/_/g, ' ')}</span>
        </div>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-[#5c483a]">
            <span>Music Volume</span>
            <span>{Math.round(bgmVol * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(bgmVol * 100)}
            aria-label="Music volume"
            onChange={(e) => soundFx.setBgmVolume(Number(e.target.value) / 100)}
            className="w-full accent-[#8b3a2b] cursor-pointer"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex justify-between text-[11px] text-[#5c483a]">
            <span>Effects Volume</span>
            <span>{Math.round(sfxVol * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(sfxVol * 100)}
            aria-label="Sound effects volume"
            onChange={(e) => soundFx.setSfxVolume(Number(e.target.value) / 100)}
            className="w-full accent-[#c5a059] cursor-pointer"
          />
        </label>
      </div>
    );
  }

  return (
    <div className="relative flex items-center space-x-1.5">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={muted ? 'Enable music and sound effects' : 'Mute music and sound effects'}
        className={`px-3 py-1.5 rounded-full border transition-colors shadow-sm flex items-center space-x-1.5 text-xs font-mono font-bold ${
          muted
            ? 'border-[#d8c8b4] bg-[#fdfbf7] text-[#6d5b52] hover:border-[#8b3a2b] hover:text-[#8b3a2b]'
            : 'border-[#c5a059] bg-[#fdfbf7] text-[#8b3a2b]'
        }`}
      >
        {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#8b3a2b]" />}
        <span className="hidden sm:inline">{muted ? 'SOUND OFF' : track.title.toUpperCase()}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          soundFx.playKeypress();
          setOpenMixer((prev) => !prev);
        }}
        aria-label="Open audio volume controls"
        className="p-2 rounded-full border border-[#d8c8b4] hover:border-[#8b3a2b] bg-[#fdfbf7] text-[#6d5b52] hover:text-[#8b3a2b] transition-colors shadow-sm"
      >
        <Sliders className="w-3.5 h-3.5" />
      </button>

      {openMixer && (
        <div
          className="absolute right-0 top-11 w-64 p-4 rounded-2xl bg-[#fdfbf7]/95 backdrop-blur-md border-2 border-[#c5a059] shadow-2xl space-y-3 z-50 text-xs font-mono text-[#38261e]"
          role="dialog"
          aria-label="Audio Mixer Controls"
        >
          <div className="flex items-center justify-between border-b border-[#e4d8c8] pb-2">
            <span className="font-bold text-[#8b3a2b] flex items-center space-x-1.5">
              <Music className="w-3.5 h-3.5" />
              <span>SOUNDTRACK MIXER</span>
            </span>
            <button
              type="button"
              onClick={() => setOpenMixer(false)}
              aria-label="Close audio mixer"
              className="text-[#6d5b52] hover:text-[#38261e]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2 rounded-xl bg-[#f5ede2] border border-[#e4d8c8]">
            <div className="text-[10px] text-[#8a7667] uppercase">ACTIVE TRACK</div>
            <div className="font-bold text-[#38261e] truncate">{track.title}</div>
            <div className="text-[10px] font-serif italic text-[#6d5b52]">{track.mood}</div>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#5c483a]">
              <span>Background Music</span>
              <span>{Math.round(bgmVol * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(bgmVol * 100)}
              aria-label="Background music volume"
              onChange={(e) => soundFx.setBgmVolume(Number(e.target.value) / 100)}
              className="w-full accent-[#8b3a2b] cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#5c483a]">
              <span>Sound Effects</span>
              <span>{Math.round(sfxVol * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(sfxVol * 100)}
              aria-label="Sound effects volume"
              onChange={(e) => soundFx.setSfxVolume(Number(e.target.value) / 100)}
              className="w-full accent-[#c5a059] cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={handleToggle}
            className="w-full py-2 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-bold text-[11px] uppercase tracking-wider"
          >
            {muted ? 'UNMUTE ALL AUDIO' : 'MUTE ALL AUDIO'}
          </button>
        </div>
      )}
    </div>
  );
};
