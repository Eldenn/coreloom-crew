export type Locale = 'en' | 'fr'

const en = {
  language: 'Français',
  version: (version: string) => `Version ${version}`,
  home: {
    title: 'Coreloom Crew',
    description: 'It is running. Projects and tasks arrive with the next versions.',
  },
  unreachable: {
    title: 'Coreloom Crew does not answer',
    description: 'It may be starting, or stopped. Wait a moment, then try again.',
    retry: 'Try again',
  },
  notFound: {
    title: 'Page not found',
    description: 'This address does not lead anywhere in Coreloom Crew.',
    back: 'Back to the home page',
  },
}

export type Messages = typeof en

const fr: Messages = {
  language: 'English',
  version: (version) => `Version ${version}`,
  home: {
    title: 'Coreloom Crew',
    description:
      'Tout fonctionne. Les projets et les tâches arrivent avec les prochaines versions.',
  },
  unreachable: {
    title: 'Coreloom Crew ne répond pas',
    description: 'Il démarre peut-être, ou il est arrêté. Attendez un instant, puis réessayez.',
    retry: 'Réessayer',
  },
  notFound: {
    title: 'Page introuvable',
    description: 'Cette adresse ne mène nulle part dans Coreloom Crew.',
    back: 'Revenir à l’accueil',
  },
}

export const MESSAGES: Record<Locale, Messages> = { en, fr }
