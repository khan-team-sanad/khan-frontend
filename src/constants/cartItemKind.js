import { defineEnum } from './defineEnum';

/** Kind of a cart line and of a CheckoutInput item (docs/api-contract.md §3.3). */
export const CART_ITEM_KIND = defineEnum({
  TOOL: 'أداة',
  PACKAGE: 'باقة',
});
