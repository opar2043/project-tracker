import Image from "next/image";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Project Tracker";

// Two files because the near-black "T" disappears on dark surfaces.
export function LogoMark({ className = "h-8 w-auto" }) {
    return (
        <>
            <Image src="/logo-mark.png" alt="" width={300} height={160} className={`${className} dark:hidden`} loading="eager" />
            <Image src="/logo-mark-dark.png" alt="" width={300} height={160} className={`${className} hidden dark:block`} loading="eager" />
        </>
    );
}

export function LogoFull({ className = "h-24 w-auto" }) {
    return (
        <>
            <Image src="/logo-full.png" alt="Tanvir Bashundhara Group" width={563} height={320} className={`${className} dark:hidden`} loading="eager" />
            <Image src="/logo-full-dark.png" alt="Tanvir Bashundhara Group" width={563} height={320} className={`${className} hidden dark:block`} loading="eager" />
        </>
    );
}

export { APP_NAME };
