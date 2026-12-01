import { defineEnum } from './defineEnum';

/** Damage assessed per tool on return (C23). */
export const DAMAGE_LEVEL = defineEnum({
  NONE: 'سليمة',
  MINOR: 'ضرر بسيط',
  MAJOR: 'ضرر كبير',
});
