import type {Metadata} from 'next';
import {AuthScreen} from '../../components/auth/AuthScreen';

export const metadata: Metadata = {title: 'Enlace vencido', robots: {index: false, follow: false}};
export default function ExpiredPage() {
  return <AuthScreen mode="expired" />;
}
