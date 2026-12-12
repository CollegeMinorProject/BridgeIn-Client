import type { Transition, Variants } from "framer-motion";

export const uiTransition = {
  duration: 0.18,
  ease: [0.2, 0, 0, 1],
} satisfies Transition;

export const fadeVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
} satisfies Variants;

export const riseVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 4 },
} satisfies Variants;
