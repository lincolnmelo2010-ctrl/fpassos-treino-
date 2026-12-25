import Image from 'next/image';
import type { ReactNode } from 'react';
import { BrandIdentity } from '@/components/shared/brand-identity';

export function BrandAuthShell({
  children,
  signup = false,
}: {
  children: ReactNode;
  signup?: boolean;
}) {
  return (
    <main className="grid min-h-screen grid-rows-[auto_1fr] lg:grid-rows-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="relative h-48 overflow-hidden bg-[#080a0d] lg:h-full lg:min-h-screen">
        <Image
          src={signup ? '/icons/fpassos/felipe-estudio.jpg' : '/icons/fpassos/felipe.webp'}
          alt=""
          fill
          priority
          unoptimized
          sizes="(min-width: 1024px) 53vw, 100vw"
          className={
            signup ? 'object-cover object-[center_22%]' : 'object-cover object-[center_36%]'
          }
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#1675ff] to-[#ffc400] lg:inset-y-0 lg:left-auto lg:right-0 lg:h-auto lg:w-1 lg:bg-gradient-to-b" />
      </div>
      <div className="flex min-w-0 flex-col items-center justify-center gap-5 px-4 py-7 sm:px-8 lg:py-16">
        <BrandIdentity large />
        {children}
      </div>
    </main>
  );
}
