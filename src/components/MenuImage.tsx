import { useState } from 'react';
import { Utensils } from 'lucide-react';
import type { Menu } from '../types';

const FALLBACK_BY_KATEGORI: Record<number, string> = {
  1: '/src/assets/images/menu_bubur_burjo_1796131193072.jpg',
  2: '/src/assets/images/menu_es_teh_1796131195130.jpg',
  3: '/src/assets/images/menu_indomie_goreng_1796131193628.jpg',
  4: '/src/assets/images/menu_gorengan_1796131196114.jpg',
  5: '/src/assets/images/menu_indomie_goreng_1796131193628.jpg',
};

export function resolveMenuImageSrc(item: Pick<Menu, 'gambar_url' | 'id_kategori'>): string {
  if (item.gambar_url && (item.gambar_url.startsWith('/') ||
      item.gambar_url.startsWith('https://') ||
      item.gambar_url.startsWith('data:image/'))) {
    return item.gambar_url;
  }
  return FALLBACK_BY_KATEGORI[item.id_kategori] || '/src/assets/images/menu_indomie_goreng_1796131193628.jpg';
}

export function MenuImage({
  item,
  className = 'w-full h-full object-cover',
}: {
  item: Pick<Menu, 'nama_menu' | 'gambar_url' | 'id_kategori'>;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = resolveMenuImageSrc(item);

  if (failed) {
    return (
      <div className="w-full h-full bg-stone-100 flex flex-col items-center justify-center p-4 text-stone-400">
        <Utensils className="w-8 h-8 mb-2" />
        <span className="text-xs font-medium text-center text-stone-500">{item.nama_menu}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={item.nama_menu}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
