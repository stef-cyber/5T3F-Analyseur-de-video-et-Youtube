
import React from 'react';

interface SparklesIconProps extends React.SVGProps<SVGSVGElement> {
  // no custom props
}

const SparklesIcon: React.FC<SparklesIconProps> = (props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M9.93 2.55a.5.5 0 0 0-.06 0L6.45 5.97a.5.5 0 0 0 0 .07l-3.42 3.42a.5.5 0 0 0 0 .07l-.01.08a.5.5 0 0 0 .7.7l.08-.01 3.42-3.42a.5.5 0 0 0 .07 0l3.42-3.42a.5.5 0 0 0 .07 0l.01-.01a.5.5 0 0 0-.7-.7l-.08.01z" />
    <path d="M16 8.5L18.5 6" />
    <path d="M12.5 12.5L14 14" />
    <path d="M2.5 10.5l-2 2" />
    <path d="M8.5 2L6 4.5" />
    <path d="M14.04 14.04L12 12" />
    <path d="M10.5 21.5l2-2" />
    <path d="M22 2.5l-2.5 2.5" />
  </svg>
);

export default SparklesIcon;
