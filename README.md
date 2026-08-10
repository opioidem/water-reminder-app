# 💧 Hydrate — Water Reminder App

A beautiful, privacy-focused water drinking reminder app for Android. Track your daily water intake, set custom goals, and never get dehydrated again.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-19-blue)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-purple)](https://vitejs.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-6-orange)](https://capacitorjs.com/)

---

## ✨ Features

- **Daily Progress Tracking** — Visual circular progress ring shows your hydration progress
- **Quick Add Buttons** — One-tap logging for 150ml, 250ml, 500ml, and 750ml servings
- **Custom Amounts** — Add any amount of water with the custom input
- **Smart Reminders** — Configurable intervals from 15 minutes to 2 hours
- **Sleep Mode** — Auto-pauses reminders during your bedtime to wake time window
- **Pause Button** — Manually pause all reminders anytime
- **Fasting Timer** — Track your fasting duration with session history
- **7-Day History** — Visual bar chart showing your weekly hydration patterns
- **Achievement Toasts** — Celebrate milestones (1L, 2L, daily goal)
- **100% Privacy** — All data stored locally on your device, no accounts or analytics

---

## 📸 Screenshots

| Home | Progress | Sleep Mode | Fasting |
|------|----------|------------|---------|
| 💧 | 📊 | 🌙 | 🍽️ |
| Main dashboard with quick-add buttons | Track your daily goal progress | Set bedtime and wake time | Start and track fasting sessions |

---

## 🚀 Download

Get the latest APK from the [Releases](https://github.com/opioidem/water-reminder-app/releases) page.

---

## 🛠️ Build from Source

### Prerequisites

- Node.js 18+
- Android SDK (API 24+)
- Java 17

### Quick Start

```bash
# Install dependencies
npm install

# Build the web app
npm run build

# Sync to Android
npx cap sync android

# Build APK
bash build_apk.sh
```

### Build Script

The `build_apk.sh` script handles the full Android build with correct environment variables. It requires:
- `ANDROID_HOME` pointing to your Android SDK
- `JAVA_HOME` pointing to Java 17

---

## 📁 Project Structure

```
water-reminder-app/
├── src/              # React source code
│   ├── App.jsx       # Main application component
│   ├── main.jsx      # Entry point
│   └── index.css     # Global styles
├── public/           # Static assets
├── android/          # Android project (Capacitor)
├── dist/             # Built web app
├── package.json      # Dependencies
├── capacitor.config.json
└── build_apk.sh      # Build script
```

---

## 🔒 Privacy

This app does NOT:
- Collect any personal data
- Use analytics or tracking
- Require an account or login
- Send data to any server

All your water intake data stays on your device using localStorage.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 🙌 Acknowledgments

- Built with [React](https://reactjs.org/) and [Vite](https://vitejs.dev/)
- Android packaging via [Capacitor](https://capacitorjs.com/)
- Icons from [Heroicons](https://heroicons.com/)

---

<div align="center">

**Made with 💧 and ❤️**

[Report Bug](https://github.com/opioidem/water-reminder-app/issues) · [Request Feature](https://github.com/opioidem/water-reminder-app/issues)

</div>
