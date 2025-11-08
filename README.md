# Lyrics Player

A proof-of-concept React app that plays songs with synchronized lyrics shown as highlighted and side-to-side translations.

## Features

- Audio playback with play/pause controls
- Real-time lyrics highlighting based on timestamp
- Side-by-side translation display
- Progress bar showing playback position
- Language selector for translations

### Things to be improved on

- Get (a) more reliable API(s) for retrieving songs & song lyrics
- Replace hardcoded mock translation with an actual translator and/or actual provided translations of song lyrics

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start the development server:

```bash
npm start
```

## Usage

- Click Play to start the audio
- Lyrics will highlight automatically as the song plays
- Select different languages from the dropdown to see translations
- Both original and translated lyrics are displayed side by side

## Adding Your Own Songs

To add your own songs, modify the `sampleSong` object in `src/LyricsPlayer.js`:

```javascript
const sampleSong = {
  title: 'Your Song Title',
  audioUrl: 'path/to/your/audio.mp3',
  lyrics: {
    en: [
      { time: 0, text: 'First line' },
      { time: 5, text: 'Second line at 5 seconds' },
    ],
    es: [
      { time: 0, text: 'Primera línea' },
      { time: 5, text: 'Segunda línea a los 5 segundos' },
    ],
  },
};
```
