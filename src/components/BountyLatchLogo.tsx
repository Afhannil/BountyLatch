import React from "react";

interface BountyLatchLogoProps {
  size?: "sm" | "md" | "lg";
}

export function BountyLatchLogo({ size = "md" }: BountyLatchLogoProps) {
  const box = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-8 h-8";
  const text =
    size === "sm" ? "text-[18px]" : size === "lg" ? "text-[24px]" : "text-[20px]";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        className={`${box} shrink-0`}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="10" fill="#321C59" />
        <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="#FB923C" strokeOpacity="0.45" strokeWidth="1.5" />
        <path
          d="M11 10.5H22.2C25.2 10.5 27.1 12.2 27.1 14.6C27.1 16.5 25.8 18 23.8 18.5C26.4 19.1 28 20.9 28 23.4C28 26.5 25.7 28.7 22 28.7H11V10.5ZM15.8 17H20.8C22 17 22.7 16.4 22.7 15.3C22.7 14.3 22 13.7 20.8 13.7H15.8V17ZM15.8 25.3H21.2C22.6 25.3 23.4 24.5 23.4 23.3C23.4 22.1 22.6 21.3 21.2 21.3H15.8V25.3Z"
          fill="#FFFBF5"
        />
        <circle cx="29.8" cy="11.5" r="3.4" fill="#FB923C" />
        <rect x="26.4" y="25.1" width="5.6" height="3.6" rx="1.8" fill="#5EEAD4" />
      </svg>

      <span className={`font-display ${text} font-extrabold tracking-[-0.03em] text-[#FFFBF5] leading-none`}>
        Bounty<span className="text-[#FB923C]">Latch</span>
      </span>
    </span>
  );
}
