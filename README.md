# 📷 LensByAdnan

**Capturing Moments. Preserving Stories.**

A full-stack photography gallery where visitors explore, like and download photographs, with an AI assistant that can talk about the photo on screen.

## ✨ Features

**Visitors**
- Masonry gallery with category filters
- Photo viewer with zoom, full screen and keyboard navigation
- Original-quality downloads
- Sign up, log in and save liked photos

**Admin**
- Multi-photo and drag-and-drop upload with preview
- Edit, publish and unpublish
- Recycle Bin with restore and permanent delete
- Totals for photos, downloads, likes and users

**Lens AI**
- Chatbot powered by Google Gemini
- Answers questions about the selected photo, photography and the site
- Hourly rate limit

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, CSS |
| Database, auth, storage | Supabase (PostgreSQL) |
| AI | Gemini API through a Supabase Edge Function |

## 🏗️ Architecture

```
React app ──► Supabase (Auth · Database · Storage)
    │
    └──► lens-ai Edge Function ──► Gemini API
```

## 🚀 Getting Started

You need Node.js (current LTS), a Supabase project and a Gemini API key.

### 1. Install

```bash
git clone https://github.com/hakeemadnan/lensbyadnan.git
cd lensbyadnan
npm install
```

### 2. Set up the database

Run `supabase/schema.sql` once in the Supabase SQL Editor. In Authentication → URL Configuration, set the Site URL to `http://localhost:5173`.

### 3. Add environment variables

Copy `.env.example` to `.env`:

```
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_publishable_key
```

### 4. Run

```bash
npm run dev
```

### 5. Create the admin

Register on the site, confirm your email, then run:

```sql
update profiles set role='admin' where email='YOUR_EMAIL';
```

### 6. Deploy Lens AI

```bash
npx supabase login
npx supabase init   # skip if supabase/config.toml exists
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase secrets set GEMINI_API_KEY=YOUR_KEY GEMINI_MODEL=gemini-3.5-flash-lite
npx supabase functions deploy lens-ai --no-verify-jwt
```

## 🌐 Deployment

1. Import the repository into Vercel.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Deploy (build command `npm run build`, output folder `dist`).
4. Set the live address as the Site URL in Supabase.

## 🔒 Security

- Row Level Security controls who can read and change data
- Only the admin can upload, edit or delete photos
- Photos are kept in a private bucket and served through temporary links
- The Gemini key stays on the server

## 🗺️ Roadmap

- [ ] Hero image and logo
- [ ] Separate pages and shareable photo links
- [ ] About, Contact and user profile pages
- [ ] Featured, popular and related photos
- [ ] Category management

## 👤 Author

**Adnan** · [@hakeemadnan](https://github.com/hakeemadnan)
