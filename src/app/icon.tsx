import {ImageResponse} from 'next/og';
import {brand} from '../lib/brand';

export const size = {width: 64, height: 64};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: brand.favicon.background, color: brand.favicon.color, fontSize: 46, fontWeight: 700}}>
      {brand.name[0]}
    </div>,
    size,
  );
}
