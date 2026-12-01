import { m } from 'framer-motion';

/**
 * Fades and lifts its content in once, when it scrolls into view. Honours reduced motion
 * through MotionConfig (reducedMotion="user" in App.jsx).
 *
 * @param {{ as?: 'div' | 'section' | 'li' | 'article', delay?: number, className?: string, children: React.ReactNode }} props
 */
export function Reveal({ as = 'div', delay = 0, className, children, ...rest }) {
  const Tag = m[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
