'use client'

// Coreloom UI — i18n, cut down to the texts this app's components read (the whole file is 67 kB
// gzipped). Same API as upstream: when a new component needs a group, copy it from there.
import * as React from 'react'

type Text = React.ReactNode

const en = {
  common: {
    close: 'Close',
    cancel: 'Cancel',
    loading: 'Loading',
    noResults: 'No results.',
    menu: 'Menu',
    openMenu: 'Open menu',
  },
  form: {
    errorTitle: 'Couldn’t save',
    invalidFields: (n: number) =>
      n === 1 ? '1 field needs attention.' : `${n} fields need attention.`,
  },
  settings: {
    title: 'Settings',
    sections: 'Settings sections',
    save: 'Save changes',
    dangerZone: 'Danger zone',
    typeToConfirm: (name: Text): Text => (
      <>
        Type <span className="font-mono text-foreground">{name}</span> to confirm
      </>
    ),
    cannotUndo: 'This can’t be undone.',
  },
  appShell: {
    search: 'Search or jump to…',
    workspaces: 'Workspaces',
    newWorkspace: 'New workspace',
    logOut: 'Log out',
  },
  breadcrumb: { label: 'Breadcrumb', more: 'More' },
  command: { title: 'Command palette', description: 'Search for a command to run.' },
  commandMenu: {
    trigger: 'Search…',
    placeholder: 'Type a command or search…',
    empty: 'No results found.',
    askAi: (query: string) => `Ask AI: “${query}”`,
    searching: 'Searching…',
    failed: 'The search didn’t work. Try again.',
    found: (count: number) => (count === 1 ? '1 result found' : `${count} results found`),
  },
  kanban: {
    moveTo: 'Move to',
    actions: (title: string) => `Actions for ${title}`,
    dragHandle: (title: string) => `Move ${title}`,
    limit: (count: string, limit: string) => `${count} of ${limit}`,
    empty: 'Drop cards here',
    instructions:
      'To pick up a card, press Space or Enter. Use the arrow keys to move it, Space or Enter to drop it, Escape to cancel.',
    roleDescription: 'draggable',
    picked: (title: string, column: string) => `Picked up ${title} in ${column}.`,
    over: (title: string, column: string, position: number) =>
      `${title} is over ${column}, position ${position}.`,
    dropped: (title: string, column: string, position: number) =>
      `${title} dropped in ${column}, position ${position}.`,
    cancelled: (title: string) => `Moving ${title} cancelled.`,
    moved: (title: string, column: string) => `${title} moved to ${column}.`,
  },
  dataTable: { scrollable: 'Table, scrollable' },
  display: { timeline: { label: 'Activity' } },
  ai: {
    code: {
      copy: 'Copy code',
      language: (lang: string) => `${lang} code`,
      done: 'Done',
      todo: 'To do',
      image: 'Image',
    },
  },
  tags: {
    placeholder: 'Add a tag…',
    remove: (tag: string) => `Remove ${tag}`,
    added: (tag: string) => `${tag} added`,
    removed: (tag: string) => `${tag} removed`,
  },
  sidebar: {
    toggle: 'Toggle sidebar',
    title: 'Sidebar',
    description: 'Displays the mobile sidebar.',
  },
  theme: {
    toLight: 'Switch to light theme',
    toDark: 'Switch to dark theme',
    light: 'Light theme',
    dark: 'Dark theme',
    menu: 'Theme',
    lightOption: 'Light',
    darkOption: 'Dark',
    systemOption: 'System',
    accent: 'Accent colour',
    accents: { cyan: 'Cyan', blue: 'Blue', violet: 'Violet', amber: 'Amber', rose: 'Rose' },
  },
}

type Messages = typeof en
type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends (...args: never[]) => unknown
    ? T[K]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K]
}

const fr: Messages = {
  common: {
    close: 'Fermer',
    cancel: 'Annuler',
    loading: 'Chargement',
    noResults: 'Aucun résultat.',
    menu: 'Menu',
    openMenu: 'Ouvrir le menu',
  },
  form: {
    errorTitle: 'Enregistrement impossible',
    invalidFields: (n: number) =>
      n === 1 ? '1 champ est à corriger.' : `${n} champs sont à corriger.`,
  },
  settings: {
    title: 'Paramètres',
    sections: 'Sections des paramètres',
    save: 'Enregistrer',
    dangerZone: 'Zone de danger',
    typeToConfirm: (name) => (
      <>
        Saisissez <span className="font-mono text-foreground">{name}</span> pour confirmer
      </>
    ),
    cannotUndo: 'Cette action est irréversible.',
  },
  appShell: {
    search: 'Rechercher ou aller à…',
    workspaces: 'Espaces de travail',
    newWorkspace: 'Nouvel espace de travail',
    logOut: 'Se déconnecter',
  },
  breadcrumb: { label: 'Fil d’Ariane', more: 'Plus' },
  command: { title: 'Palette de commandes', description: 'Rechercher une commande à lancer.' },
  commandMenu: {
    trigger: 'Rechercher…',
    placeholder: 'Tapez une commande ou recherchez…',
    empty: 'Aucun résultat.',
    askAi: (query) => `Demander à l’IA : « ${query} »`,
    searching: 'Recherche en cours…',
    failed: 'La recherche n’a pas fonctionné. Réessayez.',
    found: (count) => (count > 1 ? `${count} résultats trouvés` : `${count} résultat trouvé`),
  },
  kanban: {
    moveTo: 'Déplacer vers',
    actions: (title) => `Actions pour ${title}`,
    dragHandle: (title) => `Déplacer ${title}`,
    limit: (count, limit) => `${count} sur ${limit}`,
    empty: 'Déposez des cartes ici',
    instructions:
      'Pour prendre une carte, appuyez sur Espace ou Entrée. Déplacez-la avec les flèches, déposez-la avec Espace ou Entrée, annulez avec Échap.',
    roleDescription: 'déplaçable',
    picked: (title, column) => `${title} prise dans ${column}.`,
    over: (title, column, position) => `${title} au-dessus de ${column}, position ${position}.`,
    dropped: (title, column, position) => `${title} déposée dans ${column}, position ${position}.`,
    cancelled: (title) => `Déplacement de ${title} annulé.`,
    moved: (title, column) => `${title} déplacée vers ${column}.`,
  },
  dataTable: { scrollable: 'Tableau, défilant' },
  display: { timeline: { label: 'Activité' } },
  ai: {
    code: {
      copy: 'Copier le code',
      language: (lang) => `Code ${lang}`,
      done: 'Fait',
      todo: 'À faire',
      image: 'Image',
    },
  },
  tags: {
    placeholder: 'Ajouter une étiquette…',
    remove: (tag) => `Retirer ${tag}`,
    added: (tag) => `${tag} ajouté`,
    removed: (tag) => `${tag} retiré`,
  },
  sidebar: {
    toggle: 'Afficher ou masquer la barre latérale',
    title: 'Barre latérale',
    description: 'Affiche la barre latérale sur mobile.',
  },
  theme: {
    toLight: 'Passer au thème clair',
    toDark: 'Passer au thème sombre',
    light: 'Thème clair',
    dark: 'Thème sombre',
    menu: 'Thème',
    lightOption: 'Clair',
    darkOption: 'Sombre',
    systemOption: 'Système',
    accent: 'Couleur d’accent',
    accents: { cyan: 'Cyan', blue: 'Bleu', violet: 'Violet', amber: 'Ambre', rose: 'Rose' },
  },
}

const builtIn: Record<string, Messages> = { en, fr }

function merge<T>(base: T, over: DeepPartial<T> | undefined): T {
  if (!over) return base
  const out = { ...base } as Record<string, unknown>
  for (const [k, v] of Object.entries(over)) {
    const b = (base as Record<string, unknown>)[k]
    out[k] =
      v && typeof v === 'object' && !React.isValidElement(v) && b && typeof b === 'object'
        ? merge(b, v)
        : v
  }
  return out as T
}

/** A date-fns locale (`import { fr } from "date-fns/locale"`), passed to Calendar and DatePicker. */
type DateLocale = { code?: string } & object

interface CoreloomI18n {
  locale: string
  messages: Messages
  dateLocale?: DateLocale
  /** Formats a number for the locale (row counts, pages). */
  formatNumber: (n: number) => string
}

const fallback: CoreloomI18n = {
  locale: 'en',
  messages: en,
  formatNumber: (n) => new Intl.NumberFormat('en').format(n),
}
const I18nContext = React.createContext<CoreloomI18n>(fallback)

function CoreloomI18nProvider({
  locale = 'en',
  messages,
  dateLocale,
  children,
}: {
  /** BCP 47 tag: "fr", "fr-CA", "en-GB"… Picks the built-in messages by language (en or fr). */
  locale?: string
  /** A full dictionary for another language, or overrides for single strings. */
  messages?: DeepPartial<Messages>
  dateLocale?: DateLocale
  children: React.ReactNode
}) {
  const value = React.useMemo<CoreloomI18n>(() => {
    const base = builtIn[locale.toLowerCase().split('-')[0]] ?? en
    const nf = new Intl.NumberFormat(locale)
    return {
      locale,
      messages: merge(base, messages),
      dateLocale,
      formatNumber: (n) => nf.format(n),
    }
  }, [locale, messages, dateLocale])
  return <I18nContext value={value}>{children}</I18nContext>
}

/** The current messages, locale and date-fns locale. English when there's no provider. */
function useCoreloomI18n() {
  return React.use(I18nContext)
}

export {
  CoreloomI18nProvider,
  type DateLocale,
  type DeepPartial,
  en,
  fr,
  type Messages,
  useCoreloomI18n,
}
