import React, { useState } from 'react';
import {
  X,
  Upload,
  Image as ImageIcon,
  Check,
  Rocket,
  Flame,
  Crown,
  Zap,
  Shield,
  Sparkles,
  Brain,
  Award,
  Star,
  Compass,
  Gem,
  Globe,
  Cpu,
  Palette,
  Target,
  Code,
  Smile,
  Users,
} from 'lucide-react';
import { Group } from '../types';

interface GroupAvatarModalProps {
  group: Group;
  isOpen: boolean;
  onClose: () => void;
  onSaveAvatar: (groupId: number, avatarUrl?: string, avatarPreset?: string) => void;
}

export const PRESET_AVATAR_BADGES = [
  { id: 'rocket', label: 'Rockets', icon: Rocket, gradient: 'from-blue-500 to-indigo-600' },
  { id: 'flame', label: 'Flames', icon: Flame, gradient: 'from-amber-500 to-rose-600' },
  { id: 'crown', label: 'Royals', icon: Crown, gradient: 'from-yellow-400 to-amber-600' },
  { id: 'zap', label: 'Bolts', icon: Zap, gradient: 'from-yellow-400 to-amber-500' },
  { id: 'shield', label: 'Defenders', icon: Shield, gradient: 'from-emerald-500 to-teal-600' },
  { id: 'sparkles', label: 'Stars', icon: Sparkles, gradient: 'from-purple-500 to-pink-600' },
  { id: 'brain', label: 'Thinkers', icon: Brain, gradient: 'from-cyan-500 to-blue-600' },
  { id: 'award', label: 'Winners', icon: Award, gradient: 'from-orange-500 to-red-600' },
  { id: 'star', label: 'Champions', icon: Star, gradient: 'from-yellow-500 to-amber-500' },
  { id: 'compass', label: 'Explorers', icon: Compass, gradient: 'from-teal-500 to-emerald-600' },
  { id: 'gem', label: 'Gems', icon: Gem, gradient: 'from-fuchsia-500 to-purple-600' },
  { id: 'globe', label: 'Global', icon: Globe, gradient: 'from-blue-600 to-cyan-500' },
  { id: 'cpu', label: 'Techies', icon: Cpu, gradient: 'from-slate-600 to-slate-800' },
  { id: 'palette', label: 'Creators', icon: Palette, gradient: 'from-pink-500 to-rose-500' },
  { id: 'target', label: 'Snipers', icon: Target, gradient: 'from-red-500 to-rose-700' },
  { id: 'code', label: 'Coders', icon: Code, gradient: 'from-indigo-600 to-blue-700' },
];

export const PRESET_PHOTOS = [
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=150&auto=format&fit=crop&q=80',
];

export const GroupAvatarModal: React.FC<GroupAvatarModalProps> = ({
  group,
  isOpen,
  onClose,
  onSaveAvatar,
}) => {
  const [activeTab, setActiveTab] = useState<'presets' | 'photos' | 'custom'>('presets');
  const [customUrl, setCustomUrl] = useState(group.avatarUrl || '');
  const [selectedPreset, setSelectedPreset] = useState<string | undefined>(group.avatarPreset);
  const [selectedUrl, setSelectedUrl] = useState<string | undefined>(group.avatarUrl);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size exceeds 5MB. Please choose a smaller image.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setSelectedUrl(result);
        setSelectedPreset(undefined);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyPreset = (presetId: string) => {
    setSelectedPreset(presetId);
    setSelectedUrl(undefined);
  };

  const handleApplyPhoto = (url: string) => {
    setSelectedUrl(url);
    setSelectedPreset(undefined);
  };

  const handleSave = () => {
    onSaveAvatar(group.id, selectedUrl, selectedPreset);
    onClose();
  };

  const handleClear = () => {
    setSelectedUrl(undefined);
    setSelectedPreset(undefined);
    onSaveAvatar(group.id, undefined, undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>Change Profile Photo: {group.name}</span>
            </h3>
            <p className="text-xs text-slate-400">Choose a team icon badge, photo, or upload custom image</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5 flex-1 overflow-y-auto max-h-[70vh]">
          
          {/* Navigation Tabs */}
          <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1">
            <button
              onClick={() => setActiveTab('presets')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === 'presets' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Icon Badges
            </button>
            <button
              onClick={() => setActiveTab('photos')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === 'photos' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Preset Photos
            </button>
            <button
              onClick={() => setActiveTab('custom')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === 'custom' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Upload / URL
            </button>
          </div>

          {/* Tab 1: Icon Badges */}
          {activeTab === 'presets' && (
            <div className="grid grid-cols-4 sm:grid-cols-4 gap-2.5">
              {PRESET_AVATAR_BADGES.map((badge) => {
                const IconComp = badge.icon;
                const isSelected = selectedPreset === badge.id && !selectedUrl;

                return (
                  <button
                    key={badge.id}
                    onClick={() => handleApplyPreset(badge.id)}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition cursor-pointer relative ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-600/20 ring-2 ring-indigo-500/50'
                        : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                    }`}
                  >
                    <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${badge.gradient} flex items-center justify-center text-white shadow-md`}>
                      <IconComp className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 truncate w-full text-center">
                      {badge.label}
                    </span>
                    {isSelected && (
                      <span className="absolute top-1 right-1 h-4 w-4 bg-indigo-500 text-white rounded-full flex items-center justify-center">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Tab 2: Preset Photos */}
          {activeTab === 'photos' && (
            <div className="grid grid-cols-3 gap-3">
              {PRESET_PHOTOS.map((photoUrl, idx) => {
                const isSelected = selectedUrl === photoUrl;

                return (
                  <button
                    key={idx}
                    onClick={() => handleApplyPhoto(photoUrl)}
                    className={`aspect-video rounded-xl overflow-hidden border transition cursor-pointer relative group ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-500/50 scale-105'
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <img src={photoUrl} alt={`Group preset ${idx + 1}`} className="w-full h-full object-cover" />
                    {isSelected && (
                      <div className="absolute inset-0 bg-indigo-600/40 flex items-center justify-center">
                        <Check className="h-6 w-6 text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Tab 3: Custom URL or File Upload */}
          {activeTab === 'custom' && (
            <div className="space-y-4">
              
              {/* File Upload Option */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Upload Image File from Device
                </label>
                <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-slate-800 hover:border-indigo-500 bg-slate-950 rounded-xl cursor-pointer transition">
                  <Upload className="h-6 w-6 text-indigo-400 mb-1" />
                  <span className="text-xs font-medium text-slate-300">Click to upload photo</span>
                  <span className="text-[10px] text-slate-500">PNG, JPG, WEBP up to 5MB</span>
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-800"></div>
                <span className="flex-shrink mx-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Or Image Web Link</span>
                <div className="flex-grow border-t border-slate-800"></div>
              </div>

              {/* URL Option */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Image Web URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder="https://example.com/team-photo.jpg"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <button
                    onClick={() => {
                      if (customUrl.trim()) {
                        setSelectedUrl(customUrl.trim());
                        setSelectedPreset(undefined);
                      }
                    }}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition"
                  >
                    Apply URL
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* Current Selection Preview */}
          {(selectedUrl || selectedPreset) && (
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                {selectedUrl ? (
                  <img src={selectedUrl} alt="Selected profile" className="h-10 w-10 rounded-xl object-cover border border-slate-700" />
                ) : (
                  (() => {
                    const found = PRESET_AVATAR_BADGES.find((b) => b.id === selectedPreset);
                    if (!found) return null;
                    const IconC = found.icon;
                    return (
                      <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${found.gradient} flex items-center justify-center text-white shadow-md`}>
                        <IconC className="h-5 w-5" />
                      </div>
                    );
                  })()
                )}
                <div>
                  <span className="text-xs font-bold text-white block">Selected Avatar</span>
                  <span className="text-[10px] text-slate-400">Ready to save to {group.name}</span>
                </div>
              </div>

              <button
                onClick={handleClear}
                className="text-xs text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
              >
                Remove Avatar
              </button>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-md transition cursor-pointer"
          >
            Save Profile Photo
          </button>
        </div>

      </div>
    </div>
  );
};
