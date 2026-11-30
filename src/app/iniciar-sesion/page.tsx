import type {Metadata} from 'next';
import {AuthScreen} from '../../components/auth/AuthScreen';

export const metadata: Metadata = {title: 'Iniciar sesión', robots: {index: false, follow: false}};
export default function LoginPage() {
  return <AuthScreen mode="login" />;
}
