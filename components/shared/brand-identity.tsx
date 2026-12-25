import Image from 'next/image';
import { BRAND_ICON_PATH } from '@/lib/brand';

export function BrandIdentity({ large = false }: { large?: boolean }) {
  const size = large ? 64 : 32;
  return (
    <span className="inline-flex shrink-0 items-center gap-2">
      <Image
        src={BRAND_ICON_PATH}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="shrink-0 rounded-md"
      />
      <span className="flex flex-col leading-none">
        <span
          className={
            large
              ? 'text-2xl font-extrabold tracking-tight'
              : 'text-sm font-bold tracking-tight sm:text-base'
          }
        >
          FPassos
        </span>
        <span
          className={
            large
              ? 'mt-1 text-sm font-bold uppercase tracking-[0.24em] text-primary'
              : 'mt-0.5 text-[10px] font-bold uppercase tracking-widest text-primary'
          }
        >
          Treino
        </span>
      </span>
    </span>
  );
}
