import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'
const variants=cva('inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap',{variants:{variant:{default:'bg-primary text-primary-foreground hover:opacity-90',outline:'border border-border bg-card hover:bg-muted',ghost:'hover:bg-muted',secondary:'bg-muted hover:opacity-80'},size:{default:'',sm:'min-h-9 px-2.5 text-xs',icon:'h-10 w-10 p-0'}},defaultVariants:{variant:'default',size:'default'}})
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>,VariantProps<typeof variants>{asChild?:boolean}
export const Button=React.forwardRef<HTMLButtonElement,ButtonProps>(({className,variant,size,asChild=false,...props},ref)=>{const Comp=asChild?Slot:'button';return <Comp ref={ref} className={cn(variants({variant,size}),className)} {...props}/>});Button.displayName='Button'
