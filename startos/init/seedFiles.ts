import { utils } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { getRandomPassword } from '../utils'

export const seedFiles = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().once()
  await storeJson.merge(effects, {
    postgresPassword: store?.postgresPassword || getRandomPassword(),
    appSecret:
      store?.appSecret ||
      utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 64 }),
    twoFactorEncryptionKey:
      store?.twoFactorEncryptionKey ||
      utils.getDefaultString({ charset: 'a-f,0-9', len: 64 }),
  })
})
