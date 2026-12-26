export type Locale = 'en' | 'fr'

const en = {
  brand: 'Coreloom Crew',
  tagline: 'Projects and tasks',
  language: 'Language',
  menu: 'Menu',
  /** For someone whose account has neither a name nor an email. */
  nameless: 'My account',
  version: (version: string) => `Version ${version}`,
  signIn: {
    title: 'Sign in',
    description: 'One account opens all your Coreloom apps.',
    submit: 'Continue with your Coreloom account',
    errorTitle: 'You are not signed in',
    errors: {
      cancelled: 'The sign-in was cancelled.',
      expired: 'This sign-in has expired. Try again.',
      failed: 'Coreloom Auth did not answer as expected. Try again.',
    },
  },
  signOutFailed: {
    title: 'You are still signed in',
    description: 'Coreloom Crew did not answer. Try to sign out again.',
  },
  projects: {
    title: 'Projects',
    emptyTitle: 'No projects yet',
    emptyDescription: 'You will create them here, with the next version of Coreloom Crew.',
  },
  unreachable: {
    title: 'Coreloom Crew does not answer',
    description: 'It may be starting, or stopped. Wait a moment, then try again.',
  },
  broken: {
    title: 'This page could not be shown',
    description: 'Something went wrong in Coreloom Crew. Try again, or reload the page.',
  },
  retry: 'Try again',
  notFound: {
    title: 'Page not found',
    description: 'This address does not lead anywhere in Coreloom Crew.',
    back: 'Back to the home page',
  },
}

export type Messages = typeof en

const fr: Messages = {
  brand: 'Coreloom Crew',
  tagline: 'Projets et tâches',
  language: 'Langue',
  menu: 'Menu',
  nameless: 'Mon compte',
  version: (version) => `Version ${version}`,
  signIn: {
    title: 'Se connecter',
    description: 'Un seul compte ouvre toutes vos applications Coreloom.',
    submit: 'Continuer avec votre compte Coreloom',
    errorTitle: 'Vous n’êtes pas connecté',
    errors: {
      cancelled: 'La connexion a été annulée.',
      expired: 'Cette connexion a expiré. Réessayez.',
      failed: 'Coreloom Auth n’a pas répondu comme prévu. Réessayez.',
    },
  },
  signOutFailed: {
    title: 'Vous êtes toujours connecté',
    description: 'Coreloom Crew n’a pas répondu. Essayez encore de vous déconnecter.',
  },
  projects: {
    title: 'Projets',
    emptyTitle: 'Aucun projet pour l’instant',
    emptyDescription: 'Vous les créerez ici, avec la prochaine version de Coreloom Crew.',
  },
  unreachable: {
    title: 'Coreloom Crew ne répond pas',
    description: 'Il démarre peut-être, ou il est arrêté. Attendez un instant, puis réessayez.',
  },
  broken: {
    title: 'Cette page n’a pas pu s’afficher',
    description: 'Quelque chose a échoué dans Coreloom Crew. Réessayez, ou rechargez la page.',
  },
  retry: 'Réessayer',
  notFound: {
    title: 'Page introuvable',
    description: 'Cette adresse ne mène nulle part dans Coreloom Crew.',
    back: 'Revenir à l’accueil',
  },
}

export const MESSAGES: Record<Locale, Messages> = { en, fr }
