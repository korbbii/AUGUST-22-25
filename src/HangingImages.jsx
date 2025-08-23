import React from 'react';

const HangingImages = () => {
  return (
    <div className="hanging-images-container">
      <svg width="100%" height="400" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid meet">
        {/* String line */}
        <line 
          x1="100" 
          y1="150" 
          x2="1100" 
          y2="150" 
          stroke="#d3d3d3" 
          strokeWidth="3" 
          strokeDasharray="5,5"
        />
        
        {/* Image 1 */}
        <g transform="translate(150, 160)">
          <rect x="0" y="0" width="120" height="90" fill="white" stroke="#ccc" strokeWidth="2" rx="5"/>
          <rect x="5" y="5" width="110" height="70" fill="#e0e0e0"/>
          <text x="60" y="85" textAnchor="middle" fontSize="12" fill="#666">Photo 1</text>
          {/* Clothespin */}
          <rect x="55" y="-15" width="10" height="15" fill="#8B4513" rx="2"/>
          <rect x="52" y="-20" width="16" height="8" fill="#8B4513" rx="4"/>
        </g>

        {/* Image 2 */}
        <g transform="translate(320, 160)">
          <rect x="0" y="0" width="120" height="90" fill="white" stroke="#ccc" strokeWidth="2" rx="5"/>
          <rect x="5" y="5" width="110" height="70" fill="#e0e0e0"/>
          <text x="60" y="85" textAnchor="middle" fontSize="12" fill="#666">Photo 2</text>
          {/* Clothespin */}
          <rect x="55" y="-15" width="10" height="15" fill="#8B4513" rx="2"/>
          <rect x="52" y="-20" width="16" height="8" fill="#8B4513" rx="4"/>
        </g>

        {/* Image 3 */}
        <g transform="translate(490, 160)">
          <rect x="0" y="0" width="120" height="90" fill="white" stroke="#ccc" strokeWidth="2" rx="5"/>
          <rect x="5" y="5" width="110" height="70" fill="#e0e0e0"/>
          <text x="60" y="85" textAnchor="middle" fontSize="12" fill="#666">Photo 3</text>
          {/* Clothespin */}
          <rect x="55" y="-15" width="10" height="15" fill="#8B4513" rx="2"/>
          <rect x="52" y="-20" width="16" height="8" fill="#8B4513" rx="4"/>
        </g>

        {/* Image 4 */}
        <g transform="translate(660, 160)">
          <rect x="0" y="0" width="120" height="90" fill="white" stroke="#ccc" strokeWidth="2" rx="5"/>
          <rect x="5" y="5" width="110" height="70" fill="#e0e0e0"/>
          <text x="60" y="85" textAnchor="middle" fontSize="12" fill="#666">Photo 4</text>
          {/* Clothespin */}
          <rect x="55" y="-15" width="10" height="15" fill="#8B4513" rx="2"/>
          <rect x="52" y="-20" width="16" height="8" fill="#8B4513" rx="4"/>
        </g>

        {/* Image 5 */}
        <g transform="translate(830, 160)">
          <rect x="0" y="0" width="120" height="90" fill="white" stroke="#ccc" strokeWidth="2" rx="5"/>
          <rect x="5" y="5" width="110" height="70" fill="#e0e0e0"/>
          <text x="60" y="85" textAnchor="middle" fontSize="12" fill="#666">Photo 5</text>
          {/* Clothespin */}
          <rect x="55" y="-15" width="10" height="15" fill="#8B4513" rx="2"/>
          <rect x="52" y="-20" width="16" height="8" fill="#8B4513" rx="4"/>
        </g>

        {/* Image 6 */}
        <g transform="translate(1000, 160)">
          <rect x="0" y="0" width="120" height="90" fill="white" stroke="#ccc" strokeWidth="2" rx="5"/>
          <rect x="5" y="5" width="110" height="70" fill="#e0e0e0"/>
          <text x="60" y="85" textAnchor="middle" fontSize="12" fill="#666">Photo 6</text>
          {/* Clothespin */}
          <rect x="55" y="-15" width="10" height="15" fill="#8B4513" rx="2"/>
          <rect x="52" y="-20" width="16" height="8" fill="#8B4513" rx="4"/>
        </g>
      </svg>
    </div>
  );
};

export default HangingImages;

