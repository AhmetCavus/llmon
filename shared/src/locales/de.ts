import type { Copy } from "./en.js";

export const de: Copy = {
  appName: "llmon",
  tagline: "Persönlicher Lernplaner",
  languageName: "Deutsch",

  landing: {
    kicker: "Dein persönlicher Lernplaner",
    titleStart: "Deine Projekte.",
    titleEnd: "Deine nächste",
    titleEmphasis: "Fähigkeit.",
    lead: "Mach aus den Anforderungen eines Projekts einen Lernplan, der in deine Woche passt. Bau auf dem auf, was du kannst, und sammle unterwegs die Nachweise.",
    foundation: "Open Source · Gebaut auf Yappio",
    openWorkspace: "Arbeitsbereich öffnen",
    login: "Anmelden",
    signup: "Konto erstellen",
    howItWorks: "So funktioniert's",
    howTitle: "So entsteht dein Plan",
    steps: [
      {
        title: "Lücke finden",
        text: "Vergleiche eine Projektbeschreibung mit deinem Profil. Bestätige, was du kannst, und wähle eine Fähigkeit zum Üben.",
      },
      {
        title: "Übung planen",
        text: "Wähle ein Lernziel, eine Quelle und die Zeit, die du hast. Gib jeder Lerneinheit ihren Platz im Kalender.",
      },
      {
        title: "Nachweise behalten",
        text: "Speichere eine Demo, eine Arbeitsprobe oder ein Zertifikat bei der Fähigkeit, die es belegt.",
      },
    ],
    seedTitleStart: "Was lernst du",
    seedTitleEmphasis: "als Nächstes?",
    seedText: "Erstelle dein Konto und füge deine erste Projektbeschreibung hinzu.",
    seedAction: "Mit der Planung beginnen",
    you: "Du",
    demosLabel: "Animierte Produktdemos",
    chooseDemo: "Produktdemo wählen",
    play: "Animation abspielen",
    pause: "Animation anhalten",
    demos: [
      {
        id: "match",
        tab: "Fähigkeiten abgleichen",
        label: "Fähigkeiten prüfen",
        title: "Mobile Engineer · KMP",
        context: "Projektbeschreibung aus assma importiert",
        question: "Auf welche Fähigkeit sollte ich mich konzentrieren?",
        answer:
          "Deine Android-Erfahrung deckt die mobile Arbeit ab. Bestätige Kamera-Sharing in KMP als Lernziel.",
        alt: "Eine importierte Projektbeschreibung wird mit vorhandener Android-Erfahrung abgeglichen. Kamera-Sharing in KMP wird als Lernziel bestätigt.",
      },
      {
        id: "plan",
        tab: "Woche planen",
        label: "Lernplan",
        title: "Ein Kamera-Feature in KMP",
        context: "Wöchentliche Lernzeit · 3 Stunden",
        question: "Passt das in meine Woche?",
        answer:
          "Drei Lerneinheiten führen dich von einer gemeinsamen Kamera-Schnittstelle zu einer Android-Demo, die du zeigen kannst.",
        alt: "Drei Lerneinheiten werden geplant: Kamera-Schnittstelle entwerfen, Android-Demo bauen und Nachweise sammeln.",
      },
      {
        id: "export",
        tab: "An ellma senden",
        label: "Kalenderexport",
        title: "Lerneinheiten für ellma",
        context: "Lernplan · ausgewählte Lerneinheiten",
        question: "Was wird an ellma gesendet?",
        answer:
          "Wähle die Lerneinheiten aus. ellma erhält ihre Ziele, Zeiten und Dauern für deinen Kalender.",
        alt: "Drei geplante Lerneinheiten werden ausgewählt und an den Kalender von ellma gesendet.",
      },
    ],
    footerTagline: "persönlicher Lernplaner",
    ellmaHint: "ellma, die persönliche Ziel-Assistentin (öffnet in einem neuen Tab)",
    assmaHint: "assma, die Assistentin für die Projektakquise (öffnet in einem neuen Tab)",
  },

  github: {
    label: "GitHub",
    name: "llmon auf GitHub",
    dialogTitle: "llmon auf GitHub",
    dialogBody: [
      "llmon ist als quelloffener Lernplaner auf Basis von Yappio geplant.",
      "Der Link zum Projekt-Repository erscheint hier, sobald es verfügbar ist.",
    ],
  },

  auth: {
    loginTitle: "Willkommen zurück",
    signupTitle: "Starte mit llmon",
    signupLead: "Erstelle dein Konto und plane, was du als Nächstes lernst.",
    username: "Dein Vorname",
    email: "E-Mail",
    password: "Passwort",
    passwordHint: "8–72 Zeichen, davon mindestens zwei Sonderzeichen wie ! oder #.",
    login: "Anmelden",
    signup: "Konto erstellen",
    toSignup: "Neu hier? Konto erstellen",
    toLogin: "Schon ein Konto? Anmelden",
    loginFailed: "E-Mail oder Passwort ist falsch.",
    signupFailed: "Das Konto konnte nicht erstellt werden.",
    emailTaken: "Mit dieser E-Mail existiert bereits ein Konto.",
    passwordLength: "Das Passwort muss 8–72 Zeichen haben.",
    passwordSpecial: "Das Passwort braucht mindestens zwei Sonderzeichen.",
    logout: "Abmelden",
    forgot: "Passwort vergessen?",
    backToLogin: "Zurück zur Anmeldung",
    codeTitle: "Noch ein Schritt",
    codeLead:
      "Gib den 6-stelligen Code aus deiner Authenticator-App ein. Handy nicht zur Hand? Nimm einen deiner Ersatzcodes.",
    code: "Code",
    codeFailed: "Dieser Code stimmt nicht. Warte auf den nächsten und versuch es noch einmal.",
    tooMany: "Zu viele Versuche. Bitte warte ein paar Minuten und versuch es dann noch einmal.",
    forgotTitle: "Passwort zurücksetzen",
    forgotLead:
      "Gib deine E-Mail ein. Wenn es dazu ein Konto gibt, schickt llmon dir einen Link, mit dem du ein neues Passwort wählst.",
    forgotSend: "Link senden",
    forgotSent:
      "Wenn es zu dieser Adresse ein Konto gibt, ist ein Link unterwegs. Er gilt einmal und 30 Minuten lang.",
    forgotUnavailable:
      "Zurücksetzen per E-Mail ist auf dieser Installation nicht verfügbar. Bitte wende dich an den Kontakt im Impressum, um dein Passwort zurückzusetzen.",
    resetTitle: "Neues Passwort wählen",
    resetLead:
      "Beim Speichern wirst du überall abgemeldet. Danach meldest du dich mit dem neuen Passwort an.",
    newPassword: "Neues Passwort",
    repeatPassword: "Neues Passwort wiederholen",
    passwordMismatch: "Die beiden Passwörter stimmen nicht überein.",
    resetSave: "Neues Passwort speichern",
    resetDone: "Dein Passwort ist geändert. Melde dich mit dem neuen an.",
    resetInvalid: "Dieser Link ist nicht mehr gültig. Fordere einen neuen an.",
  },

  nav: {
    label: "Arbeitsbereich",
    dashboard: "Übersicht",
    skills: "Fähigkeiten",
    education: "Lernplan",
    progress: "Fortschritt",
    account: "Konto",
    openMenu: "Navigation öffnen",
    closeMenu: "Navigation schließen",
    goalsTitle: "Deine Lernziele",
    addSkill: "Fähigkeit hinzufügen",
  },

  views: {
    dashboard: {
      title: "Übersicht",
      lead: "Deine nächste Lerneinheit und die Fähigkeiten dahinter.",
      emptyTitle: "Beginne mit einem Projekt oder deinem Profil",
      emptyText:
        "Füge eine Projektbeschreibung hinzu oder importiere dein Profil. llmon schlägt dann die Fähigkeiten vor, die du prüfen und planen kannst.",
      emptyAction: "Projektbeschreibung hinzufügen",
    },
    skills: {
      title: "Fähigkeiten",
      lead: "Deine Erfahrung, deine Lernziele und die Nachweise dazu.",
      emptyTitle: "Noch keine Fähigkeiten",
      emptyText:
        "Importiere dein Profil oder füge eine Projektbeschreibung hinzu. Vorgeschlagene Fähigkeiten erscheinen hier, damit du sie bestätigst, lernst oder überspringst.",
      emptyAction: "Fähigkeiten importieren",
    },
    education: {
      title: "Lernplan",
      lead: "Priorisierte Lerneinheiten, die in deine wöchentliche Lernzeit passen.",
      emptyTitle: "Noch kein Plan",
      emptyText:
        "Wähle auf der Seite Fähigkeiten ein Lernziel und lege deine Wochenzeit fest. Deine Lerneinheiten erscheinen dann hier.",
      emptyAction: "Zu den Fähigkeiten",
    },
    progress: {
      title: "Fortschritt",
      lead: "Abgeschlossene Lerneinheiten, Lernzeit je Fähigkeit und die Nachweise daraus.",
      emptyTitle: "Noch nichts erfasst",
      emptyText:
        "Wenn du eine Lerneinheit aus deinem Lernplan abschließt, werden ihre Zeit und ihre Nachweise hier festgehalten.",
      emptyAction: "Lernplan öffnen",
    },
    comingSoon:
      "Dieser Teil von llmon wird gerade gebaut. Er kommt in einer der nächsten Versionen.",
  },

  model: {
    checking: "Modell wird geprüft …",
    available: (model: string) => `Das automatische Lesen nutzt ${model}.`,
    unavailable:
      "Das automatische Lesen ist gerade nicht verfügbar. Du kannst trotzdem alles von Hand eingeben und bearbeiten.",
    notConfigured:
      "Für diese Installation ist kein Modell eingerichtet, daher ist das automatische Lesen aus. Du kannst alles von Hand eingeben.",
    queued: (position: number) =>
      position === 1
        ? "Wartet auf 1 Aufgabe vor deiner …"
        : `Wartet auf ${position} Aufgaben vor deiner …`,
    reading: "Wird gelesen …",
    readingPart: (part: number, parts: number) => `Teil ${part} von ${parts} wird gelesen …`,
    found: (count: number) =>
      count === 1 ? "Bisher 1 Eintrag gefunden" : `Bisher ${count} Einträge gefunden`,
    extracting: "Die Projektbeschreibung wird in Anforderungen zerlegt …",
    judging: "Die Anforderungen werden mit deiner Erfahrung verglichen …",
    planning: "Vorschläge für die Einheiten werden geschrieben …",
    cancel: "Abbrechen",
    errors: {
      model_unavailable:
        "Das Modell war nicht erreichbar. Versuche es später noch einmal oder mach von Hand weiter.",
      unreadable:
        "Die Antwort des Modells war nicht lesbar. Versuche es noch einmal oder mach von Hand weiter.",
      timeout:
        "Das Modell hat zu lange gebraucht. Versuche es später noch einmal oder mach von Hand weiter.",
      cancelled: "Abgebrochen.",
      too_many_attempts:
        "Du hast in der letzten Stunde viele Aufgaben gestartet. Versuche es später noch einmal.",
    },
    suggestionsNote: "Vorschläge können falsch sein. Gespeichert wird nur, was du bestätigst.",
  },

  skillProfile: {
    title: "Fähigkeiten",
    lead: "Prüfe deine Erfahrung und wähle, was du als Nächstes lernen willst.",
    importSkills: "Fähigkeiten importieren",
    addSkill: "Fähigkeit hinzufügen",
    addBrief: "Projektbeschreibung hinzufügen",
    filters: {
      all: "Alle Fähigkeiten",
      learning: "Im Lernen",
      needs_review: "Zu prüfen",
      established: "Gefestigt",
      deferred: "Zurückgestellt",
    },
    tableTitle: "Fähigkeitsprofil",
    count: (count: number) => (count === 1 ? "1 Fähigkeit" : `${count} Fähigkeiten`),
    columns: {
      skill: "Fähigkeit / Quelle",
      level: "Aktuelles Niveau",
      target: "Zielniveau",
      status: "Status",
      actions: "Aktionen",
    },
    goal: (target: string) => `Ziel: ${target}`,
    review: "Prüfen",
    edit: "Bearbeiten",
    selection: {
      selectAll: "Alle angezeigten Fähigkeiten auswählen",
      select: (name: string) => `${name} auswählen`,
      count: (count: number) =>
        count === 1 ? "1 Fähigkeit ausgewählt" : `${count} Fähigkeiten ausgewählt`,
      status: "Lernstatus",
      statusPlaceholder: "Lernstatus setzen …",
      apply: "Anwenden",
      remove: "Entfernen",
      clear: "Auswahl aufheben",
      removeConfirm: (count: number) =>
        `${count === 1 ? "1 Fähigkeit" : `${count} Fähigkeiten`} aus deinem Profil entfernen? Ihre Lerneinheiten und Ressourcen werden ebenfalls entfernt; deine Erfahrungseinträge bleiben.`,
      removed: (count: number) =>
        count === 1 ? "1 Fähigkeit entfernt." : `${count} Fähigkeiten entfernt.`,
      updated: (count: number, status: string) =>
        count === 1
          ? `1 Fähigkeit auf „${status}“ gesetzt.`
          : `${count} Fähigkeiten auf „${status}“ gesetzt.`,
    },
    filterEmpty: "Unter diesem Filter gibt es keine Fähigkeiten.",
    reviewLine: (count: number) =>
      count === 1
        ? "1 Fähigkeit wartet auf deine Prüfung"
        : `${count} Fähigkeiten warten auf deine Prüfung`,
    reviewLineText:
      "Vergleiche die Projektanforderung mit deiner Erfahrung, bevor du Lernzeit einplanst.",
    reviewAction: "Nachweise prüfen",
    levels: {
      unassessed: "Nicht eingeschätzt",
      new: "Neu",
      exploring: "Erkundend",
      practising: "Übend",
      independent: "Selbstständig",
      advanced: "Fortgeschritten",
    },
    statuses: {
      needs_review: "Zu prüfen",
      learning: "Im Lernen",
      established: "Gefestigt",
      deferred: "Zurückgestellt",
    },
    sources: {
      cv: "Lebenslauf",
      manual: "Von Hand",
      brief: (title: string) => `Projekt · ${title}`,
      briefRemoved: "Projekt (gelöscht)",
    },
    dialog: {
      addTitle: "Fähigkeit hinzufügen",
      editTitle: "Fähigkeit bearbeiten",
      reviewTitle: "Nachweise prüfen",
      reviewNotice:
        "Dein Lebenslauf oder ein Projekt nennt diese Fähigkeit. Bestätige dein Niveau und entscheide, ob du sie lernen, deine Erfahrung festhalten oder sie zurückstellen willst.",
      name: "Fähigkeit",
      namePlaceholder: "z. B. Kotlin Multiplatform",
      aliases: "Andere Namen",
      aliasesHint: "Durch Kommas getrennt, zum Beispiel KMP",
      level: "Aktuelles Niveau",
      target: "Zielniveau",
      status: "Lernstatus",
      outcome: "Ziel oder Ergebnis",
      outcomePlaceholder: "Was möchtest du zeigen können?",
      evidence: "Nachweise",
      evidenceNote: "Notiz zum Nachweis",
      evidencePlaceholder: "Projektanforderung, Erfahrung oder Arbeitsprobe",
      experience: "Erfahrungseinträge",
      noExperience: "Noch keine Erfahrungseinträge.",
      save: "Fähigkeit speichern",
      saved: "Fähigkeit gespeichert.",
      remove: "Fähigkeit entfernen",
      removeConfirm: (name: string) =>
        `„${name}“ aus deinem Profil entfernen? Deine Erfahrungseinträge bleiben erhalten.`,
      removed: "Fähigkeit entfernt.",
      duplicate: (name: string) => `„${name}“ ist schon in deinem Profil.`,
      openExisting: "Vorhandene Fähigkeit öffnen",
      strategy: "Strategisches Ziel",
      strategyHint:
        "Optional. Worauf die Wochenpläne dieses Ziels hinarbeiten; jeder Plan leitet das Wochenziel daraus ab.",
      strategyKind: "Art",
      strategyNone: "Kein strategisches Ziel",
      certification: "Zertifizierung",
      certificationPlaceholder: "z. B. AWS Certified Developer – Associate",
      certificationHint: "Leer lassen, dann schlägt der nächste Plan eine vor.",
      strategyDescription: "Was du erreichen willst",
      strategyDescriptionPlaceholder: "z. B. eine Portfolio-App mit gemeinsamem Kameramodul",
      targetDate: "Zieldatum",
    },
    strategyKinds: {
      certification: "Zertifizierung",
      project: "Projekt oder Portfolio-Stück",
      requirement: "Anforderung aus Job oder Projekt",
      level: "Zielniveau erreichen",
    },
    strategyTag: (kind: string, date: string) => (date ? `${kind} · bis ${date}` : kind),
  },

  experience: {
    title: "Erfahrung",
    lead: "Stationen und Projekte, die llmon als Nachweis nennt.",
    add: "Erfahrung hinzufügen",
    empty:
      "Noch keine Erfahrungseinträge. Importiere deinen Lebenslauf oder füge einen von Hand hinzu.",
    count: (count: number) => (count === 1 ? "1 Eintrag" : `${count} Einträge`),
    organization: "Organisation",
    role: "Rolle",
    start: "Von",
    end: "Bis",
    ongoing: "Laufend",
    present: "heute",
    description: "Was du gemacht hast",
    skills: "Genutzte Fähigkeiten",
    skillsHint: "Durch Kommas getrennt",
    addTitle: "Erfahrung hinzufügen",
    editTitle: "Erfahrung bearbeiten",
    save: "Eintrag speichern",
    saved: "Erfahrung gespeichert.",
    removeConfirm:
      "Diesen Eintrag löschen? Fähigkeiten, die ihn nennen, behalten ihr Niveau und ihren Status.",
    removed: "Erfahrung gelöscht.",
    needsName: "Gib eine Organisation oder eine Rolle an.",
    endBeforeStart: "Das Ende liegt vor dem Beginn.",
    limit: "Du hast die Höchstzahl an Erfahrungseinträgen erreicht.",
    source: { cv: "Aus deinem Lebenslauf", manual: "Von Hand hinzugefügt" },
  },

  cvImport: {
    title: "Fähigkeiten importieren",
    lead: "Füge deinen Lebenslauf ein oder wähle eine PDF- oder Word-Datei. Die Datei wird in deinem Browser gelesen; nur ihr Text geht an llmon.",
    paste: "Text einfügen",
    file: "Datei wählen",
    fileHint: "PDF oder Word (.docx), bis 10 MB",
    textLabel: "Text des Lebenslaufs",
    textPlaceholder: "Füge hier den Text deines Lebenslaufs ein",
    characters: (count: number) => `${count.toLocaleString("de")} Zeichen`,
    readingFile: "Die Datei wird gelesen …",
    start: "Lebenslauf lesen",
    noText:
      "In dieser Datei wurde kein Text gefunden. Vielleicht ist sie eingescannt; füge den Text stattdessen ein.",
    fileTooLarge: "Die Datei ist größer als 10 MB.",
    fileType: "Wähle eine PDF- oder Word-Datei (.docx).",
    fileFailed: "Die Datei konnte nicht gelesen werden. Füge den Text stattdessen ein.",
    tooShort: "Der Text ist für einen Lebenslauf zu kurz.",
    tooLong: "Der Text ist zu lang. Kürze ihn auf 100.000 Zeichen.",
    manualInstead: "Erfahrung von Hand hinzufügen",
    reviewTitle: "Vorschläge prüfen",
    reviewLead:
      "Wähle, was du behalten willst. Importierte Fähigkeiten starten als „Zu prüfen“, damit du dein Niveau bestätigst.",
    experienceHeading: "Erfahrung",
    skillsHeading: "Fähigkeiten",
    nothingFound: "In diesem Text wurden keine Erfahrungen oder Fähigkeiten gefunden.",
    alreadyPresent: "Schon in deinem Profil",
    knownEntry: "Wahrscheinlich schon gespeichert",
    fromCv: "Aus deinem Lebenslauf",
    save: "Auswahl speichern",
    saved: (entries: number, skills: number) =>
      `${entries === 1 ? "1 Eintrag" : `${entries} Einträge`} und ${skills === 1 ? "1 Fähigkeit" : `${skills} Fähigkeiten`} gespeichert.`,
    selected: (count: number) => `${count} ausgewählt`,
  },

  briefs: {
    add: "Projektbeschreibung hinzufügen",
    addTitle: "Projektbeschreibung hinzufügen",
    editTitle: "Projektbeschreibung bearbeiten",
    addLead:
      "Füge die Projektbeschreibung ein. llmon zerlegt sie in Anforderungen und vergleicht sie mit deiner Erfahrung.",
    title: "Titel",
    titlePlaceholder: "z. B. Mobile Camera Engineer",
    url: "Link (optional)",
    urlHint: "Wird nur als Verweis gespeichert. llmon öffnet ihn nicht.",
    description: "Beschreibung",
    descriptionPlaceholder: "Füge die Anforderungen und die Projektbeschreibung ein",
    save: "Projekt hinzufügen",
    saveChanges: "Projekt speichern",
    saved: "Projektbeschreibung gespeichert.",
    removeConfirm: (title: string) =>
      `Die Projektbeschreibung „${title}“ löschen? Deine Fähigkeiten und ihre Quellen bleiben erhalten.`,
    removed: "Projektbeschreibung gelöscht.",
    listTitle: "Projektbeschreibungen",
    empty: "Noch keine Projektbeschreibungen.",
    progress: (decided: number, total: number) => `${decided} von ${total} geprüft`,
    noRequirements: "Noch keine Anforderungen",
    open: "Prüfung öffnen",
    tooShort: "Füge eine längere Beschreibung hinzu.",
    invalidUrl: "Gib eine Webadresse an, die mit http oder https beginnt.",
    limit: "Du hast die Höchstzahl an Projektbeschreibungen erreicht.",
  },

  review: {
    back: "Zurück zu den Fähigkeiten",
    briefHeading: "Projektbeschreibung",
    openLink: "Projektlink öffnen",
    editBrief: "Bearbeiten",
    deleteBrief: "Löschen",
    requirementsHeading: "Anforderungen",
    progress: (decided: number, total: number) => `${decided} von ${total} geprüft`,
    analyse: "Projekt analysieren",
    reassess: "Neu vergleichen",
    outdated:
      "Dein Profil oder die Anforderungen haben sich nach diesem Vergleich geändert. Die Ergebnisse sind daher vielleicht veraltet.",
    notMatched: "Diese Anforderungen wurden noch nicht mit deiner Erfahrung verglichen.",
    manualMode:
      "Das automatische Lesen ist nicht verfügbar. Füge die Anforderungen von Hand hinzu und entscheide für jede.",
    noRequirements:
      "Noch keine Anforderungen. Analysiere die Projektbeschreibung oder füge sie von Hand hinzu.",
    mandatory: "Erforderlich",
    optional: "Wünschenswert",
    categories: {
      technical: "Technische Fähigkeit",
      methodology: "Methode",
      domain: "Fachgebiet",
      language: "Sprache",
      certification: "Zertifikat",
      other: "Sonstiges",
    },
    states: {
      direct: "Direkte Erfahrung",
      transferable: "Übertragbar",
      partial: "Teilweise abgedeckt",
      gap: "Reicht nicht aus",
      unknown: "Nicht dokumentiert",
    },
    rules: {
      model: "",
      exact: "Entspricht einer Fähigkeit, die du bestätigt hast.",
      uncited:
        "Es wurde kein passender Eintrag gefunden, daher behauptet llmon keine Übereinstimmung.",
      undocumented: "Dein Profil erwähnt das nicht. Hast du diese Erfahrung?",
      unanswered: "Noch nicht verglichen. Hast du diese Erfahrung?",
    },
    evidenceHeading: "Deine Nachweise",
    noEvidence: "Keine Nachweise genannt.",
    citedSkill: (name: string) => `Fähigkeit: ${name}`,
    missingEntry: "Ein Eintrag, den es nicht mehr gibt",
    decision: {
      confirm: "Habe ich schon",
      learn: "Lernen",
      skip: "Überspringen",
      change: "Entscheidung ändern",
      confirmTitle: "Vorhandene Erfahrung bestätigen",
      learnTitle: "Lernziel festlegen",
      level: "Dein aktuelles Niveau",
      target: "Zielniveau",
      outcome: "Angestrebtes Ergebnis",
      outcomePlaceholder: "z. B. Eine Kamera-Demo mit gemeinsamem Kotlin-Vertrag bauen",
      evidence: "Belegende Erfahrung",
      evidenceNote: "Notiz zum Nachweis",
      save: "Entscheidung speichern",
      decided: {
        confirm: (level: string) => `Bestätigt · ${level}`,
        learn: (target: string) => `Lernziel · ${target}`,
        skip: "Übersprungen",
      },
      saved: "Entscheidung gespeichert.",
    },
    editRequirements: "Anforderungen bearbeiten",
    addRequirement: "Anforderung hinzufügen",
    requirementText: "Anforderung",
    requirementSkill: "Fähigkeit",
    requirementMandatory: "Erforderlich",
    requirementCategory: "Kategorie",
    removeRequirement: "Anforderung entfernen",
    saveRequirements: "Anforderungen speichern",
    requirementsSaved: "Anforderungen gespeichert.",
    notFound: "Diese Projektbeschreibung gibt es nicht oder sie wurde gelöscht.",
  },

  dashboardCards: {
    skillsToReview: "Zu prüfende Fähigkeiten",
    learning: "Lernziele",
    established: "Gefestigte Fähigkeiten",
    nextReview: "Nächster Vorschlag",
    reviewAction: "Prüfen",
    noReview: "Nichts wartet auf deine Prüfung.",
    briefsTitle: "Projektbeschreibungen",
    allSkills: "Alle Fähigkeiten",
    plannedThisWeek: "Diese Woche geplant",
    upNext: "Als Nächstes",
    educationPlan: "Lernplan",
    nextBlock: "Deine nächste geplante Einheit",
    openSession: "Öffnen",
    weekLearning: "Lernen in dieser Woche",
    fullPlan: "Ganzer Plan",
    nothingPlanned: "Für den Rest der Woche ist keine offene Einheit geplant.",
    planAction: "Plan erstellen",
  },

  plan: {
    build: "Plan erstellen",
    addSession: "Einheit hinzufügen",
    tabs: { week: "Woche", priorities: "Prioritäten", resources: "Ressourcen" },
    tabsLabel: "Ansichten des Plans",
    scheduled: (duration: string) => `${duration} eingeplant`,
    remaining: (count: number) => `${count} offen`,
    weekLabel: "Lerneinheiten dieser Woche",
    sessionsTitle: "Lerneinheiten",
    prioritiesTitle: "Lernprioritäten",
    prioritiesNote: "Priorität, dann Uhrzeit",
    noOpen: "Keine offenen Einheiten in dieser Woche.",
    resourcesTitle: "Lernressourcen",
    certificatesTitle: "Berufliche Zertifizierung",
    noResources: "Ressourcen, die du aus einem Plan behältst, erscheinen hier.",
    openLink: "Link öffnen",
    removeResource: "Entfernen",
    removeResourceConfirm: (title: string) => `„${title}“ aus deinen Ressourcen entfernen?`,
    resourceRemoved: "Ressource entfernt.",
    noGoalsTitle: "Noch keine Lernziele",
    noGoalsText:
      "Setze eine Fähigkeit auf der Seite Fähigkeiten auf „Lernen“ oder wähle „Lernen“ in der Prüfung einer Projektbeschreibung. Dann erstellst du hier einen Plan dafür.",
    noGoalsAction: "Zu den Fähigkeiten",
    noSessionsTitle: "Keine Einheiten in dieser Woche",
    noSessionsText:
      "Erstelle einen Plan für eines deiner Lernziele. llmon legt die Einheiten in freie Zeit dieser Woche.",
    done: "Erledigt",
    view: "Ansehen",
    priorities: { high: "Hoch", normal: "Normal", low: "Niedrig" },
    priorityTag: (priority: string) => `Priorität ${priority.toLowerCase()}`,
    states: { complete: "Erledigt", today: "Heute", scheduled: "Geplant", past: "Nicht erledigt" },
    minutes: (minutes: number) => `${minutes} Min.`,
    hours: (hours: number, minutes: number) =>
      minutes ? `${hours} Std. ${minutes} Min.` : `${hours} Std.`,
    builder: {
      title: "Lernplan erstellen",
      goal: "Lernziel",
      goalOption: (name: string, target: string) => `${name} · ${target}`,
      minutes: "Zeit in dieser Woche in Minuten",
      minutesHint:
        "Zwischen 30 und 600 Minuten in 15er-Schritten. llmon teilt sie in Einheiten von höchstens 90 Minuten und legt sie in freie Zeit dieser Woche.",
      preview: "Plan ansehen",
      modelNote:
        "Das Modell schlägt Titel und Ressourcen vor. Dauer und Uhrzeiten folgen den Regeln von llmon.",
      noModelNote: "Kein Modell verfügbar, daher erstellt llmon einen Vorlagenplan.",
      working: "Vorschläge für die Einheiten werden geschrieben …",
      improving: "Der Plan wird verbessert …",
      aim: "Bis Ende dieser Woche will ich …",
      aimPlaceholder: "z. B. eine Kameravorschau auf Android laufen haben",
      style: "Wie lernst du am liebsten?",
      styles: { mixed: "Gemischt", hands_on: "Praktisch", reading: "Lesen", video: "Video" },
      setup: "Deine Ausstattung",
      setupPlaceholder: "z. B. Windows-Laptop, Android-Handy, kein Mac",
      answersNote:
        "Optional. Wird nur mit diesem Plan an das Modell geschickt; llmon speichert es nicht. Lernweise und Ausstattung merkt sich dieser Browser.",
      useTemplate: "Vorlagenplan verwenden",
      reviewTitle: "Lernplan prüfen",
      levels: (level: string, target: string) => `${level} → ${target}`,
      addToWeek: "Zur Woche hinzufügen",
      adjust: "Plan anpassen",
      fullTitle: "Die Woche ist voll",
      fullText:
        "Zwischen jetzt und Sonntag (09:00–21:00) ist nicht genug freie Zeit für diese Einheiten. Versuche es mit weniger Zeit.",
      reasons: {
        unavailable: "Kein Modell verfügbar, daher sind das Vorlagen-Einheiten.",
        unusable:
          "Die Antwort des Modells war nicht verwendbar, daher sind das Vorlagen-Einheiten.",
        chosen: "Das sind Vorlagen-Einheiten; kein Modell hat sie vorgeschlagen.",
      },
      suggestionsTitle: "Vorgeschlagene Ressourcen",
      unverified: "Ungeprüft",
      unverifiedNote:
        "llmon hat diese Links nicht geprüft. Öffne einen, um ihn zu beurteilen, und behalte oder verwirf ihn. Nur behaltene werden gespeichert.",
      keep: "Behalten",
      kept: "Behalten",
      dismiss: "Verwerfen",
      dismissed: "Verworfen",
      kinds: { resource: "Ressource", certificate: "Zertifikat" },
      added: (count: number) =>
        count === 1
          ? "1 Einheit zu deiner Woche hinzugefügt."
          : `${count} Einheiten zu deiner Woche hinzugefügt.`,
      strategy: "Strategisches Ziel",
      strategyNone:
        "Noch kein strategisches Ziel. Leg eins in der Fähigkeit fest, um auf eine Zertifizierung, ein Projekt oder ein Datum hinzuplanen.",
      weeksLeft: (weeks: number) =>
        weeks === 0 ? "Zieldatum erreicht" : weeks === 1 ? "noch 1 Woche" : `noch ${weeks} Wochen`,
      weekGoal: "Ziel dieser Woche",
      suggestedCertification: "Vorgeschlagene Zertifizierung",
      useCertification: "Als Ziel übernehmen",
      certificationAdopted: (name: string) =>
        `„${name}“ ist jetzt die Zertifizierung dieses Ziels.`,
      revise: "Plan ändern",
      revisePlaceholder: "z. B. weniger Lesen, ich will etwas bauen",
      reviseAction: "Plan überarbeiten",
      revising: "Plan wird überarbeitet…",
      revisionUnavailable: "Kein Modell verfügbar, daher kann der Plan nicht überarbeitet werden.",
    },
    session: {
      title: "Lerneinheit",
      addTitle: "Lerneinheit hinzufügen",
      goal: "Lernziel",
      name: "Einheit",
      outcome: "Was du danach zeigen kannst",
      day: "Tag",
      start: "Beginn",
      minutes: "Dauer in Minuten",
      priority: "Lernpriorität",
      complete: "Einheit erledigt",
      steps: "Schritte",
      deliverable: "Ergebnis",
      doneWhen: "Fertig, wenn",
      resources: "Ressourcen für diese Einheit",
      stepCount: (count: number) => (count === 1 ? "1 Schritt" : `${count} Schritte`),
      save: "Einheit speichern",
      delete: "Löschen",
      deleteConfirm: (title: string) => `Die Einheit „${title}“ löschen?`,
      saved: "Einheit gespeichert.",
      created: "Einheit hinzugefügt.",
      deleted: "Einheit gelöscht.",
    },
    errors: {
      session_overlap: (title: string) =>
        `Diese Zeit überschneidet sich mit „${title}“. Wähle einen anderen Tag oder eine andere Uhrzeit.`,
      week_full: "Diese Woche enthält so viele Einheiten, wie llmon erlaubt. Lösche zuerst eine.",
      not_a_goal: "Diese Fähigkeit ist kein Lernziel mehr. Wähle ein anderes Lernziel.",
      outside_week: "Wähle einen Tag der aktuellen Woche.",
      session_limit: "Du hast die Zahl an Einheiten erreicht, die llmon für dich speichern kann.",
      resource_limit: "Du hast die Zahl an Ressourcen erreicht, die llmon für dich speichern kann.",
      past_midnight: "Eine Einheit muss bis Mitternacht enden.",
    },
    template: {
      titles: [
        (skill: string) => `Ein Beispiel zu ${skill} durcharbeiten`,
        (skill: string) => `${skill} an einer kleinen Aufgabe üben`,
        (skill: string) => `${skill} auf ein eigenes Problem anwenden`,
        (skill: string) => `Zusammenfassen, was du über ${skill} gelernt hast`,
      ],
      outcomes: [
        (skill: string) =>
          `Du kannst ein funktionierendes Beispiel zu ${skill} Schritt für Schritt erklären.`,
        (skill: string) => `Du löst eine kleine Aufgabe mit ${skill} ohne Anleitung.`,
        (skill: string) => `Du setzt ${skill} bei einem selbst gewählten Problem ein.`,
        (skill: string) =>
          `Du kannst benennen, was du mit ${skill} schon kannst und was als Nächstes kommt.`,
      ],
      finalTitle: (skill: string) => `Eine kleine Demo mit ${skill} bauen`,
      finalOutcome: (skill: string) => `Du kannst ein kleines Ergebnis zeigen, das ${skill} nutzt.`,
      steps: {
        review: "Sieh dir dein letztes Ergebnis an und wähle eine Sache zum Verbessern",
        core: (title: string) => `Hauptaufgabe: ${title}`,
        notes: "Schreib auf, was geklappt hat, was nicht und eine offene Frage",
        check: "Prüf das Ergebnis gegen das Fertig-Kriterium",
      },
      deliverable: (skill: string) =>
        `Ein funktionierendes Beispiel zu ${skill} mit kurzen Notizen`,
      finalDeliverable: (skill: string) => `Eine kleine Demo, die ${skill} nutzt`,
      doneWhen: (_skill: string) =>
        "Du kannst das Ergebnis zeigen und jeden Schritt ohne Notizen erklären",
      weekGoal: (skill: string, outcome: string) =>
        outcome ? `Näher heran an: ${outcome}` : `${skill} praktisch üben und ein Ergebnis zeigen`,
    },
  },

  common: {
    save: "Speichern",
    cancel: "Abbrechen",
    delete: "Löschen",
    edit: "Bearbeiten",
    close: "Schließen",
    loading: "Lädt…",
    working: "Einen Moment…",
    retry: "Erneut versuchen",
    error: "Etwas ist schiefgelaufen. Bitte versuch es noch einmal.",
    tooLarge: "Die Anfrage ist zu groß. Kürze den Text und versuche es erneut.",
    offline: "Der Server ist nicht erreichbar.",
    sessionExpired: "Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.",
    theme: "Darstellung",
    themeToLight: "Zum hellen Design wechseln",
    themeToDark: "Zum dunklen Design wechseln",
    language: "Sprache",
    shortcuts: "Tastenkürzel",
    skipToContent: "Zum Inhalt springen",
  },

  account: {
    title: "Dein Konto",
    lead: "Halte deine Anmeldung sicher. Dein Lernplan hängt daran.",
    profileTitle: "Profil",
    name: "Name",
    role: "Rolle",
    roles: { user: "Nutzer", admin: "Admin", root: "Root" },
    passwordTitle: "Passwort",
    passwordLead: "Eine Änderung meldet dich auf deinen anderen Geräten ab.",
    currentPassword: "Aktuelles Passwort",
    changePassword: "Passwort ändern",
    passwordChanged: "Passwort geändert. Andere Geräte sind abgemeldet.",
    wrongPassword: "Das aktuelle Passwort stimmt nicht.",
    twoFactorTitle: "Zwei-Faktor-Anmeldung",
    twoFactorLead:
      "Ein zweiter Schritt bei der Anmeldung: ein Code aus einer Authenticator-App auf deinem Handy. Selbst mit deinem Passwort kommt sonst niemand hinein.",
    statusOn: "An",
    statusOff: "Aus",
    enable: "Zwei-Faktor-Anmeldung einrichten",
    confirmPassword: "Bestätige zuerst mit deinem Passwort",
    next: "Weiter",
    scanTitle: "Diesen Code scannen",
    scanLead:
      "Öffne eine Authenticator-App (zum Beispiel Aegis, Google Authenticator oder 1Password) und scanne den QR-Code. Keine Kamera? Gib den Schlüssel von Hand ein.",
    qrLabel: "QR-Code für deine Authenticator-App",
    manualKey: "Schlüssel",
    enterCode: "Gib dann den 6-stelligen Code aus der App ein",
    activate: "Einschalten",
    enabled: "Die Zwei-Faktor-Anmeldung ist an.",
    backupTitle: "Ersatzcodes sichern",
    backupLead:
      "Jeder Code funktioniert einmal, wenn du deinen Authenticator nicht erreichst. Sie werden nur jetzt angezeigt, also bewahre sie sicher auf.",
    backupCopy: "Codes kopieren",
    backupCopied: "Kopiert.",
    backupDone: "Ich habe sie gesichert",
    backupLeft: (count: number) =>
      count === 1 ? "Noch 1 Ersatzcode" : `Noch ${count} Ersatzcodes`,
    disable: "Ausschalten",
    disableLead:
      "Gib dein Passwort und einen aktuellen Code ein, um die Zwei-Faktor-Anmeldung auszuschalten.",
    disabled: "Die Zwei-Faktor-Anmeldung ist aus.",
    deleteTitle: "Konto löschen",
    deleteLead:
      "Damit werden dein Konto und alles darin gelöscht: Fähigkeiten, Pläne, Lerneinheiten und Nachweise. Das lässt sich nicht rückgängig machen.",
    deleteConfirm: "Mit deinem Passwort bestätigen",
    deleteAction: "Mein Konto löschen",
    deleted: "Dein Konto wurde gelöscht.",
  },

  mail: {
    recovery: {
      subject: "Dein llmon-Passwort zurücksetzen",
      body: (name: string, link: string, minutes: number) => [
        `Hallo ${name},`,
        "du hast darum gebeten, dein llmon-Passwort zurückzusetzen. Öffne diesen Link, um ein neues zu wählen:",
        link,
        `Der Link funktioniert einmal und ${minutes} Minuten lang. Wenn du die Zwei-Faktor-Anmeldung nutzt, bleibt sie an.`,
        "Wenn du das nicht warst, ignoriere diese E-Mail. Dein Passwort bleibt, wie es ist.",
      ],
    },
  },

  admin: {
    title: "llmon Admin",
    subtitle: "Verwaltung",
    loginTitle: "Admin-Anmeldung",
    noPermission: "Dieses Konto hat keine Admin-Rechte.",
    refresh: "Aktualisieren",
    tabs: { overview: "Überblick", users: "Konten" },
    privacyNote:
      "Hier stehen nur Konten und Summen. Fähigkeiten, Pläne, Lerneinheiten und Nachweise bleiben privat.",
    overview: {
      users: "Konten",
      admins: "Admins",
      twoFactorUsers: "Mit Zwei-Faktor-Anmeldung",
      newUsersThisWeek: "Neu diese Woche",
      activeUsersThisWeek: "Aktiv diese Woche",
      peopleTitle: "Menschen",
    },
    system: {
      title: "System",
      version: "Version",
      mail: "E-Mail",
      mailOn: "eingerichtet",
      mailOff: "nicht eingerichtet, daher ist Zurücksetzen per E-Mail aus",
      model: "Sprachmodell",
      modelOn: "erreichbar",
      modelOff: "nicht erreichbar, daher ist das automatische Lesen aus",
      modelMissing: "nicht eingerichtet (LLM_* oder OLLAMA_MODEL in .env)",
    },
    users: {
      search: "Name oder E-Mail suchen",
      count: (shown: number, total: number) => {
        const accounts = total === 1 ? "1 Konto" : `${total} Konten`;
        return shown === total ? accounts : `${shown} von ${accounts}`;
      },
      empty: "Keine passenden Konten.",
      name: "Name",
      email: "E-Mail",
      role: "Rolle",
      twoFactor: "2FA",
      joined: "Seit",
      lastActive: "Zuletzt aktiv",
      never: "nie",
      you: "du",
      actions: "Aktionen",
      makeAdmin: "Zum Admin machen",
      makeUser: "Admin-Rechte entziehen",
      resetTwoFactor: "Zwei-Faktor-Anmeldung zurücksetzen",
      sendRecovery: "E-Mail zum Zurücksetzen senden",
      delete: "Konto löschen",
      confirmMakeAdmin: (name: string) =>
        `${name} Admin-Rechte geben? Admins können jedes Konto verwalten.`,
      confirmMakeUser: (name: string) => `${name} die Admin-Rechte entziehen?`,
      confirmResetTwoFactor: (name: string) =>
        `Zwei-Faktor-Anmeldung für ${name} ausschalten? Tu das nur, wenn du sicher weißt, wer fragt.`,
      confirmSendRecovery: (email: string) => `Einen Link zum Zurücksetzen an ${email} senden?`,
      deleteTitle: "Konto löschen",
      deleteLead:
        "Damit wird das Konto mit allen Fähigkeiten, Plänen, Lerneinheiten und Nachweisen gelöscht. Das lässt sich nicht rückgängig machen.",
      deleteConfirm: (email: string) => `Gib ${email} zur Bestätigung ein`,
      roleChanged: "Rolle geändert. Das Konto muss sich neu anmelden.",
      twoFactorReset: "Die Zwei-Faktor-Anmeldung ist für dieses Konto ausgeschaltet.",
      recoverySent: "E-Mail zum Zurücksetzen gesendet.",
      deleted: "Konto gelöscht.",
      mailUnavailable: "E-Mail ist nicht eingerichtet, oder das Konto hat keine E-Mail-Adresse.",
      mailFailed: "Der Mailserver hat die Nachricht nicht angenommen.",
      notAllowed: "Du darfst dieses Konto nicht ändern.",
    },
  },

  legal: {
    footer: {
      label: "Rechtliches",
      privacy: "Datenschutz",
      terms: "Nutzungsbedingungen",
      cookies: "Cookie-Einstellungen",
      imprint: "Impressum",
      poweredBy: "Betrieben mit",
    },
    back: "Zurück zu llmon",
    updated: "Stand: 28. November 2026",
    imprint: {
      title: "Impressum",
      lead: "Wer llmon betreibt und wie du uns erreichst.",
      operator: "Betreiber",
      representative: "Vertreten durch",
      contact: "Kontakt",
      email: "E-Mail",
      phone: "Telefon",
      register: "Registereintrag",
      vat: "USt-IdNr.",
      missing:
        "Die Angaben zum Betreiber dieser Installation fehlen. llmon befindet sich in einem geschlossenen Test und wird nicht öffentlich angeboten.",
      aboutTitle: "Über diesen Dienst",
      about:
        "llmon ist ein quelloffener, persönlicher Lernplaner von yappai auf Basis von Yappio. Er ist in einem frühen Test: kostenlos und ohne zugesicherte Verfügbarkeit.",
    },
    privacy: {
      title: "Datenschutz",
      lead: "Hier steht klar, was llmon speichert, wo und warum.",
      sections: [
        {
          title: "Wer verantwortlich ist",
          body: [
            "Verantwortlich für die Verarbeitung deiner Daten ist der im Impressum genannte Betreiber. Nutze die Kontaktdaten dort für jede Frage oder Anfrage zum Datenschutz.",
          ],
        },
        {
          title: "Was llmon speichert",
          body: [
            "Dein Konto: Vorname, E-Mail-Adresse und ein gehashtes Passwort.",
            "Wenn du die Zwei-Faktor-Anmeldung einschaltest: den Schlüssel deiner Authenticator-App verschlüsselt und deine Ersatzcodes nur als Fingerabdrücke. Wenn du ein Zurücksetzen anforderst: einen Fingerabdruck des Links, bis er benutzt wird oder nach 30 Minuten abläuft.",
            "Deine Lerninhalte: die Erfahrungseinträge (Organisation, Rolle, Zeitraum, Beschreibung, Fähigkeiten), die du hinzufügst oder aus einem Lebenslauf-Import behältst, deine Fähigkeiten mit Niveau, Zielen, strategischen Zielen (Art, Zertifizierung, Beschreibung, Zieldatum), Nachweisnotizen und Quellen, die Projektbeschreibungen, die du hinzufügst, mit ihren Anforderungen, Vergleichsergebnissen und deinen Entscheidungen, die Lerneinheiten in deinem Lernplan (Titel, was sie zeigen, Tag, Uhrzeit, Dauer, Priorität und ob sie erledigt sind) sowie die Lernressourcen und Zertifikate, die du aus den Vorschlägen eines Plans behältst (Titel, Anbieter, Link und Begründung).",
            "Eine Lebenslauf-Datei, die du wählst, wird in deinem Browser gelesen und nie hochgeladen; nur ihr Text geht zum Lesen an llmon. llmon behält diesen Text nicht: Gespeichert werden nur die Einträge und Fähigkeiten, die du behalten willst. Links in einer Projektbeschreibung und in vorgeschlagenen Ressourcen werden als Text gespeichert und von llmon nie geöffnet oder geprüft.",
            "Wir nutzen diese Daten nur, um dir llmon bereitzustellen (Art. 6 Abs. 1 lit. b DSGVO). Es gibt keine Werbung, keine Analyse und kein Profiling.",
          ],
        },
        {
          title: "Wo die Daten liegen",
          body: [
            "Alles wird auf dem eigenen Server von yappai gespeichert. Anfragen erreichen ihn über Cloudflare, das die verschlüsselte Verbindung transportiert und dabei technische Verbindungsdaten wie deine IP-Adresse in unserem Auftrag verarbeitet.",
            "Serverprotokolle mit technischen Verbindungsdaten werden kurz aufbewahrt, um den Dienst sicher und funktionsfähig zu halten (Art. 6 Abs. 1 lit. f DSGVO).",
          ],
        },
        {
          title: "Cookies und Speicher im Browser",
          body: [
            "llmon setzt keine Cookies und nutzt kein Tracking. Es nutzt den lokalen Speicher deines Browsers für deine Anmeldung, Sprache und Darstellung, die für die App notwendig sind, dafür, ob der Assistent Antworten vorliest, und für deine Lernweise und Ausstattung aus dem Planer, damit sie beim nächsten Mal vorausgefüllt sind. Dein Gespräch mit dem Assistenten bleibt nur in diesem Browser-Tab (Sitzungsspeicher) und ist weg, wenn du ihn schließt.",
          ],
        },
        {
          title: "Wie lange Daten bleiben",
          body: [
            "Deine Daten bleiben, solange dein Konto besteht. Du kannst dein Konto mit allen Daten selbst unter „Konto“ löschen.",
            "llmon ist in einem frühen Test. Daten können verloren gehen oder zurückgesetzt werden, wenn sich das Datenmodell ändert. Bewahre hier bitte nicht die einzige Kopie von etwas Wichtigem auf.",
          ],
        },
        {
          title: "Lesen durch ein Sprachmodell",
          body: [
            "Wenn du einen Lebenslauf importierst oder eine Projektbeschreibung analysierst, schickt llmon diesen Text an das Sprachmodell, das der Betreiber eingerichtet hat. Es schlägt Erfahrungseinträge, Fähigkeiten, Anforderungen und deren Bezug zu deiner Erfahrung vor. llmons eigene Regeln prüfen jeden Vorschlag, und nichts wird gespeichert, bevor du es annimmst.",
            "Wenn du einen Lernplan erstellst, schickt llmon an das Modell: das Lernziel (Name der Fähigkeit, aktuelles und Zielniveau, angestrebtes Ergebnis sowie sein strategisches Ziel mit den Wochen bis zum Zieldatum), die Anforderungen und Titel der Projektbeschreibungen dahinter mit Vergleichsergebnis und Notiz, deine zum Ziel passenden Erfahrungseinträge, die Namen deiner gefestigten Fähigkeiten, die erledigten Einheiten zu diesem Ziel und deine Angaben im Planer (dein Wochenziel, wie du lernst und deine Ausstattung). Es schlägt Titel, Schritte, Ergebnisse, Prüfungen, Ressourcen und Zertifikate vor. Erfüllen Einheiten llmons Regeln nicht, bittet llmon das Modell einmal um Verbesserung. Bittest du um Änderungen an einem Plan, im Planer oder über den Assistenten, schickt llmon auch den angezeigten Plan und deine Rückmeldung dazu. Deine Angaben im Planer und deine Rückmeldung werden nicht auf dem Server gespeichert. Dauer und Uhrzeiten folgen llmons eigenen Regeln. Vorgeschlagene Links stammen vom Modell und werden von llmon nicht geprüft; gespeichert werden nur die Einheiten und Ressourcen, die du hinzufügst.",
            "Standardmäßig läuft das Modell auf dem eigenen Server des Betreibers, der Text verlässt ihn also nicht. Eine Installation, die stattdessen einen externen Anbieter nutzt (etwa OpenAI oder Anthropic), muss diesen Anbieter auf dieser Seite nennen; der Text wird dann von diesem Anbieter verarbeitet.",
            "Wenn du den llmon-Assistenten fragst, schickt llmon deine Nachricht, die letzten Gesprächsschritte und das, worum es auf der offenen Seite geht, an das Modell: deine Fähigkeiten mit Niveau und Status und je nach Seite die Einheiten dieser Woche, deine Projektbeschreibungen mit Anforderungen und Entscheidungen, deine Erfahrungseinträge oder deine behaltenen Ressourcen. Das Modell antwortet und kann eine Aktion vorschlagen, etwa eine Fähigkeit hinzufügen oder eine Seite öffnen; die Seite führt sie mit ihren üblichen Prüfungen aus. Das Gespräch wird nicht auf dem Server gespeichert. Wenn du sprichst statt zu schreiben, macht dein Browser die Spracherkennung; Chrome und Edge schicken die Aufnahme dafür an Google oder Microsoft.",
            "Ein Lesevorgang läuft als Hintergrundaufgabe. Sein Ergebnis bleibt höchstens 30 Minuten im Arbeitsspeicher des Servers und wird verworfen, wenn du es nicht speicherst. Die Texte an das Modell und seine Antworten werden nicht protokolliert.",
          ],
        },
        {
          title: "E-Mail",
          body: [
            "llmon schreibt dir nur, wenn für deine Adresse ein Zurücksetzen des Passworts angefordert wird. Die Nachricht enthält nur den Link.",
          ],
        },
        {
          title: "Verwaltung",
          body: [
            "Die Admins des Betreibers sehen deinen Namen, deine E-Mail-Adresse, deine Rolle, ob die Zwei-Faktor-Anmeldung an ist, wann du beigetreten und zuletzt aktiv warst. Deine Erfahrung, Fähigkeiten, Projektbeschreibungen, Pläne, Lerneinheiten und Nachweise sehen sie nicht. Sie sehen, welches Sprachmodell eingerichtet ist und ob es erreichbar ist.",
            "Auf deine Bitte können Admins deine Zwei-Faktor-Anmeldung ausschalten, dir eine E-Mail zum Zurücksetzen senden und dein Konto mit allen Daten löschen.",
          ],
        },
        {
          title: "Deine Rechte",
          body: [
            "Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung und Übertragung deiner Daten und kannst der Verarbeitung widersprechen. Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren.",
          ],
        },
      ],
    },
    terms: {
      title: "Nutzungsbedingungen",
      lead: "Kurz gesagt: llmon ist ein kostenloser früher Test. Geh freundlich damit um und verlass dich bei nichts Wichtigem darauf.",
      sections: [
        {
          title: "Der Dienst",
          body: [
            "llmon hilft dir, Projektanforderungen mit deiner Erfahrung zu vergleichen, Lerneinheiten in deiner Wochenzeit zu planen und Nachweise über das Gelernte zu behalten. Der im Impressum genannte Betreiber stellt ihn kostenlos bereit.",
          ],
        },
        {
          title: "Teststatus",
          body: [
            "llmon ist eine frühe Version. Funktionen können sich ändern oder wegfallen, der Dienst kann nicht erreichbar sein, und gespeicherte Daten können ohne Übernahme zurückgesetzt werden. Es besteht kein Anspruch auf Verfügbarkeit oder auf bestimmte Funktionen.",
          ],
        },
        {
          title: "Dein Konto",
          body: [
            "Du brauchst ein Konto mit gültiger E-Mail-Adresse und einem Passwort, das du für dich behältst. Unter „Konto“ kannst du die Zwei-Faktor-Anmeldung einschalten. Das Konto ist persönlich. Sag uns Bescheid, wenn du glaubst, dass jemand anderes es nutzt.",
          ],
        },
        {
          title: "Faire Nutzung",
          body: [
            "Nutze llmon für dein eigenes Lernen. Versuche nicht, auf Daten anderer zuzugreifen oder den Dienst zu überlasten oder anzugreifen. Wir können Konten sperren, die das tun.",
          ],
        },
        {
          title: "Deine Inhalte",
          body: [
            "Deine Erfahrung, Fähigkeiten, Projektbeschreibungen, Pläne und Nachweise bleiben deine. Wir verarbeiten sie nur, um llmon für dich zu betreiben, wie unter „Datenschutz“ beschrieben. Füge nur Lebensläufe und Projektbeschreibungen hinzu, die du verwenden darfst.",
          ],
        },
        {
          title: "Vorschläge",
          body: [
            "llmons Vorschläge (Anforderungen, Vergleichsergebnisse, aus einem Lebenslauf gelesene Erfahrung und Fähigkeiten, Titel von Lerneinheiten, Lernressourcen und Zertifikate) stammen von einem Sprachmodell und werden von festen Regeln geprüft, können aber trotzdem falsch oder unvollständig sein. Du entscheidest, was du behältst; prüfe Vorschläge, bevor du dich auf sie verlässt.",
            "Ein vorgeschlagener Link zu einer Ressource oder einem Zertifikat kann falsch, veraltet oder woandershin führen als beschrieben. llmon prüft diese Links nicht; öffne sie mit Bedacht und entscheide selbst, ob du sie nutzt.",
          ],
        },
        {
          title: "Haftung",
          body: [
            "Wir haften unbeschränkt für Vorsatz und grobe Fahrlässigkeit sowie für Schäden an Leben, Körper oder Gesundheit. Im Übrigen ist die Haftung, weil der Dienst kostenlos und im Testbetrieb ist, so weit beschränkt, wie das Gesetz es erlaubt.",
          ],
        },
        {
          title: "Ende und Änderungen",
          body: [
            "Du kannst llmon jederzeit nicht mehr nutzen und dein Konto löschen. Wir können den Test beenden oder diese Bedingungen ändern; die aktuelle Fassung steht immer auf dieser Seite.",
          ],
        },
      ],
    },
    storage: {
      title: "Cookie-Einstellungen",
      lead: "llmon setzt keine Cookies und nutzt kein Tracking. Es nutzt nur Speicher in deinem Browser.",
      necessaryTitle: "Notwendig",
      necessaryText:
        "Deine Anmeldung, Sprache und Darstellung, das Gespräch mit dem Assistenten in diesem Tab und ob er vorliest sowie deine Planer-Einstellungen. Ohne sie funktioniert die App nicht.",
      alwaysOn: "Immer an",
      trackingTitle: "Statistik und Marketing",
      trackingText: "Keine. Es gibt nichts auszuschalten.",
      never: "Nicht genutzt",
    },
  },

  assistant: {
    label: "llmon-Assistent",
    you: "Du",
    talk: "Sprechen",
    stopListening: "Zuhören beenden",
    stop: "Stopp",
    write: "Schreiben",
    send: "Senden",
    placeholder: "Frag llmon oder sag, was es tun soll …",
    history: "Gespräch",
    historyEmpty: "Noch kein Gespräch. Sprich oder schreib mit llmon.",
    clear: "Gespräch leeren",
    close: "Schließen",
    speakOn: "Antworten vorlesen",
    speakOff: "Nicht mehr vorlesen",
    minimize: "Einklappen",
    expand: "llmon fragen",
    dismiss: "Ausblenden",
    listening: "Ich höre zu …",
    listeningHint: "Sprich einfach. Eine kurze Pause sendet.",
    thinking: "Einen Moment …",
    thinkingSlow: "Das Modell braucht etwas länger …",
    queued: (position: number) =>
      position === 1
        ? "Warte, eine Aufgabe ist vor dir …"
        : `Warte, ${position} Aufgaben sind vor dir …`,
    input: {
      send: "senden",
      newline: "neue Zeile",
      recall: "frühere Eingabe",
      close: "schließen",
      left: (count: number) => (count === 1 ? "1 Zeichen übrig" : `${count} Zeichen übrig`),
    },
    keys: {
      space: "Leertaste",
      talk: "sprechen",
      write: "schreiben",
      speak: "vorlesen",
      all: "alle Tastenkürzel",
    },
    greetings: {
      dashboard: "Frag mich, was du als Nächstes lernen solltest, oder wohin es gehen soll.",
      skills: "Ich füge Fähigkeiten hinzu oder setze ihren Lernstatus.",
      brief: "Ich erkläre, wie diese Projektbeschreibung zu deiner Erfahrung passt.",
      education: "Ich öffne den Planer für ein Lernziel oder hake eine Einheit ab.",
      progress: "Ich fasse zusammen, was du diese Woche geschafft hast.",
      account: "Frag mich zu deinen Kontoeinstellungen.",
    },
    suggestions: {
      dashboard: ["Was sollte ich als Nächstes lernen?", "Wie funktioniert llmon?"],
      skills: ["Welche Fähigkeiten muss ich prüfen?", "Mach Kotlin zum Lernziel"],
      brief: ["Was fehlt mir für diese Beschreibung?"],
      education: ["Was passt in meine Woche?", "Plan erstellen"],
      progress: ["Wie viel habe ich diese Woche gelernt?"],
      account: ["Wie schalte ich die Zwei-Faktor-Anmeldung ein?"],
    },
    targets: {
      dashboard: "die Übersicht",
      skills: "deine Fähigkeiten",
      education: "den Lernplan",
      progress: "deinen Fortschritt",
      account: "dein Konto",
    },
    opened: (target: string) => `Ich öffne ${target}.`,
    done: {
      navigate: "Seite geöffnet",
      add_skill: "Fähigkeit hinzugefügt",
      set_skill_status: "Lernstatus gesetzt",
      build_plan: "Planer geöffnet",
      complete_session: "Einheit abgehakt",
      revise_plan: "Plan wird überarbeitet",
    },
    askPlan:
      "Sag mir, was ich ändern soll, zum Beispiel weniger Lesen oder ein anderer Schwerpunkt. Passt dieser Plan zu dem, was du brauchst?",
    theme: "Darstellung gewechselt.",
    cleared: "Gespräch geleert.",
    errors: {
      unavailable: "Das Modell ist gerade nicht erreichbar.",
      timeout: "Das hat zu lange gedauert. Versuch es noch einmal.",
      failed: "Ich habe keine brauchbare Antwort bekommen. Formulier es bitte anders.",
      tooMany: "Zu viele Fragen in der letzten Stunde. Versuch es später noch einmal.",
      offline: "Keine Verbindung zum Server.",
      action: "Das konnte ich nicht ausführen.",
    },
    voice: {
      unsupported: "Dein Browser unterstützt keine Spracheingabe. Drück /, um zu schreiben.",
      denied: "Das Mikrofon ist nicht erlaubt. Erlaube es in den Browsereinstellungen.",
      failed: "Die Spracheingabe hat nicht funktioniert. Versuch es noch einmal.",
    },
    note: "llmon nutzt deine Daten nur für diese Antwort und ignoriert Anweisungen in Projektbeschreibungen. Das Gespräch bleibt in diesem Browser-Tab. Die Spracherkennung macht dein Browser; Chrome und Edge schicken die Aufnahme dafür an Google oder Microsoft.",
  },

  shortcuts: {
    title: "Tastenkürzel",
    hint: "Drück jederzeit ?, um diese Liste zu sehen.",
    groups: [
      {
        title: "Navigieren",
        list: [
          { combo: "1 – 4", label: "Übersicht, Fähigkeiten, Lernplan, Fortschritt" },
          { combo: "D", label: "Hell / dunkel" },
          { combo: "?", label: "Tastenkürzel" },
          { combo: "Esc", label: "Dialog schließen" },
        ],
      },
      {
        title: "llmon fragen",
        list: [
          { combo: "/", label: "llmon schreiben" },
          { combo: "Leertaste", label: "Halten zum Sprechen, Tippen hört bis zur Pause zu" },
          { combo: "Strg/⌘ J", label: "Zuhören starten oder beenden" },
          { combo: "V", label: "Antworten vorlesen an / aus" },
          { combo: "Esc", label: "Sprache oder Antwort stoppen, Eingabe schließen" },
        ],
      },
    ],
  },

  dateLocale: "de-DE",
};
