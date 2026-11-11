import type {Metadata} from 'next';
import {DemoProvider} from '../../components/demo/DemoProvider';
import {brand} from '../../lib/brand';

export const metadata: Metadata = {title: 'Demo'};

/** El aviso de que es un demo va en el diseño de las dos pantallas, para que nunca falte. */
export default function DemoLayout({children}: {children: React.ReactNode}) {
  return (
    <DemoProvider>
      <div className="flex min-h-dvh flex-col">
        <div role="note" className="flex min-h-8 flex-none items-center justify-center bg-violet-tint px-3 text-center text-xs leading-[1.3] font-semibold text-violet md:text-[12.5px]">
          {brand.demoNotice}
        </div>
        {children}
      </div>
    </DemoProvider>
  );
}
