# App Review notes

Paste only the text between the two lines into App Store Connect → App Review Information → Notes. The rest is for us.

<!-- paste:start -->
Telafi is a mistake notebook for students preparing for four Turkish exams (YKS, LGS, ALES, KPSS). The student photographs a multiple-choice question they got wrong. The app turns it into text, files it under a topic and asks it again on later days.

LANGUAGE
The app is in Turkish only, because the exams are. Labels: Defterimi aç = open my notebook, Kodu gönder = send code, Devam et = continue, Soru çek = photograph a question, Otomatik = automatic capture, Sonra bak = later, Yeniden çek = retake, Boş geç = skip, Bilemedim = I don’t know, Defter = notebook, İçgörü = insight, Hesap = account, Görünüm = appearance, Çıkış yap = sign out, Hesabımı sil = delete my account.

SIGN IN
There are no passwords. The app normally emails a 6-digit code. For the review account, no email is sent: tap "Hesabım var" (I have an account), enter the user name from Sign-In Information, continue, and enter the password from Sign-In Information as the code.

The review account opens as an adult student preparing for YKS, with 33 sample questions we wrote ourselves, spread over eight weeks. Permission for AI processing is left off so that you can see the request. If you delete the account and sign in again, it is filled again.

New accounts are asked for a birth year. For anyone who may be under 18, the app emails a parent or guardian and keeps the camera locked until they approve, so a minor account cannot be used fully without that second mailbox. A birth year that makes the user a minor cannot later be changed to an adult one inside the app.

MAIN FLOW
1. Tap the camera button. Before the first photo, the app asks for permission to send photos to our AI provider, Anthropic. It states what is sent, to whom and why. Nothing is uploaded without this permission, and it can be withdrawn in the Account tab.
2. Hold the phone over one printed multiple-choice question. The app looks for the question on the device; when it finds one and the phone is still, it takes the photo by itself. This can be switched off, the shutter button always works, and a photo can be chosen from the library. Turkish exam questions work best, because topics come from the Turkish curriculum.
3. Check the text that was read, mark the correct option (and your own, if you like), choose a reason and add it to the notebook.
4. Open the question for a short AI-written explanation and to solve it again. If the AI does not reach the answer you marked, the app shows a notice instead of an explanation.
5. The PDF tab creates a booklet from the chosen topics and emails it to the account address. The booklet can also be opened in the app.
6. The Insight tab draws charts from the student's own answers. With too little data it says how many more are needed. The Reasons and Topics tabs (Nedenler, Konular) are part of Plus and show an example on the free plan.
7. Account > Görünüm switches between automatic, light and dark.

SUBSCRIPTION
Telafi Plus is one auto-renewable subscription group with a monthly and a yearly product. Open it from the Account tab. The screen shows the price from the App Store, the renewal terms, Restore Purchases, and links to the terms and privacy policy. The free plan stays usable without a purchase: 20 questions and 1 PDF a month. Purchases are verified on our server.

AGE AND PRIVACY
The app is not in the Kids Category. It has no ads, analytics SDKs, tracking, chat, public profiles or sharing between users. Reminders are local notifications. Photo location data (EXIF) is removed on our server before the photo is stored.

ACCOUNT DELETION
Account tab → delete account. This removes the account, questions, photos and PDFs from our server. All data can be downloaded from the privacy row in the same tab.

The app is independent and is not affiliated with ÖSYM or the Turkish Ministry of National Education. Exam names are used only to describe what the student is preparing for. The app contains no exam questions of its own.
<!-- paste:end -->

## Before submitting

- The review account's email and code are not written in this repository. They go into two places: `REVIEW_EMAIL` and `REVIEW_CODE` (6 to 12 digits, because the app shows a number keypad) on the server, and User name and Password under Sign-In Information in App Store Connect.
- Deleting both server variables switches this sign-in off. Do that after the review is finished.
- The server fills the review account at sign-in (`apps/api/src/review-sample.ts`) whenever it has no questions. Sign in once to check it, then log out.
- PDF booklets go to the review account's address, so use a mailbox we can receive mail in.
- Check the button names above against the final build.
- `SUPPORT_EMAIL` has to be set. Without it, the support page has no contact address.
- Notes are limited to 4000 bytes. `node scripts/check-store.mjs` checks this.
