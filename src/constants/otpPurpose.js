import { defineEnum } from './defineEnum';

/** OTP purposes (C67, G1). */
export const OTP_PURPOSE = defineEnum({
  REGISTER: 'تسجيل',
  RESET: 'استعادة كلمة السر',
});
