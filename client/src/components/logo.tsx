"use client";

import { useId, type SVGProps } from "react";

type LogoProps = Omit<SVGProps<SVGSVGElement>, "width" | "height"> & {
  /** Rendered square size in pixels. */
  size?: number;
};

/**
 * Brand mark. Gradient ids are made unique per instance so several logos on
 * one page cannot reference each other's `<defs>`.
 */
export const Logo = ({ size = 40, ...props }: LogoProps) => {
  const uid = useId().replace(/:/g, "");
  const g1 = `logo-grad-1-${uid}`;
  const g2 = `logo-grad-2-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <g>
        <path
          d="M24 0H16V12.0632C15.9663 14.2434 14.1885 16 12.0005 16H0V24H8.68629C10.808 24 12.8429 23.1571 14.3431 21.6569L21.6569 14.3431C23.1571 12.8429 24 10.808 24 8.68629V0Z"
          fill={`url(#${g1})`}
        />
        <path
          d="M16 40H24V27.9368C24.0337 25.7566 25.8115 24 27.9995 24H40V16H31.3137C29.192 16 27.1571 16.8429 25.6569 18.3431L18.3431 25.6569C16.8429 27.1571 16 29.192 16 31.3137V40Z"
          fill={`url(#${g2})`}
        />
      </g>
      <defs>
        <linearGradient
          id={g1}
          x1="20"
          y1="-0.997096"
          x2="20"
          y2="33.7931"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#75D8FC" />
          <stop offset="1" stopColor="#0072E5" />
        </linearGradient>
        <linearGradient
          id={g2}
          x1="20"
          y1="-0.997096"
          x2="20"
          y2="33.7931"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#75D8FC" />
          <stop offset="1" stopColor="#0072E5" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export default Logo;
