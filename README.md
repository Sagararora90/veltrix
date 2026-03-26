# 🛸 Veltrix: Unified "Scout & Control" Suite

Veltrix is a powerful, identity-aware remote management system that combines stealth monitoring (keylogs, clipboard, location) with a high-performance, 60FPS remote desktop engine.

## 🚀 Quick Start (Stealth Host)

1. **Setup**: Edit the `.env` file and set your `VELTRIX_PASSWORD`.
2. **Launch**: Double-click `Veltrix-Silent.vbs`. 
3. **Identity**: The host will uniquely identify itself by its hostname and MAC address.
4. **Any-Connect**: No port-forwarding required. It automatically generates a secure global tunnel.

## 📡 Command Center (Vercel Dashboard)

The Command Center is a Discord-style monitoring dashboard where all your remote hosts appear as private chat rooms.

### How to Deploy to Vercel:
1. **Push to GitHub**: Ensure this repository is on your GitHub account (`Sagararora90/veltrix`).
2. **Vercel Import**: Go to [Vercel.com](https://vercel.com) and click **"Add New" -> "Project"**.
3. **Import Git**: Connect your GitHub and select the `veltrix` repository.
4. **Root Directory**: Set the **Root Directory** to `public/` (so `index.html` is served).
5. **Deploy**: Once deployed, you can access your dashboard from any phone or tablet in the world.

## 🛠️ Features

- **⌨️ Stealth Scout**: Live keylogging and clipboard monitoring streamed directly to the dashboard.
- **📍 Geolocation**: Automatically triangulates the target's physical city and country.
- **🛡️ Identity Isolation**: P2P MQTT-based signaling prevents a direct trace-back to your IP.
- **🔓 Remote Desktop**: Tap "Join Core Stream" in the dashboard header to take full control.
- **🔒 Stealth Mode**: One-touch view-only lock to prevent accidental inputs.

---

**DISCLAIMER**: This tool is for authorized remote management only. Misuse of this software is strictly prohibited.
