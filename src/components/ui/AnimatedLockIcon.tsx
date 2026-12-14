import { cn } from "@/lib/utils/cn";

interface AnimatedLockIconProps {
  className?: string;
}

export function AnimatedLockIcon({ className }: AnimatedLockIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 -3 24 27"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("overflow-visible", className)}
    >
      {/* Animated padlock shackle that lifts, swings open, and relocks */}
      <path
        d="M7 11V7a5 5 0 0 1 10 0v7"
        className="animate-lock-shackle"
      />
      {/* Padlock body masks the hinge leg cleanly */}
      <rect
        width="18"
        height="11"
        x="3"
        y="11"
        rx="2"
        ry="2"
        className="fill-midnight"
      />
    </svg>
  );
}
