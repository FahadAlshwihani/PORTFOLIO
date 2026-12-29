import './PixelAction.css';

export default function PixelArrow({ className = '' }) {
  return <svg className={`pixel-arrow ${className}`} aria-hidden="true" focusable="false"
    width="16" height="16" viewBox="0 0 12 12" shapeRendering="crispEdges">
    <path fill="currentColor" d="M7 1h2v2h2v2h1v2h-1v2H9v2H7V9h2V7H1V5h8V3H7z" />
  </svg>;
}
