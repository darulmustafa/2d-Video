/*!
 * config.js — সব ধ্রুবক এক জায়গায়
 * দৃশ্য, আবহাওয়া, ক্যামেরা, রঙের প্যালেট, চরিত্রের স্টাইল আর ডিফল্ট স্ক্রিপ্ট।
 * এখানে কোনো DOM বা Canvas কল নেই — শুধু ডেটা।
 */
(function (global) {
  'use strict';

  var CS = (global.CS = global.CS || {});

  /* -------------------------------------------------------------- আকার --- */
  // Canvas-এর আসল রেজোলিউশন ঠিক এই মাপেই থাকবে (CSS দিয়ে শুধু ছোট দেখাবে)।
  CS.SIZES = [
    { key: '9:16', label: '৯:১৬ (রিলস)', w: 1080, h: 1920, hint: 'ইউটিউব শর্টস, ফেসবুক/ইনস্টাগ্রাম রিলস' },
    { key: '16:9', label: '১৬:৯ (ইউটিউব)', w: 1920, h: 1080, hint: 'সাধারণ ইউটিউব ভিডিও' },
    { key: '1:1', label: '১:১ (স্কয়ার)', w: 1080, h: 1080, hint: 'ফেসবুক ফিড পোস্ট' },
    { key: '4:5', label: '৪:৫ (পোর্ট্রেট)', w: 1080, h: 1350, hint: 'ফেসবুক/ইনস্টাগ্রাম পোর্ট্রেট পোস্ট' }
  ];

  CS.FPS_OPTIONS = [30, 60];

  /** দৃশ্য বদলের ধরন — এক দৃশ্য থেকে আরেকটায় যাওয়ার সময় */
  CS.TRANSITIONS = [
    { key: 'fade', label: 'ক্রসফেড (মিলিয়ে যায়)' },
    { key: 'slide', label: 'স্লাইড (পাশ থেকে ঢোকে)' },
    { key: 'wipe', label: 'ওয়াইপ (পর্দা সরে যায়)' },
    { key: 'cut', label: 'কাট (সরাসরি বদল)' }
  ];
  CS.DEFAULT_TRANSITION = 'fade';
  CS.DEFAULT_SIZE = '9:16';
  CS.DEFAULT_FPS = 30;

  /* -------------------------------------------------------------- দৃশ্য --- */
  // key হলো ভেতরের নাম, label ব্যবহারকারী দেখবে, alias দিয়ে স্ক্রিপ্টের ট্যাগ মেলানো হয়।
  CS.SCENES = [
    {
      key: 'river',
      ground: 0.855,
      label: 'নদীর ঘাট',
      emoji: '⛵',
      aliases: ['নদীর ঘাট', 'নদী', 'ঘাট', 'নৌকা', 'নদীঘাট', 'river', 'ghat', 'boat']
    },
    {
      key: 'teashop',
      ground: 0.86,
      label: 'চায়ের দোকান',
      emoji: '🍵',
      aliases: ['চায়ের দোকান', 'চা', 'চায়ের', 'দোকান', 'tea', 'teashop', 'shop']
    },
    {
      key: 'street',
      ground: 0.86,
      label: 'শহরের রাস্তা',
      emoji: '🚌',
      aliases: ['শহরের রাস্তা', 'শহর', 'রাস্তা', 'সড়ক', 'street', 'city', 'road']
    },
    {
      key: 'paddy',
      ground: 0.86,
      label: 'ধানক্ষেত',
      emoji: '🌾',
      aliases: ['ধানক্ষেত', 'ধানের মাঠ', 'ধান', 'খেত', 'গ্রাম', 'paddy', 'field', 'village']
    },
    {
      key: 'classroom',
      ground: 0.86,
      label: 'ক্লাসরুম',
      emoji: '🏫',
      aliases: ['ক্লাসরুম', 'ক্লাস', 'স্কুল', 'শ্রেণিকক্ষ', 'classroom', 'school']
    },
    {
      key: 'nightsky',
      ground: 0.86,
      label: 'রাতের আকাশ',
      emoji: '🌙',
      aliases: ['রাতের আকাশ', 'রাত', 'আকাশ', 'তারা', 'night', 'nightsky', 'sky']
    },
    {
      key: 'drawingroom',
      ground: 0.86,
      label: 'ড্রয়িংরুম',
      emoji: '🛋️',
      aliases: ['ড্রয়িংরুম', 'বসার ঘর', 'ঘর', 'বাড়ি', 'রুম', 'drawingroom', 'room', 'home']
    },
    {
      key: 'mosque',
      ground: 0.86,
      label: 'মসজিদ',
      emoji: '🕌',
      aliases: ['মসজিদ', 'মসজিদের', 'মিনার', 'mosque', 'masjid']
    },
    {
      key: 'market',
      ground: 0.86,
      label: 'গ্রামের হাট',
      emoji: '🧺',
      aliases: ['গ্রামের হাট', 'হাট', 'বাজার', 'market', 'haat']
    },
    {
      key: 'hospital',
      ground: 0.86,
      label: 'হাসপাতাল',
      emoji: '🏥',
      aliases: ['হাসপাতাল', 'ডাক্তার', 'ক্লিনিক', 'hospital', 'clinic']
    },
    {
      key: 'festival',
      ground: 0.86,
      label: 'উৎসব (আতশবাজি)',
      emoji: '🎆',
      aliases: ['উৎসব', 'আতশবাজি', 'অনুষ্ঠান', 'ঈদ', 'পূজা', 'festival', 'fireworks']
    },
    {
      key: 'playground',
      ground: 0.86,
      label: 'খেলার মাঠ',
      emoji: '⚽',
      aliases: ['খেলার মাঠ', 'মাঠ', 'খেলা', 'ফুটবল', 'playground', 'football']
    }
  ];

  /* ------------------------------------------------------------ আবহাওয়া --- */
  CS.WEATHERS = [
    { key: 'clear', label: 'পরিষ্কার', emoji: '☀️', aliases: ['পরিষ্কার', 'সাধারণ', 'clear'] },
    { key: 'rain', label: 'বৃষ্টি', emoji: '🌧️', aliases: ['বৃষ্টি', 'বর্ষা', 'rain'] },
    { key: 'fog', label: 'কুয়াশা', emoji: '🌫️', aliases: ['কুয়াশা', 'কুয়াশায়', 'fog', 'mist'] },
    { key: 'fireflies', label: 'জোনাকি', emoji: '✨', aliases: ['জোনাকি', 'fireflies', 'firefly'] },
    { key: 'sunny', label: 'রোদ', emoji: '🌞', aliases: ['রোদ', 'রোদেলা', 'sunny', 'sun'] }
  ];

  /* -------------------------------------------------------------- ক্যামেরা --- */
  CS.CAMERAS = [
    { key: 'static', label: 'স্থির', emoji: '🎯', aliases: ['স্থির', 'static', 'still'] },
    { key: 'zoom', label: 'জুম', emoji: '🔍', aliases: ['জুম', 'zoom'] },
    { key: 'pan', label: 'প্যান', emoji: '↔️', aliases: ['প্যান', 'pan'] },
    { key: 'shake', label: 'শেক', emoji: '📳', aliases: ['শেক', 'shake'] }
  ];

  /* -------------------------------------------------------------- ইমোশন --- */
  // [ইমোশন: হাসি] — মুখের অভিব্যক্তি বদলায়
  CS.EMOTIONS = [
    { key: 'neutral', label: 'স্বাভাবিক', emoji: '😐', aliases: ['স্বাভাবিক', 'শান্ত', 'neutral', 'normal'] },
    { key: 'happy', label: 'হাসি', emoji: '😄', aliases: ['হাসি', 'আনন্দ', 'খুশি', 'খুশী', 'happy', 'joy', 'smile'] },
    { key: 'sad', label: 'দুঃখ', emoji: '😢', aliases: ['দুঃখ', 'কান্না', 'মন খারাপ', 'sad', 'cry'] },
    { key: 'angry', label: 'রাগ', emoji: '😠', aliases: ['রাগ', 'রাগান্বিত', 'বিরক্ত', 'angry', 'mad'] },
    { key: 'scared', label: 'ভয়', emoji: '😨', aliases: ['ভয়', 'ভীত', 'আতঙ্ক', 'scared', 'fear', 'afraid'] },
    { key: 'surprised', label: 'অবাক', emoji: '😲', aliases: ['অবাক', 'বিস্ময়', 'চমক', 'surprised', 'shock', 'wow'] }
  ];

  /* -------------------------------------------------------------- অ্যাকশন --- */
  // [অ্যাকশন: হাঁটা] — শরীরের নড়াচড়া ও পজিশন বদলায়
  CS.ACTIONS = [
    { key: 'idle', label: 'দাঁড়ানো', emoji: '🧍', aliases: ['দাঁড়ানো', 'স্থির', 'idle', 'stand'] },
    { key: 'walk', label: 'হাঁটা', emoji: '🚶', aliases: ['হাঁটা', 'হেঁটে', 'walk'] },
    { key: 'run', label: 'দৌড়ানো', emoji: '🏃', aliases: ['দৌড়ানো', 'দৌড়', 'run'] },
    { key: 'wave', label: 'হাত নাড়া', emoji: '👋', aliases: ['হাত নাড়া', 'হাতনাড়া', 'wave'] },
    { key: 'sit', label: 'বসা', emoji: '🪑', aliases: ['বসা', 'বসে', 'sit'] },
    { key: 'point', label: 'ইশারা', emoji: '👉', aliases: ['ইশারা', 'আঙুল', 'point'] },
    { key: 'jump', label: 'লাফানো', emoji: '🤸', aliases: ['লাফানো', 'লাফ', 'jump'] },
    { key: 'nod', label: 'মাথা নাড়া', emoji: '🙂', aliases: ['মাথা নাড়া', 'সম্মতি', 'nod'] },
    { key: 'enter', label: 'এগিয়ে আসা', emoji: '➡️', aliases: ['এগিয়ে আসা', 'প্রবেশ', 'enter'] },
    { key: 'exit', label: 'চলে যাওয়া', emoji: '⬅️', aliases: ['চলে যাওয়া', 'প্রস্থান', 'exit', 'leave'] }
  ];

  /* ----------------------------------------------------------------- দিক --- */
  // [দিক: ডান] — বক্তা ফ্রেমের কোন দিকে দাঁড়াবে
  CS.DIRECTIONS = [
    { key: 'center', label: 'মুখোমুখি', aliases: ['মুখোমুখি', 'মাঝে', 'কেন্দ্র', 'center', 'middle', 'face'] },
    { key: 'left', label: 'বাম', aliases: ['বাম', 'বাঁ', 'left'] },
    { key: 'right', label: 'ডান', aliases: ['ডান', 'right'] }
  ];

  /* ------------------------------------------------- সংলাপ থেকে অটো-ডিটেকশন --- */
  // ট্যাগ না দিলেও এই শব্দগুলো দেখে ইমোশন/অ্যাকশন বেছে নেওয়া হয়।
  CS.KEYWORD_HINTS = {
    emotion: {
      happy: ['হাসি', 'হাসে', 'হাসো', 'হাসতে', 'আনন্দ', 'খুশি', 'খুশী', 'দারুণ', 'ভালো', 'ভাল', 'সুন্দর', 'সফল', 'ধন্যবাদ', 'বাহ', 'হাহা', 'মজা',
        'happy', 'great', 'nice', 'good', 'wow', 'yay', 'thanks'],
      sad: ['দুঃখ', 'কান্না', 'কাঁদ', 'মন খারাপ', 'কষ্ট', 'ব্যথা', 'হারিয়ে', 'একা', 'দুঃখিত', 'sad', 'sorry', 'cry', 'alone'],
      angry: ['রাগ', 'রাগে', 'থামো', 'থাম', 'চুপ', 'বিরক্ত', 'ধুর', 'না না', 'কী করলে', 'angry', 'stop it', 'shut', 'mad'],
      scared: ['ভয়', 'ভীত', 'বাঁচাও', 'আতঙ্ক', 'ভূত', 'কাঁপছে', 'scared', 'fear', 'help', 'afraid'],
      surprised: ['কী!', 'কি!', 'সত্যি', 'ওহ', 'ওরে', 'অবাক', 'তাই নাকি', 'কি করে', 'surprised', 'really', 'what', 'oh']
    },
    action: {
      run: ['দৌড়', 'ছুটে', 'run'],
      walk: ['চলো', 'যাই', 'যাব', 'হেঁটে', 'হাঁট', 'walk', 'lets go', 'go '],
      wave: ['হাত নাড়', 'বিদায়', 'আসসালামু', 'wave', 'bye', 'hello'],
      point: ['দেখো', 'দেখ', 'ওই যে', 'ঐ যে', 'ঐখানে', 'look', 'see there'],
      sit: ['বসো', 'বসে', 'বসি', 'sit'],
      jump: ['লাফ', 'ঝাঁপ', 'jump'],
      nod: ['ঠিক আছে', 'আচ্ছা', 'হুম', 'okay', 'ok', 'hmm'],
      enter: ['এসো', 'এসে', 'প্রবেশ', 'come in', 'enter'],
      exit: ['চলে যাই', 'যাচ্ছি', 'বিদায়', 'exit', 'leaving']
    }
  };

  /* ------------------------------------------------------ TTS কণ্ঠের বৈশিষ্ট্য --- */
  // ধরন অনুযায়ী পিচ/গতির গুণিতক — ব্যবহারকারীর বেস সেটিংসের উপর প্রয়োগ হয়।
  CS.TTS_STYLE = {
    boy: { pitch: 1.0, rate: 1.0 },
    girl: { pitch: 1.18, rate: 1.03 },
    old: { pitch: 0.86, rate: 0.9 },
    bearded: { pitch: 0.8, rate: 0.94 }
  };

  /* ---------------------------------------------------------------- রঙ --- */
  CS.PALETTE = {
    skyDayTop: '#8ed6ff',
    skyDayBottom: '#dff3ff',
    skyDuskTop: '#ffb36b',
    skyDuskBottom: '#ffe2b8',
    skyNightTop: '#0b1030',
    skyNightBottom: '#28356e',
    sun: '#ffd45e',
    cloud: '#ffffff',
    ground: '#7cc576',
    groundDark: '#57a35a',
    soil: '#c98b56',
    water: '#4aa8d8',
    waterDeep: '#2f7fae',
    wall: '#f2e6d2',
    wallDark: '#dccbb2',
    wood: '#a2603a',
    tin: '#c9d4dd',
    brick: '#b5563f',
    leaf: '#2f8f4e',
    leafLight: '#54b96b',
    trunk: '#7a4a2b',
    ink: '#20232b',
    white: '#ffffff',
    green: '#4ade80',
    accent: '#ff8a3d',
    night: '#0b1030'
  };

  /* ---------------------------------------------------------- চরিত্রের স্টাইল --- */
  // ধরন অনুযায়ী ডিফল্ট রং — ব্যবহারকারী পরে UI থেকে বদলাতে পারবে।
  CS.STYLES = {
    boy: { key: 'boy', label: 'ছেলে', skin: '#f7d3ae', hair: '#221812', dress: '#3b82f6', height: 1, hairStyle: 'short' },
    girl: { key: 'girl', label: 'মেয়ে', skin: '#f8d8b8', hair: '#1d1410', dress: '#e0568c', height: 0.97, hairStyle: 'long' },
    old: { key: 'old', label: 'বয়স্ক', skin: '#eec9a4', hair: '#d9d9d9', dress: '#8b6f47', height: 0.95, hairStyle: 'old', glasses: true },
    bearded: { key: 'bearded', label: 'দাড়িওয়ালা', skin: '#e8bd92', hair: '#2b2118', dress: '#2f7f6b', height: 1, hairStyle: 'beard' }
  };
  CS.STYLE_ORDER = ['boy', 'girl', 'old', 'bearded'];

  // নাম দেখে ধরন অনুমান (§৫.১)
  CS.NAME_HINTS = {
    old: ['দাদা', 'দাদু', 'নানা', 'নানু', 'চাচা', 'মাস্টার', 'শিক্ষক', 'খালু', 'মামা', 'বুড়ো', 'মুরুব্বি'],
    girl: [
      'মিতু', 'রিয়া', 'সুমি', 'আপু', 'দিদি', 'খালা', 'বউ', 'মেয়ে', 'মা', 'আম্মু', 'নানি',
      'শারমিন', 'তাসনিম', 'ফারিয়া', 'সাদিয়া', 'নুসরাত', 'জান্নাত', 'মারিয়া', 'লিমা', 'তনু',
      'পপি', 'রুমা', 'সাথী', 'মৌসুমী', 'শিলা', 'অপু', 'রেখা', 'সাবা', 'আয়েশা', 'খাদিজা',
      'গার্ল', 'girl', 'sister'
    ],
    bearded: ['দাড়িওয়ালা', 'মৌলভী', 'হুজুর', 'মিয়া', 'bearded']
  };

  /* ------------------------------------------------------------- টাইমিং --- */
  CS.TIMING = {
    charFactor: 0.085, // প্রতি অক্ষরে সেকেন্ড
    base: 1.5, // অতিরিক্ত সেকেন্ড
    minLine: 2.0,
    maxLine: 14.0,
    transition: 0.25, // দৃশ্য বদলের ফেড (সেকেন্ড)
    minTimeline: 2.0
  };

  /* -------------------------------------------------------------- এক্সপোর্ট --- */
  CS.MIME_CANDIDATES = [
    { mime: 'video/mp4;codecs="avc1.42E01E,mp4a.40.2"', ext: 'mp4', label: 'MP4 (H.264)' },
    { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WebM (VP9)' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WebM (VP8)' },
    { mime: 'video/webm', ext: 'webm', label: 'WebM' }
  ];
  CS.VIDEO_BITRATE = 12000000; // ১২ Mbps
  CS.AUDIO_BITRATE = 128000;

  /* ------------------------------------------------------------ ডিফল্ট স্ক্রিপ্ট --- */
  CS.DEFAULT_SCRIPT = [
    '[দৃশ্য: নদীর ঘাট]',
    'রাফি: চলো আজ নদীঘাটে বেড়াতে যাই!',
    'মিতু: না, আগে চায়ের দোকানে যাই।',
    'রাফি: আচ্ছা, তাহলে তোমার কথাই থাকল।',
    'আজকের সকালটা খুব সুন্দর।',
    '',
    '[দৃশ্য: চায়ের দোকান] [আবহাওয়া: বৃষ্টি] [ক্যামেরা: জুম]',
    'মিতু: এক কাপ চা দাও ভাই।',
    'মিতু: সিঙ্গাড়াও একটু দিও!',
    'রাফি: বৃষ্টির দিনে চায়ের স্বাদই আলাদা।',
    '',
    '[দৃশ্য: ধানক্ষেত] [আবহাওয়া: রোদ] [ক্যামেরা: প্যান]',
    'রাফি: এই সবুজ মাঠ দেখলে মন ভালো হয়ে যায়।',
    'মিতু: তাহলে আজকের বেড়াটা সফল!'
  ].join('\n');

  /* ------------------------------------------------------------ ডিফল্ট প্রজেক্ট --- */
  CS.DEFAULT_PROJECT = {
    script: CS.DEFAULT_SCRIPT,
    size: CS.DEFAULT_SIZE,
    fps: CS.DEFAULT_FPS,
    chars: {}, // নাম -> { name, style, skin, hair, dress }
    weathers: {}, // চাইলে ব্যবহারকারীর বাছাই (ভবিষ্যতে ব্যবহারের জন্য রাখা)
    savedAt: null
  };

  /* ---------------------------------------------------------------- পাথ --- */
  CS.STORAGE_KEY = 'cartoon-studio-v1';
  CS.APP_NAME = 'কার্টুন স্টুডিও';
})(typeof window !== 'undefined' ? window : globalThis);
