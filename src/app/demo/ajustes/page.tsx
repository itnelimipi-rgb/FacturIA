import type {Metadata} from 'next';
import {DemoSettings} from '../../../components/demo/DemoViews';

export const metadata: Metadata = {title: 'Ajustes'};

export default function SettingsPage() {
  return <DemoSettings />;
}
