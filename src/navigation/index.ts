/*
 * @neetechs/ui/navigation: the shared navigation engine. Framework-free;
 * framework adapters (Angular in @neetechs/angular/navigation) wrap it.
 */
export type {
  NtNavActionHandler,
  NtNavActionInput,
  NtNavActionNode,
  NtNavActivation,
  NtNavBadge,
  NtNavBadgeTone,
  NtNavCondition,
  NtNavContainerNode,
  NtNavContext,
  NtNavDividerInput,
  NtNavDividerNode,
  NtNavEntryNode,
  NtNavGroupInput,
  NtNavGroupNode,
  NtNavIssue,
  NtNavIssueCode,
  NtNavItemInput,
  NtNavItemPatch,
  NtNavLinkInput,
  NtNavLinkNode,
  NtNavLinkTarget,
  NtNavNavigateEvent,
  NtNavNode,
  NtNavRegionConfig,
  NtNavRegionMode,
  NtNavRegionView,
  NtNavRouteInput,
  NtNavRouteNode,
  NtNavRouter,
  NtNavSectionInput,
  NtNavSectionNode,
  NtNavView,
  NtNavVisibility,
} from './types.js';
export { ntCheckNavHref, ntIsValidNavRoute, ntNormalizeNavPath, type NtNavHrefCheck } from './url.js';
export {
  NT_NAV_DEFAULT_MAX_DEPTH,
  NT_NAV_MAX_ITEMS,
  ntNormalizeNavigation,
  ntValidateNavigation,
  type NtNavNormalizeOptions,
  type NtNavNormalizeResult,
} from './normalize.js';
export { NT_NAV_REGION_MODES, ntComposeNavigation, type NtNavComposition } from './compose.js';
export { ntMatchNavigation, ntNavRouteMatches, type NtNavMatch } from './matching.js';
export { NT_NAV_GUEST_CONTEXT, ntIsNavVisible, ntNavContext } from './visibility.js';
export { ntCreateNavRegistry, type NtNavRegistry } from './registry.js';
export { NT_NAV_BUILT_IN_ICONS, ntCreateNavIconRegistry, ntSanitizeNavIcon, type NtNavIconRegistry } from './icons.js';
export {
  ntCreateNavigation,
  type NtNavActivationResult,
  type NtNavEvents,
  type NtNavigationConfig,
  type NtNavigationEngine,
  type NtNavigationOptions,
  type NtNavInsertOptions,
} from './engine.js';
export {
  NT_NAV_RENDER_LABELS,
  ntNavBadgeText,
  ntRenderNavBadge,
  ntRenderNavBar,
  ntRenderNavBreadcrumb,
  ntRenderNavMenu,
  ntRenderNavTree,
  type NtNavBreadcrumbOptions,
  type NtNavItemParts,
  type NtNavRenderLabels,
  type NtNavRenderOptions,
  type NtNavTreeOptions,
  type NtNavTreeVariant,
  type NtNavDensity,
} from './render.js';
export { ntCreateNavKeyboard, type NtNavKeyboardController, type NtNavKeyboardOptions, type NtNavKeyboardSelectors } from './keyboard.js';
export {
  ntMountNavContextMenu,
  ntMountNavigation,
  type NtMountNavigationOptions,
  type NtNavContextMenu,
  type NtNavContextMenuOptions,
  type NtNavigationMount,
  type NtNavPresentation,
} from './mount.js';
export { ntFromHeaderNavigation, ntToHeaderNavigation } from './header-adapter.js';
