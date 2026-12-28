# प्रेमिल शब्द संसार (Sabda Sansar)

A modern, lightweight web app featuring **daily Nepali quotes**, **live Kathmandu time**, **accurate Bikram Sambat (BS) date**, an **AD ↔ BS date converter**, and **1-click HD PNG quote card downloads**.

**Live Demo:** [prchapagain.com.np/sabda-sansar](https://prchapagain.com.np/sabda-sansar/)

## Features

- **Modern Dark & Light UI** with `Noto Sans Devanagari` typography
- **Live Kathmandu Clock** (`Asia/Kathmandu`) & Nepali greeting (`प्रभात / मध्यान्ह / सन्ध्या / रात्री`)
- **AD ↔ BS Date Converter** (2000–2090 BS) powered by local lookup data — no backend required
- **Favorites & Local Storage** — Save and revisit favorite Nepali quotes anytime
- **HD PNG Quote Card Export** — Pure HTML5 Canvas `1080×1080` generator (zero external dependencies)
- **WhatsApp Share & Copy** with instant toast feedback
- **Keyboard Shortcuts** — `←` / `→` (Prev/Next), `Space` (Auto-play/Pause), `C` (Copy), `F` (Fullscreen)

## Tech Stack

HTML5, CSS3, Vanilla JavaScript, Canvas API, PWA Manifest & Service Worker (100% client-side).

## Running Locally

```bash
git clone https://github.com/prchapagain/sabda-sansar.git
cd sabda-sansar
python3 -m http.server 8000
```

## License

See [LICENSE.md](LICENSE.md).
