import type { Pack } from '../legal.ts';

const keep = [
  'Kontodaten, Heft, Fotos, Einwilligungen und Zustimmungen, Abo-Eintrag: bis das Konto gelöscht wird.',
  'PDF-Hefte: {linkDays} Tage.',
  'Eintrag zum Anmeldecode (E-Mail-Adresse und Hashwert des Codes): höchstens 2 Tage nach Ablauf des Codes.',
  'Hashwerte von IP- und E-Mail-Adressen: höchstens 3 Tage.',
  'Sitzungen: bis sie 180 Tage lang nicht genutzt wurden.',
  'Sicherungen der Datenbank: höchstens {backupDays} Tage. In dieser Zeit verschwindet ein gelöschtes Konto auch aus der letzten Sicherung.',
  'Art und Transaktionsnummer der Abo-Mitteilungen von Apple: 180 Tage. Wird das Konto früher gelöscht, sind sie ihm nicht mehr zugeordnet.',
];

export default {
  updated: 'Zuletzt geändert',
  languages: 'Sprache',
  more: 'Weitere Seiten',
  docs: {
    privacy: {
      title: 'Datenschutzerklärung',
      intro: 'Hier steht, was wir erheben, an wen wir es senden und wie wir es löschen. Die Rechtsgrundlagen und deine Rechte findest du in den [Datenschutzhinweisen](/aydinlatma).',
      sections: [
        { h: 'Kurz gesagt', b: [[
          'Wir speichern deine fotografierten Aufgaben, Antworten und Notizen, um dein Heft zu führen.',
          'Wenn du es erlaubst, senden wir Foto und Aufgabe an unseren KI-Anbieter Anthropic.',
          'Wir zeigen keine Werbung, verkaufen deine Daten nicht und verfolgen dich nicht über andere Apps oder Websites.',
          'Du kannst deine Daten jederzeit herunterladen und dein Konto in der App löschen.',
        ]] },
        { h: 'Was wir erheben', b: [[
          'Konto: deine E-Mail-Adresse, dein Geburtsjahr, die App-Sprache, deine Zeitzone, deine Prüfung und deine Fachrichtung.',
          'Heft: das Foto der Aufgabe, ihren Text und die Antwortmöglichkeiten, deine Antwort, die richtige Antwort, den Grund für den Fehler, das Thema, deine Notiz an dich, die von der KI geschriebene Erklärung und Wochenauswertung und deine späteren Versuche mit Datum.',
          'Wenn du unter 18 bist: die E-Mail-Adresse eines Elternteils oder deiner gesetzlichen Vertretung und wann die Zustimmung angefragt, erteilt und zurückgezogen wurde.',
          'Einwilligung: wann du die KI erlaubt und die Erlaubnis zurückgezogen hast.',
          'Abo: Transaktionsnummer, Produkt, Enddatum und Verlängerungsstatus, die Apple uns mitteilt. Deine Karte und die Angaben in deinem Apple Account sehen wir nicht.',
          'Sicherheit: Hashwerte deiner IP-Adresse und E-Mail-Adresse, um Anmeldeversuche zu begrenzen. Die IP-Adresse selbst zeichnen wir nicht auf.',
          'Messung: wann du eine Aufgabe hinzufügst oder ein PDF erstellst, damit wir dein Monatskontingent zählen können; Art, Länge und Kosten jeder KI-Anfrage. Inhalte der Aufgaben stehen dort nicht.',
        ]] },
        { h: 'Was wir nicht erheben', b: [[
          'Wir fragen nicht nach deinem Namen. Standort, Kontakte und Werbe-ID nehmen wir nicht.',
          'Standort- und Gerätedaten im Foto (EXIF) entfernen wir, bevor wir es speichern.',
          'Die App enthält keine Werbe-, Analyse- oder Trackingwerkzeuge. Diese Webseiten verwenden keine Cookies.',
          'Erinnerungen werden auf deinem Telefon eingerichtet. Dafür geht nichts an unseren Server.',
        ]] },
        { h: 'Was an die KI geht', b: [
          'An die KI geht nichts, solange du es nicht erlaubst und, wenn du unter 18 bist, solange deine Eltern oder deine gesetzliche Vertretung nicht zugestimmt haben. Beides prüfen wir direkt vor jeder Anfrage noch einmal.',
          [
            'Zum Lesen der Aufgabe: das Foto und deine Prüfung.',
            'Zum Erklären deines Fehlers: der Aufgabentext, die Antwortmöglichkeiten, die richtige Antwort, deine Antwort, der gewählte Grund, das Thema und die App-Sprache. Gehört eine Abbildung zur Aufgabe, senden wir auch das Foto.',
            'Für den Wochenrückblick: Namen von Fächern und Themen mit der Anzahl der Aufgaben.',
          ],
          'Deine E-Mail-Adresse, dein Geburtsjahr, die Adresse deiner Eltern und deine Notizen werden nicht gesendet. Das Foto geht so raus, wie es ist: Sind dein Name, dein Gesicht oder Angaben anderer Personen im Bild, werden sie mitgesendet. Fotografiere nur die Aufgabe.',
          'Erklärungen und den Satz im Wochenrückblick schreibt eine KI, kein Mensch prüft sie. Sie können falsch sein.',
          'Nach den [Geschäftsbedingungen von Anthropic](https://www.anthropic.com/legal/commercial-terms) darf das Gesendete nicht zum Trainieren von Modellen verwendet werden. Anthropic speichert es nach eigenen Angaben bis zu 30 Tage. Stuft das Sicherheitssystem eine Anfrage als Regelverstoß ein, sind bis zu 2 Jahre möglich, und länger, wenn ein Gesetz es verlangt.',
        ] },
        { h: 'Unternehmen, die deine Daten verarbeiten', b: [
          [
            'Hetzner Online GmbH, Deutschland: unser Server. Hier liegen Datenbank, Fotos und Sicherungen.',
            'Anthropic, USA: KI. Das Gesendete wird in den USA gespeichert, das Modell kann auch auf Servern in anderen Ländern laufen.',
            'Resend (Plus Five Five, Inc.), USA: E-Mails mit Anmeldecodes, Zustimmungsanfragen und PDFs. Gesendete E-Mails bleiben dort 30 Tage.',
            'Apple: Abo und Zahlung. Beim Kauf geben wir Apple eine zufällige Nummer, die den Kauf deinem Konto zuordnet, aber weder Namen noch E-Mail-Adresse. Für die Zahlung gelten die Datenschutzbestimmungen von Apple.',
          ],
          'Wir geben deine Daten an kein Unternehmen, das sie schlechter schützt, als es auf dieser Seite steht. Darüber hinaus geben wir Auskunft nur, wenn eine Behörde sie rechtmäßig verlangt.',
        ] },
        { h: 'Wie lange wir speichern', b: [keep, 'Damit du auch ohne Internet arbeiten kannst, liegt eine Kopie deines Hefts auf deinem Telefon. Löschst du die App, verschwindet diese Kopie. Dein Konto auf unserem Server bleibt dabei bestehen.'] },
        { h: 'Wie wir schützen', b: [
          [
            'Die Verbindung zwischen App und Server ist verschlüsselt.',
            'Datenbank und Fotospeicher sind nicht aus dem Internet erreichbar. Fotos öffnen sich über Links, die nur für dich erzeugt werden und höchstens 30 Minuten gelten.',
            'Anmeldecodes und Sitzungsschlüssel speichern wir nicht lesbar.',
            'E-Mail-Adressen, Aufgabentexte und Fotos schreiben wir nicht in Serverprotokolle.',
          ],
          'Kein System ist vollkommen sicher. Betrifft eine Datenpanne deine Daten, informieren wir dich und die zuständige Behörde.',
        ] },
        { h: 'Wenn du unter 18 bist', b: [
          'Ohne die Zustimmung deiner Eltern oder deiner gesetzlichen Vertretung kannst du keine Fotos hochladen, und an die KI geht nichts. Wir fragen per E-Mail an, und darin steht deine E-Mail-Adresse. Dein Alter kennen wir nur aus dem Geburtsjahr, das du angibst. Einen Ausweis verlangen wir nicht.',
          'Für Eltern und gesetzliche Vertretungen: Über den Link in der E-Mail können Sie Ihre Zustimmung jederzeit zurückziehen oder das Konto mit allen Daten löschen. Bewahren Sie die E-Mail deshalb auf.',
        ] },
        { h: 'Du entscheidest', b: [
          [
            'Die KI-Einwilligung kannst du in deinem Konto zurückziehen. Dein Heft bleibt, neue Fotos werden nicht hochgeladen.',
            'Du kannst deine Daten herunterladen: Konto, Einwilligungen, Aufgaben, Antworten und Fotos kommen in einer ZIP-Datei.',
            'Löschst du eine Aufgabe, wird auch ihr Foto gelöscht.',
            'Dein Konto kannst du in der App löschen. Einträge verschwinden sofort, Fotos und PDF-Dateien kurz danach.',
          ],
          'Das Löschen des Kontos kündigt kein Apple-Abo. Wenn du eines hast, kündige es zusätzlich im App Store.',
        ] },
        { h: 'Änderungen und Kontakt', b: [
          'Wenn wir diese Seite ändern, passen wir das Datum oben an. Bevor wir weitere Arten von Daten an die KI senden, fragen wir dich erneut um Erlaubnis.',
          'Verantwortlich: {seller}.',
          { mail: 'Fragen an: {email}' },
        ] },
      ],
    },
    notice: {
      title: 'Datenschutzhinweise',
      intro: 'Diese Hinweise informieren Nutzende von Telafi und ihre Eltern oder gesetzlichen Vertretungen nach Artikel 10 des türkischen Datenschutzgesetzes Nr. 6698 (KVKK). In Alltagssprache steht dasselbe in der [Datenschutzerklärung](/gizlilik).',
      sections: [
        { h: 'Verantwortliche Stelle', b: ['{seller}. Diese Person veröffentlicht und betreibt die App Telafi.', { mail: 'Kontakt: {email}' }] },
        { h: 'Welche Daten wir wozu und auf welcher Grundlage verarbeiten', b: [
          [
            'E-Mail-Adresse, App-Sprache, Zeitzone, Sitzung: um ein Konto anzulegen und die Anmeldung zu ermöglichen. Abschluss und Erfüllung eines Vertrags (Art. 5/2-c).',
            'Prüfung, Fachrichtung, Foto, Text und Antwortmöglichkeiten der Aufgabe, Antworten, Fehlergrund, Thema, Notiz, Wiederholungstermine, Zeitpunkte neuer Aufgaben und PDFs: um das Heft zu führen und Termine und Kontingente zu berechnen. Erfüllung eines Vertrags (Art. 5/2-c).',
            'Geburtsjahr, E-Mail-Adresse der Eltern oder gesetzlichen Vertretung, Daten der Zustimmung: um bei Minderjährigen die Zustimmung einzuholen und nachweisen zu können. Rechtliche Pflicht und Schutz eines Rechts (Art. 5/2-ç und e).',
            'Foto, Text und Antwortmöglichkeiten der Aufgabe, Antworten, Fehlergrund, Thema, Anzahl der Aufgaben: um mit KI die Aufgabe zu lesen, den Fehler zu erklären und den Satz im Wochenrückblick zu schreiben. Ausdrückliche Einwilligung (Art. 5/1).',
            'E-Mail-Adresse und ausgewählte Aufgaben: um das PDF-Heft zu erstellen und zu senden. Erfüllung eines Vertrags (Art. 5/2-c).',
            'Transaktionsnummer von Apple, Produkt, Enddatum, Verlängerungsstatus: um das Abo dem Konto zuzuordnen. Erfüllung eines Vertrags (Art. 5/2-c).',
            'Hashwerte von IP-Adresse und E-Mail-Adresse: um Missbrauch zu verhindern. Berechtigtes Interesse (Art. 5/2-f).',
            'Art, Länge und Kosten von KI-Anfragen: um die Kosten des Dienstes zu überwachen. Berechtigtes Interesse (Art. 5/2-f).',
          ],
          'Besondere Datenkategorien wie Angaben zu Gesundheit oder Religion oder biometrische Daten verlangen wir nicht. Achten Sie bitte darauf, dass auf Fotos nichts davon zu sehen ist.',
        ] },
        { h: 'Wie wir Daten erheben', b: ['Wir erheben Daten elektronisch: Eingaben in der App, hochgeladene Fotos, die Auswahl auf der Zustimmungsseite, Abo-Mitteilungen von Apple und die IP-Adresse, die beim Verbinden am Server ankommt.'] },
        { h: 'An wen wir Daten übermitteln', b: [
          [
            'Hetzner Online GmbH (Deutschland): Hosting. Konto, Heft, Fotos und Sicherungen vollständig.',
            'Anthropic (USA): KI. Nur mit ausdrücklicher Einwilligung: Foto, Text und Antwortmöglichkeiten der Aufgabe, Antworten, Fehlergrund, Thema und Anzahl der Aufgaben.',
            'Resend, Plus Five Five, Inc. (USA): Versand von E-Mails. Adresse und Inhalt der E-Mail.',
            'Apple: Abo. Eine zufällige Nummer, die den Kauf dem Konto zuordnet.',
            'Behörden: nur wenn ein Gesetz es verlangt.',
          ],
          'Wir verkaufen keine Daten und geben sie niemandem zu Werbezwecken.',
        ] },
        { h: 'Übermittlung ins Ausland', b: [
          'Unser Server steht in Deutschland, unsere Anbieter für KI und E-Mail sitzen in den USA. Daten werden also außerhalb der Türkei verarbeitet, und für diese Übermittlungen gilt Artikel 9 des Gesetzes. Das Modell von Anthropic kann auch auf Servern in anderen Ländern laufen.',
          'Bevor Inhalte von Aufgaben an Anthropic gehen, bittet die App gesondert um eine ausdrückliche Einwilligung. Wird sie verweigert oder zurückgezogen, bleibt das Konto bestehen. Hochladen und Lesen von Fotos, neue Erklärungen und der Satz im Wochenrückblick funktionieren dann nicht, das vorhandene Heft bleibt nutzbar.',
          'Diese Risiken sollten Sie vor der Einwilligung kennen: Die Datenschutzregeln in diesen Ländern unterscheiden sich von denen in der Türkei, es kann schwieriger sein, dort Rechte durchzusetzen, und Behörden können nach ihren eigenen Gesetzen Zugriff auf Daten verlangen.',
        ] },
        { h: 'Speicherdauer', b: [keep] },
        { h: 'Minderjährige und ihre gesetzlichen Vertretungen', b: [
          'Wir verlangen eine Zustimmung für alle, die nach ihrem Geburtsjahr unter 18 sein könnten. Bis sie erteilt ist, werden keine Fotos hochgeladen und keine Daten an die KI gesendet. Zusätzlich ist die eigene Einwilligung der Schülerin oder des Schülers nötig.',
          'Über den Link in der E-Mail lässt sich die Zustimmung zurückziehen oder das Konto mit allen Daten löschen. Nach dem Zurückziehen bleiben gespeicherte Daten, bis sie gelöscht werden, neue werden nicht verarbeitet.',
          'Wir prüfen das Alter nicht anhand eines Ausweises, sondern verlassen uns auf das angegebene Geburtsjahr. Die App hat keinen Chat, keine öffentlichen Profile, kein Teilen mit anderen Nutzenden und keine Werbung. Wir weisen darauf hin, dass eine KI die Erklärungen schreibt und kein Mensch.',
        ] },
        { h: 'Ihre Rechte', b: [
          'Nach Artikel 11 des Gesetzes können Sie bei der verantwortlichen Stelle beantragen:',
          [
            'zu erfahren, ob Ihre Daten verarbeitet werden, und dazu Auskunft zu erhalten.',
            'zu erfahren, wozu sie verarbeitet werden und ob sie entsprechend genutzt werden.',
            'zu wissen, an wen sie in der Türkei oder im Ausland übermittelt werden.',
            'unvollständige oder falsche Daten berichtigen zu lassen.',
            'Daten unter den Bedingungen des Gesetzes löschen oder vernichten zu lassen.',
            'Empfänger der Daten über Berichtigung oder Löschung informieren zu lassen.',
            'einem nachteiligen Ergebnis zu widersprechen, das allein auf automatisierter Auswertung beruht.',
            'Ersatz zu verlangen, wenn Ihnen durch rechtswidrige Verarbeitung ein Schaden entsteht.',
          ],
          'Für das meiste brauchen Sie keinen Antrag: Im Konto in der App können Sie Daten herunterladen, die Einwilligung zurückziehen und das Konto löschen.',
        ] },
        { h: 'Antrag stellen', b: [
          'Sie können Ihren Antrag schriftlich an die verantwortliche Stelle richten. Wir antworten kostenlos und spätestens nach 30 Tagen. Verursacht der Antrag gesonderte Kosten, kann die von der türkischen Datenschutzbehörde festgelegte Gebühr verlangt werden.',
          { mail: 'Sie können den Antrag von der E-Mail-Adresse Ihres Kontos an diese Adresse senden: {email}' },
          'Wird der Antrag abgelehnt, ist die Antwort unzureichend oder kommt sie nicht rechtzeitig, können Sie sich innerhalb von 30 Tagen nach Kenntnis der Antwort, spätestens aber 60 Tage nach dem Antrag, bei der Behörde beschweren.',
        ] },
        { h: 'Wenn Sie in der Europäischen Union leben', b: [
          'Soweit die Datenschutz-Grundverordnung (DSGVO) für Sie gilt, sind unsere Rechtsgrundlagen: Vertragserfüllung für Konto, Heft, PDF und Abo (Art. 6 Abs. 1 Buchst. b), Einwilligung für die KI (Art. 6 Abs. 1 Buchst. a) und berechtigte Interessen für Sicherheit und Kostenmessung (Art. 6 Abs. 1 Buchst. f).',
          'Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit. Sie können der Verarbeitung aufgrund berechtigter Interessen widersprechen und eine Einwilligung widerrufen. Der Widerruf macht die frühere Verarbeitung nicht rechtswidrig. Beschweren können Sie sich bei der Datenschutzbehörde des Landes, in dem Sie leben.',
          'Die KI trifft keine Entscheidungen über Sie, die rechtliche Wirkung haben.',
        ] },
      ],
    },
    terms: {
      title: 'Nutzungsbedingungen',
      intro: 'Wenn du Telafi nutzt, gelten diese Bedingungen. Bist du unter 18, lies sie zusammen mit deinen Eltern oder deiner gesetzlichen Vertretung.',
      sections: [
        { h: 'Was Telafi ist', b: ['Telafi ist ein Fehlerheft für alle, die sich auf die türkischen Prüfungen YKS, LGS, ALES und KPSS vorbereiten. Du fotografierst eine Aufgabe, die du nicht geschafft hast. Die App macht daraus Text, ordnet sie ihrem Thema zu und legt sie dir zum passenden Termin wieder vor. Anbieter der App ist {seller}.'] },
        { h: 'Wer die App nutzen kann', b: ['Bist du unter 18, brauchst du zum Hochladen von Fotos die Zustimmung deiner Eltern oder deiner gesetzlichen Vertretung. Gib dein richtiges Geburtsjahr an. Wird die Zustimmung zurückgezogen, kannst du keine neuen Fotos hochladen.'] },
        { h: 'Dein Konto', b: ['Du meldest dich mit deiner E-Mail-Adresse und einem Code an, den wir dir senden. Gib den Code niemandem. Das Konto ist persönlich, überlasse es nicht anderen.'] },
        { h: 'Deine hochgeladenen Aufgaben', b: [
          'Lade nur Aufgaben hoch, die du fotografieren darfst, und nur für dein eigenes Lernen. Aufgaben aus Büchern und Probetests können geschützte Werke anderer sein. Verkaufe, veröffentliche und verbreite das PDF-Heft nicht.',
          'Was du hochlädst, gehört weiter dir. Du gibst uns nur die Erlaubnis, die wir für den Dienst brauchen: speichern, lesen lassen, dir anzeigen und als PDF setzen.',
          'Achte darauf, dass keine persönlichen Angaben, Gesichter oder Dinge ohne Bezug zur Aufgabe auf dem Foto sind.',
        ] },
        { h: 'Die KI kann sich irren', b: ['Eine KI liest die Aufgabe und erklärt deinen Fehler. Sie ist keine Lehrkraft und kann etwas falsch lesen oder falsch erklären. Prüfe den Text, bevor du ihn ins Heft übernimmst, und trage die richtige Antwort aus deinem Lösungsschlüssel ein. Kommt die KI auf eine andere Antwort als die eingetragene, zeigen wir keine Erklärung.', 'Telafi verspricht keine Prüfungsergebnisse, Punkte oder Plätze.'] },
        { h: 'Kostenlos und Plus', b: [
          [
            'Kostenlos: {freeQuestions} Aufgaben im Monat, ein kurzer Wochenrückblick und {freePdf} PDF im Monat.',
            'Plus: {plusQuestions} Aufgaben im Monat, Auswertung für jedes Fach und PDFs im Rahmen einer fairen Nutzung von {pdfDay} am Tag und {pdfMonth} im Monat.',
          ],
          'Das Kontingent erneuert sich am Ersten jedes Monats nach türkischer Zeit und wird nicht übertragen. Aufgaben, die nicht gelesen werden konnten, zählen nicht. Gelöschte Aufgaben geben das Kontingent nicht zurück.',
        ] },
        { h: 'Verlängerung und Kündigung', b: [
          'Plus ist ein Monats- oder Jahresabo. Es gilt der Preis, den der App Store vor dem Kauf anzeigt. Apple bucht ihn über deinen Apple Account ab.',
          'Das Abo verlängert sich am Ende jedes Zeitraums automatisch, bis du kündigst. Die Verlängerung kann in den 24 Stunden vor dem neuen Zeitraum abgebucht werden, kündige also vorher.',
          'Zum Kündigen öffne auf dem iPhone die Einstellungen, tippe auf deinen Namen und dann auf Abonnements. [Anleitung von Apple](https://support.apple.com/de-de/118428). Nach der Kündigung nutzt du Plus bis zum Ende des Zeitraums.',
          'Endet das Abo, wird dein Heft nicht gelöscht. Du kannst weiter alle Aufgaben ansehen und lösen, für neue gilt das kostenlose Kontingent. Das Löschen der App oder des Kontos kündigt das Abo nicht.',
        ] },
        { h: 'Erstattung', b: ['Erstattungen übernimmt Apple. Nach den [Bedingungen von Apple für die Türkei](https://www.apple.com/tr/legal/internet-services/itunes/tr/terms.html) kannst du das Abo sofort beenden und eine anteilige Erstattung für die ungenutzte Zeit verlangen. Wende dich dafür an den Apple Support.'] },
        { h: 'Bitte nicht', b: [[
          'auf Konten oder Daten anderer zugreifen.',
          'mit automatischen Werkzeugen oder mehreren Konten die Grenzen umgehen.',
          'rechtswidrige Inhalte hochladen.',
          'die App während einer Prüfung benutzen.',
        ], 'Konten, die das tun, können wir sperren.'] },
        { h: 'Prüfungen und Institutionen', b: ['Telafi ist eine unabhängige App. Sie steht in keiner Verbindung zu ÖSYM, dem türkischen Bildungsministerium oder einer anderen Institution und wurde von ihnen nicht geprüft oder empfohlen. Die Namen der Prüfungen nennen wir nur, damit klar ist, worauf du dich vorbereitest.'] },
        { h: 'Dienst und Haftung', b: ['Wir können nicht versprechen, dass die App immer ohne Unterbrechung und Fehler läuft. Wartung, Internet oder Probleme bei Anbietern können sie anhalten. Lade Daten, die dir wichtig sind, herunter und bewahre sie auf.', 'Haftung, die wir gesetzlich nicht beschränken dürfen, und deine Rechte als Verbraucherin oder Verbraucher bleiben unberührt.'] },
        { h: 'Die Rolle von Apple', b: ['Für die Lizenz der App gilt auch der [Standard-Lizenzvertrag von Apple](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/). Für die Unterstützung der App ist {seller} zuständig, nicht Apple.'] },
        { h: 'Änderungen, Recht und Kontakt', b: [
          'Wenn wir die Bedingungen ändern, passen wir das Datum oben an. Änderungen, die für dich wichtig sind, kündigen wir vorher in der App an. Bist du nicht einverstanden, kannst du dein Konto löschen.',
          'Es gilt türkisches Recht. Zwingende Verbraucherrechte des Landes, in dem du lebst, bleiben bestehen. In der Türkei kannst du dich an die Verbraucherschiedsstellen und Verbrauchergerichte wenden.',
          { mail: 'Kontakt: {email}' },
        ] },
      ],
    },
    support: {
      title: 'Hilfe',
      intro: 'Häufige Fälle und was du tun kannst.',
      sections: [
        { h: 'Das Foto konnte nicht gelesen werden', b: ['Nimm eine einzelne Aufgabe ins Bild, halte das Telefon parallel zur Seite und vermeide Schatten. Klappt es nicht, versuche es noch einmal oder tippe die Aufgabe ein. Nicht gelesene Aufgaben zählen nicht zum Monatskontingent.'] },
        { h: 'Die Aufgabe wurde falsch gelesen', b: ['Tippe beim Prüfen auf den Text und korrigiere ihn. Auch eine Aufgabe, die schon im Heft ist, kannst du bearbeiten.'] },
        { h: 'Die Erklärung ist falsch oder fehlt', b: ['Erklärungen schreibt eine KI, sie können falsch sein. Verlass dich auf deinen Lösungsschlüssel und deine Lehrkraft. Kommt die KI nicht auf die richtige Antwort, die du eingetragen hast, zeigen wir keine Erklärung. Prüfe zuerst, ob du die richtige Antwort eingetragen hast.'] },
        { h: 'Der Anmeldecode kommt nicht an', b: ['Sieh im Spam-Ordner nach und prüfe die Adresse. Der Code gilt {codeMinutes} Minuten, und nur der zuletzt gesendete funktioniert. Wenn du zu oft anfragst, musst du eventuell etwa eine Stunde warten.'] },
        { h: 'Die E-Mail zur Zustimmung kommt nicht an', b: ['Prüfe die Adresse deiner Eltern und sende die E-Mail noch einmal. Nur der Link in der letzten E-Mail funktioniert. Die Adresse darf nicht dieselbe sein wie deine.', 'Für Eltern und gesetzliche Vertretungen: Über den Link in derselben E-Mail können Sie die Zustimmung auch zurückziehen oder das Konto löschen.'] },
        { h: 'Das PDF kommt nicht an', b: ['PDFs gehen an die E-Mail-Adresse deines Kontos. Sieh auch im Spam-Ordner nach. Der Link gilt {linkDays} Tage, danach forderst du das Heft in der App neu an.'] },
        { h: 'Ich habe Plus gekauft, sehe es aber nicht', b: ['Prüfe, ob du denselben Apple Account wie beim Kauf verwendest, und stelle den Kauf im Bereich Plus wieder her. Das Abo gehört zu dem Telafi-Konto, mit dem es gekauft wurde.'] },
        { h: 'Ich möchte mein Abo kündigen', b: ['Öffne auf dem iPhone die Einstellungen, tippe auf deinen Namen und wähle unter Abonnements Telafi. Du nutzt Plus bis zum Ende des Zeitraums, dein Heft wird nicht gelöscht. Für Erstattungen [wende dich an Apple](https://reportaproblem.apple.com).'] },
        { h: 'Ich möchte meine Daten herunterladen oder mein Konto löschen', b: ['Beides findest du in der App in deinem Konto. Das Löschen lässt sich nicht rückgängig machen und kündigt dein Apple-Abo nicht.'] },
        { h: 'Ich habe kein Internet', b: ['Du kannst dein Heft öffnen und weiter Aufgaben lösen. Neue Fotos warten und werden hochgeladen, sobald du wieder online bist.'] },
        { h: 'Kontakt', b: ['Telafi wird von {seller} entwickelt.', { mail: 'Wenn etwas nicht klappt, schreib an {email}. Am schnellsten finden wir dein Konto, wenn du von dessen E-Mail-Adresse schreibst. Sende uns nie einen Code oder ein Passwort.' }, { mail: 'Schreib uns auch, wenn dein Geburtsjahr falsch ist und du es in der App nicht korrigieren kannst.' }] },
      ],
    },
  },
} satisfies Pack;
