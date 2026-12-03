import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.5.1:0',
  releaseNotes: {
    en_US:
      'Updated Umami to 3.5.1, with security fixes and funnel and goal improvements. Full release notes: https://github.com/umami-software/umami/releases/tag/v3.5.1',
    es_ES:
      'Umami actualizado a 3.5.1, con correcciones de seguridad y mejoras en embudos y objetivos. Notas de la versión completas: https://github.com/umami-software/umami/releases/tag/v3.5.1',
    de_DE:
      'Umami auf 3.5.1 aktualisiert, mit Sicherheitskorrekturen und Verbesserungen an Trichtern und Zielen. Vollständige Versionshinweise: https://github.com/umami-software/umami/releases/tag/v3.5.1',
    pl_PL:
      'Zaktualizowano Umami do 3.5.1, z poprawkami bezpieczeństwa i ulepszeniami lejków i celów. Pełne informacje o wydaniu: https://github.com/umami-software/umami/releases/tag/v3.5.1',
    fr_FR:
      'Umami mis à jour vers 3.5.1, avec des correctifs de sécurité et des améliorations des entonnoirs et des objectifs. Notes de version complètes : https://github.com/umami-software/umami/releases/tag/v3.5.1',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
