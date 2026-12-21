import type { Pack } from '../legal.ts';

const keep = [
  'Account details, notebook, photos, consent and approval records, subscription record: until the account is deleted.',
  'PDF booklets: {linkDays} days.',
  'Sign-in code record (email address and a hash of the code): up to 2 days after the code expires.',
  'Hashes of IP and email addresses: up to 3 days.',
  'Sessions: until they have gone unused for 180 days.',
  'Database backups: up to {backupDays} days. A deleted account is gone from the last backup within that time.',
  'Type and transaction number of Apple’s subscription notifications: 180 days. If the account is deleted sooner, they are no longer connected to it.',
];

export default {
  updated: 'Last updated',
  languages: 'Language',
  more: 'Other pages',
  docs: {
    privacy: {
      title: 'Privacy policy',
      intro: 'This page explains what we collect, who we send it to and how we delete it. The legal bases and your rights under Turkish data protection law are in the [privacy notice](/aydinlatma).',
      sections: [
        { h: 'In short', b: [[
          'We store the questions you photograph, your answers and your notes to keep your notebook.',
          'If you allow it, we send the photo and the question to our AI provider, Anthropic.',
          'We show no ads, do not sell your data and do not track you across other apps or websites.',
          'You can download your data at any time and delete your account in the app.',
        ]] },
        { h: 'What we collect', b: [[
          'Account: your email address, year of birth, app language, time zone, exam and track.',
          'Notebook: the photo of the question, its text and options, your answer, the correct answer, why you got it wrong, its topic, your note to yourself, the explanation and weekly insight written by the AI, and your later attempts with their dates.',
          'If you are under 18: your parent’s or guardian’s email address and the dates their approval was requested, given and withdrawn.',
          'Consent: the dates you allowed and withdrew AI processing.',
          'Subscription: the transaction number, product, end date and renewal status Apple sends us. We never see your card or the details of your Apple Account.',
          'Security: hashes of your IP address and email address, used to limit sign-in attempts. We do not record the IP address itself.',
          'Measurement: when you add a question or make a PDF, so we can count your monthly allowance; the type, length and cost of each AI request. No question content is part of this record.',
        ]] },
        { h: 'What we do not collect', b: [[
          'We do not ask for your name. We do not take your location, contacts or advertising identifier.',
          'We remove location and device information (EXIF) from a photo before we store it.',
          'The app has no advertising, analytics or tracking tools. These web pages use no cookies.',
          'Review reminders are scheduled on your phone. Nothing is sent to our server for them.',
        ]] },
        { h: 'What goes to the AI', b: [
          'Nothing goes to the AI until you allow it and, if you are under 18, until your parent or guardian has approved. We check both again right before every request.',
          [
            'To read the question: the photo and your exam.',
            'To explain your mistake: the question text, the options, the correct answer, your answer, the reason you picked, the topic name and your app language. If the question has a figure, the photo is sent too.',
            'For the weekly insight: subject and topic names with numbers of questions.',
          ],
          'Your email address, year of birth, guardian’s address and notes to yourself are not sent. The photo is sent as it is: if your name, your face or someone else’s details are in the frame, they go with it. Photograph only the question.',
          'Explanations and the insight sentence are written by AI and are not checked by a person. They can be wrong.',
          'Under Anthropic’s [commercial terms](https://www.anthropic.com/legal/commercial-terms), what we send may not be used to train models. Anthropic says it keeps this data for up to 30 days. If its safety systems flag a request as breaking its rules, that can become up to 2 years, or longer where the law requires it.',
        ] },
        { h: 'Companies that process your data', b: [
          [
            'Hetzner Online GmbH, Germany: our server. The database, photos and backups are here.',
            'Anthropic, USA: AI. What we send is stored in the USA; the model may also run on servers in other countries.',
            'Resend (Plus Five Five, Inc.), USA: emails with sign-in codes, guardian approvals and PDFs. Sent emails stay there for 30 days.',
            'Apple: subscription and payment. When you buy, we give Apple a random number that matches the purchase to your account, never your name or email address. Apple handles the payment under its own privacy terms.',
          ],
          'We do not share your data with any company that protects it less than this page promises. Beyond these companies, we hand over information only when an authority lawfully requires it.',
        ] },
        { h: 'How long we keep it', b: [keep, 'So that you can work offline, a copy of your notebook is also kept on your phone. Deleting the app removes that copy. It does not delete your account on our server.'] },
        { h: 'How we protect it', b: [
          [
            'The connection between the app and the server is encrypted.',
            'The database and photo storage are not open to the internet. Photos open through links made for you that work for at most 30 minutes.',
            'We do not store sign-in codes or session keys in readable form.',
            'We do not write email addresses, question text or photos to server logs.',
          ],
          'No system is completely secure. If a breach affects your data, we will tell you and the responsible authority.',
        ] },
        { h: 'If you are under 18', b: [
          'Until your parent or guardian approves, you cannot upload photos and nothing goes to the AI. We send them an email to ask, and that email shows your email address. We know your age only from the year of birth you enter. We do not ask for ID.',
          'For parents and guardians: the link in the approval email lets you withdraw your approval or delete the account with all its data at any time. Please keep that email.',
        ] },
        { h: 'You are in control', b: [
          [
            'You can withdraw AI consent on the Account screen. Your notebook stays, and no new photos are uploaded.',
            'You can download your data: your account, consents, questions, answers and photos come in one zip file.',
            'When you delete a question, its photo is deleted too.',
            'You can delete your account on the Account screen. Records go immediately, photo and PDF files shortly after.',
          ],
          'Deleting your account does not cancel an Apple subscription. If you have one, cancel it separately in the App Store.',
        ] },
        { h: 'Changes and contact', b: [
          'If we change this page, we update the date at the top. Before we send more kinds of data to the AI, we will ask for your consent again.',
          'Data controller: {seller}.',
          { mail: 'Questions: {email}' },
        ] },
      ],
    },
    notice: {
      title: 'Privacy notice',
      intro: 'This notice informs Telafi users and their parents or guardians as required by Article 10 of the Turkish Personal Data Protection Law No. 6698 (KVKK). The [privacy policy](/gizlilik) covers the same ground in everyday language.',
      sections: [
        { h: 'Data controller', b: ['{seller}, the person who publishes and runs the Telafi app.', { mail: 'Contact: {email}' }] },
        { h: 'What we process, why and on what legal basis', b: [
          [
            'Email address, app language, time zone, session record: to open an account and sign in. Entering into and performing a contract (Art. 5/2-c).',
            'Exam, track, question photo, question text and options, answers, reason for the mistake, topic, note, review dates, dates when questions are added and PDFs are made: to keep the notebook and work out the review schedule and allowances. Performing a contract (Art. 5/2-c).',
            'Year of birth, guardian’s email address, approval dates: to obtain a guardian’s approval for people under 18 and to be able to show it. Legal obligation and protection of a right (Art. 5/2-ç and e).',
            'Question photo, question text and options, answers, reason for the mistake, topic name, numbers of questions: to read the question, explain the mistake and write the weekly insight sentence with AI. Explicit consent (Art. 5/1).',
            'Email address and the chosen questions: to prepare and send the PDF booklet. Performing a contract (Art. 5/2-c).',
            'Apple transaction number, product, end date, renewal status: to apply the subscription to the account. Performing a contract (Art. 5/2-c).',
            'Hashes of the IP address and email address: to prevent abuse. Legitimate interest (Art. 5/2-f).',
            'Type, length and cost of AI requests: to monitor what the service costs. Legitimate interest (Art. 5/2-f).',
          ],
          'We do not ask for special categories of data such as health, religion or biometrics. Please make sure that photos do not show any.',
        ] },
        { h: 'How we collect data', b: ['We collect data electronically: what is typed into the app, photos uploaded from the app, choices made on the guardian approval page, Apple’s subscription notifications, and the IP address that reaches the server when a device connects.'] },
        { h: 'Who we transfer data to', b: [
          [
            'Hetzner Online GmbH (Germany): hosting. The account, notebook, photos and backups in full.',
            'Anthropic (USA): AI. Only with explicit consent: the question photo, question text and options, answers, reason for the mistake, topic name and numbers of questions.',
            'Resend, Plus Five Five, Inc. (USA): sending email. The recipient’s address and the content of the email.',
            'Apple: subscriptions. A random number that matches the purchase to the account.',
            'Public authorities: only where the law requires it.',
          ],
          'We do not sell data or give it to anyone for advertising.',
        ] },
        { h: 'Transfers abroad', b: [
          'Our server is in Germany, and our AI and email providers are in the USA. Data is therefore processed outside Türkiye, and Article 9 of the Law applies to these transfers. Anthropic’s model may also run on servers in other countries.',
          'The app asks for separate explicit consent before question content goes to Anthropic. Refusing or withdrawing it does not close the account. Uploading and reading photos, new explanations and the insight sentence stop working, and the existing notebook can still be used.',
          'Risks to know before consenting: data protection rules in these countries differ from those in Türkiye, it may be harder to exercise your rights there, and authorities there may seek access to data under their own laws.',
        ] },
        { h: 'How long we keep data', b: [keep] },
        { h: 'Users under 18 and their guardians', b: [
          'We ask for a guardian’s approval for every user who may be under 18 according to their year of birth. Until the guardian approves, no photos are uploaded and no data goes to the AI. The student’s own consent is needed as well.',
          'Using the link in the approval email, the guardian can withdraw approval or delete the account with all its data. After withdrawal, saved data stays until it is deleted, and no new data is processed.',
          'We do not verify age with ID. We rely on the year of birth entered. The app has no chat, public profiles, sharing with other users or advertising. We tell users that explanations are written by AI and not by a person.',
        ] },
        { h: 'Your rights', b: [
          'Under Article 11 of the Law, you can apply to the data controller to:',
          [
            'learn whether your data is processed and, if so, get information about it.',
            'learn the purpose of processing and whether the data is used for that purpose.',
            'know who the data is transferred to, in Türkiye or abroad.',
            'have incomplete or incorrect data corrected.',
            'have data deleted or destroyed under the conditions in the Law.',
            'have those to whom the data was transferred told about the correction or deletion.',
            'object to a result against you that comes solely from automated analysis.',
            'claim compensation if unlawful processing causes you damage.',
          ],
          'Most of this needs no application: on the Account screen in the app you can download your data, withdraw your consent and delete the account.',
        ] },
        { h: 'How to apply', b: [
          'You can send your application to the data controller in writing. We answer within 30 days at the latest, free of charge. If the request causes a separate cost, the fee set by the Turkish Personal Data Protection Board may be charged.',
          { mail: 'You can send your application from the email address of your account to: {email}' },
          'If your application is rejected, the answer is insufficient or no answer comes in time, you can complain to the Board within 30 days of learning the answer and in any case within 60 days of applying.',
        ] },
        { h: 'If you live in the European Union', b: [
          'Where the General Data Protection Regulation (GDPR) applies to you, our legal bases are: performance of a contract for the account, notebook, PDFs and subscription (Art. 6(1)(b)), consent for AI (Art. 6(1)(a)), and legitimate interests for security and cost measurement (Art. 6(1)(f)).',
          'You have the right to access, correct, delete and restrict the processing of your data, to receive it in a portable form, to object to processing based on legitimate interests and to withdraw consent. Withdrawing consent does not make earlier processing unlawful. You can complain to the data protection authority of the country you live in.',
          'The AI makes no decisions about you that have legal effect.',
        ] },
      ],
    },
    terms: {
      title: 'Terms of use',
      intro: 'By using Telafi you accept these terms. If you are under 18, read them together with your parent or guardian.',
      sections: [
        { h: 'What Telafi is', b: ['Telafi is a mistake notebook for people preparing for the Turkish exams YKS, LGS, ALES and KPSS. You photograph a question you got wrong; the app turns it into text, files it under its topic and asks you again when it is due. The app is provided by {seller}.'] },
        { h: 'Who can use it', b: ['If you are under 18, you need your parent’s or guardian’s approval to upload photos. Enter your real year of birth. If your guardian withdraws approval, you cannot upload new photos.'] },
        { h: 'Your account', b: ['You sign in with your email address and a code we send you. Do not share the code. The account is personal, so do not let others use it.'] },
        { h: 'The questions you upload', b: [
          'Upload only questions you are entitled to photograph, and only for your own studies. Questions in books and practice tests may be someone else’s work. Do not sell, publish or mass-distribute the PDF booklet.',
          'What you upload stays yours. You give us only the permission we need to run the service: to store it, have it read, show it to you and lay it out as a PDF.',
          'Keep personal details, faces and anything unrelated to the question out of the photo.',
        ] },
        { h: 'AI can be wrong', b: ['An AI reads the question and explains your mistake. It is not a teacher, and it can misread or explain something incorrectly. Check the text before you add it to your notebook, and enter the correct answer from your own answer key. If the AI reaches a different answer from the one you entered, we show no explanation.', 'Telafi makes no promises about exam results, scores or placements.'] },
        { h: 'Free plan and Plus', b: [
          [
            'Free plan: {freeQuestions} questions a month, a weekly insight summary and {freePdf} PDF a month.',
            'Plus: {plusQuestions} questions a month, insight for each subject, and PDFs within a fair-use limit of {pdfDay} a day and {pdfMonth} a month.',
          ],
          'Allowances renew on the first of each month, Turkish time, and do not carry over. A question that could not be read does not count. Deleting a question does not give the allowance back.',
        ] },
        { h: 'Renewal and cancellation', b: [
          'Plus is a monthly or yearly subscription. The price is the one shown by the App Store before you buy. Apple takes the payment through your Apple Account.',
          'The subscription renews automatically at the end of each period until you cancel. The renewal may be charged within the 24 hours before the new period starts, so cancel before then.',
          'To cancel on an iPhone, open Settings, tap your name, then Subscriptions. [Apple’s instructions](https://support.apple.com/en-us/118428). If you cancel, you keep Plus until the end of the period.',
          'When the subscription ends, your notebook is not deleted. You can still see and solve all your questions, and the free plan’s limit applies to new ones. Deleting the app or your account does not cancel the subscription.',
        ] },
        { h: 'Refunds', b: ['Apple handles refunds. Under Apple’s [terms for Türkiye](https://www.apple.com/tr/legal/internet-services/itunes/tr/terms.html), you can end the subscription immediately and ask for a proportional refund of the unused time. Contact Apple Support to do this.'] },
        { h: 'Please do not', b: [[
          'try to get into someone else’s account or data.',
          'use automated tools or several accounts to get around the limits.',
          'upload unlawful content.',
          'use the app during an exam.',
        ], 'We may suspend accounts that do these things.'] },
        { h: 'Exams and institutions', b: ['Telafi is an independent app. It is not affiliated with or endorsed by ÖSYM, the Turkish Ministry of National Education or any other institution. We use exam names only to say which exam you are preparing for.'] },
        { h: 'Service and liability', b: ['We cannot promise that the app will always run without interruptions or errors. It may stop because of maintenance, internet or supplier problems. Download and keep any data that matters to you.', 'Liability that the law does not allow us to limit, and your rights as a consumer, are not affected.'] },
        { h: 'Apple’s role', b: ['Apple’s [standard licence agreement](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/) also applies to the licence for the app. {seller}, not Apple, is responsible for supporting the app.'] },
        { h: 'Changes, law and contact', b: [
          'If we change these terms, we update the date at the top. We announce changes that matter to you in the app before they take effect. If you do not agree, you can delete your account.',
          'Turkish law applies. Mandatory consumer rights in the country where you live remain in force. In Türkiye you can turn to the consumer arbitration committees and consumer courts.',
          { mail: 'Contact: {email}' },
        ] },
      ],
    },
    support: {
      title: 'Support',
      intro: 'Common situations and what to do.',
      sections: [
        { h: 'The photo could not be read', b: ['Fit one question in the frame, hold the phone parallel to the page and avoid shadows. If it still fails, try again or type the question in. Questions that could not be read do not count towards your monthly allowance.'] },
        { h: 'The question was read incorrectly', b: ['Tap the text on the confirmation screen and correct it. You can also edit a question after adding it to your notebook.'] },
        { h: 'The explanation is wrong or missing', b: ['Explanations are written by AI and can be wrong. Trust your answer key and your teacher. If the AI cannot reach the correct answer you entered, we show no explanation. First check that you entered the right option.'] },
        { h: 'The sign-in code did not arrive', b: ['Check your spam folder and that you typed the address correctly. The code is valid for {codeMinutes} minutes, and only the latest one works. If you ask too often, you may have to wait for about an hour.'] },
        { h: 'My guardian did not get the approval email', b: ['Check your guardian’s address and send the email again. Only the link in the latest email works. Your guardian’s address cannot be the same as yours.', 'For parents and guardians: use the link in the same email to withdraw your approval or delete the account.'] },
        { h: 'The PDF did not arrive', b: ['PDFs go to the email address of your account. Check your spam folder. The link stays open for {linkDays} days. After that, request the booklet again in the app.'] },
        { h: 'I bought Plus but do not see it', b: ['Make sure you are using the same Apple Account you bought it with, then restore the purchase on the Plus screen. The subscription belongs to the Telafi account it was bought on.'] },
        { h: 'I want to cancel my subscription', b: ['On your iPhone, open Settings, tap your name, then choose Telafi under Subscriptions. You keep Plus until the end of the period, and your notebook is not deleted. For refunds, [contact Apple](https://reportaproblem.apple.com).'] },
        { h: 'I want to download my data or delete my account', b: ['Both are on the Account screen in the app. Deleting the account cannot be undone and does not cancel your Apple subscription.'] },
        { h: 'I am offline', b: ['You can open your notebook and keep solving. Photos you take wait in a queue and are uploaded when you are back online.'] },
        { h: 'Contact us', b: ['Telafi is developed by {seller}.', { mail: 'If something is still not working, write to {email}. We find your account faster if you write from its email address. Never send us a code or password.' }, { mail: 'Write to us as well if you entered the wrong birth year and the app does not let you correct it.' }] },
      ],
    },
  },
} satisfies Pack;
