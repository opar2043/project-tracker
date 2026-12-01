import Image from "next/image";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Project Tracker";

// public/logo.png has wide empty margins, so each crop is a window over the one
// file. In dark mode the near-black "T" is inverted to stay visible.
function Crop({ className, ratio, width, left, top, alt, sizes }) {
    return (
        <span className={`relative block shrink-0 overflow-hidden ${className}`} style={{ aspectRatio: ratio }}>
            <Image src="/logo.png" alt={alt} width={8415} height={9074} sizes={sizes} loading="eager" className="absolute max-w-none dark:brightness-150 dark:invert" style={{ width, height: "auto", left, top }} />
        </span>
    );
}

export function LogoMark({ className = "h-8" }) {
    return <Crop className={className} alt="" ratio="1297 / 691" width="154.2%" left="-27.68%" top="-94.93%" sizes="96px" />;
}

export function LogoFull({ className = "h-24" }) {
    return <Crop className={className} alt="Tanvir Bashundhara Group" ratio="1432 / 814" width="139.66%" left="-19.62%" top="-80.59%" sizes="256px" />;
}

export { APP_NAME };
