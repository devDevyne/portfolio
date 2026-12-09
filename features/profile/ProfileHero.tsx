import Image from "next/image";
import MainNavigation from "@/common/layout/MainNavigation";
import profilePhoto from "@/public/profile_photo.jpg";

export default function ProfileHero() {
  return (
    <header id="top" className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-4 pt-9 pb-7 sm:gap-x-10 sm:pt-12 sm:pb-9 md:items-center lg:pt-14">
      <div>
        <h1 className="font-display text-[clamp(2.6rem,8vw,6rem)] leading-none tracking-[-0.055em]">
          Devyne <span className="text-accent italic">An</span>
          <span className="mt-2 block font-sans text-sm leading-normal font-normal tracking-[0.12em] text-muted sm:mt-3 sm:text-base">안중겸</span>
        </h1>
        <p className="mt-4 text-lg font-semibold tracking-tight sm:text-2xl">Backend Engineer</p>
        <p className="mt-1.5 text-sm leading-6 text-muted sm:text-base">Java/Spring 백엔드 · 실무 3년 3개월</p>
      </div>
      <div className="w-[84px] sm:row-span-2 sm:w-[148px] md:w-[176px] lg:w-[196px]">
        <Image
          src={profilePhoto}
          alt="안중겸의 프로필 사진"
          sizes="(min-width: 1024px) 196px, (min-width: 768px) 176px, (min-width: 640px) 148px, 84px"
          loading="eager"
          unoptimized
          className="h-auto w-full"
        />
      </div>
      <MainNavigation />
    </header>
  );
}
