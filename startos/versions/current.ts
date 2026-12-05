import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { hashPassword } from '../utils'

export const current = VersionInfo.of({
  version: '3.5.1:1',
  releaseNotes: {
    en_US:
      'Initial release. Set Admin Password has to run before Umami can start, and Set Tracker URL chooses the address Umami uses in tracking codes and in link and pixel URLs.',
    es_ES:
      'Versión inicial. La acción Establecer contraseña de administrador debe ejecutarse antes de que Umami pueda iniciarse, y Establecer URL del rastreador elige la dirección que Umami usa en los códigos de seguimiento y en las URL de enlaces y píxeles.',
    de_DE:
      'Erstveröffentlichung. „Administratorpasswort festlegen“ muss laufen, bevor Umami starten kann, und „Tracker-URL festlegen“ wählt die Adresse, die Umami in Tracking-Codes sowie in Link- und Pixel-URLs verwendet.',
    pl_PL:
      'Pierwsze wydanie. Akcję Ustaw hasło administratora trzeba uruchomić, zanim Umami będzie mogło wystartować, a Ustaw adres URL Trackera wybiera adres, którego Umami używa w kodach śledzenia oraz w adresach URL linków i pikseli.',
    fr_FR:
      'Version initiale. L’action Définir le mot de passe administrateur doit être exécutée avant le démarrage d’Umami, et Définir l’URL du traceur choisit l’adresse qu’Umami utilise dans les codes de suivi et dans les URL des liens et des pixels.',
  },
  migrations: {
    up: async ({ effects }) => {
      const store = await storeJson.read().once()
      if (!store) return
      const { adminPassword, ...rest } = store
      if (typeof adminPassword !== 'string') return
      await storeJson.write(effects, {
        ...rest,
        adminPasswordHash: hashPassword(adminPassword),
      })
    },
    down: IMPOSSIBLE,
  },
})
