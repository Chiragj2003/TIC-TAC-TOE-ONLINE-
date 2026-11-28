import React, { useRef } from 'react';
import { RoomTheme } from '../types/game';
import { sound } from '../utils/audio';
import { Palette, Image, Upload, Trash2, Sliders, Check } from 'lucide-react';

interface ThemeCustomizerProps {
  theme: RoomTheme;
  onChangeTheme: (theme: RoomTheme) => void;
}

export const COLOR_PRESETS = [
  { name: 'Neon Cyber', colorX: '#7C5CFC', colorO: '#20D6C7' },
  { name: 'Electric Gold', colorX: '#FFB703', colorO: '#00F5D4' },
  { name: 'Fire & Ice', colorX: '#FF0055', colorO: '#00E5FF' },
  { name: 'Matrix Emerald', colorX: '#06D6A0', colorO: '#B5179E' },
  { name: 'Hot Synthwave', colorX: '#FF007F', colorO: '#39FF14' },
];

export const BG_PRESETS = [
  { id: 'none', name: 'Dark Arena', desc: 'Minimal clean dark' },
  { id: 'cyber-grid', name: 'Cyber Grid', desc: 'Neon grid horizon' },
  { id: 'nebula', name: 'Deep Space', desc: 'Cosmic nebula' },
  { id: 'carbon', name: 'Carbon Tech', desc: 'Textured mesh' },
  { id: 'synthwave', name: 'Retro Sunset', desc: '80s arcade vibe' },
];

export const ThemeCustomizer: React.FC<ThemeCustomizerProps> = ({
  theme,
  onChangeTheme,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle image upload from user device
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, WebP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      sound.playClick();
      onChangeTheme({
        ...theme,
        bgType: 'custom',
        customBgImage: result,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCustomImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    sound.playClick();
    onChangeTheme({
      ...theme,
      bgType: 'preset',
      bgPreset: 'cyber-grid',
      customBgImage: '',
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      {/* 1. Theme Color Selector */}
      <div>
        <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
          <Palette className="w-3.5 h-3.5 text-game-purple" />
          <span>Player & Board Colors</span>
        </label>

        {/* Preset Color Pairs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
          {COLOR_PRESETS.map((p) => {
            const isSelected = theme.colorX === p.colorX && theme.colorO === p.colorO;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onChangeTheme({
                    ...theme,
                    themeName: p.name,
                    colorX: p.colorX,
                    colorO: p.colorO,
                  });
                }}
                className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-slate-800 border-white shadow-glow-purple scale-[1.02]'
                    : 'bg-game-darker/70 border-game-border hover:border-slate-500'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1">
                    <span
                      className="w-4 h-4 rounded-full border border-slate-900 shadow-sm"
                      style={{ backgroundColor: p.colorX }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-slate-900 shadow-sm"
                      style={{ backgroundColor: p.colorO }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-200">{p.name}</span>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Custom Color Pickers */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-game-darker/60 border border-game-border">
          <span className="text-xs font-semibold text-slate-400">Custom Colors:</span>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-300">
              <input
                type="color"
                value={theme.colorX}
                onChange={(e) => {
                  onChangeTheme({
                    ...theme,
                    colorX: e.target.value,
                    themeName: 'Custom',
                  });
                }}
                className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 p-0"
              />
              <span>X Color</span>
            </label>

            <span className="text-slate-600">|</span>

            <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-300">
              <input
                type="color"
                value={theme.colorO}
                onChange={(e) => {
                  onChangeTheme({
                    ...theme,
                    colorO: e.target.value,
                    themeName: 'Custom',
                  });
                }}
                className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 p-0"
              />
              <span>O Color</span>
            </label>
          </div>
        </div>
      </div>

      {/* 2. Board Background Picture */}
      <div>
        <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
          <Image className="w-3.5 h-3.5 text-game-teal" />
          <span>Game Board Background</span>
        </label>

        {/* Upload Custom Image Button */}
        <div className="mb-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />

          {theme.customBgImage ? (
            <div className="flex items-center justify-between p-3 rounded-2xl bg-game-darker border border-game-teal/50">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-12 h-12 rounded-xl bg-cover bg-center border border-game-border shadow-sm shrink-0"
                  style={{ backgroundImage: `url(${theme.customBgImage})` }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">Custom Picture Loaded</div>
                  <div className="text-[10px] text-game-teal">Applied as background</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={handleRemoveCustomImage}
                  className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-500/40 text-rose-300"
                  title="Remove picture"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2.5 p-3.5 rounded-2xl border border-dashed border-game-teal/60 hover:border-game-teal bg-game-teal/10 hover:bg-game-teal/15 text-game-teal font-bold text-xs transition-all active:scale-[0.99]"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Any Picture From Your Device</span>
            </button>
          )}
        </div>

        {/* Background Presets */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {BG_PRESETS.map((bg) => {
            const isSelected = !theme.customBgImage && (theme.bgPreset === bg.id || (bg.id === 'none' && theme.bgType === 'none'));
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onChangeTheme({
                    ...theme,
                    bgType: bg.id === 'none' ? 'none' : 'preset',
                    bgPreset: bg.id,
                    customBgImage: '',
                  });
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-slate-800 border-game-teal shadow-glow-teal scale-[1.02]'
                    : 'bg-game-darker/70 border-game-border hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white">{bg.name}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-game-teal" />}
                </div>
                <p className="text-[10px] text-slate-400">{bg.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Dimming / Opacity Slider (if background is enabled or custom image) */}
        {(theme.customBgImage || theme.bgType !== 'none') && (
          <div className="mt-3 p-3 rounded-xl bg-game-darker/60 border border-game-border flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 shrink-0">
              <Sliders className="w-3.5 h-3.5" />
              <span>Background Dim:</span>
            </div>
            <input
              type="range"
              min="20"
              max="90"
              value={theme.bgDim || 60}
              onChange={(e) => {
                onChangeTheme({
                  ...theme,
                  bgDim: parseInt(e.target.value),
                });
              }}
              className="w-full accent-game-teal cursor-pointer"
            />
            <span className="text-xs font-mono font-bold text-slate-300 w-8 text-right">
              {theme.bgDim || 60}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
