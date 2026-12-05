import type messages from '../../../messages/ko.json';

import type { Locale } from './routing';

// 메시지 키를 타입으로 검사한다. ko.json 이 기준이고, en.json 은 키가 같아야 한다 (scripts/check-messages.mts).
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
