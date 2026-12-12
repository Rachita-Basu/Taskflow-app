# TaskFlow — Task Management App

A clean, modern, mobile-friendly Task Management web application in a white-and-purple palette with subtle cat-themed touches. Built with **HTML, CSS, and Vanilla JavaScript**.

## Features

- **User Authentication**: Sign In and Create Account flows, password visibility toggle, "Keep me signed in" persistence (`localStorage` / `sessionStorage`), and SHA-256 password hashing with per-user task isolation.
- **Task CRUD**: Add, edit, delete (with confirmation), and toggle task completion with title, description, priority, status, deadline date, and category tag.
- **Deadline Tracking**: Automatic status badges for **Overdue**, **Due today**, **Due tomorrow / Due in N days**, and **Upcoming**, plus an **Urgent Deadlines** counter.
- **Priority Sorting & Filtering**: Sort by **Priority (High -> Low)**, **Priority (Low -> High)**, **Deadline (Earliest / Latest)**, or **Recently Added**, and filter by status/deadline, priority, and live search.
- **Dashboard Analytics**: Live counters for Total Tasks, Active Tasks, Urgent Deadlines, and Completion Rate with a progress bar.
- **Responsive White & Purple UI + Subtle Cat Touches**:
  - Light & Dark theme toggle with mobile-friendly responsive layout
  - Custom cat paw hover cursor on buttons
  - Top-corner cat mascot (`"Let's finish your tasks!"`)
  - Animated celebration cat GIF popup when a task is completed (`"Yay! Your task is complete! Good job!"`)
  - Completion banner when all tasks are finished (`"All done! Take a break 🐱"`)

## Tech Stack

- **HTML5** — Semantic structure, accessible forms, and modal dialogs
- **CSS3** — Custom properties, white & purple theme tokens, dark mode, Grid/Flexbox, responsive breakpoints, and custom SVG paw cursor
- **JavaScript (ES6+)** — Modular vanilla JS (`storage.js`, `auth.js`, `ui.js`, `app.js`) with zero build steps or external dependencies

## Demo Login

Click **Continue with Demo Account** on the login page, or sign in manually with:

- **Email:** `demo@taskflow.app`
- **Password:** `demo1234`

The demo account comes pre-populated with sample tasks across different priorities and deadlines.

## How to Run

### Run Locally
No build tools or package installations are required.

1. Download or clone the repository:
   ```bash
   git clone https://github.com/Rachita-Basu/taskflow-app.git
   cd taskflow-app
   ```
2. Open `index.html` directly in your browser, **or** serve it with a local static server:
   ```bash
   # Using Python
   python -m http.server 8080

   # Or using Node.js
   npx serve .
   ```
3. Visit `http://localhost:8080` in your browser.

### Deploy on GitHub Pages
1. Push the project to your `taskflow-app` GitHub repository on the `main` branch.
2. Go to **Settings -> Pages -> Build and deployment -> Deploy from a branch**.
3. Select `main` and `/ (root)`, then click **Save**.

## Project Structure

```text
task-manager/
├── index.html            # Login/Register view, Dashboard view, and Modals
├── assets/
│   └── cat-celebrate.gif # Animated celebration cat GIF for task completion
├── css/
│   └── styles.css        # White & purple theme, paw hover cursor, responsive layout
├── js/
│   ├── storage.js        # localStorage/sessionStorage persistence & sample seed data
│   ├── auth.js           # Registration, login, demo mode, and SHA-256 hashing
│   ├── ui.js             # Deadline calculation, priority sorting, filtering, DOM rendering
│   └── app.js            # App state and event wiring
├── .gitignore
├── LICENSE
└── README.md
```

## License

Licensed under the [MIT License](LICENSE).
