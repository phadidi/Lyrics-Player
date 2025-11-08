import React, { useState, useRef, useEffect } from 'react';

// Generate silent audio data URL with dynamic duration
const generateSilentAudio = (duration = 15) => {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const sampleRate = audioContext.sampleRate;
  const numSamples = sampleRate * duration;
  const buffer = audioContext.createBuffer(1, numSamples, sampleRate);
  
  // Create a simple tone for demonstration (optional - can be silent)
  const data = buffer.getChannelData(0);
  for (let i = 0; i < numSamples; i++) {
    data[i] = Math.sin(2 * Math.PI * 440 * i / sampleRate) * 0.1; // Quiet 440Hz tone
  }
  
  // Convert to WAV data URL
  const wav = audioBufferToWav(buffer);
  return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
};

// Simple WAV encoder
const audioBufferToWav = (buffer) => {
  const length = buffer.length;
  const arrayBuffer = new ArrayBuffer(44 + length * 2);
  const view = new DataView(arrayBuffer);
  
  // WAV header
  const writeString = (offset, string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };
  
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, length * 2, true);
  
  // Convert samples
  const data = buffer.getChannelData(0);
  let offset = 44;
  for (let i = 0; i < length; i++) {
    const sample = Math.max(-1, Math.min(1, data[i]));
    view.setInt16(offset, sample * 0x7FFF, true);
    offset += 2;
  }
  
  return arrayBuffer;
};

// Fetch lyrics from external API with multiple CORS proxy fallbacks
const fetchLyrics = async (artist, title) => {
  const proxies = [
    'https://corsproxy.io/?',
    'https://cors-anywhere.herokuapp.com/',
    'https://api.codetabs.com/v1/proxy?quest='
  ];
  
  const targetUrl = `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`;
  
  // Try each proxy in sequence
  for (const proxy of proxies) {
    try {
      const response = await fetch(proxy + encodeURIComponent(targetUrl), {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.lyrics) {
          return data.lyrics;
        }
      }
    } catch (error) {
      console.warn(`Proxy ${proxy} failed:`, error);
      continue;
    }
  }
  
  // If all proxies fail, try direct request (might work in some environments)
  try {
    const response = await fetch(targetUrl);
    if (response.ok) {
      const data = await response.json();
      return data.lyrics || null;
    }
  } catch (error) {
    console.warn('Direct request failed:', error);
  }
  
  console.error('All methods failed to fetch lyrics for:', artist, title);
  return null;
};

// Enhanced mock translation with comprehensive word mapping
const mockTranslate = (lyrics, targetLang, sourceLang = 'en') => {
  // Translation dictionaries organized by source->target language pairs
  const translations = {
    // English to other languages
    'en-es': {
      'imagine': 'imagina', 'all': 'todo', 'people': 'gente', 'living': 'viviendo',
      'there': 'no hay', 'heaven': 'cielo', 'hell': 'infierno', 'below': 'debajo',
      'above': 'arriba', 'only': 'solo', 'sky': 'cielo', 'no': 'no', 'religion': 'religión',
      'too': 'también', 'and': 'y', 'the': 'el', 'world': 'mundo', 'will': 'será',
      'be': 'ser', 'as': 'como', 'one': 'uno', 'you': 'tú', 'may': 'puedes',
      'say': 'decir', 'dreamer': 'soñador', 'but': 'pero', 'not': 'no soy',
      'hope': 'espero', 'someday': 'algún día', 'join': 'te unas', 'us': 'nosotros',
      'for': 'para', 'today': 'hoy', 'nothing': 'nada', 'to': 'para',
      'kill': 'matar', 'die': 'morir', 'or': 'o', 'countries': 'países',
      'possessions': 'posesiones', 'need': 'necesidad', 'greed': 'codicia',
      'hunger': 'hambre', 'brotherhood': 'hermandad', 'man': 'hombre',
      'sharing': 'compartiendo', 'i': 'yo', 'a': 'un', 'am': 'soy', 'of': 'de'
    },
    'en-ja': {
      'imagine': '想像してごらん', 'all': 'すべての', 'people': '人々が', 'living': '生きている',
      'there': 'ない', 'heaven': '天国が', 'hell': '地獄も', 'below': '足元に',
      'above': '頭上には', 'only': 'ただ', 'sky': '空があるだけ', 'no': 'ない',
      'religion': '宗教も', 'too': 'も', 'and': 'そして', 'the': 'その',
      'world': '世界は', 'will': 'なるだろう', 'be': 'なる', 'as': 'ひとつに',
      'one': 'ひとつ', 'you': 'あなたは', 'may': 'かもしれない',
      'say': '言う', 'dreamer': '夢想家だと', 'but': 'でも', 'not': 'ひとりじゃない',
      'hope': '願っている', 'someday': 'いつか', 'join': '仲間になって', 'us': '私たちの',
      'for': 'ために', 'today': '今日を', 'nothing': '何も', 'to': 'する',
      'kill': '殺す', 'die': '死ぬ', 'or': 'も', 'countries': '国境も',
      'possessions': '所有も', 'need': '必要も', 'greed': '欲も',
      'hunger': '飢えも', 'brotherhood': '兄弟愛', 'man': '人間',
      'sharing': '分かち合う', 'i': '僕は', 'a': 'ひとりの', 'am': 'だ', 'of': 'の'
    },
    // Japanese to other languages
    'ja-en': {
      '上を': 'look up', '向いて': 'facing', '歩こう': "let's walk", '涙が': 'tears',
      'こぼれ': 'spill', 'ないように': 'so they won\'t', '思い出す': 'remember',
      '春の日': 'spring day', 'ひとりぼっち': 'all alone', '夜': 'night'
    },
    'ja-es': {
      '上を': 'mira arriba', '向いて': 'mirando', '歩こう': 'caminemos', '涙が': 'lágrimas',
      'こぼれ': 'derramar', 'ないように': 'para que no', '思い出す': 'recordar',
      '春の日': 'día de primavera', 'ひとりぼっち': 'completamente solo', '夜': 'noche'
    },
    // Spanish to other languages
    'es-en': {
      'para': 'to', 'bailar': 'dance', 'la': 'the', 'bamba': 'bamba',
      'se': 'one', 'necesita': 'needs', 'una': 'a', 'poca': 'little',
      'de': 'of', 'gracia': 'grace', 'arriba': 'up', 'yo': 'I',
      'no': 'no', 'soy': 'am', 'marinero': 'sailor'
    },
    'es-ja': {
      'para': 'ために', 'bailar': '踊る', 'la': 'その', 'bamba': 'バンバ',
      'se': '人は', 'necesita': '必要だ', 'una': 'ひとつの', 'poca': '少しの',
      'de': 'の', 'gracia': '優雅さ', 'arriba': '上に', 'yo': '私は',
      'no': 'ない', 'soy': 'です', 'marinero': '船乗り'
    }
  };
  
  return lyrics.map(lyric => {
    let originalText = lyric.text;
    let translatedText = originalText;
    
    const translationKey = `${sourceLang}-${targetLang}`;
    
    if (translations[translationKey]) {
      // Sort by length (longest first) to avoid partial replacements
      const sortedKeys = Object.keys(translations[translationKey]).sort((a, b) => b.length - a.length);
      
      sortedKeys.forEach(key => {
        const regex = new RegExp(`\\b${key}\\b`, 'gi');
        translatedText = translatedText.replace(regex, translations[translationKey][key]);
      });
      
      // If no translation occurred, provide a generic translation
      if (translatedText === originalText && originalText.trim()) {
        const langPrefixes = {
          'en': '[EN]',
          'es': '[ES]',
          'ja': '[日本語]'
        };
        translatedText = `${langPrefixes[targetLang] || `[${targetLang.toUpperCase()}]`} ${originalText}`;
      }
    }
    
    return { ...lyric, text: translatedText };
  });
};

// Estimate song duration based on lyrics length
const estimateSongDuration = (lyricsText) => {
  if (!lyricsText) return 180; // 3 minutes default
  
  const lines = lyricsText.split('\n').filter(line => line.trim() && !line.includes('Paroles de'));
  const words = lyricsText.split(' ').filter(word => word.trim()).length;
  
  // Estimate: ~150 words per minute for songs, minimum 60 seconds
  const estimatedDuration = Math.max(60, Math.round((words / 150) * 60));
  return Math.min(estimatedDuration, 300); // Cap at 5 minutes
};

// Convert plain text lyrics to timed format
const convertToTimedLyrics = (lyricsText, duration) => {
  if (!lyricsText) return [];
  
  const lines = lyricsText.split('\n').filter(line => line.trim() && !line.includes('Paroles de'));
  const timePerLine = duration / Math.max(lines.length, 1);
  
  return lines.map((text, index) => ({
    time: Math.round(index * timePerLine),
    text: text.trim()
  }));
};

// Simple language detection based on character patterns
const detectLanguage = (text) => {
  if (!text) return 'en';
  
  // Japanese detection (hiragana, katakana, kanji)
  if (/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(text)) {
    return 'ja';
  }
  
  // Spanish detection (common Spanish words and accents)
  const spanishWords = /\b(el|la|de|que|y|en|un|es|se|no|te|lo|le|da|su|por|son|con|para|una|ser|al|todo|esta|como|más|pero|sus|me|ya|muy|mi|sin|sobre|este|años|entre|cuando|él|ver|dos|tanto|sido|según|tiene|cada|donde|puede|tiempo|trabajo|vida|dinero|vez|palabra|lugar|forma|estar|estos|mí|antes|algunos|qué|sí|otros|fueron|había|más|hasta|desde|está|estaba|estoy|tiene|había|haber|uno|ser|tener|hacer|poder|decir|todo|tomar|saber|llegar|pasar|tiempo|muy|después|tanto|año|día|quedar|creer|hablar|llevar|dejar|seguir|encontrar|llamar|venir|pensar|salir|volver|tomar|conocer|vivir|sentir|tratar|mirar|contar|empezar|esperar|buscar|existir|entrar|trabajar|escribir|perder|producir|ocurrir|entender|pedir|recibir|recordar|terminar|permitir|aparecer|conseguir|comenzar|servir|sacar|necesitar|mantener|resultar|leer|caer|cambiar|presentar|crear|abrir|considerar|oír|acabar|convertir|ganar|formar|traer|partir|morir|aceptar|realizar|suponer|comprender|lograr|explicar|preguntar|tocar|reconocer|estudiar|alcanzar|nacer|dirigir|correr|utilizar|pagar|ayudar|gustar|jugar|escuchar|cumplir|ofrecer|descubrir|levantar|intentar|usar)\b/i;
  if (spanishWords.test(text)) {
    return 'es';
  }
  
  // Default to English
  return 'en';
};

// Default songs with artist info and estimated durations
const defaultSongs = [
  {
    title: "Imagine",
    artist: "John Lennon",
    sourceLanguage: "en",
    audioUrl: null,
    estimatedDuration: 183 // 3:03
  },
  {
    title: "Bohemian Rhapsody",
    artist: "Queen",
    sourceLanguage: "en",
    audioUrl: null,
    estimatedDuration: 355 // 5:55
  },
  {
    title: "上を向いて歩こう", // Sukiyaki
    artist: "坂本九",
    sourceLanguage: "ja",
    audioUrl: null,
    estimatedDuration: 180 // 3:00
  },
  {
    title: "La Bamba",
    artist: "Ritchie Valens",
    sourceLanguage: "es",
    audioUrl: null,
    estimatedDuration: 120 // 2:00
  }
];

function LyricsPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [selectedSong, setSelectedSong] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [audioUrl, setAudioUrl] = useState(null);
  const [songs, setSongs] = useState(defaultSongs);
  const [lyrics, setLyrics] = useState({});
  const [loading, setLoading] = useState(false);
  const [searchArtist, setSearchArtist] = useState('');
  const [searchTitle, setSearchTitle] = useState('');
  const [songDuration, setSongDuration] = useState(180);
  const audioRef = useRef(null);
  
  const currentSong = songs[selectedSong];
  
  // Load lyrics for current song
  useEffect(() => {
    const loadLyrics = async () => {
      if (!currentSong) return;
      
      setLoading(true);
      const lyricsText = await fetchLyrics(currentSong.artist, currentSong.title);
      
      if (lyricsText) {
        const estimatedDuration = currentSong.estimatedDuration || estimateSongDuration(lyricsText);
        setSongDuration(estimatedDuration);
        const timedLyrics = convertToTimedLyrics(lyricsText, estimatedDuration);
        
        // Detect actual source language from lyrics if not specified
        const detectedLang = detectLanguage(lyricsText);
        const actualSourceLang = currentSong.sourceLanguage || detectedLang;
        
        // Update song with detected language if needed
        if (currentSong.sourceLanguage !== actualSourceLang) {
          const updatedSongs = [...songs];
          updatedSongs[selectedSong] = { ...currentSong, sourceLanguage: actualSourceLang };
          setSongs(updatedSongs);
        }
        
        // Generate translations for all available languages
        const translatedLyrics = {
          [actualSourceLang]: timedLyrics
        };
        
        // Add translations to other languages (skip source language)
        const targetLanguages = ['en', 'es', 'ja'].filter(lang => lang !== actualSourceLang);
        targetLanguages.forEach(lang => {
          translatedLyrics[lang] = mockTranslate(timedLyrics, lang, actualSourceLang);
        });
        
        setLyrics(translatedLyrics);
      } else {
        const fallbackDuration = currentSong.estimatedDuration || 180;
        setSongDuration(fallbackDuration);
        const fallbackLyrics = [
          { time: 0, text: `Lyrics for "${currentSong.title}" by ${currentSong.artist}` },
          { time: Math.round(fallbackDuration * 0.2), text: 'Could not load lyrics from external source' },
          { time: Math.round(fallbackDuration * 0.4), text: 'Please try another song or check your connection' },
          { time: Math.round(fallbackDuration * 0.6), text: 'This is a demo with generated audio' },
          { time: Math.round(fallbackDuration * 0.8), text: 'Add your own songs with real audio files' }
        ];
        
        const actualSourceLang = currentSong.sourceLanguage || 'en';
        setLyrics({
          [actualSourceLang]: fallbackLyrics,
          es: [
            { time: 0, text: `Letras de "${currentSong.title}" por ${currentSong.artist}` },
            { time: Math.round(fallbackDuration * 0.2), text: 'No se pudieron cargar las letras de fuente externa' },
            { time: Math.round(fallbackDuration * 0.4), text: 'Prueba otra canción o verifica tu conexión' },
            { time: Math.round(fallbackDuration * 0.6), text: 'Esta es una demostración con audio generado' },
            { time: Math.round(fallbackDuration * 0.8), text: 'Agrega tus propias canciones con archivos de audio reales' }
          ],
          ja: [
            { time: 0, text: `${currentSong.artist}の「${currentSong.title}」の歌詞` },
            { time: Math.round(fallbackDuration * 0.2), text: '外部ソースから歌詞を読み込めませんでした' },
            { time: Math.round(fallbackDuration * 0.4), text: '他の曲を試すか、接続を確認してください' },
            { time: Math.round(fallbackDuration * 0.6), text: 'これは生成されたオーディオのデモです' },
            { time: Math.round(fallbackDuration * 0.8), text: '実際のオーディオファイルで独自の曲を追加してください' }
          ]
        });
      }
      setLoading(false);
    };
    
    loadLyrics();
  }, [currentSong]);
  
  // Add new song from search
  const addSong = async () => {
    if (!searchArtist.trim() || !searchTitle.trim()) return;
    
    const newSong = {
      title: searchTitle.trim(),
      artist: searchArtist.trim(),
      sourceLanguage: null, // Will be auto-detected from lyrics
      audioUrl: null,
      estimatedDuration: null // Will be calculated when lyrics load
    };
    
    setSongs([...songs, newSong]);
    setSelectedSong(songs.length);
    setSearchArtist('');
    setSearchTitle('');
  };
  
  // Generate audio URL when component mounts or song duration changes
  useEffect(() => {
    try {
      const url = generateSilentAudio(songDuration);
      setAudioUrl(url);
    } catch (error) {
      console.warn('AudioContext not supported, using fallback');
      setAudioUrl('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');
    }
  }, [songDuration]);
  
  // Set default translation language when lyrics change
  useEffect(() => {
    const availableLanguages = Object.keys(lyrics).filter(lang => lang !== currentSong?.sourceLanguage);
    setSelectedLanguage(availableLanguages[0] || '');
  }, [lyrics, currentSong]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', () => setIsPlaying(false));

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', () => setIsPlaying(false));
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
    setIsPlaying(!isPlaying);
  };

  const getActiveLyricIndex = (lyrics) => {
    for (let i = lyrics.length - 1; i >= 0; i--) {
      if (currentTime >= lyrics[i].time) {
        return i;
      }
    }
    return -1;
  };

  const getLanguageName = (code) => {
    const names = {
      en: 'English',
      es: 'Español',
      fr: 'Français',
      ja: '日本語'
    };
    return names[code] || code;
  };

  const renderLyrics = (lyrics, language) => {
    const activeIndex = getActiveLyricIndex(lyrics);
    
    return (
      <div className="lyrics-column">
        <h3>{getLanguageName(language)}</h3>
        {lyrics.map((lyric, index) => (
          <div
            key={index}
            className={`lyric-line ${index === activeIndex ? 'active' : ''}`}
          >
            {lyric.text}
          </div>
        ))}
      </div>
    );
  };

  const availableTranslations = Object.keys(lyrics).filter(lang => lang !== currentSong?.sourceLanguage);

  return (
    <div className="lyrics-player">
      <div className="search-section">
        <h3>Add New Song</h3>
        <div className="search-inputs">
          <input
            type="text"
            placeholder="Artist name"
            value={searchArtist}
            onChange={(e) => setSearchArtist(e.target.value)}
          />
          <input
            type="text"
            placeholder="Song title"
            value={searchTitle}
            onChange={(e) => setSearchTitle(e.target.value)}
          />
          <button onClick={addSong} disabled={!searchArtist.trim() || !searchTitle.trim()}>
            Add Song
          </button>
        </div>
        <p className="search-note">Language will be auto-detected from lyrics</p>
      </div>
      
      <div className="song-selector">
        <label>Song: </label>
        <select 
          value={selectedSong} 
          onChange={(e) => setSelectedSong(parseInt(e.target.value))}
        >
          {songs.map((song, index) => (
            <option key={index} value={index}>{song.title} - {song.artist}</option>
          ))}
        </select>
      </div>
      
      <h2>{currentSong?.title} - {currentSong?.artist}</h2>
      {loading && <div className="loading">Loading lyrics...</div>}
      
      <audio ref={audioRef} src={audioUrl} />
      
      <div className="controls">
        <button onClick={togglePlay}>
          {isPlaying ? 'Pause' : 'Play'}
        </button>
        <div>
          {Math.floor(currentTime / 60)}:{String(Math.floor(currentTime % 60)).padStart(2, '0')} / {Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, '0')}
        </div>
      </div>

      <div className="progress-bar">
        <div 
          className="progress" 
          style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
        />
      </div>

      {availableTranslations.length > 0 && (
        <div className="language-selector">
          <label>Translation: </label>
          <select 
            value={selectedLanguage} 
            onChange={(e) => setSelectedLanguage(e.target.value)}
          >
            {availableTranslations.map(lang => (
              <option key={lang} value={lang}>{getLanguageName(lang)}</option>
            ))}
          </select>
        </div>
      )}

      <div className="lyrics-container">
        {lyrics[currentSong?.sourceLanguage] && renderLyrics(lyrics[currentSong.sourceLanguage], currentSong.sourceLanguage)}
        {selectedLanguage && lyrics[selectedLanguage] && 
          renderLyrics(lyrics[selectedLanguage], selectedLanguage)
        }
      </div>
    </div>
  );
}

export default LyricsPlayer;