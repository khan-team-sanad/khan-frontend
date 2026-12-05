/**
 * Page chunks that can be fetched ahead of a click (hover, focus, touch), so a tap on a
 * card does not wait for the page's code. AppRoutes lazy-loads the same functions.
 */
export const loadToolPage = () => import('@/pages/public/ToolPage');
export const loadPackagePage = () => import('@/pages/public/PackagePage');
