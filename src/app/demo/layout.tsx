import type {Metadata} from 'next';
import {ConnectedProvider} from '../../components/demo/ConnectedProvider';
import {DemoProvider} from '../../components/demo/DemoProvider';
import {DemoShell} from '../../components/demo/DemoShell';

export const metadata: Metadata = {title: 'Demo', robots: {index: false, follow: false}};

export default function DemoLayout({children}: {children: React.ReactNode}) {
  return <ConnectedProvider><DemoProvider><DemoShell>{children}</DemoShell></DemoProvider></ConnectedProvider>;
}
