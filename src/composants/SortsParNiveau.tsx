// Les sorts toujours préparés d'une option (terrain du druide), une ligne par niveau de classe.
import { sort } from '../referentiel'
import type { SortsParNiveau as Sorts } from '../regles/terrain'

export function SortsParNiveau({ sorts }: { sorts: Sorts }) {
  return <>{sorts.map((s) => <p key={s.niveau}><b>Niveau {s.niveau} :</b> {s.ids.map((id) => sort(id)?.nom ?? id).join(', ')}</p>)}</>
}
