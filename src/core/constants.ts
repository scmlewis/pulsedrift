import type {
  AchievementDefinition,
  AppSettings,
  BuiltinAmbientSoundId,
  BellSoundId,
  BreathingPhase,
  GuidedSettings,
  MoodId,
  ThemeId
} from '../types';

export const TIMER_CONFIG = {
  DEFAULT_DURATION: 600,
  MIN_SECONDS: 1,
  MAX_SECONDS: 59940, // 999 minutes
  PRESET_MINUTES: [5, 10, 15, 20, 30] as const,
  PROGRESS_RADIUS: 90
};

export const INPUT_LIMITS = {
  INTENTION_MAX_CHARS: 100,
  JOURNAL_MAX_CHARS: 500,
  GRATITUDE_MAX_CHARS: 200,
  TEMPLATE_NAME_MAX: 50,
  MAX_AUDIO_BYTES: 10 * 1024 * 1024
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'default',
  bellSound: 'singing-bowl',
  ambientSound: 'silence',
  volume: 0.7,
  intervalBell: 0,
  breathingPattern: '4-4',
  autoBreathing: false,
  notifications: true,
  wakeLock: true
};

export const DEFAULT_GUIDED_SETTINGS: GuidedSettings = {
  breathingGuidanceEnabled: true,
  mantraEnabled: false,
  mantraText: 'I am calm and present',
  mantraIntervalMs: 5 * 60 * 1000,
  voiceURI: 'default',
  voiceRate: 0.95
};

export const THEME_OPTIONS: { id: ThemeId; label: string; description: string }[] = [
  { id: 'default', label: 'Midnight Zen', description: 'Deep indigo dark palette' },
  { id: 'ocean', label: 'Deep Ocean', description: 'Calm abyssal teal & cyan' },
  { id: 'forest', label: 'Forest Canopy', description: 'Earthy moss & sage tones' },
  { id: 'sunset', label: 'Sunset Serenity', description: 'Warm twilight plum & peach' },
  { id: 'light', label: 'Morning Mist (Light)', description: 'Soft paper & botanical ink' }
];

export const BELL_OPTIONS: { id: BellSoundId; label: string }[] = [
  { id: 'singing-bowl', label: 'Tibetan Singing Bowl' },
  { id: 'soft-gong', label: 'Soft Gong' },
  { id: 'bell', label: 'Temple Bell' },
  { id: 'silence', label: 'Silence' }
];

export const AMBIENT_OPTIONS: { id: BuiltinAmbientSoundId; label: string }[] = [
  { id: 'silence', label: 'Silence' },
  { id: 'rain', label: 'Rain' },
  { id: 'waves', label: 'Ocean Waves' },
  { id: 'forest', label: 'Forest Birds' },
  { id: 'wind', label: 'Gentle Wind' },
  { id: 'zen', label: 'Zen Harmonic Drone' },
  { id: 'fire', label: 'Crackling Fire' },
  { id: 'brownNoise', label: 'Brown Noise' },
  { id: 'chants', label: 'Tibetan Chants' }
];

export const BUILTIN_BREATHING_PATTERNS: { value: string; label: string }[] = [
  { value: '4-4', label: 'Calm Breathing (4-4)' },
  { value: '4-7-8', label: 'Relaxing Breath (4-7-8)' },
  { value: '4-4-4-4', label: 'Box Breathing (4-4-4-4)' }
];

export const MOOD_RECOMMENDATIONS: Record<
  MoodId,
  { label: string; pattern: string; ambient: BuiltinAmbientSoundId; mantra: string; duration: number }
> = {
  anxious: {
    label: 'Anxious',
    pattern: '4-7-8',
    ambient: 'rain',
    mantra: 'I am safe in this moment',
    duration: 600
  },
  stressed: {
    label: 'Stressed',
    pattern: '4-4',
    ambient: 'wind',
    mantra: 'I release what I cannot control',
    duration: 600
  },
  restless: {
    label: 'Restless',
    pattern: '4-4-4-4',
    ambient: 'forest',
    mantra: 'I am exactly where I need to be',
    duration: 900
  },
  sad: {
    label: 'Sad',
    pattern: '4-4',
    ambient: 'waves',
    mantra: 'This feeling will pass',
    duration: 600
  },
  tired: {
    label: 'Tired',
    pattern: '4-4',
    ambient: 'brownNoise',
    mantra: 'Rest is productive',
    duration: 300
  },
  calm: {
    label: 'Calm',
    pattern: '4-4',
    ambient: 'silence',
    mantra: 'I am grateful for this moment',
    duration: 1200
  }
};

export interface GroundingStep {
  phase: string;
  visual: string;
  text: string;
  duration: number;
}

export const CALM_GROUNDING_SCRIPT: GroundingStep[] = [
  {
    phase: 'intro',
    visual: 'Take a slow, deep breath',
    text: 'Pause where you are. Take one slow breath in, and gently let it out.',
    duration: 4000
  },
  {
    phase: '5',
    visual: 'Notice 5 things you can see',
    text: 'Look around slowly and name five things you can see right now.',
    duration: 8000
  },
  {
    phase: '4',
    visual: 'Notice 4 things you can feel',
    text: 'Bring awareness to four things you can physically feel—your feet, your chair, the air on your skin.',
    duration: 8000
  },
  {
    phase: '3',
    visual: 'Notice 3 things you can hear',
    text: 'Listen gently and notice three distinct sounds around you.',
    duration: 8000
  },
  {
    phase: '2',
    visual: 'Notice 2 things you can smell',
    text: 'Take a soft breath in and notice two scents in the air.',
    duration: 7000
  },
  {
    phase: '1',
    visual: 'Notice 1 thing you can taste',
    text: 'Notice one thing you can taste, or simply the stillness of your breath.',
    duration: 7000
  },
  {
    phase: 'close',
    visual: 'You are grounded and safe',
    text: 'You are here in this moment. Carry this steadiness with you.',
    duration: 4000
  }
];

export const QUOTES: { text: string; author: string }[] = [
  { text: "The mind is like water. When it's turbulent, it's difficult to see. When it's calm, everything becomes clear.", author: 'Prasad Mahes' },
  { text: 'Feelings come and go like clouds in a windy sky. Conscious breathing is my anchor.', author: 'Thich Nhat Hanh' },
  { text: 'The present moment is filled with joy and happiness. If you are attentive, you will see it.', author: 'Thich Nhat Hanh' },
  { text: "In today's rush, we all think too much, seek too much, want too much and forget about the joy of just being.", author: 'Eckhart Tolle' },
  { text: 'Meditation is not about stopping thoughts, but recognizing that we are more than our thoughts.', author: 'Arianna Huffington' },
  { text: 'Quiet the mind, and the soul will speak.', author: 'Ma Jaya Sati Bhagavati' },
  { text: 'Your calm mind is the ultimate weapon against your challenges.', author: 'Bryant McGill' },
  { text: 'Within you, there is a stillness and a sanctuary to which you can retreat at any time.', author: 'Hermann Hesse' },
  { text: 'Meditation is the tongue of the soul and the language of our spirit.', author: 'Jeremy Taylor' },
  { text: 'The thing about meditation is: You become more and more you.', author: 'David Lynch' },
  { text: 'Breathe in deeply to bring your mind home to your body.', author: 'Thich Nhat Hanh' },
  { text: 'The quieter you become, the more you can hear.', author: 'Ram Dass' },
  { text: 'Nature does not hurry, yet everything is accomplished.', author: 'Lao Tzu' },
  { text: 'Peace comes from within. Do not seek it without.', author: 'Buddha' },
  { text: 'Be where you are, not where you think you should be.', author: 'Anonymous' },
  { text: 'The greatest weapon against stress is our ability to choose one thought over another.', author: 'William James' },
  { text: 'Mindfulness is a way of befriending ourselves and our experience.', author: 'Jon Kabat-Zinn' },
  { text: "You should sit in meditation for 20 minutes a day, unless you're too busy; then you should sit for an hour.", author: 'Zen Proverb' },
  { text: 'Almost everything will work again if you unplug it for a few minutes, including you.', author: 'Anne Lamott' },
  { text: 'Surrender to what is. Let go of what was. Have faith in what will be.', author: 'Sonia Ricotti' },
  { text: 'The soul always knows what to do to heal itself. The challenge is to silence the mind.', author: 'Caroline Myss' },
  { text: 'Every breath we take, every step we make, can be filled with peace, joy, and serenity.', author: 'Thich Nhat Hanh' },
  { text: 'Meditation brings wisdom; lack of meditation leaves ignorance.', author: 'Buddha' },
  { text: 'Life is available only in the present moment.', author: 'Thich Nhat Hanh' },
  { text: "Let go of the thoughts that don't make you strong.", author: 'Karen Salmansohn' },
  { text: 'When you realize nothing is lacking, the whole world belongs to you.', author: 'Lao Tzu' },
  { text: 'Calmness is the cradle of power.', author: 'Josiah Gilbert Holland' },
  { text: 'The more regularly and the more deeply you meditate, the sooner you will find yourself acting from a center of peace.', author: 'J. Donald Walters' },
  { text: "Don't let the behavior of others destroy your inner peace.", author: 'Dalai Lama' },
  { text: 'If you want to conquer the anxiety of life, live in the moment, live in the breath.', author: 'Amit Ray' },
  { text: 'To understand the immeasurable, the mind must be extraordinarily quiet, still.', author: 'Jiddu Krishnamurti' },
  { text: 'Empty your mind, be formless, shapeless — like water.', author: 'Bruce Lee' },
  { text: "The best time to relax is when you don't have time for it.", author: 'Sydney J. Harris' },
  { text: 'In the midst of movement and chaos, keep stillness inside of you.', author: 'Deepak Chopra' },
  { text: 'Your vision will become clear only when you can look into your own heart.', author: 'Carl Jung' },
  { text: 'Silence is a source of great strength.', author: 'Lao Tzu' },
  { text: 'When meditation is mastered, the mind is unwavering like the flame of a candle in a windless place.', author: 'Bhagavad Gita' },
  { text: 'The mind can go in a thousand directions, but on this beautiful path, I walk in peace.', author: 'Thich Nhat Hanh' },
  { text: 'Awareness is the greatest agent for change.', author: 'Eckhart Tolle' },
  { text: 'Where there is peace and meditation, there is neither anxiety nor doubt.', author: 'St. Francis de Sales' }
];

export const COMPLETION_MESSAGES = [
  'Well done. Carry this peace with you.',
  'Beautiful session. May this calm stay with you.',
  'Namaste. Your practice strengthens each day.',
  'Peace is always just a breath away.',
  "You've given yourself a wonderful gift today.",
  'May the stillness linger throughout your day.',
  'Your mind thanks you for this moment of peace.',
  'Each session is a step toward inner harmony.',
  'Breathe, and know that you are exactly where you need to be.',
  'This moment of calm is yours to keep.'
];

export const REFLECTION_PROMPTS = [
  'How do you feel now compared to before your session?',
  'What insights came up during your practice?',
  'What will you take with you from this session?',
  'Did you notice any shifts in your mind or body?',
  'How can you extend this calm into your day?'
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: 'first_session', title: 'First Breath', description: 'Completed your first meditation session', icon: '🌱' },
  { id: 'sessions_5', title: 'Steady Mind', description: 'Completed 5 meditation sessions', icon: '🪷' },
  { id: 'sessions_10', title: 'Dedicated Practitioner', description: 'Completed 10 meditation sessions', icon: '✨' },
  { id: 'sessions_25', title: 'Inner Anchor', description: 'Completed 25 meditation sessions', icon: '🧭' },
  { id: 'sessions_50', title: 'Zen Adept', description: 'Completed 50 meditation sessions', icon: '🏔️' },
  { id: 'sessions_100', title: 'Master of Stillness', description: 'Completed 100 meditation sessions', icon: '☀️' },
  { id: 'minutes_60', title: 'Hour of Peace', description: 'Accumulated 60 minutes of meditation', icon: '⏳' },
  { id: 'minutes_300', title: 'Five Hours Deep', description: 'Accumulated 300 minutes of meditation', icon: '🌊' },
  { id: 'minutes_600', title: 'Ten Hours of Calm', description: 'Accumulated 600 minutes of meditation', icon: '🌌' },
  { id: 'streak_3', title: '3-Day Streak', description: 'Meditated 3 days in a row', icon: '🔥' },
  { id: 'streak_7', title: 'Weekly Harmony', description: 'Meditated 7 days in a row', icon: '🌟' },
  { id: 'streak_30', title: 'Lunar Cycle', description: 'Meditated 30 days in a row', icon: '🌙' },
  { id: 'long_session', title: 'Deep Sit', description: 'Completed a 30+ minute session', icon: '🧘' }
];

export function parseBreathingPattern(pattern: string): BreathingPhase[] {
  const parts = pattern
    .split('-')
    .map((n) => Number(n))
    .filter((n) => !Number.isNaN(n) && n >= 0);

  if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
    return [
      { name: 'inhale', label: 'Inhale', duration: parts[0] },
      { name: 'exhale', label: 'Exhale', duration: parts[1] }
    ];
  }
  if (parts.length === 3 && parts[0] > 0 && parts[2] > 0) {
    const phases: BreathingPhase[] = [{ name: 'inhale', label: 'Inhale', duration: parts[0] }];
    if (parts[1] > 0) phases.push({ name: 'hold', label: 'Hold', duration: parts[1] });
    phases.push({ name: 'exhale', label: 'Exhale', duration: parts[2] });
    return phases;
  }
  if (parts.length === 4 && parts[0] > 0 && parts[2] > 0) {
    const phases: BreathingPhase[] = [{ name: 'inhale', label: 'Inhale', duration: parts[0] }];
    if (parts[1] > 0) phases.push({ name: 'hold', label: 'Hold', duration: parts[1] });
    phases.push({ name: 'exhale', label: 'Exhale', duration: parts[2] });
    if (parts[3] > 0) phases.push({ name: 'hold2', label: 'Hold', duration: parts[3] });
    return phases;
  }
  return [
    { name: 'inhale', label: 'Inhale', duration: 4 },
    { name: 'exhale', label: 'Exhale', duration: 4 }
  ];
}

export function formatDurationClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function getDailyQuote(date: Date = new Date()): { text: string; author: string } {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );
  return QUOTES[dayOfYear % QUOTES.length];
}
