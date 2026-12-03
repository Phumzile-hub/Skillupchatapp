# Skill Up Chat

Everything is in this one folder:

| Folder | What it is |
|---|---|
| `backend/` | The API server (Node.js, Express, PostgreSQL, Socket.IO) |
| `frontend/` | The phone app (Expo / React Native), black and gold theme |

## Run it on Windows (easiest)

1. Install **Node.js 20 or newer** from nodejs.org.
2. Put your files in place (these are secret, never share or commit them):
   - `backend/.env` - copy `backend/.env.example` and fill in `DATABASE_URL`
   - `backend/serviceAccountKey.json` - from Firebase console > Project settings > Service accounts > Generate new private key
3. Double-click **`setup.bat`** (only the first time). It installs everything and creates the database tables.
4. Double-click **`start.bat`**. Two windows open: the backend and the app.
5. On your phone, install **Expo Go**, connect to the **same Wi-Fi** as the computer, and scan the QR code in the App window.

## Run it with commands (any computer)

```
npm run setup      # install backend + app
npm run migrate    # create database tables
npm run dev        # starts backend + app together (Ctrl+C stops both)
# or separately:
npm run backend    # terminal 1
npm run app        # terminal 2 (press w to open it in the browser)
```

The app shows "Can't reach the server" when the backend isn't running: start it first (start.bat or `npm run backend`).

If the backend is deployed somewhere, put its address in `frontend/.env` as `EXPO_PUBLIC_API_URL=https://...`.

## Demo data

`npm run seed --prefix backend` adds 24 demo providers covering every skill area (Programming, Languages, Music, Design, Photography, Mathematics, Business, Fitness, Cooking, Writing, Technology), 8 demo learners, chats and about 120 services with reviews. Running it again refreshes the same data.

Demo people are database-only: they can't log in and no emails are sent to them. Remove everything with `npm run seed:remove --prefix backend` before going live.

## Verification emails (Brevo)

Verification emails are sent through Brevo. To turn it on:

1. Create a free account at brevo.com.
2. **Senders, domains & IPs**: add and verify the email address you want to send from (best: an address on your own domain, e.g. `noreply@yourdomain.com`; Gmail addresses often land in spam).
3. **SMTP & API > API keys**: create an API key.
4. Open `backend/.env` and fill in `BREVO_API_KEY` and `BREVO_SENDER_EMAIL`, then restart the backend.

Until those are filled in, the app falls back to Firebase's built-in verification email, so sign-up still works.

## Security settings to turn on in Firebase console

The app already enforces these, but turning them on in Firebase blocks anyone who skips the app:

1. **Authentication > Settings > Password policy**: turn on, require uppercase, lowercase, number and special character, minimum length 8, and choose "Require enforcement".
2. **Authentication > Settings > User actions**: turn on **Email enumeration protection**.
3. **Authentication > Templates**: check the "Email address verification" and "Password reset" emails (sender name, wording).
4. **Authentication > Settings > Authorized domains**: remove any domains you don't use.

## What the security covers

- Passwords need 8+ characters with upper and lower case, a number and a symbol, and can't contain your email name.
- New accounts must click the link in a verification email before they can use the app. The server checks this on every request and on the live chat connection.
- Forgot password sends a reset link, and never says whether an email has an account.
- Changing your password or deleting your account asks for your current password again.
- The server limits requests (120 per minute, and 10 sign-up or delete attempts per 15 minutes), caps the size of every field, and only lets chat members read or join a chat.
