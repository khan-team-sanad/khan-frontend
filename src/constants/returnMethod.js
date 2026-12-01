import { defineEnum } from './defineEnum';

/** How the tools come back (C49, C50). */
export const RETURN_METHOD = defineEnum({
  SELF: 'أعيدها بنفسي',
  COLLECTION: 'يستلمها السائق',
});
