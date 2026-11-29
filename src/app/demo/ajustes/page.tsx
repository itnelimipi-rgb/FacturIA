import type {Metadata} from 'next';
import {SettingsScreen} from '../../../components/demo/SettingsScreen';

export const metadata: Metadata = {title: 'Ajustes'};

export default function SettingsPage() {
  return <SettingsScreen />;
}
