import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { hashPassword } from '../utils'

export const current = VersionInfo.of({
  version: '3.5.1:1',
  releaseNotes: {
    en_US:
      'Tracking codes and link and pixel URLs in Umami now use your Tracker’s address. StartOS asks you to choose it with Set Tracker URL.',
    es_ES:
      'Los códigos de seguimiento y las URL de enlaces y píxeles de Umami ahora usan la dirección de tu rastreador. StartOS te pide que la elijas con Establecer URL del rastreador.',
    de_DE:
      'Tracking-Codes sowie Link- und Pixel-URLs in Umami verwenden jetzt die Adresse deines Trackers. StartOS bittet dich, sie mit „Tracker-URL festlegen“ zu wählen.',
    pl_PL:
      'Kody śledzenia oraz adresy URL linków i pikseli w Umami używają teraz adresu Twojego Trackera. StartOS poprosi Cię o wybranie go akcją Ustaw adres URL Trackera.',
    fr_FR:
      'Les codes de suivi et les URL des liens et des pixels d’Umami utilisent désormais l’adresse de votre traceur. StartOS vous demande de la choisir avec Définir l’URL du traceur.',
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
