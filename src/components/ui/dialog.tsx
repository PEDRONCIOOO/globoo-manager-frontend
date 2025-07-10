"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { cn } from "@/utils/theme/utils"
import { motion } from "framer-motion" 

// Componentes base
const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger
const DialogPortal = DialogPrimitive.Portal
const DialogClose = DialogPrimitive.Close

// Overlay com efeito de blur aprimorado
const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/75 backdrop-blur-sm transition-all duration-300",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

// Content com animações e efeitos visuais aprimorados
const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    showCloseButton?: boolean;
  }
>(({ className, children, showCloseButton = true, ...props }, ref) => {
  // Animações com framer-motion
  const variants = {
    hidden: { 
      opacity: 0, 
      scale: 0.95, 
      y: -10 
    },
    visible: { 
      opacity: 1, 
      scale: 1, 
      y: 0,
      transition: {
        type: "spring",
        stiffness: 350,
        damping: 25
      }
    },
    exit: { 
      opacity: 0, 
      scale: 0.95, 
      y: 10,
      transition: { 
        duration: 0.2 
      }
    }
  };

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4",
          "border border-stone-200 bg-white p-6 shadow-2xl duration-200",
          "dark:border-gray-700 dark:bg-gray-800/95",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%]",
          "data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]",
          "rounded-xl",
          // Adicionando efeitos visuais aprimorados
          "hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)]",
          "dark:hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)]",
          "transition-all ease-in-out",
          "backdrop-filter backdrop-blur-[2px]",
          "dark:bg-gradient-to-b dark:from-gray-800 dark:to-gray-900/95",
          className
        )}
        {...props}
      >
        {/* Usando o framer-motion para animar o conteúdo do modal */}
        <motion.div
          className="contents"
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={variants}
        >
          {children}
        </motion.div>
        {/* Botão de fechar - só renderiza se showCloseButton for true */}
        {showCloseButton && (
          <DialogPrimitive.Close 
            className={cn(
              "absolute right-4 top-4 rounded-full opacity-70 transition-all",
              "hover:opacity-100 hover:bg-stone-200 hover:scale-110",
              "focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2",
              "disabled:pointer-events-none",
              "h-7 w-7 flex items-center justify-center cursor-pointer",
              "dark:hover:bg-gray-700 dark:text-gray-300 dark:hover:text-white",
              "dark:ring-offset-gray-800 dark:focus:ring-cyan-400"
            )}
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Fechar</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
})
DialogContent.displayName = DialogPrimitive.Content.displayName

// Header com animação sutil
const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <motion.div
    initial={{ opacity: 0, y: -5 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.1, duration: 0.3 }}
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left",
      className
    )}
  >
    <div {...props} />
  </motion.div>
)
DialogHeader.displayName = "DialogHeader"
// Footer com animação sutil
const DialogFooter = ({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  // Definindo apenas as props específicas que o motion.div precisa
  const motionProps = {
    initial: { opacity: 0, y: 5 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: 0.2, duration: 0.3 }
  };

  return (
    <div
      className={cn(
        "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-4 gap-4",
        className
      )}
      {...props}
    >
      <motion.div 
        {...motionProps}
        className="contents" 
      >
        {children}
      </motion.div>
    </div>
  );
}

DialogFooter.displayName = "DialogFooter"

// Título com tipografia melhorada
const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      "text-stone-900 dark:text-white",
      "pb-1 border-b border-stone-100 dark:border-gray-700/50",
      className
    )}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

// Descrição com estilo melhorado
const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn(
      "text-sm text-stone-500 dark:text-gray-400",
      "mt-1",
      className
    )}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
