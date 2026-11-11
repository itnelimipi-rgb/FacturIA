import {brand, splitWordmark} from '../../lib/brand';

/** Nombre del producto en texto (propuesta A del diseño): la cabeza en tinta y el cierre en cian. */
export function Wordmark({className = ''}: {className?: string}) {
  const {head, tail} = splitWordmark(brand.name);
  return (
    <span className={`block min-w-0 truncate font-display font-bold leading-tight tracking-[-0.04em] text-ink ${className}`}>
      {head}
      {tail && <span className="text-cyan-deep">{tail}</span>}
    </span>
  );
}
