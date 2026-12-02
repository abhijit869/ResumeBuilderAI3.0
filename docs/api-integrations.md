# ResumeBuilderAI 3.0 API integrations

## Gemini writing and coaching

- `POST /api/ai/resume` provides resume writing, tailoring, and related utilities. The writing actions call Gemini only after verifying a Firebase ID token. The endpoint can return deterministic drafts without a cloud session.
- `POST /api/ai/coach` accepts `career_plan`, `interview_question`, and `interview_feedback`. It requires a verified, non-anonymous Firebase account. The workspace defaults to running both coaching tools in the browser.
- When the user opts into Gemini coaching, the app sends the fields described in that tool. Instructions are separate from candidate JSON. The coaching route validates the model’s output and removes resume skill suggestions with quotes that fail source verification.
- `GEMINI_API_KEY` is a server-only credential. `GEMINI_MODEL` overrides the configured model ID. The request budget is 15 seconds for generation, with per-account and process limits. Provider-side quotas still apply across deployments.

## Authentication and storage

- Firebase handles cloud email and OAuth sign-in. Firestore stores user-owned workspace data at `/users/{uid}/...`, subject to Firestore rules.
- Device-only accounts use browser storage. Existing local credentials are upgraded to randomly salted Web Crypto PBKDF2-SHA256 on successful login.
- `/api/db/sync` and `/api/auth/record` require a verified Firebase token. `/api/db/health` exposes only connection status. `/api/health` reports application liveness.
- `/api/rea-insights` reports repository metadata and local utility checks. The checks cover known inputs and do not inspect deployment configuration.

## Document import

- Browser parsers read supported PDF, DOCX, TXT, and pasted text. Work history, education, and skills come from the exported profile.
- To enable account import, add **Sign In with LinkedIn using OpenID Connect** to the LinkedIn developer application. In Firebase Authentication with Identity Platform, configure a custom OIDC provider with the LinkedIn client ID, client secret, issuer `https://www.linkedin.com`, and authorization code flow. Register Firebase’s OAuth redirect URI with LinkedIn and add the app domain to Firebase’s authorized domains. Use `NEXT_PUBLIC_FIREBASE_LINKEDIN_PROVIDER_ID` if the Firebase provider ID differs from `oidc.linkedin`. [Firebase OIDC setup](https://firebase.google.com/docs/auth/web/openid-connect) · [LinkedIn OIDC setup](https://learn.microsoft.com/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2)
- In the workspace, the connection uses Firebase’s link or reauthentication popup and reads the returned LinkedIn profile for the same workspace account. It copies only available contact fields into the editable review. The app keeps OAuth tokens out of its résumé and workspace storage.
