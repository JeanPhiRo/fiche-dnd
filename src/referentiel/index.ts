// Le référentiel SRD 5.2.1 FR, livré avec l'app, en lecture seule.
import sortsJson from '../../referentiel/sorts.json'
import armesJson from '../../referentiel/armes.json'
import armuresJson from '../../referentiel/armures.json'
import etatsJson from '../../referentiel/etats.json'
import aptitudesJson from '../../referentiel/aptitudes-clerc.json'
import competencesJson from '../../referentiel/competences.json'
import textesJson from '../../referentiel/textes.json'
import originesJson from '../../referentiel/origines.json'
import clercJson from '../../referentiel/classes/clerc.json'
import type { Arme, Armure, Classe, Sort, TexteSort } from './schemas'

export const sorts = sortsJson as Sort[]
export const armes = armesJson as Arme[]
export const armures = armuresJson as Armure[]
export const etats = etatsJson as { id: string; nom: string; texte: string }[]
export const aptitudes = aptitudesJson as { id: string; niveau: number; nom: string; sousClasse?: string; texte: string }[]
export const competences = competencesJson as { id: string; nom: string; carac: 'for' | 'dex' | 'con' | 'int' | 'sag' | 'cha'; description: string }[]
export const textes = textesJson as Record<string, string>
export const origines = originesJson
export const classes: Record<string, Classe> = { clerc: clercJson as Classe }

const index = <T extends { id: string }>(liste: T[]) => new Map(liste.map((x) => [x.id, x]))
const parId = { sorts: index(sorts), armes: index(armes), armures: index(armures) }
export const sort = (id: string) => parId.sorts.get(id)
export const arme = (id: string) => parId.armes.get(id)
export const armure = (id: string) => parId.armures.get(id)

// Le texte des sorts (60 % du référentiel) n'est chargé qu'à la première ouverture d'un sort.
let textesSorts: Promise<Record<string, TexteSort>> | null = null
export const chargerTextesSorts = () =>
  (textesSorts ??= import('../../referentiel/sorts-textes.json').then((m) => m.default as Record<string, TexteSort>))
export const texteSort = async (id: string) => (await chargerTextesSorts())[id]
