import type {Metadata} from 'next';
import {AuthScreen} from '../../components/auth/AuthScreen';

export const metadata: Metadata = {title: 'Recuperar contraseña', robots: {index: false, follow: false}};
export default function RecoverPage() {
  return <AuthScreen mode="recover" />;
}
