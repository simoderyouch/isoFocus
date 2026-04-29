<div align="center">
  <img src="src-tauri/icons/icon.png" width="86" height="86" alt="isoFocus icon" />

  # isoFocus

  **A ready-to-use Ubuntu desktop schedule widget.**

  Clean calendar. Upcoming exams and projects. Always on your home screen.

  <p>
    <strong>Tauri 2</strong> · <strong>Next.js 14</strong> · <strong>Tailwind CSS</strong> · <strong>Framer Motion</strong>
  </p>
</div>

---

isoFocus is a minimal desktop widget for Ubuntu that keeps your schedule visible without feeling like a normal app window. It is transparent, borderless, fixed-size, hidden from the taskbar where the desktop allows it, and managed by a user-level systemd service so only one instance runs.

It is designed to be installed once, started at login, and left on the desktop as a small focus dashboard for exams, projects, and deadlines.

## Features

- Compact monthly calendar with month and year navigation.
- Colored calendar day highlights based on schedule item type.
- Scrollable upcoming list with countdown counters.
- `D-Day` highlight for events happening today.
- Add, edit, and delete schedule items directly inside the widget.
- Persistent schedule edits through browser local storage inside the Tauri webview.
- Frameless Tauri window with a small drag handle in the title area.
- User systemd service for start, stop, restart, and auto-start at login.
- Production mode runs a compiled Tauri binary, not `next dev`.

## Tech Stack

- Desktop shell: Tauri 2
- Frontend: Next.js 14 App Router
- UI runtime: React 18
- Styling: Tailwind CSS
- Motion: Framer Motion
- Icons: Lucide React
- Fonts: Geist
- Package manager: pnpm through Corepack
- Service manager: systemd user service

## Project Structure

```text
app/
  layout.tsx                 App layout and Geist font setup
  page.tsx                   Renders the schedule dashboard

components/
  ScheduleDashboard.tsx      Main widget UI, calendar, editor, persistence
  ScheduleCard.tsx           Upcoming item card and countdown display

lib/
  schedule.ts                Date parsing, countdown, calendar utilities

public/
  schedule.json              Initial/default schedule seed

src-tauri/
  tauri.conf.json            Tauri 2 window and build config
  src/lib.rs                 Native runtime widget hints
  capabilities/default.json  Tauri permissions, including drag permission
  icons/icon.png             App icon required by Tauri/GTK

scripts/
  isofocus-widget.sh         Single-instance production launcher
  isofocus-widget.service    User systemd service template
```

## Install Requirements

Ubuntu native Tauri requirements:

```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev librsvg2-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev
```

Rust:

```bash
rustup default stable
```

JavaScript dependencies:

```bash
cd /home/edder/Documents/isoFocus
corepack pnpm install
```

## Development

Run the Next frontend only:

```bash
corepack pnpm dev
```

Open:

```text
http://localhost:3000
```

Run Tauri in development mode:

```bash
corepack pnpm tauri dev
```

Build frontend only:

```bash
corepack pnpm build
```

Build the production Tauri binary without creating a package installer:

```bash
corepack pnpm tauri build --no-bundle
```

The production binary is created at:

```text
src-tauri/target/release/isofocus
```

## Running As A Desktop Widget

The production launcher is:

```bash
/home/edder/Documents/isoFocus/scripts/isofocus-widget.sh
```

It does three important things:

- Uses a lock file so a second widget cannot start.
- Builds the Tauri binary if it does not exist.
- Runs the compiled binary directly.

Run manually:

```bash
cd /home/edder/Documents/isoFocus
./scripts/isofocus-widget.sh
```

## Systemd User Service

The recommended way to control isoFocus is the user service:

```bash
systemctl --user start isofocus-widget.service
systemctl --user stop isofocus-widget.service
systemctl --user restart isofocus-widget.service
systemctl --user status isofocus-widget.service
```

Enable auto-start on login:

```bash
systemctl --user enable isofocus-widget.service
```

Disable auto-start:

```bash
systemctl --user disable isofocus-widget.service
```

View logs:

```bash
journalctl --user -u isofocus-widget.service -f
```

Install or refresh the service file after editing `scripts/isofocus-widget.service`:

```bash
cp scripts/isofocus-widget.service ~/.config/systemd/user/isofocus-widget.service
systemctl --user daemon-reload
systemctl --user restart isofocus-widget.service
```

## Ensuring Only One Widget Runs

Check active widget processes:

```bash
pgrep -af isofocus
```

Clean restart exactly one widget:

```bash
systemctl --user stop isofocus-widget.service
pkill -x isofocus || true
systemctl --user start isofocus-widget.service
```

The old GNOME autostart desktop entry should not be used alongside systemd, because it can create duplicate widgets. It was removed from:

```text
~/.config/autostart/isofocus-widget.desktop
```

Use only:

```text
~/.config/systemd/user/isofocus-widget.service
```

## How To Use The Widget

Move the widget:

- Drag the `isoFocus` title area with the grip icon.

Add an event:

- Click the plus button.
- Enter name, type, and date.
- Click Save.

Edit an event:

- Click the pencil icon on an upcoming card.
- Change the fields.
- Click Save.

Delete an event:

- Click the trash icon on an upcoming card.

Navigate calendar:

- Single left arrow: previous month.
- Single right arrow: next month.
- Double left arrow: previous year.
- Double right arrow: next year.
- Today button: jump back to the current month.

Scroll upcoming events:

- Scroll inside the Upcoming section.
- The list uses its own scroll area, so the whole widget stays fixed.

## Schedule Data

The default seed file is:

```text
public/schedule.json
```

Example:

```json
[
  {
    "id": "calculus-final",
    "name": "Calculus Final",
    "type": "exam",
    "date": "2026-05-03"
  }
]
```

Supported event types:

```text
exam
project
other
```

Important: after the app starts, edits made inside the widget are saved to local storage inside the Tauri webview. That means:

- `public/schedule.json` is the initial/default schedule.
- In-widget edits persist without rebuilding.
- Editing `schedule.json` later does not overwrite local storage automatically.

To reset the widget back to `public/schedule.json`, clear the app webview local storage. The easiest developer way is to temporarily add a reset button or use WebKit inspector if enabled. For normal use, prefer editing through the widget UI.

## Countdown Logic

Countdowns are calculated in [lib/schedule.ts](lib/schedule.ts):

- Dates are expected as `YYYY-MM-DD`.
- Dates are parsed as local dates, not UTC timestamps.
- The difference is calculated from the start of the current local day.
- If the event date is today, the card shows `D-Day`.
- Past events are hidden from the Upcoming list.

This avoids timezone bugs where an event can appear one day off because of UTC conversion.

## Calendar Highlight Concept

Calendar days are generated as a fixed 42-cell month grid. That keeps the layout stable across months.

Event days are highlighted with colored glass-like shards:

- Exam: blue
- Project: emerald
- Other: amber

If a date has multiple event types, the day cell layers several shard colors. This avoids using tiny dots or simple borders, and keeps the visual language closer to the frosted-glass widget style.

## Window / Widget Technique

The widget behavior comes from both Tauri config and Rust runtime hints.

Tauri config in [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json):

```json
{
  "decorations": false,
  "transparent": true,
  "resizable": false,
  "maximizable": false,
  "minimizable": false,
  "closable": false,
  "focus": false,
  "alwaysOnBottom": true,
  "visibleOnAllWorkspaces": true,
  "skipTaskbar": true
}
```

Rust runtime hints in [src-tauri/src/lib.rs](src-tauri/src/lib.rs):

- Re-applies `skip_taskbar`.
- Re-applies `always_on_bottom`.
- Keeps the window non-resizable, non-maximizable, and non-minimizable.
- Re-applies these hints a few times after startup because some Linux window managers only honor them after the GTK window is realized.
- Resets webview zoom to `1.0`.

## Ubuntu Wayland vs Xorg

This is important.

Ubuntu GNOME on Wayland may ignore some window hints, especially:

- skip taskbar
- always on bottom
- desktop-like positioning

This is not a Tauri bug in the widget code. It is a compositor limitation/security model. Wayland gives the desktop compositor more control and gives apps less authority over their own stacking/taskbar behavior.

For the most widget-like behavior, use an Xorg session:

1. Log out.
2. Select your user on the login screen.
3. Click the gear icon.
4. Choose `Ubuntu on Xorg` or `GNOME Classic on Xorg` if available.
5. Log in.
6. Restart the widget:

```bash
systemctl --user restart isofocus-widget.service
```

The important part is `Xorg`, not whether the session is standard Ubuntu or GNOME Classic.

Check your current session:

```bash
echo $XDG_SESSION_TYPE
```

If it prints:

```text
wayland
```

some widget hints may not fully work.

If it prints:

```text
x11
```

taskbar hiding and always-bottom behavior are more likely to work.

## Common Problems

### The widget says it cannot connect to localhost

Cause: the binary was built with plain `cargo build`, so it did not embed the exported Next frontend.

Fix:

```bash
cd /home/edder/Documents/isoFocus
systemctl --user stop isofocus-widget.service
rm -f src-tauri/target/release/isofocus
corepack pnpm tauri build --no-bundle
systemctl --user start isofocus-widget.service
```

### Multiple widgets open

Clean restart:

```bash
systemctl --user stop isofocus-widget.service
pkill -x isofocus || true
systemctl --user start isofocus-widget.service
```

Make sure this file does not exist:

```bash
~/.config/autostart/isofocus-widget.desktop
```

Use only the systemd user service.

### The icon still appears in the taskbar

First restart:

```bash
systemctl --user restart isofocus-widget.service
```

Then check session type:

```bash
echo $XDG_SESSION_TYPE
```

If it is `wayland`, switch to an Xorg session for the most reliable taskbar hiding.

### The widget does not show

Check service:

```bash
systemctl --user status isofocus-widget.service
```

Check process:

```bash
pgrep -af isofocus
```

View logs:

```bash
journalctl --user -u isofocus-widget.service -n 80 --no-pager
```

Restart:

```bash
systemctl --user restart isofocus-widget.service
```

### Dragging does not move the widget

The drag handle uses Tauri's `startDragging()` API and requires:

```text
core:window:allow-start-dragging
```

That permission is configured in:

```text
src-tauri/capabilities/default.json
```

Drag from the `isoFocus` title/grip area, not from buttons or the scroll list.

## Useful Commands

```bash
# Start
systemctl --user start isofocus-widget.service

# Stop
systemctl --user stop isofocus-widget.service

# Restart
systemctl --user restart isofocus-widget.service

# Logs
journalctl --user -u isofocus-widget.service -f

# Check one process
pgrep -af isofocus

# Rebuild production binary
corepack pnpm tauri build --no-bundle

# Frontend build only
corepack pnpm build

# Tauri dev mode
corepack pnpm tauri dev
```

## Design Notes

The visual style uses:

- Transparent slate surface.
- High backdrop blur.
- Thin white border.
- Subtle inner highlight.
- Compact typography.
- Small motion transitions for entry and list changes.

The widget intentionally avoids heavy dashboards and large panels. It is meant to sit quietly on the desktop and answer one question quickly: what is coming up, and how much time is left?
