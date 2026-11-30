# Sai Chhaya Photography — Luxury 3D Web Experiences

Built for **Pramod Jadhav Photography** (`@saichhayaphotography`) — covering Wedding, Pre-Wedding, Bridal, Birthday & Outdoor photography across Goregaon, Panvel, and Alibag.

This repository contains two completely standalone, production-ready websites with Apple Matte Black & Liquid Aqua Glass aesthetics:

## 1. Cinema Camera Edition (`cinema-edition/`)
- **Hero Stage:** Photorealistic 3D Matte-Black Cinema Camera WebGL depth mesh with liquid-aqua lens glint shimmer and smooth radial edge feathering.
- **Run Locally:**
  ```bash
  node cinema-edition/server.js
  # Opens at http://localhost:4173/
  ```
- **Vercel Deploy:** Root `vercel.json` automatically serves `cinema-edition/` cleanly when deployed directly from the repository root (`vercel --prod`).

## 2. Optical Glass Circle Edition (`circle-edition/`)
- **Hero Stage:** Sculpted 3D Liquid Aqua physical transmission glass torus ring, faceted diamond inner prism, brushed titanium halo, and GLSL caustic lighting.
- **Run Locally:**
  ```bash
  node circle-edition/server.js
  # Opens at http://localhost:4174/
  ```
- **Deploy Standalone:** Set Vercel Root Directory to `circle-edition` or host `circle-edition/` directly on Puter (`*.puter.site`).

## Key Capabilities
- **100% Authentic Works:** 8 curated Instagram archive cards with direct Instagram links and mid-work 3D glass pop-ups.
- **Interactive Motion Reel:** Viewport-gated 60fps canvas reel with timeline scrubbing.
- **WhatsApp Concierge & Booking:** Transparent collection packages (`₹30,000+` pre-wedding, `₹40,000+` wedding) syncing dynamically to `+91 92732 32425`.
- **Hardened Server & PII Isolation:** Inquiry records written outside the public web root (`../sai-chhaya-data/`) with rate limiting and security headers.
