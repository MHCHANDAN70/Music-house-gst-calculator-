# India GST Calculator

A clean, accurate, mobile-first **Indian GST Calculator** web app inspired by the Play Store India GST Calculator interface.

## Features
- **Exclusive (+GST) & Inclusive (-GST)** quick buttons: `3%`, `5%`, `12%`, `18%`, `28%`
- **Automatic Breakdown**: `CGST`, `SGST`, `IGST`, `Tax`, and `Total`
- **Safe Arithmetic Calculator**: `+`, `−`, `×`, `÷`, `%`, `00`, `.`, Backspace, `AC`
- **Amount in Words (`w` button)**: Converts Total into Indian numbering system (Lakhs/Crores/Rupees/Paise)
- **Share & Copy**: One-tap copy or share calculation breakdown
- **Calculation History**: Saved automatically in `localStorage`
- **GST Rate Finder (`🔍`)**: Quick HSN/SAC lookup for common Indian goods & services
- **Keyboard Support** & **Responsive Design** (works seamlessly on mobile and desktop)

## How to Host on GitHub Pages
1. Extract this ZIP file.
2. Create a new repository on GitHub (e.g., `gst-calculator`).
3. Upload all files (`index.html`, `style.css`, `script.js`, `manifest.json`, `README.md`) to the repository.
4. Go to **Settings → Pages**.
5. Under **Branch**, select `main` and `/ (root)`, then click **Save**.
6. Your live GST Calculator will be ready at `https://<your-username>.github.io/gst-calculator/`.

## Install as App (Chrome / Android / Desktop)
This project includes `manifest.json`, app icons (`icons/icon-192.png`, `icons/icon-512.png`), and a service worker (`sw.js`).
After hosting on GitHub Pages (HTTPS), open the link in Chrome and tap **Add to Home screen / Install App** to use it offline like a native app.
