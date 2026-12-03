import { sdk } from '../sdk'
import { setAdminPassword } from './setAdminPassword'
import { trackerUrl } from './setTrackerUrl'

export const actions = sdk.Actions.of()
  .addAction(setAdminPassword)
  .addAction(trackerUrl.action)
