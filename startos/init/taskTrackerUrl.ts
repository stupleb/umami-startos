import { trackerUrl } from '../actions/setTrackerUrl'
import { i18n } from '../i18n'

export const taskTrackerUrl = trackerUrl.setupTask('important', {
  reason: i18n(
    'Choose the Tracker address Umami shows in tracking codes and in link and pixel URLs',
  ),
})
