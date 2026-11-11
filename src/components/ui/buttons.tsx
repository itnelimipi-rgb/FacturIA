import Link from 'next/link';
import type {ComponentProps, ReactNode} from 'react';
import {Corners} from './Corners';

// Un solo botón principal por pantalla (relleno cian con marcas «+»); los demás van de contorno.
const base = 'inline-flex items-center justify-center gap-2.5 font-semibold leading-none no-underline';
const primary = `blueprint ${base} border-cyan bg-cyan text-on-cyan hover:border-cyan-hover hover:bg-cyan-hover active:border-cyan-pressed active:bg-cyan-pressed focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-45`;
const outline = `${base} bg-transparent text-ink hover:bg-cyan-tint active:bg-cyan active:text-on-cyan focus-visible:outline-offset-[3px] disabled:cursor-not-allowed disabled:opacity-45`;

const primarySizes = {lg: 'min-h-14 px-[30px] text-[17px]', md: 'min-h-[52px] px-6 text-base', icon: 'size-[52px] p-0'} as const;
const outlineSizes = {sm: 'min-h-11 px-3.5 text-sm', md: 'min-h-12 px-5 text-base', lg: 'min-h-[52px] px-6 text-base'} as const;
// «strong»: acciones de la pantalla; «subtle»: acciones de fila y navegación.
const outlineTones = {strong: 'border-[1.5px] border-ink', subtle: 'border border-edge'} as const;

type LinkProps = Omit<ComponentProps<typeof Link>, 'className' | 'children'> & {className?: string; children: ReactNode};
type ButtonProps = Omit<ComponentProps<'button'>, 'className' | 'children'> & {className?: string; children: ReactNode};
type OutlineOptions = {size?: keyof typeof outlineSizes; tone?: keyof typeof outlineTones};

export function PrimaryLink({size = 'md', className = '', children, ...props}: LinkProps & {size?: keyof typeof primarySizes}) {
  return (
    <Link {...props} className={`${primary} ${primarySizes[size]} ${className}`}>
      <Corners />
      {children}
    </Link>
  );
}

export function PrimaryButton({size = 'md', className = '', children, type = 'button', ...props}: ButtonProps & {size?: keyof typeof primarySizes}) {
  return (
    <button {...props} type={type} className={`${primary} ${primarySizes[size]} ${className}`}>
      <Corners />
      {children}
    </button>
  );
}

export function OutlineLink({size = 'md', tone = 'strong', className = '', children, ...props}: LinkProps & OutlineOptions) {
  return (
    <Link {...props} className={`${outline} ${outlineSizes[size]} ${outlineTones[tone]} ${className}`}>
      {children}
    </Link>
  );
}

export function OutlineButton({size = 'md', tone = 'strong', className = '', children, type = 'button', ...props}: ButtonProps & OutlineOptions) {
  return (
    <button {...props} type={type} className={`${outline} ${outlineSizes[size]} ${outlineTones[tone]} ${className}`}>
      {children}
    </button>
  );
}
