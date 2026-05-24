# 🤫 Whisper

**Self-destructing encrypted messages.** Write once, read once, gone forever.

Whisper is a zero-knowledge, client-side encrypted message sharing tool. Your messages are encrypted in the browser and never touch a server. Share the link, and the message self-destructs after reading.

## ✨ Features

- 🔒 **End-to-end encryption** — AES-256-GCM via Web Crypto API
- 🔥 **Burn after reading** — message destroys itself after first read
- ⏱️ **Auto-expiry** — set messages to expire after 5 min, 30 min, 1 hour, 24 hours, or 7 days
- 🌐 **Zero-knowledge** — no servers, no databases, no tracking
- 📱 **Mobile-friendly** — clean dark UI, works on any device
- 🚀 **No backend needed** — pure static HTML/CSS/JS

## 🎯 How It Works

1. **Write** your secret message
2. **Encrypt** — a unique AES-256 key is generated in your browser
3. **Share** the link — the key is embedded in the URL fragment (`#`)
4. **Read** — recipient decrypts the message in their browser
5. **Destroy** — message is gone after reading (if burn mode is on)

> ⚠️ The encryption key is in the URL. Anyone with the link can decrypt the message. Share it securely!

## 🚀 Deploy

Whisper is a static site. Deploy it anywhere:

### GitHub Pages
1. Push to GitHub
2. Go to Settings → Pages
3. Select `main` branch → Save
4. Your app is live at `https://username.github.io/whisper/`

### Netlify / Vercel / Cloudflare Pages
Just drag and drop the folder or connect your GitHub repo.

### Local
```bash
# Any static server works
npx serve .
# or
python3 -m http.server 8080
```

## 🔧 Tech Stack

- **HTML5** — semantic markup
- **CSS3** — custom properties, grid, animations
- **JavaScript (ES6+)** — Web Crypto API for encryption
- **No frameworks** — zero dependencies, fast loading

## 🔐 Security

- Uses **AES-256-GCM** (authenticated encryption)
- Key generated via **Web Crypto API** (cryptographically secure)
- **12-byte random IV** for each encryption
- URL fragment (`#`) is **never sent to the server**
- All processing happens **client-side**

## 📄 License

MIT — do whatever you want with it.

## 🤝 Contributing

Pull requests welcome! Open an issue first for major changes.

---

Built with 🤫 by [realmomoki](https://github.com/realmomoki)
