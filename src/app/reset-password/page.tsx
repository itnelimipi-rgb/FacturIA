import type {Metadata} from 'next';
import {AuthScreen} from '../../components/auth/AuthScreen';

export const metadata: Metadata = {title: 'Restablecer contraseña', robots: {index: false, follow: false}};

export default async function ResetPassword({searchParams}: {searchParams: Promise<{token?: string | string[]; error?: string}>}) {
  const {token, error} = await searchParams;
  return <AuthScreen mode="expired" resetToken={!error && typeof token === 'string' && token.length <= 500 ? token : undefined} />;
}
