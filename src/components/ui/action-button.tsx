import React from 'react';
import { motion, HTMLMotionProps, MotionValue } from 'framer-motion';

type ButtonVariant = 'green' | 'red' | 'yellow' | 'blue' | 'gray';

interface ActionButtonProps extends Omit<HTMLMotionProps<"button">, "ref"> {
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  children?: React.ReactNode | MotionValue<number> | MotionValue<string>;
}

const getButtonStyles = (variant: ButtonVariant, disabled: boolean): string => {
  if (disabled) {
    return "bg-gray-200 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500";
  }

  switch (variant) {
    case 'green':
      return "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-800/40 cursor-pointer";
    case 'red':
      return "bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-800/40 cursor-pointer";
    case 'yellow':
      return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:hover:bg-yellow-800/40 cursor-pointer";
    case 'blue':
      return "bg-blue-100 text-blue-800 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-800/40 cursor-pointer";
    case 'gray':
      return "bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 cursor-pointer";
    default:
      return "bg-stone-100 text-stone-800 hover:bg-stone-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 cursor-pointer";
  }
};

const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ children, variant = 'gray', icon, disabled = false, className = '', ...props }, ref) => {
    const buttonStyles = getButtonStyles(variant, disabled);
    
    return (
      <motion.button
        ref={ref}
        className={`px-3 py-1 rounded text-xs font-medium flex items-center justify-center ${buttonStyles} ${className}`}
        whileHover={!disabled ? { scale: 1.05 } : {}}
        whileTap={!disabled ? { scale: 0.95 } : {}}
        disabled={disabled}
        {...props}
      >
        {icon && <span className="mr-1">{icon}</span>}
        {children instanceof MotionValue 
          ? children.get() 
          : children}
      </motion.button>
    );
  }
);

ActionButton.displayName = 'ActionButton';

export { ActionButton };