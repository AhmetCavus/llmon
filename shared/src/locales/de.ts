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
    tourLink: "In Aktion ansehen",
    tour: {
      eyebrow: "In Aktion",
      title: "Von der Projektbeschreibung zu deiner Woche",
      lead: "Aufgenommen in llmon selbst, mit einem Beispielprofil.",
      items: [
        {
          title: "Lebenslauf importieren",
          body: "Füge deinen Lebenslauf ein oder wähle eine PDF- oder Word-Datei. Das Modell schlägt Erfahrungen und Fähigkeiten vor, und du behältst nur, was du bestätigst.",
          alt: "Ein Lebenslauf wird eingefügt, llmon liest ihn und schlägt Erfahrungen und Fähigkeiten vor, die zur Prüfung gespeichert werden",
        },
        {
          title: "Projektbeschreibung abgleichen",
          body: "Jede Anforderung wird mit deiner Erfahrung verglichen und nennt den Eintrag, der sie belegt. Du entscheidest, was du schon kannst, was du lernst und was du auslässt.",
          alt: "Eine Projektbeschreibung wird analysiert; jede Anforderung zeigt ihren Abgleich mit belegter Erfahrung, und eine wird zum Lernziel",
        },
        {
          title: "Auf ein strategisches Ziel hin planen",
          body: "Gib einem Lernziel ein Ziel wie eine Zertifizierung und ein Datum. Der Plan setzt ein Wochenziel, und der Assistent fragt, ob er passt, und überarbeitet ihn nach deiner Antwort.",
          alt: "Ein Zertifizierungsziel wird gesetzt, ein Wochenplan erscheint, und der Assistent überarbeitet ihn, nachdem die Lernende sagt, dass sie keinen Mac hat",
        },
        {
          title: "Deine Woche abarbeiten",
          body: "Lerneinheiten stehen in der Farbe ihres Ziels in deiner Woche, mit konkreten Schritten, einem Ergebnis und einer Erledigt-Prüfung. Hak sie ab, wenn du fertig bist.",
          alt: "Die Woche zeigt die geplanten Lerneinheiten; die Schritte einer Einheit werden geöffnet und sie wird als erledigt markiert",
        },
      ],
    },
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
    email: "E-Mail",
    login: "Anmelden",
    loginFailed: "Die Anmeldung hat nicht geklappt. Bitte versuche es noch einmal.",
    logout: "Abmelden",
  },

  nav: {
    label: "Arbeitsbereich",
    dashboard: "Übersicht",
    profile: "Profil",
    education: "Lernplan",
    progress: "Fortschritt",
    materials: "Materialien",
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
      emptyAction: "Projekt hinzufügen",
    },
    profile: {
      title: "Profil",
      lead: "Deine Fähigkeiten, die Rollen, die du hast oder anstrebst, dein Wissen, deine Projekte und deine Erfahrung.",
      emptyTitle: "Beginne dein Profil",
      emptyText:
        "Importiere deinen Lebenslauf oder füge ein Projekt hinzu. Vorgeschlagene Fähigkeiten erscheinen hier, damit du sie bestätigst, lernst oder überspringst.",
      emptyAction: "Lebenslauf importieren",
      tabsLabel: "Profilseiten",
      tabs: {
        skills: "Fähigkeiten",
        roles: "Rollen",
        knowledge: "Wissen",
        projects: "Projekte",
        experience: "Erfahrung",
      },
      toReview: (count: number) => `${count} zu prüfen`,
      leads: {
        skills: "Prüfe deine Fähigkeiten und wähle, was du als Nächstes lernen willst.",
        roles:
          "Die Rollen, die du hast oder anstrebst, und wie gut deine Fähigkeiten sie abdecken.",
        knowledge:
          "Was du kennst und anwendest: Technologien, Muster und Praktiken hinter deinen Fähigkeiten.",
        projects:
          "Projektbeschreibungen, Anforderung für Anforderung mit deiner Erfahrung verglichen.",
        experience:
          "Wo du gearbeitet und was du getan hast: die Nachweise hinter deinen Fähigkeiten.",
      },
      skillsEmpty:
        "Noch keine Fähigkeiten. Füge eine hinzu, importiere deinen Lebenslauf oder prüfe ein Projekt.",
      importCv: "Lebenslauf importieren",
    },
    education: {
      title: "Lernplan",
      lead: "Priorisierte Lerneinheiten, die in deine wöchentliche Lernzeit passen.",
      emptyTitle: "Noch kein Plan",
      emptyText:
        "Wähle in deinem Profil ein Lernziel und lege deine Wochenzeit fest. Deine Lerneinheiten erscheinen dann hier.",
      emptyAction: "Zu deinen Fähigkeiten",
    },
    progress: {
      title: "Fortschritt",
      lead: "Abgeschlossene Lerneinheiten, Lernzeit je Fähigkeit und die Nachweise daraus.",
      emptyTitle: "Noch nichts erfasst",
      emptyText:
        "Wenn du eine Lerneinheit aus deinem Lernplan abschließt, werden ihre Zeit und ihre Nachweise hier festgehalten.",
      emptyAction: "Lernplan öffnen",
      week: "Woche",
      month: "Monat",
      range: "Zeitraum",
      previous: (unit: "week" | "month") =>
        unit === "week" ? "Vorherige Woche" : "Vorheriger Monat",
      next: (unit: "week" | "month") => (unit === "week" ? "Nächste Woche" : "Nächster Monat"),
      learningTime: "Lernzeit",
      ofPlanned: (planned: string) => `von ${planned} geplant`,
      sessionsCompleted: "Erledigte Einheiten",
      inPeriod: (unit: "week" | "month") =>
        unit === "week" ? "in dieser Woche" : "in diesem Monat",
      skillsPractised: "Geübte Fähigkeiten",
      withCompleted: "mit einer erledigten Einheit",
      chartTitle: (unit: "week" | "month") =>
        unit === "week" ? "Lernzeit je Tag" : "Lernzeit je Woche",
      chartLabel: "Lernminuten je Zeitraum",
      bar: (label: string, completed: number, planned: number) =>
        `${label}: ${completed} von ${planned} Minuten erledigt`,
      completed: "Erledigt",
      planned: "Geplant",
      bySkill: "Zeit je Fähigkeit",
      noTime: "Noch keine Lernzeit erfasst.",
      history: "Verlauf der Einheiten",
      scheduled: "Geplant",
      noSessions:
        "Keine Einheiten in diesem Zeitraum. Wähle eine andere Woche oder einen anderen Monat.",
      openHint: "Prüfe diese Einheit und ihre Zeit in deinem Lernplan.",
      openSession: "Im Lernplan öffnen",
      loading: "Fortschritt wird geladen …",
    },
    materials: {
      title: "Materialien",
      lead: "Deine Notizen aus dem Fokus und eigene, nach Fähigkeit und Rolle geordnet.",
      emptyTitle: "Noch keine Materialien",
      emptyText:
        "Notizen, die du im Fokus zu einer Einheit schreibst, erscheinen hier. Du kannst auch hier eine Notiz hinzufügen.",
      emptyAction: "Notiz hinzufügen",
    },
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
    roleGathering: "Die Anforderungen der Rolle werden gesammelt …",
    roleMerging: "Deine Quellen werden zusammengeführt …",
    roleLinking: "Die Anforderungen werden deinen Fähigkeiten zugeordnet …",
    suggestingDetails: "Details werden vorgeschlagen …",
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
    addBrief: "Projekt hinzufügen",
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
        `${count === 1 ? "1 Fähigkeit" : `${count} Fähigkeiten`} aus deinem Profil entfernen? Ihre Lerneinheiten mit erfasster Lernzeit und Nachweisen sowie ihre Ressourcen und ihre Dokumentation werden ebenfalls entfernt; deine Erfahrungseinträge bleiben, und deine Rollen behalten die Anforderung ohne die Fähigkeit.`,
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
      role: (name: string) => `Rolle · ${name}`,
      roleRemoved: "Rolle (gelöscht)",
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
        `„${name}“ aus deinem Profil entfernen? Ihre Lerneinheiten mit erfasster Lernzeit und Nachweisen sowie ihre Ressourcen und ihre Dokumentation werden ebenfalls entfernt; deine Erfahrungseinträge bleiben erhalten, und deine Rollen behalten die Anforderung ohne die Fähigkeit.`,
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
      color: "Farbe",
      colorHint: "Erscheint in der Seitenleiste, auf Schlagwörtern und in der Woche.",
      milestones: "Meilensteine",
      milestonesHint:
        "Schritte zu deinem Zielniveau. Ein abgehakter Meilenstein ändert dein Niveau nicht.",
      milestonePlaceholder: "z. B. Einen Dienst mit einem Helm-Chart ausrollen",
      addMilestone: "Meilenstein hinzufügen",
      removeMilestone: "Meilenstein entfernen",
      moveUp: "Nach oben",
      moveDown: "Nach unten",
      doneOn: (date: string) => `erledigt am ${date}`,
      suggestDetails: "Details vorschlagen",
      suggestHint:
        "llmon schlägt ein Ergebnis, weitere Namen, Meilensteine und eine Zertifizierung für diese Fähigkeit vor. Du übernimmst jeden Teil einzeln; gespeichert wird erst mit Speichern.",
      needsName: "Gib zuerst den Namen der Fähigkeit ein.",
      suggestionsTitle: "Vorschläge",
      suggested: "Von llmon vorgeschlagen – bitte prüfen",
      accept: "Übernehmen",
      accepted: "Übernommen",
      current: "Jetzt:",
      none: "(keins)",
      dismiss: "Vorschläge schließen",
      noSuggestions: "llmon hatte für diese Fähigkeit keine Vorschläge.",
      detailParts: {
        outcome: "Ziel oder Ergebnis",
        aliases: "Weitere Namen",
        milestones: "Meilensteine",
        certification: "Zertifizierungsziel",
      },
      unavailable: "llmons Modell ist nicht verfügbar – trag die Details selbst ein.",
    },
    docs: {
      title: "Dokumentation",
      hint: "Nachschlagetext zu dieser Fähigkeit, etwa eine Anleitung, ein Spickzettel oder API-Notizen. llmons Modell liest die passenden Abschnitte, wenn du den Assistenten fragst oder einen Plan erstellst, und die Überschriften, wenn es Details vorschlägt.",
      add: "Dokumentation hinzufügen",
      newEntry: "Neuer Eintrag",
      label: "Bezeichnung",
      labelPlaceholder: "z. B. Gradle einrichten",
      text: "Inhalt",
      textPlaceholder:
        "Füge Text oder Markdown ein. Mit Überschriften findet llmon den richtigen Abschnitt leichter.",
      length: (count: string, limit: string) => `${count} von ${limit} Zeichen`,
      remove: (label: string) => `„${label}“ entfernen`,
      removedEntry: "ein entfernter Eintrag",
      loading: "Dokumentation wird geladen …",
      loadFailed: "Die Dokumentation konnte nicht geladen werden.",
      retry: "Erneut versuchen",
      needsLabel: "Gib diesem Eintrag eine Bezeichnung.",
      needsText: "Gib den Inhalt dieses Eintrags ein oder entferne ihn.",
      tooLong:
        "Dieser Eintrag ist länger als 20.000 Zeichen. Kürze ihn oder teile ihn auf mehrere auf.",
      checkEntries: "Prüfe die markierten Dokumentationseinträge und speichere dann erneut.",
      notStored: (labels: string[]) =>
        `Die Fähigkeit ist gespeichert, diese Dokumentation aber nicht: ${labels.join(", ")}. Der Text ist noch hier; speichere erneut, um es noch einmal zu versuchen.`,
      skillLimit: "Eine Fähigkeit kann höchstens 20 Dokumentationseinträge haben.",
      limit: "Du hast die 100 Dokumentationseinträge erreicht, die llmon für dich aufbewahrt.",
    },
    colors: {
      lime: "Limette",
      sea: "Meerblau",
      violet: "Violett",
      coral: "Koralle",
      amber: "Bernstein",
      rose: "Rosé",
      teal: "Petrol",
      sky: "Himmelblau",
      olive: "Oliv",
      slate: "Schiefer",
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

  roles: {
    title: "Rollen",
    add: "Rolle hinzufügen",
    empty:
      "Noch keine Rollen. Füge deine heutige Rolle oder eine angestrebte hinzu und sieh, wie gut deine Fähigkeiten sie abdecken.",
    groups: { current: "Deine Rollen", target: "Angestrebt" },
    relations: { current: "Ich habe diese Rolle", target: "Ich strebe diese Rolle an" },
    relation: "Diese Rolle ist",
    mustCoverage: (met: number, total: number) =>
      `${met} von ${total} Pflichtanforderungen abgedeckt`,
    niceCoverage: (met: number, total: number) =>
      total === 1 ? `${met} von 1 Wunschanforderung` : `${met} von ${total} Wunschanforderungen`,
    noRequirements: "Noch keine Anforderungen",
    ready: "Bereit",
    open: "Öffnen",
    count: (count: number) => (count === 1 ? "1 Rolle" : `${count} Rollen`),
    limit: "Du hast die Höchstzahl an Rollen erreicht.",
    dialog: {
      addTitle: "Rolle hinzufügen",
      editTitle: "Rolle bearbeiten",
      name: "Rolle",
      namePlaceholder: "z. B. Platform Engineer",
      description: "Notizen (optional)",
      descriptionPlaceholder: "Was diese Rolle für dich bedeutet",
      draftHeading: "Anforderungen vorschlagen",
      draftLead:
        "Ohne Quellen schlägt llmon aus dem Wissen seines Modells vor, was diese Rolle üblicherweise verlangt. Mit Stellenanzeigen oder Projektbeschreibungen liest es stattdessen diese; eine Anforderung ist Pflicht, wenn mindestens die Hälfte sie verlangt.",
      seniority: "Erfahrungsstufe (optional)",
      seniorityPlaceholder: "z. B. Senior",
      focus: "Schwerpunkt (optional)",
      focusPlaceholder: "z. B. Kubernetes auf AWS im Fintech-Bereich",
      texts: "Stellenanzeigen oder Rollenbeschreibungen (optional)",
      textLabel: (index: number) => `Text ${index}`,
      textPlaceholder: "Füge eine Stellenanzeige oder Rollenbeschreibung ein",
      addText: "Text hinzufügen",
      removeText: "Diesen Text entfernen",
      textsNotStored: "Eingefügte Texte gehen an das Modell und werden nicht gespeichert.",
      briefs: "Deine Projektbeschreibungen (optional)",
      noBriefs: "Noch keine analysierten Projektbeschreibungen.",
      draft: "Anforderungen vorschlagen",
      drafted: (count: number) =>
        count === 0
          ? "Es wurden keine neuen Anforderungen vorgeschlagen."
          : count === 1
            ? "1 Anforderung vorgeschlagen. Prüfe sie, bevor du speicherst."
            : `${count} Anforderungen vorgeschlagen. Prüfe sie, bevor du speicherst.`,
      unavailable: "llmons Modell ist nicht verfügbar – füge Anforderungen selbst hinzu.",
      requirementsHeading: "Anforderungen",
      requirementsEmpty:
        "Noch keine Anforderungen. Füge sie selbst hinzu oder lass llmon welche vorschlagen.",
      addRequirement: "Anforderung hinzufügen",
      skill: "Fähigkeit",
      skillPlaceholder: "z. B. Terraform",
      category: "Kategorie",
      mandatory: "Pflicht",
      target: "Zielniveau",
      choice: "In deinem Profil",
      choices: {
        link: "Meine Fähigkeit nutzen",
        new: "Als Lernziel hinzufügen",
        unlinked: "Noch keine Fähigkeit",
        skip: "Weglassen",
      },
      pickSkill: "Wähle eine deiner Fähigkeiten …",
      linkedSkill: "Verknüpfte Fähigkeit",
      suggested: "Von llmon vorgeschlagen – bitte prüfen",
      suggestedLink: "Vorgeschlagene Zuordnung – bitte prüfen",
      namedBy: (count: number, total: number) => `in ${count} von ${total} genannt`,
      targets: (role: string, own: string) => `Rolle verlangt ${role} · dein Ziel ${own}`,
      raiseTarget: "Ziel anheben",
      covered: "Abgedeckt",
      notCovered: "Offen",
      removeRequirement: "Anforderung entfernen",
      save: "Rolle speichern",
      saved: "Rolle gespeichert.",
      added: (count: number) =>
        count === 1 ? "1 Lernziel hinzugefügt." : `${count} Lernziele hinzugefügt.`,
      remove: "Rolle löschen",
      removeConfirm: (name: string) =>
        `Die Rolle „${name}“ löschen? Deine Fähigkeiten bleiben, auch die für sie hinzugefügten.`,
      removed: "Rolle gelöscht.",
      duplicate: (name: string) => `Du hast die Rolle „${name}“ schon.`,
      openExisting: "Vorhandene Rolle öffnen",
      briefNotAnalysed:
        "Analysiere diese Projektbeschreibung zuerst und nutze sie dann als Quelle.",
      needsName: "Gib zuerst den Namen der Rolle ein.",
    },
  },

  briefs: {
    add: "Projekt hinzufügen",
    addTitle: "Projekt hinzufügen",
    editTitle: "Projekt bearbeiten",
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
    saved: "Projekt gespeichert.",
    removeConfirm: (title: string) =>
      `Das Projekt „${title}“ löschen? Deine Fähigkeiten und ihre Quellen bleiben erhalten.`,
    removed: "Projekt gelöscht.",
    listTitle: "Projekte",
    empty:
      "Noch keine Projekte. Füge eine Projektbeschreibung ein, um sie mit deiner Erfahrung zu vergleichen.",
    progress: (decided: number, total: number) => `${decided} von ${total} geprüft`,
    noRequirements: "Noch keine Anforderungen",
    open: "Prüfung öffnen",
    tooShort: "Füge eine längere Beschreibung hinzu.",
    invalidUrl: "Gib eine Webadresse an, die mit http oder https beginnt.",
    limit: "Du hast die Höchstzahl an Projekten erreicht.",
  },

  knowledge: {
    title: "Wissen",
    add: "Wissen hinzufügen",
    difference:
      "Eine Fähigkeit ist etwas, das du tun und mit Niveau und Plan verbessern kannst, etwa Android-Entwicklung. Wissen ist etwas, das du kennst und dabei anwendest, etwa MVVM oder YAGNI.",
    picture: "Rollen bestehen aus Fähigkeiten. Fähigkeiten stecken voller Wissen.",
    emptyTitle: "Was kennst du und wendest du an?",
    emptyText:
      "Halte hier die Technologien, Architekturen, Muster, Praktiken und Richtlinien hinter deinen Fähigkeiten fest.",
    limit:
      "Du hast die Höchstzahl von 300 Wissenseinträgen erreicht. Lösche einige, um neue hinzuzufügen.",
    count: (shown: number, total: number) =>
      shown !== total
        ? `${shown} von ${total} Einträgen`
        : total === 1
          ? "1 Eintrag"
          : `${total} Einträge`,
    noMatch: "Kein Wissen passt zu diesen Filtern.",
    filters: "Wissen filtern",
    filter: { kind: "Art", state: "Stand", skill: "Fähigkeit", role: "Rolle" },
    clear: "Filter zurücksetzen",
    stateOf: (name: string) => `Stand von ${name}`,
    stateSaved: (name: string, state: string) => `„${name}“: ${state}.`,
    kinds: {
      technology: "Technologie",
      architecture: "Architektur",
      pattern: "Muster",
      practice: "Praktik",
      guideline: "Richtlinie",
    },
    groups: {
      technology: "Technologien",
      architecture: "Architekturen",
      pattern: "Muster",
      practice: "Praktiken",
      guideline: "Richtlinien",
    },
    states: { to_learn: "Zu lernen", learning: "Lerne ich", applied: "Wende ich an" },
    dialog: {
      addTitle: "Wissen hinzufügen",
      editTitle: "Wissen bearbeiten",
      name: "Name",
      namePlaceholder: "z. B. Ports & Adapters",
      kind: "Art",
      state: "Stand",
      note: "Notiz (optional)",
      notePlaceholder: "Was es für dich bedeutet oder wo du es anwendest",
      isSkill: (name: string) =>
        `„${name}“ ist eine deiner Fähigkeiten. Du kannst es trotzdem auch als Wissen festhalten.`,
      save: "Wissen speichern",
      saved: "Wissen gespeichert.",
      remove: "Löschen",
      removeConfirm: (name: string) =>
        `„${name}“ löschen? Deine Fähigkeiten und Rollen bleiben erhalten.`,
      removed: "Wissen gelöscht.",
      duplicate: (name: string) => `„${name}“ hast du schon festgehalten.`,
      openExisting: "Vorhandenen Eintrag öffnen",
      toSkill: "Zur Fähigkeit machen",
      toSkillConfirm: (name: string, links: string) =>
        `„${name}“ zum Lernziel machen? Die Notiz wird zum Ziel, und der Eintrag verlässt dein Wissen.${links ? ` Diese Verknüpfungen entfallen: ${links}.` : ""}`,
      madeSkill: "Es ist jetzt ein Lernziel.",
      skillExists: (name: string) => `Du hast die Fähigkeit „${name}“ schon.`,
      openSkill: "Fähigkeit öffnen",
    },
    field: {
      title: "Wissen",
      skillHint:
        "Was du bei dieser Fähigkeit kennst und anwendest. Es hat kein Niveau und keinen Plan.",
      roleHint: "Wissen, das diese Rolle selbst verlangt. Es zählt nicht zur Abdeckung der Rolle.",
      none: "Noch keines.",
      notLoaded:
        "Dein Wissen konnte nicht geladen werden. Lade die Seite neu, um es hier zu ändern.",
      name: "Name",
      namePlaceholder: "z. B. MVVM",
      kind: "Art",
      add: "Hinzufügen",
      yours: "Dein Wissen",
      remove: (name: string) => `${name} entfernen`,
      throughSkills: "Über die Fähigkeiten dieser Rolle",
      throughHint: "Ändere diese Einträge in der Fähigkeit.",
      via: (name: string, skills: string) => `${name}, über ${skills}`,
      notStored: (reason: string) =>
        `Alles andere ist gespeichert, das Wissen aber nicht. Speichere erneut, um es noch einmal zu versuchen. ${reason}`,
      suggest: "Wissen vorschlagen",
      suggestHint: "Ein Vorschlag kommt erst dazu, wenn du ihn übernimmst und speicherst.",
      unavailable: "llmons Modell ist nicht verfügbar – füge Wissen von Hand hinzu.",
      needsName: "Gib zuerst den Namen der Fähigkeit ein.",
      suggesting: "Sucht Wissen, das zu dieser Fähigkeit gehört …",
      suggestionsTitle: "Vorgeschlagenes Wissen",
      noSuggestions: "Es wurde nichts Neues vorgeschlagen.",
      existing: "Hast du schon festgehalten",
      accept: "Übernehmen",
      accepted: "Übernommen",
      dismiss: "Vorschläge verwerfen",
    },
    move: {
      action: "Ins Wissen verschieben",
      title: (name: string) => `„${name}“ ins Wissen verschieben`,
      lead: "Wähle das, wenn du es in anderen Fähigkeiten anwendest und es keine eigene Fähigkeit ist.",
      kind: "Art",
      skills: "Gehört zu diesen Fähigkeiten",
      noSkills: "Noch keine anderen Fähigkeiten.",
      dropped:
        "Der Name und das gespeicherte Ziel bleiben erhalten. Niveaus, Meilensteine, strategisches Ziel, Nachweise, weitere Namen, Projektvergleiche, die diese Fähigkeit nennen, die Verknüpfungen deiner Notizen mit ihr und nicht gespeicherte Änderungen im Dialog entfallen.",
      exists: (name: string) =>
        `„${name}“ hast du schon als Wissen festgehalten. Der Eintrag bleibt, wie er ist, und bekommt die neuen Verknüpfungen.`,
      roleOpens: (role: string) =>
        `In der Rolle „${role}“ zählt diese Anforderung als offen, bis du sie dort entfernst.`,
      confirm: "Ins Wissen verschieben",
      moved: (name: string) => `„${name}“ ist jetzt Wissen.`,
      inUse: (parts: string) =>
        `Diese Fähigkeit lässt sich nicht verschieben, weil ${parts} verloren gingen. Es wurde nichts geändert.`,
      holdings: {
        sessions: "ihre Lerneinheiten mit der Lernzeit",
        resources: "ihre behaltenen Ressourcen",
        docs: "ihre Dokumentation",
      },
    },
  },

  review: {
    back: "Zurück zu den Projekten",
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
      "Noch keine Anforderungen. Analysiere das Projekt oder füge sie von Hand hinzu.",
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
    notFound: "Dieses Projekt gibt es nicht oder es wurde gelöscht.",
  },

  dashboardCards: {
    skillsToReview: "Zu prüfende Fähigkeiten",
    learning: "Lernziele",
    established: "Gefestigte Fähigkeiten",
    nextReview: "Nächster Vorschlag",
    reviewAction: "Prüfen",
    noReview: "Nichts wartet auf deine Prüfung.",
    briefsTitle: "Projekte",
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
    nextWeekTitle: (range: string) => `Nächste Woche · ${range}`,
    postpone: "Auf nächste Woche verschieben",
    postponeOpen: "Offene Einheiten verschieben",
    postponeConfirm: (count: number) =>
      count === 1
        ? "Die offene Einheit dieser Woche auf nächste Woche verschieben?"
        : `Alle ${count} offenen Einheiten dieser Woche auf nächste Woche verschieben?`,
    postponed: (title: string, when: string) => `„${title}“ verschoben auf ${when}.`,
    postponedMany: (count: number) =>
      count === 1
        ? "1 Einheit auf nächste Woche verschoben."
        : `${count} Einheiten auf nächste Woche verschoben.`,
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
      "Setze eine Fähigkeit in deinem Profil auf „Lernen“ oder wähle „Lernen“ in der Prüfung eines Projekts. Dann erstellst du hier einen Plan dafür.",
    noGoalsAction: "Zu deinen Fähigkeiten",
    noSessionsTitle: "Keine Einheiten in dieser Woche",
    noSessionsText:
      "Erstelle einen Plan für eines deiner Lernziele. llmon legt die Einheiten in freie Zeit dieser Woche.",
    done: "Erledigt",
    edit: "Bearbeiten",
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
      edit: "Bearbeiten",
      remove: "Entfernen",
      undo: "Rückgängig",
      removed: (title: string) => `„${title}“ entfernt.`,
      noneLeft:
        "Es ist keine Lerneinheit übrig. Mach ein Entfernen rückgängig oder passe den Plan an.",
      reviseRestores: (count: number) =>
        count === 1
          ? "Eine Überarbeitung bringt die entfernte Lerneinheit zurück. Trotzdem überarbeiten?"
          : `Eine Überarbeitung bringt die ${count} entfernten Lerneinheiten zurück. Trotzdem überarbeiten?`,
      editInvalid: "Schließe zuerst die Lerneinheit ab, die du bearbeitest, oder brich ab.",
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
      deleteWithMaterials: (title: string, count: number) =>
        `Die Einheit „${title}“ löschen? ${count === 1 ? "Ihre Notiz bleibt" : `Ihre ${count} Notizen bleiben`} in den Materialien.`,
      saved: "Einheit gespeichert.",
      created: "Einheit hinzugefügt.",
      deleted: "Einheit gelöscht.",
      evidence: "Lernnachweis",
      evidenceNote: "Notiz",
      evidenceNotePlaceholder: "Was kannst du jetzt zeigen?",
      evidenceLink: "Link",
      evidenceLinkPlaceholder: "https://github.com/…",
      evidenceSave: "Nachweis speichern",
      evidenceSaved: "Nachweis gespeichert.",
      evidenceCleared: "Nachweis entfernt.",
      evidenceInvalidLink: "Gib einen Link ein, der mit https:// beginnt.",
      evidenceTooLong: (max: number) => `Die Notiz darf höchstens ${max} Zeichen lang sein.`,
      editDetails: "Details bearbeiten",
      addSteps: "Schritte hinzufügen",
    },
    wording: {
      step: (index: number) => `Schritt ${index}`,
      stepMinutes: (index: number) => `Minuten für Schritt ${index}`,
      addStep: "Schritt hinzufügen",
      removeStep: (index: number) => `Schritt ${index} entfernen`,
      moveUp: (index: number) => `Schritt ${index} nach oben`,
      moveDown: (index: number) => `Schritt ${index} nach unten`,
      stepsHint: "Keine Schritte oder 3 bis 5.",
      stepTotal: (sum: number, total: number) => `Die Schritte ergeben ${sum} von ${total} Min.`,
      fitted: (minutes: string) =>
        `Sie werden als ${minutes} Min. gespeichert, damit sie die Lerneinheit füllen.`,
      done: "Fertig",
      required: "Gib der Lerneinheit einen Namen.",
      stepRequired: "Beschreibe den Schritt.",
      tooLong: (max: number) => `Höchstens ${max} Zeichen.`,
      stepCount: "Eine Lerneinheit hat keine Schritte oder 3 bis 5.",
      tooShortForSteps:
        "Die Lerneinheit ist zu kurz für diese Schritte. Entferne einige oder verlängere sie.",
    },
    errors: {
      session_overlap: (title: string) =>
        `Diese Zeit überschneidet sich mit „${title}“. Wähle einen anderen Tag oder eine andere Uhrzeit.`,
      week_full: "Diese Woche enthält so viele Einheiten, wie llmon erlaubt. Lösche zuerst eine.",
      not_a_goal: "Diese Fähigkeit ist kein Lernziel mehr. Wähle ein anderes Lernziel.",
      outside_week: "Wähle einen Tag der aktuellen Woche.",
      not_postponable: "Eine erledigte Einheit kann nicht verschoben werden.",
      next_week_full: "Nächste Woche ist dafür kein Platz. Es wurde nichts verschoben.",
      not_this_week: "Eine Einheit kann nur in ihrer eigenen Woche erledigt werden.",
      session_limit: "Du hast die Zahl an Einheiten erreicht, die llmon für dich speichern kann.",
      resource_limit: "Du hast die Zahl an Ressourcen erreicht, die llmon für dich speichern kann.",
      past_midnight: "Eine Einheit muss bis Mitternacht enden.",
      not_complete: "Nachweise lassen sich nur zu einer erledigten Einheit hinzufügen.",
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

  focus: {
    open: "Fokus",
    title: (session: string) => `Fokus: ${session}`,
    unavailable: "Diese Einheit lässt sich nicht im Fokus öffnen.",
    sessionLabel: "Einheit",
    steps: "Schritte",
    stepsDone: (done: number, total: number) => `${done} von ${total} Schritten erledigt`,
    noSteps:
      "Diese Einheit hat keine Schritte. Füge sie mit „Schritte hinzufügen“ in der Einheit hinzu.",
    timer: {
      title: "Timer",
      start: "Starten",
      pause: "Pausieren",
      resume: "Fortsetzen",
      reset: "Zurücksetzen",
      timeUp: "Die Zeit ist um",
      left: "Verbleibende Zeit",
    },
    notes: {
      title: "Notizen",
      add: "Notiz hinzufügen",
      defaultLabel: (time: string) => `Notiz ${time}`,
      empty: "Noch keine Notizen. Halte fest, was du lernst.",
      choose: "Wähle eine Notiz oder füge eine hinzu.",
      saved: "Notiz gespeichert.",
      deleted: "Notiz gelöscht.",
      unsaved:
        "Eine Notiz hat Änderungen, die nicht gespeichert werden konnten. Fokus trotzdem schließen und sie verwerfen?",
      list: "Notizen dieser Einheit",
    },
    finish: {
      open: "Abschließen",
      title: "Fokus abschließen",
      lead: "Ordne die Materialien dieser Einheit Fähigkeiten und Rollen zu. Die Fähigkeit der Einheit ist schon gewählt.",
      materials: "Materialien",
      none: "Diese Einheit hat keine Materialien.",
      complete: "Einheit erledigt",
      confirm: "Abschließen",
      back: "Zurück zum Fokus",
      done: "Fokus abgeschlossen.",
    },
  },

  materials: {
    add: "Notiz hinzufügen",
    upload: "Handschriftliche Notiz hochladen",
    pages: {
      title: "Seiten",
      hint: "Fotos (JPEG, PNG, WebP) oder PDF-Dateien. llmon bewahrt von jeder Seite ein Bild auf, ohne den Aufnahmeort eines Fotos. Seiten werden nie an ein Modell gesendet.",
      add: "Fotos oder PDF hinzufügen",
      reading: "Seiten werden vorbereitet …",
      count: (count: number, max: number) => `${count} von ${max}`,
      noteWith: (count: number) => (count === 1 ? "Notiz · 1 Seite" : `Notiz · ${count} Seiten`),
      page: (number: number) => `Seite ${number}`,
      pageOf: (number: number, total: number) => `Seite ${number} von ${total}`,
      open: (number: number) => `Seite ${number} öffnen`,
      remove: (number: number) => `Seite ${number} entfernen`,
      removeConfirm: (number: number) => `Seite ${number} entfernen? Ihr Bild wird gelöscht.`,
      previous: "Zurück",
      next: "Weiter",
      missing: "Nicht geladen",
      defaultLabel: (date: string) => `Handschriftliche Notiz, ${date}`,
      notStored: (reason: string) =>
        `Die Notiz ist gespeichert, aber nicht alle ihre Seiten. ${reason} Speichere erneut, um es noch einmal zu versuchen.`,
      limit: "Eine Notiz kann höchstens 20 Seiten haben.",
      storageLimit:
        "Du hast die 250 MB belegt, die llmon für deine Seiten aufbewahrt. Lösche zuerst welche.",
      problems: {
        unsupported: (file: string) =>
          `„${file}“ kann hier nicht gelesen werden. Nimm eine JPEG-, PNG-, WebP- oder PDF-Datei.`,
        unreadable: (file: string) =>
          `„${file}“ konnte nicht gelesen werden. Die Datei ist vielleicht beschädigt oder mit einem Passwort geschützt.`,
        fileTooLarge: (file: string) => `„${file}“ ist größer als 100 MB.`,
        tooMany: (file: string) =>
          `„${file}“ passt nicht: Eine Notiz fasst höchstens 20 Seiten. Keine ihrer Seiten wurde hinzugefügt.`,
      },
    },
    filters: "Materialien filtern",
    skill: "Fähigkeit",
    role: "Rolle",
    tag: "Schlagwort",
    clear: "Filter zurücksetzen",
    count: (shown: number, total: number) =>
      shown === total ? `${total} Materialien` : `${shown} von ${total} Materialien`,
    noMatch: "Keine Materialien passen zu diesen Filtern.",
    fromSession: (title: string, date: string) => `Aus „${title}“, ${date}`,
    kinds: { note: "Notiz" },
    limit:
      "Du hast die Grenze von 2.000 Materialien erreicht. Lösche welche, um neue hinzuzufügen.",
    loading: "Materialien werden geladen…",
    fields: {
      label: "Bezeichnung",
      text: "Text",
      tags: "Schlagwörter",
      tagsHint: "Enter oder ein Komma fügt ein Schlagwort hinzu.",
      addTag: "Schlagwort hinzufügen",
      removeTag: (tag: string) => `Schlagwort ${tag} entfernen`,
      suggestions: "Deine Schlagwörter",
      skills: "Fähigkeiten",
      roles: "Rollen",
      noSkills: "Noch keine Fähigkeiten.",
      noRoles: "Noch keine Rollen.",
      required: "Gib ihr eine Bezeichnung.",
      tooLong: (max: number) => `Höchstens ${max} Zeichen.`,
      tooManyTags: (max: number) => `Höchstens ${max} Schlagwörter.`,
    },
    dialog: {
      add: "Neue Notiz",
      edit: "Notiz bearbeiten",
      save: "Speichern",
      delete: "Löschen",
      deleteConfirm: (label: string) => `„${label}“ löschen?`,
      saved: "Notiz gespeichert.",
      created: "Notiz hinzugefügt.",
      deleted: "Notiz gelöscht.",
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
    securityTitle: "Passwort und Zwei-Faktor-Anmeldung",
    securityLead:
      "Mit deinem yappai-Konto meldest du dich bei llmon und seinen Schwester-Apps an. Passwort, Zwei-Faktor-Anmeldung, das Verlassen von llmon und das Löschen deines Kontos verwaltest du auf den Anmeldeseiten von yappai.",
    securityLink: "yappai-Konto verwalten",
  },

  admin: {
    title: "llmon Admin",
    subtitle: "Verwaltung",
    loginTitle: "Admin-Anmeldung",
    noPermission: "Dieses Konto hat keine Admin-Rechte.",
    refresh: "Aktualisieren",
    tabs: { overview: "Überblick" },
    privacyNote:
      "Hier stehen nur Konten und Summen. Fähigkeiten, Pläne, Lerneinheiten und Nachweise bleiben privat.",
    overview: {
      users: "Konten",
      newUsersThisWeek: "Neu diese Woche",
      activeUsersThisWeek: "Aktiv diese Woche",
      peopleTitle: "Menschen",
      peopleHint:
        "Personen, Rollen und zweite Faktoren verwaltet Root im Anmeldedienst von yappai.",
      peopleLink: "Zur Verwaltung",
    },
    system: {
      title: "System",
      version: "Version",
      model: "Sprachmodell",
      modelOn: "erreichbar",
      modelOff: "nicht erreichbar, daher ist das automatische Lesen aus",
      modelMissing: "nicht eingerichtet (LLM_* oder OLLAMA_MODEL in .env)",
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
    updated: "Stand: 12. Dezember 2026",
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
            "Dein yappai-Konto, mit dem du dich bei llmon und den anderen Apps von yappai anmeldest: Vorname, E-Mail-Adresse und ein gehashtes Passwort. Der Anmeldedienst von yappai (auth.yappai.de) bewahrt es auf demselben Server auf; llmon selbst speichert nur die Kennung deines Kontos zu deinen Inhalten.",
            "Wenn du in deinem yappai-Konto die Zwei-Faktor-Anmeldung einschaltest: den Schlüssel deiner Authenticator-App verschlüsselt und deine Ersatzcodes nur als Fingerabdrücke. Wenn du ein Zurücksetzen anforderst: einen Fingerabdruck des Links, bis er benutzt wurde oder nach 30 Minuten abläuft. Beides bewahrt der Anmeldedienst auf.",
            "Deine Lerninhalte: die Erfahrungseinträge (Organisation, Rolle, Zeitraum, Beschreibung, Fähigkeiten), die du hinzufügst oder aus einem Lebenslauf-Import behältst, deine Fähigkeiten mit Niveau, Zielen, strategischen Zielen (Art, Zertifizierung, Beschreibung, Zieldatum), Farben, Meilensteinen (Text, ob und wann erledigt), Nachweisnotizen und Quellen, die Dokumentation, die du zu einer Fähigkeit aufbewahrst (Bezeichnung und Text), die Rollen, die du hast oder anstrebst, mit ihren Anforderungen (Fähigkeit, Kategorie, Zielniveau, ob Pflicht, Herkunft und mit welcher deiner Fähigkeiten sie verknüpft sind), das Wissen, das du festhältst (Name, Art, Stand, Notiz und die Fähigkeiten und Rollen, zu denen es gehört), die Projektbeschreibungen, die du hinzufügst, mit ihren Anforderungen, Vergleichsergebnissen und deinen Entscheidungen, die Lerneinheiten in deinem Lernplan (Titel, was sie zeigen, Tag, Uhrzeit, Dauer, Priorität, ob sie erledigt sind, und die Nachweisnotiz und den Link, die du einer erledigten Einheit hinzufügst), die Lernressourcen und Zertifikate, die du aus den Vorschlägen eines Plans behältst (Titel, Anbieter, Link und Begründung), sowie die Notizen, die du im Fokus oder in den Materialien schreibst (Bezeichnung, Text, Schlagwörter, die Bilder der Seiten, die du hinzufügst, die Einheit, in der sie entstanden sind, und die Fähigkeiten und Rollen, denen du sie zuordnest). Dein Browser erstellt diese Bilder aus deinen Fotos und PDF-Dateien; die Dateien selbst und Angaben wie der Aufnahmeort werden nicht hochgeladen. Notizen und ihre Seiten werden nie an das Sprachmodell gesendet.",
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
            "llmon setzt keine Cookies und nutzt kein Tracking. Damit du angemeldet bleibst, setzt der Anmeldedienst von yappai notwendige Cookies auf auth.yappai.de; llmon hält deine Anmeldung nur im Speicher der geöffneten Seite. Den lokalen Speicher deines Browsers nutzt llmon für Sprache und Darstellung, die für die App notwendig sind, dafür, ob der Assistent Antworten vorliest, und für deine Lernweise und Ausstattung aus dem Planer, damit sie beim nächsten Mal vorausgefüllt sind. Dein Gespräch mit dem Assistenten bleibt nur in diesem Browser-Tab (Sitzungsspeicher) und ist weg, wenn du ihn schließt.",
          ],
        },
        {
          title: "Wie lange Daten bleiben",
          body: [
            "Deine Daten bleiben, solange dein Konto besteht. In deinen yappai-Kontoeinstellungen (verlinkt unter „Konto“) kannst du llmon verlassen oder dein ganzes yappai-Konto löschen; llmon löscht dann alle deine Daten.",
            "llmon ist in einem frühen Test. Daten können verloren gehen oder zurückgesetzt werden, wenn sich das Datenmodell ändert. Bewahre hier bitte nicht die einzige Kopie von etwas Wichtigem auf.",
          ],
        },
        {
          title: "Lesen durch ein Sprachmodell",
          body: [
            "Wenn du einen Lebenslauf importierst oder eine Projektbeschreibung analysierst, schickt llmon diesen Text an das Sprachmodell, das der Betreiber eingerichtet hat. Es schlägt Erfahrungseinträge, Fähigkeiten, Anforderungen und deren Bezug zu deiner Erfahrung vor. llmons eigene Regeln prüfen jeden Vorschlag, und nichts wird gespeichert, bevor du es annimmst.",
            "Wenn du llmon die Anforderungen einer Rolle vorschlagen lässt, schickt es den Namen, die Erfahrungsstufe und den Schwerpunkt der Rolle, die eingefügten Stellenanzeigen oder Beschreibungen und die Anforderungen der gewählten Projektbeschreibungen an dasselbe Modell, zusammen mit den Namen deiner Fähigkeiten, damit es sie zuordnen kann. Wenn du Details zu einer Fähigkeit anfragst, schickt es ihren Namen, weitere Namen und Niveaus sowie die Bezeichnungen und Überschriften ihrer Dokumentation. Wenn du dir Wissen zu einer Fähigkeit vorschlagen lässt, schickt es ihren Namen, weitere Namen und Niveaus und die Namen des Wissens, das schon mit ihr verknüpft ist. Eingefügte Texte werden nicht gespeichert, nur die Rolle, die du speicherst. llmon sucht dafür nicht im Web und öffnet keine Links.",
            "Wenn du einen Lernplan erstellst, schickt llmon an das Modell: das Lernziel (Name der Fähigkeit, aktuelles und Zielniveau, angestrebtes Ergebnis sowie sein strategisches Ziel mit den Wochen bis zum Zieldatum), die Anforderungen und Titel der Projektbeschreibungen dahinter mit Vergleichsergebnis und Notiz, deine zum Ziel passenden Erfahrungseinträge, die Namen deiner gefestigten Fähigkeiten, die erledigten Einheiten zu diesem Ziel, die zum Plan passenden Abschnitte der Dokumentation des Ziels und deine Angaben im Planer (dein Wochenziel, wie du lernst und deine Ausstattung). Es schlägt Titel, Schritte, Ergebnisse, Prüfungen, Ressourcen und Zertifikate vor. Erfüllen Einheiten llmons Regeln nicht, bittet llmon das Modell einmal um Verbesserung. Bittest du um Änderungen an einem Plan, im Planer oder über den Assistenten, schickt llmon auch den angezeigten Plan und deine Rückmeldung dazu. Deine Angaben im Planer und deine Rückmeldung werden nicht auf dem Server gespeichert. Dauer und Uhrzeiten folgen llmons eigenen Regeln. Vorgeschlagene Links stammen vom Modell und werden von llmon nicht geprüft; gespeichert werden nur die Einheiten und Ressourcen, die du hinzufügst.",
            "Standardmäßig läuft das Modell auf dem eigenen Server des Betreibers, der Text verlässt ihn also nicht. Eine Installation, die stattdessen einen externen Anbieter nutzt (etwa OpenAI oder Anthropic), muss diesen Anbieter auf dieser Seite nennen; der Text wird dann von diesem Anbieter verarbeitet.",
            "Wenn du den llmon-Assistenten fragst, schickt llmon deine Nachricht, die letzten Gesprächsschritte und das, worum es auf der offenen Seite geht, an das Modell: deine Fähigkeiten mit Niveau und Status und je nach Seite die Einheiten dieser Woche, die Lernzeit des in Fortschritt gezeigten Zeitraums, deine Projektbeschreibungen mit Anforderungen und Entscheidungen, deine Rollen mit ihren Anforderungen, dein Wissen mit Notizen und Verknüpfungen, deine Erfahrungseinträge oder deine behaltenen Ressourcen. Auf jeder Seite schickt es außerdem die Abschnitte der Dokumentation deiner Fähigkeiten, die zu deiner Nachricht passen, und die Bezeichnungen der Einträge der Fähigkeiten, die du nennst, oder auf der Seite Fähigkeiten die aller Fähigkeiten. Links in der Dokumentation werden nie geöffnet. Das Modell antwortet und kann eine Aktion vorschlagen, etwa eine Fähigkeit hinzufügen oder eine Seite öffnen; die Seite führt sie mit ihren üblichen Prüfungen aus. Das Gespräch wird nicht auf dem Server gespeichert. Wenn du sprichst statt zu schreiben, macht dein Browser die Spracherkennung; Chrome und Edge schicken die Aufnahme dafür an Google oder Microsoft.",
            "Ein Lesevorgang läuft als Hintergrundaufgabe. Sein Ergebnis bleibt höchstens 30 Minuten im Arbeitsspeicher des Servers und wird verworfen, wenn du es nicht speicherst. Die Texte an das Modell und seine Antworten werden nicht protokolliert.",
          ],
        },
        {
          title: "E-Mail",
          body: [
            "llmon selbst verschickt keine E-Mails. Der Anmeldedienst von yappai schreibt dir nur, um deine Adresse zu bestätigen und wenn für sie ein Zurücksetzen des Passworts angefordert wird.",
          ],
        },
        {
          title: "Verwaltung",
          body: [
            "Die Verwaltungsansicht von llmon zeigt den Admins des Betreibers nur Summen, etwa die Zahl der Personen und wie viele diese Woche aktiv waren. Deine Erfahrung, Fähigkeiten, Projektbeschreibungen, Pläne, Lerneinheiten und Nachweise sehen sie nicht. Sie sehen, welches Sprachmodell eingerichtet ist und ob es erreichbar ist.",
            "Konten werden im Anmeldedienst von yappai verwaltet. Dort sieht der Root-Admin des Betreibers deinen Namen, deine E-Mail-Adresse, die yappai-Apps, die du nutzt, und deine Rolle darin; auf deine Bitte kann er deine Zwei-Faktor-Anmeldung ausschalten, dir eine E-Mail zum Zurücksetzen senden und dein Konto mit allen Daten löschen.",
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
            "Du brauchst ein yappai-Konto mit gültiger E-Mail-Adresse und einem Passwort, das du für dich behältst; damit meldest du dich auch bei den anderen Apps von yappai an. In seinen Kontoeinstellungen kannst du die Zwei-Faktor-Anmeldung einschalten („Konto“ in llmon führt dorthin). Das Konto ist persönlich. Sag uns Bescheid, wenn du glaubst, dass jemand anderes es nutzt.",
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
        "Sprache und Darstellung, das Gespräch mit dem Assistenten in diesem Tab und ob er vorliest sowie deine Planer-Einstellungen. Ohne sie funktioniert die App nicht.",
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
      profile: "Ich füge Fähigkeiten hinzu oder setze ihren Lernstatus.",
      roles: "Ich sage dir, wie gut deine Fähigkeiten deine Rollen abdecken.",
      knowledge: "Ich sage dir, was du schon anwendest und was noch zu lernen ist.",
      projects: "Ich fasse deine Projekte zusammen und was noch zu prüfen ist.",
      experience: "Ich beantworte Fragen zu deinen Erfahrungseinträgen.",
      brief: "Ich erkläre, wie diese Projektbeschreibung zu deiner Erfahrung passt.",
      education: "Ich öffne den Planer für ein Lernziel oder hake eine Einheit ab.",
      progress:
        "Ich fasse zusammen, was du in der gezeigten Woche oder im gezeigten Monat geschafft hast.",
      materials:
        "Deine Materialien bleiben bei dir; ich lese sie nicht. Ich kann andere Seiten öffnen.",
      account: "Frag mich zu deinen Kontoeinstellungen.",
    },
    suggestions: {
      dashboard: ["Was sollte ich als Nächstes lernen?", "Wie funktioniert llmon?"],
      profile: ["Welche Fähigkeiten muss ich prüfen?", "Mach Kotlin zum Lernziel"],
      roles: ["Welche Muss-Anforderungen sind noch offen?"],
      knowledge: ["Was muss ich noch lernen?"],
      projects: ["Welches Projekt sollte ich als Nächstes prüfen?"],
      experience: ["Welche Fähigkeiten zeigt meine Erfahrung?"],
      brief: ["Was fehlt mir für diese Beschreibung?"],
      education: ["Was passt in meine Woche?", "Plan erstellen"],
      progress: ["Wie viel Lernzeit habe ich erfasst?"],
      materials: ["Öffne den Lernplan"],
      account: ["Wie schalte ich die Zwei-Faktor-Anmeldung ein?"],
    },
    targets: {
      dashboard: "die Übersicht",
      profile: "deine Fähigkeiten",
      roles: "deine Rollen",
      knowledge: "dein Wissen",
      projects: "deine Projekte",
      experience: "deine Erfahrung",
      education: "den Lernplan",
      progress: "deinen Fortschritt",
      materials: "deine Materialien",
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
          { combo: "1 – 5", label: "Übersicht, Profil, Lernplan, Fortschritt, Materialien" },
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
