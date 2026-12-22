import { useState } from "react";
import { HeartPulse } from "lucide-react";

// A photo that never leaves an ugly empty box:
// if the file is missing, a blue design is shown instead.
export default function Photo({ src, alt = "", className = "", label }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`hm-photo-fallback ${className}`} role="img" aria-label={alt || label}>
        <HeartPulse size={42} />
        {label && <span>{label}</span>}
      </div>
    );
  }

  return <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}
