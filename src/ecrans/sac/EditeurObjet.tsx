// Objet libre complet et modification d'un objet (maquette 6g, RM32) : Objet / Arme / Armure,
// base SRD, propriétés magiques (bonus, sauvegardes, dégâts en plus, résistances). Chargé à la demande.
import { rangerObjet } from '../../regles/combat'
import { useState } from 'react'
import { Bouton, Compteur, Feuille, Segmente } from '../../composants/ui'
import { Champ, Interrupteur, ListeDeroulante, PuceChoix } from '../../composants/formulaires'
import { useModifier } from '../../etat/magasin'
import { arme as armeRef, armes, armure as armureRef, armures } from '../../referentiel'
import type { Carac, ObjetMagique } from '../../referentiel/schemas'
import type { Magie, Personnage } from '../../donnees/personnage'
import { CARACS, NOM_CARAC } from '../../regles/caracteristiques'

type Objet = Personnage['objets'][number]
type Genre = 'objet' | 'arme' | 'armure'
export const TYPES_DEGATS = ['acide', 'contondant', 'feu', 'force', 'foudre', 'froid', 'nécrotique', 'perforant', 'poison', 'psychique', 'radiant', 'tonnerre', 'tranchant']
const kg = (t: string) => Number(t.replace(',', '.').replace(/[^\d.]/g, '')) || 0
const DES = ['1d4', '1d6', '1d8', '1d10', '1d12', '2d6']

// Ce que l'éditeur part de : un objet du sac, un objet magique du catalogue, ou rien (objet libre).
export type Depart = { objet: Objet } | { magique: ObjetMagique } | { libre: true }

function brouillonDe(d: Depart) {
  if ('objet' in d) {
    const o = d.objet
    const genre: Genre = o.ref && armeRef(o.ref) ? 'arme' : o.ref && armureRef(o.ref) ? 'armure' : 'objet'
    return { genre, base: genre === 'objet' ? '' : o.ref!, nom: o.nom, quantite: o.quantite, poids: String(o.poidsKg).replace('.', ','), prix: o.prix ?? '',
      description: o.description ?? '', place: o.place, magique: !!o.magie, magie: o.magie ?? {}, objetMagique: o.objetMagique }
  }
  if ('magique' in d) {
    const m = d.magique
    const genre: Genre = m.type === 'arme' ? 'arme' : m.type === 'armure' ? 'armure' : m.type === 'bouclier' ? 'armure' : 'objet'
    return { genre, base: m.type === 'bouclier' ? 'bouclier' : '', nom: m.nom, quantite: 1, poids: '', prix: '', description: '', place: 'sac' as const,
      magique: true, magie: (m.magie ?? {}) as Magie, objetMagique: m.id }
  }
  return { genre: 'objet' as Genre, base: '', nom: '', quantite: 1, poids: '', prix: '', description: '', place: 'sac' as const, magique: false, magie: {} as Magie, objetMagique: undefined as string | undefined }
}

// « Arme +1 » + Épée longue → « Épée longue +1 » ; « Armure de résistance » + Cotte de mailles → « Cotte de mailles de résistance ».
function nomAvecBase(nom: string, base: string): string {
  const m = nom.match(/^(Arme|Armure|Bouclier)( .*)$/)
  return m ? `${base}${m[2]}` : nom
}

export function EditeurObjet({ depart, onFermer, onFini }: { depart: Depart; onFermer: () => void; onFini?: () => void }) {
  const modifier = useModifier()
  const [b, setB] = useState(() => brouillonDe(depart))
  const maj = (x: Partial<typeof b>) => setB((v) => ({ ...v, ...x }))
  const majMagie = (x: Partial<Magie>) => setB((v) => ({ ...v, magie: { ...v.magie, ...x } }))
  const existant = 'objet' in depart ? depart.objet : null
  const nomOrigine = 'magique' in depart ? depart.magique.nom : null

  const bases = (b.genre === 'arme' ? armes.map((a) => ({ id: a.id, libelle: a.nom })) : armures.map((a) => ({ id: a.id, libelle: a.nom })))
    .sort((x, y) => x.libelle.localeCompare(y.libelle, 'fr'))
  const choisirBase = (id: string) => {
    const r = b.genre === 'arme' ? armeRef(id) : armureRef(id)
    if (!r) return
    const nom = nomOrigine ? nomAvecBase(nomOrigine, r.nom) : !b.nom || b.nom === (b.base && (armeRef(b.base) ?? armureRef(b.base))?.nom) ? r.nom : b.nom
    maj({ base: id, nom, poids: b.poids || String(kg(r.poids)).replace('.', ',') })
  }
  const sv = b.magie.sauvegardes ?? {}
  const majSv = (c: Carac, n: number) => majMagie({ sauvegardes: { ...sv, [c]: n } })
  const enPlus = b.magie.degatsEnPlus ?? []
  const res = b.magie.resistances ?? []
  const manque = !b.nom.trim() ? 'Donne-lui un nom.' : b.genre !== 'objet' && !b.base ? `Choisis ${b.genre === 'arme' ? 'l’arme' : 'l’armure'} de base.` : null

  const enregistrer = () => {
    if (manque) return
    const nettoie = (m: Magie): Magie | undefined => {
      const r: Magie = {}
      if (m.attaque && b.genre === 'arme') r.attaque = m.attaque
      if (m.degats && b.genre === 'arme') r.degats = m.degats
      if (m.ca) r.ca = m.ca
      const s = Object.fromEntries(Object.entries(m.sauvegardes ?? {}).filter(([, n]) => n))
      if (Object.keys(s).length) r.sauvegardes = s
      const d = (m.degatsEnPlus ?? []).filter((x) => x.de && x.type)
      if (d.length) r.degatsEnPlus = d
      if (m.resistances?.length) r.resistances = m.resistances
      return Object.keys(r).length ? r : undefined
    }
    const magie = b.magique ? nettoie(b.magie) : undefined
    const ref = b.genre === 'objet' ? (existant?.ref && !armeRef(existant.ref) && !armureRef(existant.ref) ? existant.ref : null) : b.base
    const o: Objet = {
      id: existant?.id ?? `o_${crypto.randomUUID().slice(0, 8)}`, ref, nom: b.nom.trim(), quantite: b.quantite, place: b.place, poidsKg: kg(b.poids),
      ...(b.prix.trim() ? { prix: b.prix.trim() } : {}), ...(b.description.trim() ? { description: b.description.trim() } : {}),
      ...(b.objetMagique ? { objetMagique: b.objetMagique } : {}), ...(magie ? { magie } : {}),
    }
    // Équiper une arme l'épingle sur Combat, la ranger dans le sac la désépingle.
    modifier((p) => {
      const q = { ...p, objets: existant ? p.objets.map((x) => (x.id === o.id ? o : x)) : [...p.objets, o] }
      return !existant || existant.place !== o.place ? rangerObjet(q, o.id, o.place) : q
    })
    ;(onFini ?? onFermer)()
  }

  return (
    <Feuille titre={existant ? `Modifier : ${existant.nom}` : nomOrigine ?? 'Objet libre'} sousTitre={'magique' in depart ? depart.magique.categorie : undefined} onFermer={onFermer}
      pied={<Bouton variante="plein" large desactive={!!manque} onClick={enregistrer}>{manque ?? (existant ? 'Enregistrer' : 'Ajouter au sac')}</Bouton>}>
      <Segmente libelle="Type" valeur={b.genre} onChange={(genre) => maj({ genre, base: genre === 'armure' && 'magique' in depart && depart.magique.type === 'bouclier' ? 'bouclier' : '' })}
        options={[{ id: 'objet', libelle: 'Objet' }, { id: 'arme', libelle: 'Arme' }, { id: 'armure', libelle: 'Armure' }]} />
      {b.genre !== 'objet' && (
        <ListeDeroulante libelle={b.genre === 'arme' ? 'Arme de base (SRD)' : 'Armure ou bouclier de base (SRD)'} valeur={b.base} onChange={choisirBase} options={bases}
          aide="J’en reprends les dégâts ou la CA, et les propriétés." />
      )}
      <Champ libelle="Nom" valeur={b.nom} onChange={(nom) => maj({ nom })} exemple="Ex. : corde de chanvre" />
      <div className="champ-ligne"><span>Quantité</span><Compteur libelle="Quantité" valeur={b.quantite} min={1} onChange={(quantite) => maj({ quantite })} /></div>
      <div className="grille-2">
        <Champ libelle="Poids (l’unité)" valeur={b.poids} onChange={(poids) => maj({ poids })} unite="kg" type="number" />
        <Champ libelle="Prix" valeur={b.prix} onChange={(prix) => maj({ prix })} exemple="Ex. : 15 po" />
      </div>
      <Segmente libelle="Où le ranger" valeur={b.place} onChange={(place) => maj({ place })} options={[{ id: 'equipe', libelle: 'Équipé' }, { id: 'sac', libelle: 'Dans le sac' }]} />
      <Champ libelle="Description (facultatif)" valeur={b.description} onChange={(description) => maj({ description })} long />

      <div className="zone-magie">
        <Interrupteur titre="Propriétés magiques" consequence="Comptées tant que l’objet est équipé" actif={b.magique} onChange={(magique) => maj({ magique })}>
          {b.genre === 'arme' && (
            <>
              <div className="champ-ligne"><span>Bonus d’attaque</span><Compteur libelle="Bonus d’attaque" valeur={b.magie.attaque ?? 0} min={0} max={5} format={(n) => `+${n}`} onChange={(attaque) => majMagie({ attaque })} /></div>
              <div className="champ-ligne"><span>Bonus de dégâts</span><Compteur libelle="Bonus de dégâts" valeur={b.magie.degats ?? 0} min={0} max={5} format={(n) => `+${n}`} onChange={(degats) => majMagie({ degats })} /></div>
            </>
          )}
          <div className="champ-ligne"><span>Bonus de CA</span><Compteur libelle="Bonus de CA" valeur={b.magie.ca ?? 0} min={0} max={5} format={(n) => `+${n}`} onChange={(ca) => majMagie({ ca })} /></div>
          <h4 className="sous-titre">Jets de sauvegarde</h4>
          <div className="grille-sauvegardes">
            {CARACS.map((c) => (
              <div key={c} className="champ-ligne"><span>{NOM_CARAC[c]}</span><Compteur libelle={`Bonus de sauvegarde ${NOM_CARAC[c]}`} valeur={sv[c] ?? 0} min={0} max={5} format={(n) => `+${n}`} onChange={(n) => majSv(c, n)} /></div>
            ))}
          </div>
          <button className="lien" onClick={() => { const n = Math.max(1, ...CARACS.map((c) => sv[c] ?? 0)); majMagie({ sauvegardes: Object.fromEntries(CARACS.map((c) => [c, n])) }) }}>
            Même bonus pour les 6
          </button>
          <h4 className="sous-titre">Dégâts en plus</h4>
          {enPlus.map((d, i) => (
            <div key={i} className="ligne-degats">
              <ListeDeroulante libelle="Dé" valeur={d.de} options={DES.map((x) => ({ id: x, libelle: x }))}
                onChange={(de) => majMagie({ degatsEnPlus: enPlus.map((x, k) => (k === i ? { ...x, de } : x)) })} />
              <ListeDeroulante libelle="Type" valeur={d.type} options={TYPES_DEGATS.map((x) => ({ id: x, libelle: x }))}
                onChange={(type) => majMagie({ degatsEnPlus: enPlus.map((x, k) => (k === i ? { ...x, type } : x)) })} />
              <button className="rond" aria-label="Retirer ces dégâts" onClick={() => majMagie({ degatsEnPlus: enPlus.filter((_, k) => k !== i) })}>×</button>
            </div>
          ))}
          <button className="lien" onClick={() => majMagie({ degatsEnPlus: [...enPlus, { de: '1d6', type: 'feu' }] })}>+ Ajouter des dégâts en plus</button>
          <h4 className="sous-titre">Résistances</h4>
          {'magique' in depart && depart.magique.resistanceAuChoix && <p className="doux">Cet objet donne la résistance à un type de dégâts : choisis-le.</p>}
          <div className="puces-choix">
            {TYPES_DEGATS.map((t) => (
              <PuceChoix key={t} libelle={t} etat={res.includes(t) ? 'cochee' : 'libre'}
                onClick={() => majMagie({ resistances: res.includes(t) ? res.filter((x) => x !== t) : [...res, t] })} />
            ))}
          </div>
        </Interrupteur>
      </div>
      {'magique' in depart && !depart.magique.magie && !depart.magique.resistanceAuChoix && (
        <p className="doux">Je ne préremplis que les bonus fixes. Lis le texte de l’objet et règle ici ce qui compte pour toi.</p>
      )}
    </Feuille>
  )
}
