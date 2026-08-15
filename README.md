# StudyDraw 🎓✨

> **The next-generation visual workspace for students and researchers.**  
> Built on top of Excalidraw with multi-notebook management, real-time Google Drive cloud sync, study planner calendar, custom subject tags, and student PDF exports.

---

## 🚀 Key Features

### 📖 Multi-Notebook Command Center
- **Tabbed Organization**: Switch seamlessly between subjects, courses, and topic notebooks.
- **Full Notebook Management**: Inline renaming, instant duplication, and notebook deletion with safe fallbacks.
- **Non-Clipped Smart Context Menus**: Fast right-click and `•••` action popover equipped with viewport auto-flip.
- **Dynamic Subject Tags**: Filter and group notes by custom subjects (Math, Physics, Chemistry, CS, etc.) with instant tag deletion and reassignment.
- **Fast Search**: Real-time filtering across all your notebooks and subjects.

### ☁️ Google Drive Auto-Sync
- **Zero Configuration Setup**: Connect your personal Google account with one-click OAuth.
- **Bi-Directional Persistence**: Automatically saves drawings, text, and embedded images directly into your personal Google Drive in dedicated `.studydraw` JSON packages.
- **Granular Sync Control**: Sync individual notebooks on-demand or unlink cloud sync with one click while keeping your local drawings intact.
- **100% Free & Unlimited**: Uses Google's free OAuth quota (20,000 requests/100s, 1B/day) with storage in your existing free 15GB Drive.

### 📅 Study Planner Calendar
- **Interactive Visual Timetable**: Generate formatted multi-day study plans and revision schedules directly onto the whiteboard.
- **Customizable Subjects & Time Slots**: Choose date ranges, study durations, and key review milestones.
- **Integrated Toolbar Experience**: Accessible right from the drawing toolbar extra tools menu.

### 📄 Student PDF & Asset Export
- **One-Click PDF Generation**: Export whiteboards as clean, printable student notes or summary cheatsheets.
- **PNG / SVG / JSON**: Export vector diagrams, diagrams with transparent backgrounds, or copy to clipboard for docs and presentations.

### 🎨 Refined Dark Mode & Clean Aesthetics
- High-fidelity dark mode with tuned charcoal tones, soft surfaces, and comfortable contrast.
- Zero visual glare with cohesive island action buttons.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite, SCSS
- **Canvas Engine**: Excalidraw core canvas with Rough.js hand-drawn rendering
- **Storage & State**: IndexedDB local storage + Google Drive REST API v3
- **Backend / Realtime**: Convex reactive platform
- **Deployment**: Vercel

---

## 💻 Getting Started Locally

### 1. Clone the repository
```bash
git clone https://github.com/GokulAnand14/StudyDraw.git
cd StudyDraw
```

### 2. Install dependencies
```bash
yarn
```

### 3. Setup Environment Variables
Create a `.env` file inside `excalidraw-app`:
```env
VITE_APP_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
VITE_APP_CONVEX_URL=https://your-convex-deployment.convex.cloud
```

### 4. Start Development Server
```bash
yarn --cwd ./excalidraw-app start
```
Open `http://localhost:3000` (or `3001` / `3002`) in your browser.

---

## 📦 Production Build

```bash
yarn --cwd ./excalidraw-app build
```

---

## 📄 License

StudyDraw is open source software built on Excalidraw, licensed under the [MIT License](LICENSE).
