export const en = {
  appName: "llmon",
  tagline: "Personal learning planner",
  languageName: "English",

  landing: {
    kicker: "Your personal learning planner",
    titleStart: "Your projects.",
    titleEnd: "Your next",
    titleEmphasis: "skill.",
    lead: "Turn the skills in a project brief into a learning plan that fits your week. Build on what you know and keep the evidence as you go.",
    foundation: "Open source · Built on Yappio",
    openWorkspace: "Open workspace",
    login: "Log in",
    signup: "Create account",
    howItWorks: "How it works",
    howTitle: "How your plan comes together",
    steps: [
      {
        title: "Find a skill gap",
        text: "Compare a project brief with your profile. Confirm what you know and choose a skill to practise.",
      },
      {
        title: "Schedule practice",
        text: "Choose a learning goal, a resource and the time you have. Make room for each session on your calendar.",
      },
      {
        title: "Keep the evidence",
        text: "Save a demo, a work sample or a certificate alongside the skill it demonstrates.",
      },
    ],
    seedTitleStart: "What will you",
    seedTitleEmphasis: "learn next?",
    seedText: "Create your account and add your first project brief.",
    seedAction: "Start planning",
    you: "You",
    demosLabel: "Animated product demos",
    chooseDemo: "Choose a product demo",
    play: "Play animation",
    pause: "Pause animation",
    demos: [
      {
        id: "match",
        tab: "Match skills",
        label: "Skill review",
        title: "Mobile engineer · KMP",
        context: "Project brief imported from assma",
        question: "Which skill should I focus on?",
        answer:
          "Your Android experience covers the mobile work. Confirm camera sharing in KMP as a learning goal.",
        alt: "An imported project brief is matched against existing Android experience. KMP camera sharing is confirmed as a learning goal.",
      },
      {
        id: "plan",
        tab: "Plan a week",
        label: "Education Plan",
        title: "A camera feature in KMP",
        context: "Weekly learning budget · 3 hours",
        question: "Can I fit this into my week?",
        answer:
          "Three sessions take you from a shared camera interface to an Android demo you can show.",
        alt: "Three learning sessions are scheduled to design a camera interface, build an Android demo and collect evidence.",
      },
      {
        id: "export",
        tab: "Send to ellma",
        label: "Calendar export",
        title: "Learning sessions for ellma",
        context: "Education Plan · selected sessions",
        question: "What gets sent to ellma?",
        answer:
          "Choose the sessions to send. ellma receives their goals, times and durations for your calendar.",
        alt: "Three planned learning sessions are selected and sent to the ellma calendar.",
      },
    ],
    footerTagline: "personal learning planner",
    ellmaHint: "ellma, the personal goals assistant (opens in a new tab)",
    assmaHint: "assma, the project acquisition assistant (opens in a new tab)",
  },

  github: {
    label: "GitHub",
    name: "llmon on GitHub",
    dialogTitle: "llmon on GitHub",
    dialogBody: [
      "llmon is planned as an open-source learning planner built on Yappio.",
      "The project repository link will appear here when it is available.",
    ],
  },

  auth: {
    loginTitle: "Welcome back",
    signupTitle: "Start with llmon",
    signupLead: "Create your account to plan what you learn next.",
    username: "Your first name",
    email: "Email",
    password: "Password",
    passwordHint: "8–72 characters, including at least two symbols such as ! or #.",
    login: "Log in",
    signup: "Create account",
    toSignup: "New here? Create an account",
    toLogin: "Already have an account? Log in",
    loginFailed: "Email or password is incorrect.",
    signupFailed: "The account could not be created.",
    emailTaken: "An account with this email already exists.",
    passwordLength: "The password must have 8–72 characters.",
    passwordSpecial: "The password needs at least two symbols.",
    logout: "Log out",
    forgot: "Forgot your password?",
    backToLogin: "Back to log in",
    codeTitle: "One more step",
    codeLead:
      "Enter the 6-digit code from your authenticator app. Lost your phone? Use one of your backup codes.",
    code: "Code",
    codeFailed: "That code is not correct. Wait for the next one and try again.",
    tooMany: "Too many attempts. Please wait a few minutes and try again.",
    forgotTitle: "Reset your password",
    forgotLead:
      "Enter your email. If an account exists for it, llmon sends you a link to choose a new password.",
    forgotSend: "Send reset link",
    forgotSent:
      "If an account exists for this address, a link is on its way. It works once and for 30 minutes.",
    forgotUnavailable:
      "Reset by email is not available on this installation. Please ask the contact in the imprint to reset your password.",
    resetTitle: "Choose a new password",
    resetLead: "Saving signs you out everywhere. Then log in with the new password.",
    newPassword: "New password",
    repeatPassword: "Repeat new password",
    passwordMismatch: "The two passwords do not match.",
    resetSave: "Save new password",
    resetDone: "Your password is changed. Log in with the new one.",
    resetInvalid: "This link is no longer valid. Request a new one.",
  },

  nav: {
    label: "Workspace",
    dashboard: "Dashboard",
    skills: "Skills",
    education: "Education Plan",
    progress: "Progress",
    account: "Account",
    openMenu: "Open navigation",
    closeMenu: "Close navigation",
  },

  views: {
    dashboard: {
      title: "Dashboard",
      lead: "Your next learning session and the skills behind it.",
      emptyTitle: "Start with a project or your profile",
      emptyText:
        "Add a project brief or import your profile. llmon then suggests the skills to review and plan.",
      emptyAction: "Add project brief",
    },
    skills: {
      title: "Skills",
      lead: "Your experience, your learning goals and the evidence behind them.",
      emptyTitle: "No skills yet",
      emptyText:
        "Import your profile or add a project brief. Suggested skills appear here for you to confirm, learn or skip.",
      emptyAction: "Import skills",
    },
    education: {
      title: "Education Plan",
      lead: "Prioritised sessions that fit your weekly learning time.",
      emptyTitle: "No plan yet",
      emptyText:
        "Choose a learning goal on the Skills page and set your weekly time. Your sessions will appear here.",
      emptyAction: "Go to Skills",
    },
    progress: {
      title: "Progress",
      lead: "Finished sessions, learning time by skill and the evidence they produced.",
      emptyTitle: "Nothing logged yet",
      emptyText:
        "When you complete a session from your Education Plan, its time and evidence are recorded here.",
      emptyAction: "Open the Education Plan",
    },
    comingSoon: "This part of llmon is being built. It will be available in an upcoming version.",
  },

  common: {
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    close: "Close",
    loading: "Loading…",
    working: "Working…",
    retry: "Retry",
    error: "Something went wrong. Please try again.",
    offline: "Cannot reach the server.",
    sessionExpired: "Your session has expired. Please log in again.",
    theme: "Theme",
    themeToLight: "Switch to light theme",
    themeToDark: "Switch to dark theme",
    language: "Language",
    shortcuts: "Keyboard shortcuts",
    skipToContent: "Skip to content",
  },

  account: {
    title: "Your account",
    lead: "Keep your sign-in safe. Your learning plan depends on it.",
    profileTitle: "Profile",
    name: "Name",
    role: "Role",
    roles: { user: "User", admin: "Admin", root: "Root" },
    passwordTitle: "Password",
    passwordLead: "Changing it signs you out on your other devices.",
    currentPassword: "Current password",
    changePassword: "Change password",
    passwordChanged: "Password changed. Other devices are signed out.",
    wrongPassword: "The current password is not correct.",
    twoFactorTitle: "Two-factor sign-in",
    twoFactorLead:
      "Add a second step when you log in: a code from an authenticator app on your phone. Even with your password, nobody else gets in.",
    statusOn: "On",
    statusOff: "Off",
    enable: "Set up two-factor sign-in",
    confirmPassword: "First, confirm with your password",
    next: "Continue",
    scanTitle: "Scan this code",
    scanLead:
      "Open an authenticator app (for example Aegis, Google Authenticator or 1Password) and scan the QR code. No camera? Enter the key by hand.",
    qrLabel: "QR code for your authenticator app",
    manualKey: "Key",
    enterCode: "Then enter the 6-digit code the app shows",
    activate: "Switch on",
    enabled: "Two-factor sign-in is on.",
    backupTitle: "Save your backup codes",
    backupLead:
      "Each code works once when you can't reach your authenticator. They are shown only now, so keep them somewhere safe.",
    backupCopy: "Copy codes",
    backupCopied: "Copied.",
    backupDone: "I have saved them",
    backupLeft: (count: number) =>
      count === 1 ? "1 backup code left" : `${count} backup codes left`,
    disable: "Switch off",
    disableLead: "Enter your password and a current code to switch two-factor sign-in off.",
    disabled: "Two-factor sign-in is off.",
    deleteTitle: "Delete account",
    deleteLead:
      "This removes your account and everything in it: skills, plans, sessions and evidence. It cannot be undone.",
    deleteConfirm: "Confirm with your password",
    deleteAction: "Delete my account",
    deleted: "Your account has been deleted.",
  },

  mail: {
    recovery: {
      subject: "Reset your llmon password",
      body: (name: string, link: string, minutes: number) => [
        `Hi ${name},`,
        "you asked to reset your llmon password. Open this link to choose a new one:",
        link,
        `The link works once and for ${minutes} minutes. If you use two-factor sign-in, it stays on.`,
        "If this wasn't you, ignore this email. Your password stays as it is.",
      ],
    },
  },

  admin: {
    title: "llmon Admin",
    subtitle: "Administration",
    loginTitle: "Admin sign-in",
    noPermission: "This account has no admin rights.",
    refresh: "Refresh",
    tabs: { overview: "Overview", users: "Accounts" },
    privacyNote:
      "This panel shows accounts and totals only. Skills, plans, sessions and evidence stay private.",
    overview: {
      users: "Accounts",
      admins: "Admins",
      twoFactorUsers: "With two-factor sign-in",
      newUsersThisWeek: "New this week",
      activeUsersThisWeek: "Active this week",
      peopleTitle: "People",
    },
    system: {
      title: "System",
      version: "Version",
      mail: "Email",
      mailOn: "configured",
      mailOff: "not configured, so password reset by email is off",
    },
    users: {
      search: "Search name or email",
      count: (shown: number, total: number) => {
        const accounts = total === 1 ? "1 account" : `${total} accounts`;
        return shown === total ? accounts : `${shown} of ${accounts}`;
      },
      empty: "No accounts match.",
      name: "Name",
      email: "Email",
      role: "Role",
      twoFactor: "2FA",
      joined: "Joined",
      lastActive: "Last active",
      never: "never",
      you: "you",
      actions: "Actions",
      makeAdmin: "Make admin",
      makeUser: "Remove admin rights",
      resetTwoFactor: "Reset two-factor sign-in",
      sendRecovery: "Send password reset email",
      delete: "Delete account",
      confirmMakeAdmin: (name: string) =>
        `Give ${name} admin rights? Admins can manage every account.`,
      confirmMakeUser: (name: string) => `Remove admin rights from ${name}?`,
      confirmResetTwoFactor: (name: string) =>
        `Switch two-factor sign-in off for ${name}? Only do this when you are sure who is asking.`,
      confirmSendRecovery: (email: string) => `Send a password reset link to ${email}?`,
      deleteTitle: "Delete account",
      deleteLead:
        "This removes the account with all its skills, plans, sessions and evidence. It cannot be undone.",
      deleteConfirm: (email: string) => `Type ${email} to confirm`,
      roleChanged: "Role changed. The account has to log in again.",
      twoFactorReset: "Two-factor sign-in is switched off for this account.",
      recoverySent: "Password reset email sent.",
      deleted: "Account deleted.",
      mailUnavailable: "Email is not configured, or this account has no email address.",
      mailFailed: "The mail server did not accept the message.",
      notAllowed: "You are not allowed to change this account.",
    },
  },

  legal: {
    footer: {
      label: "Legal",
      privacy: "Data privacy",
      terms: "Terms and conditions",
      cookies: "Cookie settings",
      imprint: "Imprint",
      poweredBy: "Powered by",
    },
    back: "Back to llmon",
    updated: "Last updated: 26 November 2026",
    imprint: {
      title: "Imprint",
      lead: "Who runs llmon and how to reach us.",
      operator: "Operator",
      representative: "Represented by",
      contact: "Contact",
      email: "Email",
      phone: "Phone",
      register: "Register entry",
      vat: "VAT ID",
      missing:
        "The operator details for this installation are missing. llmon is in a closed test and is not offered to the public.",
      aboutTitle: "About this service",
      about:
        "llmon is an open-source personal learning planner built on Yappio by yappai. It is in an early test: free of charge, without guaranteed availability.",
    },
    privacy: {
      title: "Data privacy",
      lead: "This page says plainly what llmon stores, where, and why.",
      sections: [
        {
          title: "Who is responsible",
          body: [
            "The operator named in the imprint is responsible for processing your data. Use the contact details there for every privacy question or request.",
          ],
        },
        {
          title: "What llmon stores",
          body: [
            "Your account: first name, email address and a hashed password.",
            "If you switch on two-factor sign-in: the key of your authenticator app in encrypted form, and your backup codes as fingerprints only. If you ask for a password reset: a fingerprint of the reset link until it is used or expires after 30 minutes.",
            "Your learning content: skills, project requirements, learning goals, plans, sessions and evidence notes you add.",
            "We use this data only to provide llmon to you (Art. 6(1)(b) GDPR). There is no advertising, no analytics and no profiling.",
          ],
        },
        {
          title: "Where it is stored",
          body: [
            "Everything is stored on yappai's own server. Requests reach it through Cloudflare, which transports the encrypted connection and processes technical connection data such as your IP address on our behalf.",
            "Server logs with technical connection data are kept briefly to keep the service secure and working (Art. 6(1)(f) GDPR).",
          ],
        },
        {
          title: "Cookies and storage in your browser",
          body: [
            "llmon sets no cookies and uses no tracking. It uses your browser's local storage for your sign-in, language and theme, which are necessary for the app to work.",
          ],
        },
        {
          title: "How long data is kept",
          body: [
            "Your data is kept as long as your account exists. You can delete your account with all its data yourself under “Account”.",
            "llmon is in an early test. Data can be lost or reset when the data model changes; please do not keep the only copy of something important here.",
          ],
        },
        {
          title: "Email",
          body: [
            "llmon emails you only when a password reset is requested for your address. The message contains nothing but the reset link.",
          ],
        },
        {
          title: "Administration",
          body: [
            "The operator's administrators see your name, email address, role, whether two-factor sign-in is on, and when you joined and were last active. The admin panel does not show your skills, plans, sessions or evidence.",
            "On your request, administrators can switch off your two-factor sign-in, send you a password reset email, and delete your account with all its data.",
          ],
        },
        {
          title: "Your rights",
          body: [
            "You have the right to access, correct, delete, restrict and receive your data, and to object to processing. You can also complain to a data protection supervisory authority.",
          ],
        },
      ],
    },
    terms: {
      title: "Terms and conditions",
      lead: "The short version: llmon is a free early test. Use it kindly, and don't rely on it for anything critical.",
      sections: [
        {
          title: "The service",
          body: [
            "llmon helps you compare project requirements with your experience, plan learning sessions within your weekly time and keep evidence of what you learned. It is provided free of charge by the operator named in the imprint.",
          ],
        },
        {
          title: "Test status",
          body: [
            "llmon is an early version. Features can change or disappear, the service can be unavailable, and stored data can be reset without migration. There is no claim to availability or to a particular feature.",
          ],
        },
        {
          title: "Your account",
          body: [
            "You need an account with a valid email address and a password you keep to yourself. You can add two-factor sign-in under “Account”. The account is personal. Tell us if you think someone else is using it.",
          ],
        },
        {
          title: "Fair use",
          body: [
            "Use llmon for your own learning. Do not try to access other people's data or overload or attack the service. We may block accounts that do.",
          ],
        },
        {
          title: "Your content",
          body: [
            "Your skills, plans and evidence remain yours. We only process them to run llmon for you, as described under “Data privacy”.",
          ],
        },
        {
          title: "Liability",
          body: [
            "We are liable without limit for intent and gross negligence and for injury to life, body or health. Otherwise, because the service is free and in test operation, liability is limited to the extent the law allows.",
          ],
        },
        {
          title: "Ending and changes",
          body: [
            "You can stop using llmon and delete your account at any time. We can end the test or change these terms; the current version is always on this page.",
          ],
        },
      ],
    },
    storage: {
      title: "Cookie settings",
      lead: "llmon sets no cookies and uses no tracking. It only uses storage in your browser.",
      necessaryTitle: "Necessary",
      necessaryText: "Your sign-in, language and theme. Without these the app does not work.",
      alwaysOn: "Always on",
      trackingTitle: "Statistics and marketing",
      trackingText: "None. There is nothing to switch off.",
      never: "Not used",
    },
  },

  shortcuts: {
    title: "Keyboard shortcuts",
    hint: "Press ? anytime to see this list.",
    groups: [
      {
        title: "Navigate",
        list: [
          { combo: "1 – 4", label: "Dashboard, Skills, Education Plan, Progress" },
          { combo: "D", label: "Light / dark" },
          { combo: "?", label: "Keyboard shortcuts" },
          { combo: "Esc", label: "Close dialog" },
        ],
      },
    ],
  },

  dateLocale: "en-GB",
};

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? Widen<U>[]
      : T extends object
        ? { [K in keyof T]: Widen<T[K]> }
        : T;

export type Copy = Widen<typeof en>;
