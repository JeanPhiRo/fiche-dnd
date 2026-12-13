// Installation guidée (analyse technique, Stockage) : bouton « Installer l'app » quand le navigateur le permet,
// sinon la marche à suivre selon le cas.
import { useEffect, useState } from 'react'

type InvitationInstallation = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

const estInstallee = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export function Installer() {
  const [invitation, setInvitation] = useState<InvitationInstallation | null>(null)
  const [installee, setInstallee] = useState(estInstallee())

  useEffect(() => {
    const prete = (e: Event) => { e.preventDefault(); setInvitation(e as InvitationInstallation) }
    const faite = () => { setInstallee(true); setInvitation(null) }
    addEventListener('beforeinstallprompt', prete)
    addEventListener('appinstalled', faite)
    return () => { removeEventListener('beforeinstallprompt', prete); removeEventListener('appinstalled', faite) }
  }, [])

  if (installee) return <p className="note">L'app est installée sur ce téléphone.</p>
  if (invitation)
    return (
      <button className="installer" onClick={async () => { await invitation.prompt(); const r = await invitation.userChoice; if (r.outcome === 'accepted') setInvitation(null) }}>
        Installer l'app sur l'écran d'accueil
      </button>
    )
  const ua = navigator.userAgent
  const integre = /; wv\)|FBAN|FBAV|Instagram|Line\/|GSA\//.test(ua)
  return (
    <p className="note">
      {integre
        ? 'Tu es dans le navigateur intégré d’une autre app : ouvre ce lien dans Chrome (menu ⋮ › « Ouvrir dans Chrome ») pour pouvoir l’installer.'
        : /iPhone|iPad/.test(ua)
          ? 'Sur iPhone : bouton Partager › « Sur l’écran d’accueil ».'
          : 'Dans Chrome : menu ⋮ en haut à droite › « Installer l’application » (ou « Ajouter à l’écran d’accueil » › « Installer »).'}
    </p>
  )
}
