import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { trackerHostId, trackerInterfaceId } from '../utils'

export const trackerUrl = sdk.setupPrimaryUrl({
  id: 'set-tracker-url',
  hostId: trackerHostId,
  interfaceId: trackerInterfaceId,
  metadata: {
    name: i18n('Set Tracker URL'),
    description: i18n(
      'Choose the Tracker address Umami puts in tracking codes and in link and pixel URLs. Umami restarts to apply it.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  },
  field: { name: i18n('URL'), description: null },
  ssl: true,
  get: storeJson.read((s) => s.trackerUrl),
  set: (effects, url) => storeJson.merge(effects, { trackerUrl: url }),
})
