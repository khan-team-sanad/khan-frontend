/**
 * Local ESLint rules for the Khan frontend. Kept in-repo to avoid adding packages
 * outside CLAUDE.md §3.1.
 *
 * - jsx-uses-vars: marks identifiers referenced in JSX as used, so core
 *   `no-unused-vars` does not report components that are only used in JSX.
 * - no-physical-direction: forbids physical-direction Tailwind classes (§4.2).
 * - no-hex-colors: forbids raw hex colours in components/pages (R9).
 */

const PHYSICAL_DIRECTION =
  /(^|[\s"'`:])-?(ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|scroll-ml|scroll-mr|scroll-pl|scroll-pr)-[\w[]|(^|[\s"'`:])(text-left|text-right|float-left|float-right|clear-left|clear-right|border-l|border-r)(?=$|[\s"'`])/;

const HEX_COLOR = /#[0-9a-fA-F]{3,8}\b/;

function stringValues(node) {
  if (node.type === 'Literal' && typeof node.value === 'string') return [node.value];
  if (node.type === 'TemplateLiteral') return node.quasis.map((q) => q.value.cooked ?? '');
  return [];
}

const jsxUsesVars = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    const source = context.sourceCode;
    return {
      JSXOpeningElement(node) {
        const isMember = node.name.type === 'JSXMemberExpression';
        let root = node.name;
        while (root.type === 'JSXMemberExpression') root = root.object;
        // <Foo /> and <m.div /> reference variables; <div /> is an intrinsic element.
        if (root.type === 'JSXIdentifier' && (isMember || /^[A-Z]/.test(root.name))) {
          source.markVariableAsUsed(root.name, node);
        }
      },
    };
  },
};

const noPhysicalDirection = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      physical:
        'Use logical properties (ms-, me-, ps-, pe-, start-, end-, text-start, text-end) instead of "{{value}}" (CLAUDE.md §4.2).',
    },
  },
  create(context) {
    function check(node) {
      for (const value of stringValues(node)) {
        const match = value.match(PHYSICAL_DIRECTION);
        if (match)
          context.report({ node, messageId: 'physical', data: { value: match[0].trim() } });
      }
    }
    return { Literal: check, TemplateLiteral: check };
  },
};

const noHexColors = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      hex: 'R9: no raw hex colours in components/pages. Use Tailwind tokens from tailwind.config.js.',
    },
  },
  create(context) {
    function check(node) {
      for (const value of stringValues(node)) {
        if (HEX_COLOR.test(value)) context.report({ node, messageId: 'hex' });
      }
    }
    return { Literal: check, TemplateLiteral: check };
  },
};

export default {
  meta: { name: 'eslint-plugin-khan' },
  rules: {
    'jsx-uses-vars': jsxUsesVars,
    'no-physical-direction': noPhysicalDirection,
    'no-hex-colors': noHexColors,
  },
};
