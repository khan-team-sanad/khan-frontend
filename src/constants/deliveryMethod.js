import { defineEnum } from './defineEnum';

/** How the tools reach the customer (C4, C50). */
export const DELIVERY_METHOD = defineEnum({
  PICKUP: 'استلام من المقر',
  DELIVERY: 'توصيل',
});
