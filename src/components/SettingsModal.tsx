import { useEffect, useRef, useState } from 'react';
import { Bookmark, Play, Plus, Trash2, Upload } from 'lucide-react';
import { Modal } from './Modal';
import { useAppStore } from '../store/useAppStore';
import {
  AMBIENT_OPTIONS,
  BELL_OPTIONS,
  BUILTIN_BREATHING_PATTERNS,
  INPUT_LIMITS,
  THEME_OPTIONS
} from '../core/constants';
import { guidanceEngine } from '../core/guidanceEngine';
import type { AmbientSoundId, BellSoundId, ThemeId } from '../types';

type SettingsTab = 'audio' | 'presets' | 'guidance' | 'appearance';

export function SettingsModal() {
  const isOpen = useAppStore((s) => s.activeModal === 'settings');
  const setActiveModal = useAppStore((s) => s.setActiveModal);
  const data = useAppStore((s) => s.data);
  const customAudios = useAppStore((s) => s.customAudios);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const updateGuided = useAppStore((s) => s.updateGuided);
  const previewBell = useAppStore((s) => s.previewBell);
  const previewAmbient = useAppStore((s) => s.previewAmbient);
  const uploadCustomAudio = useAppStore((s) => s.uploadCustomAudio);
  const removeCustomAudio = useAppStore((s) => s.removeCustomAudio);
  const saveTemplate = useAppStore((s) => s.saveTemplate);
  const loadTemplate = useAppStore((s) => s.loadTemplate);
  const deleteTemplate = useAppStore((s) => s.deleteTemplate);
  const saveRitual = useAppStore((s) => s.saveRitual);
  const runRitual = useAppStore((s) => s.runRitual);
  const deleteRitual = useAppStore((s) => s.deleteRitual);
  const addCustomPattern = useAppStore((s) => s.addCustomPattern);
  const deleteCustomPattern = useAppStore((s) => s.deleteCustomPattern);
  const openConfirm = useAppStore((s) => s.openConfirm);
  const addToast = useAppStore((s) => s.addToast);

  const [tab, setTab] = useState<SettingsTab>('audio');
  const [templateName, setTemplateName] = useState('');
  const [ritualName, setRitualName] = useState('');
  const [includeWarmup, setIncludeWarmup] = useState(true);
  const [customRatio, setCustomRatio] = useState({ in: '4', h1: '4', out: '6', h2: '0' });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const audioInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const loadVoices = () => setVoices(guidanceEngine.getAvailableVoices());
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [isOpen]);

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      addToast('Please select a valid audio file', 'warning');
      return;
    }
    if (file.size > INPUT_LIMITS.MAX_AUDIO_BYTES) {
      addToast('Audio file is too large (max 10MB)', 'warning');
      return;
    }
    await uploadCustomAudio(file);
    e.target.value = '';
  };

  const handleAddPattern = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = [customRatio.in, customRatio.h1, customRatio.out, customRatio.h2]
      .map((v) => Math.max(0, parseInt(v, 10) || 0));
    if (parts[0] < 1 || parts[2] < 1) {
      addToast('Inhale and exhale must be at least 1 second', 'warning');
      return;
    }
    const ratio =
      parts[3] > 0
        ? parts.join('-')
        : parts[1] > 0
          ? `${parts[0]}-${parts[1]}-${parts[2]}`
          : `${parts[0]}-${parts[2]}`;
    addCustomPattern(ratio);
  };

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'audio', label: 'Audio' },
    { id: 'presets', label: 'Templates & Rituals' },
    { id: 'guidance', label: 'Breathing & Voice' },
    { id: 'appearance', label: 'Theme & App' }
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setActiveModal(null)}
      title="Settings"
      maxWidthClass="max-w-xl"
    >
      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 mb-5 p-1 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className="flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer"
            style={{
              background: tab === t.id ? 'var(--accent-primary)' : 'transparent',
              color: tab === t.id ? '#fff' : 'var(--text-secondary)'
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Audio Tab */}
      {tab === 'audio' && (
        <div className="flex flex-col gap-5">
          <div>
            <label htmlFor="bellSelect" className="block text-sm font-medium mb-1">
              Bell Sound
            </label>
            <select
              id="bellSelect"
              value={data.settings.bellSound}
              onChange={(e) => {
                const bell = e.target.value as BellSoundId;
                updateSettings({ bellSound: bell });
                previewBell(bell);
              }}
              className="zen-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {BELL_OPTIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ambientSelect" className="block text-sm font-medium mb-1">
              Ambient Soundscape
            </label>
            <select
              id="ambientSelect"
              value={data.settings.ambientSound}
              onChange={(e) => {
                const amb = e.target.value as AmbientSoundId;
                updateSettings({ ambientSound: amb });
                previewAmbient(amb);
              }}
              className="zen-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {AMBIENT_OPTIONS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
              {customAudios.map((c) => (
                <option key={c.id} value={`custom_${c.id}`}>
                  {c.name} (custom)
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium mb-1">
              <label htmlFor="volumeRange">Master Volume</label>
              <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {Math.round(data.settings.volume * 100)}%
              </span>
            </div>
            <input
              id="volumeRange"
              type="range"
              min={0}
              max={100}
              value={Math.round(data.settings.volume * 100)}
              onChange={(e) => updateSettings({ volume: Number(e.target.value) / 100 })}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label htmlFor="intervalBellSelect" className="block text-sm font-medium mb-1">
              Interval Bell
            </label>
            <select
              id="intervalBellSelect"
              value={data.settings.intervalBell}
              onChange={(e) => updateSettings({ intervalBell: Number(e.target.value) })}
              className="zen-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              <option value={0}>Off</option>
              <option value={1}>Every 1 minute</option>
              <option value={5}>Every 5 minutes</option>
              <option value={10}>Every 10 minutes</option>
            </select>
          </div>

          <div className="pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-medium">Custom Ambient Audio (Saved Offline)</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Stored persistently in IndexedDB (MP3, WAV, OGG, max 10MB)
                </p>
              </div>
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white cursor-pointer"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload
              </button>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={handleAudioUpload}
              />
            </div>

            {customAudios.length > 0 && (
              <div className="flex flex-col gap-1.5 mt-2">
                {customAudios.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-xs"
                    style={{ background: 'var(--bg-secondary)' }}
                  >
                    <span className="truncate font-medium">{a.name}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span style={{ color: 'var(--text-muted)' }}>
                        {Math.round(a.size / 1024)} KB
                      </span>
                      <button
                        type="button"
                        onClick={() => void removeCustomAudio(a.id)}
                        aria-label={`Remove ${a.name}`}
                        className="opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Templates & Rituals Tab */}
      {tab === 'presets' && (
        <div className="flex flex-col gap-6">
          <section>
            <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <Bookmark className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              Session Templates
            </h3>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={templateName}
                maxLength={INPUT_LIMITS.TEMPLATE_NAME_MAX}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Save current settings as..."
                className="zen-input flex-1 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  saveTemplate(templateName);
                  setTemplateName('');
                }}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                style={{ background: 'var(--accent-primary)' }}
              >
                Save
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {data.templates.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  No templates saved yet.
                </p>
              ) : (
                data.templates.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs"
                    style={{ background: 'var(--bg-secondary)' }}
                  >
                    <div>
                      <div className="font-semibold text-sm">{t.name}</div>
                      <div style={{ color: 'var(--text-muted)' }}>
                        {Math.round(t.duration / 60)} min • {t.bellSound} • {t.ambientSound}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          loadTemplate(t.id);
                          setActiveModal(null);
                        }}
                        className="rounded-lg px-3 py-1.5 font-medium text-white cursor-pointer"
                        style={{ background: 'var(--accent-primary)' }}
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openConfirm({
                            title: 'Delete Template',
                            message: `Delete template "${t.name}"?`,
                            confirmLabel: 'Delete',
                            danger: true,
                            onConfirm: () => deleteTemplate(t.id)
                          })
                        }
                        aria-label={`Delete ${t.name}`}
                        className="p-1.5 opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="pt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
            <h3 className="text-sm font-semibold mb-1">Guided Rituals</h3>
            <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
              Chain a breathing warm-up directly into your timed meditation.
            </p>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={ritualName}
                maxLength={INPUT_LIMITS.TEMPLATE_NAME_MAX}
                onChange={(e) => setRitualName(e.target.value)}
                placeholder="e.g., Morning Clarity Ritual"
                className="zen-input flex-1 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  saveRitual(ritualName, includeWarmup);
                  setRitualName('');
                }}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                style={{ background: 'var(--accent-zen)', color: '#0d1117' }}
              >
                Save Ritual
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs mb-3 cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={includeWarmup}
                onChange={(e) => setIncludeWarmup(e.target.checked)}
              />
              Include breathing warm-up step ({data.settings.breathingPattern})
            </label>

            <div className="flex flex-col gap-2">
              {data.rituals.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  No rituals created yet.
                </p>
              ) : (
                data.rituals.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs"
                    style={{ background: 'var(--bg-secondary)' }}
                  >
                    <div>
                      <div className="font-semibold text-sm">{r.name}</div>
                      <div style={{ color: 'var(--text-muted)' }}>
                        {r.steps.length} step{r.steps.length === 1 ? '' : 's'} •{' '}
                        {Math.round(r.steps.reduce((s, st) => s + st.duration, 0) / 60)} min total
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => runRitual(r.id)}
                        className="flex items-center gap-1 rounded-lg px-3 py-1.5 font-medium cursor-pointer"
                        style={{ background: 'var(--accent-zen)', color: '#0d1117' }}
                      >
                        <Play className="h-3 w-3" />
                        Run
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openConfirm({
                            title: 'Delete Ritual',
                            message: `Delete ritual "${r.name}"?`,
                            confirmLabel: 'Delete',
                            danger: true,
                            onConfirm: () => deleteRitual(r.id)
                          })
                        }
                        aria-label={`Delete ${r.name}`}
                        className="p-1.5 opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* Guidance & Breathing Tab */}
      {tab === 'guidance' && (
        <div className="flex flex-col gap-5">
          <div>
            <label htmlFor="defaultBreathPattern" className="block text-sm font-medium mb-1">
              Default Breathing Pattern
            </label>
            <select
              id="defaultBreathPattern"
              value={data.settings.breathingPattern}
              onChange={(e) => updateSettings({ breathingPattern: e.target.value })}
              className="zen-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {BUILTIN_BREATHING_PATTERNS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
              {data.customPatterns.map((cp) => (
                <option key={cp.id} value={cp.pattern}>
                  {cp.name} ({cp.pattern})
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleAddPattern} className="flex flex-col gap-2">
            <span className="text-sm font-medium">Custom Breathing Ratio (seconds)</span>
            <div className="grid grid-cols-5 gap-2">
              <input
                type="number"
                min={1}
                max={20}
                value={customRatio.in}
                onChange={(e) => setCustomRatio({ ...customRatio, in: e.target.value })}
                placeholder="In"
                aria-label="Inhale seconds"
                className="zen-input rounded-lg px-2 py-1.5 text-center text-sm"
              />
              <input
                type="number"
                min={0}
                max={20}
                value={customRatio.h1}
                onChange={(e) => setCustomRatio({ ...customRatio, h1: e.target.value })}
                placeholder="Hold"
                aria-label="Hold seconds"
                className="zen-input rounded-lg px-2 py-1.5 text-center text-sm"
              />
              <input
                type="number"
                min={1}
                max={20}
                value={customRatio.out}
                onChange={(e) => setCustomRatio({ ...customRatio, out: e.target.value })}
                placeholder="Out"
                aria-label="Exhale seconds"
                className="zen-input rounded-lg px-2 py-1.5 text-center text-sm"
              />
              <input
                type="number"
                min={0}
                max={20}
                value={customRatio.h2}
                onChange={(e) => setCustomRatio({ ...customRatio, h2: e.target.value })}
                placeholder="Hold"
                aria-label="Second hold seconds"
                className="zen-input rounded-lg px-2 py-1.5 text-center text-sm"
              />
              <button
                type="submit"
                className="flex items-center justify-center rounded-lg text-white cursor-pointer"
                style={{ background: 'var(--accent-primary)' }}
                aria-label="Add custom pattern"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {data.customPatterns.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {data.customPatterns.map((cp) => (
                  <span
                    key={cp.id}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs"
                    style={{ background: 'var(--bg-secondary)' }}
                  >
                    {cp.pattern}
                    <button
                      type="button"
                      onClick={() => deleteCustomPattern(cp.id)}
                      aria-label={`Remove pattern ${cp.pattern}`}
                      className="opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </form>

          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Voice Breathing Guidance (TTS)</span>
            <input
              type="checkbox"
              checked={data.guided.breathingGuidanceEnabled}
              onChange={(e) => updateGuided({ breathingGuidanceEnabled: e.target.checked })}
            />
          </label>

          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Periodic Spoken Mantra</span>
            <input
              type="checkbox"
              checked={data.guided.mantraEnabled}
              onChange={(e) => updateGuided({ mantraEnabled: e.target.checked })}
            />
          </label>

          {data.guided.mantraEnabled && (
            <div>
              <label htmlFor="mantraInput" className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>
                Mantra Text
              </label>
              <input
                id="mantraInput"
                type="text"
                value={data.guided.mantraText}
                onChange={(e) => updateGuided({ mantraText: e.target.value })}
                className="zen-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="voiceSelect" className="block text-sm font-medium mb-1">
              Voice Guide
            </label>
            <select
              id="voiceSelect"
              value={data.guided.voiceURI}
              onChange={(e) => updateGuided({ voiceURI: e.target.value })}
              className="zen-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              <option value="default">Default System Voice</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium mb-1">
              <label htmlFor="voiceRateRange">Guidance Speed</label>
              <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {data.guided.voiceRate.toFixed(2)}x
              </span>
            </div>
            <input
              id="voiceRateRange"
              type="range"
              min={60}
              max={140}
              value={Math.round(data.guided.voiceRate * 100)}
              onChange={(e) => updateGuided({ voiceRate: Number(e.target.value) / 100 })}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>
        </div>
      )}

      {/* Appearance & App Tab */}
      {tab === 'appearance' && (
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="text-sm font-medium mb-2">Visual Theme</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {THEME_OPTIONS.map((t) => {
                const active = data.settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateSettings({ theme: t.id as ThemeId })}
                    className="rounded-xl p-3 text-left transition cursor-pointer"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: `1.5px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`
                    }}
                  >
                    <div className="text-sm font-semibold">{t.label}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {t.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between text-sm cursor-pointer">
            <div>
              <div>Keep Screen Awake (Wake Lock)</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Prevents mobile display from dimming mid-session
              </div>
            </div>
            <input
              type="checkbox"
              checked={data.settings.wakeLock}
              onChange={(e) => updateSettings({ wakeLock: e.target.checked })}
            />
          </label>

          <label className="flex items-center justify-between text-sm cursor-pointer">
            <div>
              <div>Browser Notifications</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Notify when your meditation completes
              </div>
            </div>
            <input
              type="checkbox"
              checked={data.settings.notifications}
              onChange={(e) => {
                const enabled = e.target.checked;
                updateSettings({ notifications: enabled });
                if (enabled && 'Notification' in window && Notification.permission === 'default') {
                  void Notification.requestPermission();
                }
              }}
            />
          </label>
        </div>
      )}
    </Modal>
  );
}
