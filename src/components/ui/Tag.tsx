import type {ReactNode} from 'react';

const tones = {violet: 'bg-violet-tint text-violet', green: 'bg-green-tint text-green'} as const;
const sizes = {sm: 'px-2 py-1.5 text-xs', md: 'px-2.5 py-[5px] text-[13px]'} as const;

/** Rótulo corto: violeta para «Demo», «Ejemplo» y «Borrador»; verde para «Emitida». */
export function Tag({tone, size = 'md', icon, children}: {tone: keyof typeof tones; size?: keyof typeof sizes; icon?: ReactNode; children: ReactNode}) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold leading-tight ${tones[tone]} ${sizes[size]}`}>
      {icon}
      {children}
    </span>
  );
}
