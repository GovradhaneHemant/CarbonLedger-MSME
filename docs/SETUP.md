# Phase 2 setup (Firebase) — not started

Phase 2 begins only after you say **continue**. Plan:
1. Install Firebase CLI (`npm i -g firebase-tools`), run `firebase login` (you sign in in the browser).
2. Create a NEW project on the free **Spark** plan (never Blaze), register a Web app, copy config to `js/firebase-config.js`.
3. Create Firestore (Native mode, `asia-south1`). In Authentication, enable Email/Password. Set the admin role once.
4. Add `FirebaseAdapter` with the same methods as `LocalAdapter`, flip `CONFIG.BACKEND` in `js/data/repository.js`.
5. Security rules + indexes, tested in the Firebase emulator for every role; migration button; re-run all tests.
