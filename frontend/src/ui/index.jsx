import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Cog, X } from "lucide-react";
import { play } from "../lib/sounds";

export function Button({ to, href, kind = "plain", icon: Icon, label, children, type = "button", ...rest }) {
  const props = { className: "btn", "data-kind": kind, "data-icon": children ? undefined : "", "aria-label": label, title: children ? undefined : label, ...rest };
  const inside = <>{Icon && <Icon aria-hidden="true" />}{children}</>;
  if (to) return <Link to={to} {...props}>{inside}</Link>;
  if (href) return <a href={href} target="_blank" rel="noreferrer" {...props}>{inside}</a>;
  return <button type={type} {...props}>{inside}</button>;
}

export function Field({ label, children, ...rest }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children ? <select id={id} className="input" {...rest}>{children}</select> : rest.rows ? <textarea id={id} className="input" {...rest} /> : <input id={id} className="input" {...rest} />}
    </div>
  );
}

export function Slider({ label, value, show, onChange, min, max, step = 1 }) {
  const id = useId();
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className="slider">
      <div className="slider-top"><label htmlFor={id}>{label}</label><output htmlFor={id}>{show(value)}</output></div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={show(value)} style={{ "--at": fill }} onChange={(event) => onChange(Number(event.target.value))} />
    </div>
  );
}

export function Chips({ label, options, value, onChange }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" className="chip" aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

// Every photo on the site goes through here: same shape, same pale floor, and the same
// stand-in when there is no photo or it does not load.
export function Plate({ src, alt = "", width = 480, eager = false, fit, soft, note = "No photo", icon: Icon, onError, ...rest }) {
  const [broken, setBroken] = useState(null);
  if (!src || broken === src) return <span className="plate plate-none">{Icon ? <Icon aria-hidden="true" strokeWidth={1.25} /> : <i className="motorcycle" aria-hidden="true" />}{note && <small>{note}</small>}</span>;
  return (
    <span className="plate" data-fit={fit} data-soft={soft || undefined}>
      <img key={src} src={src} alt={alt} width={width} height={Math.round((width * 2) / 3)} loading={eager ? "eager" : "lazy"} fetchpriority={eager ? "high" : undefined} decoding="async"
        onError={() => (onError?.() ? undefined : setBroken(src))} {...rest} />
    </span>
  );
}

// The original MotoHub loading animation: a bike turning in the gears.
export function Gears() {
  return (
    <div className="gears" aria-hidden="true">
      <Cog className="g1" strokeWidth={1.4} />
      <Cog className="g2" strokeWidth={1.5} />
      <span className="orbit"><i className="motorcycle" /></span>
    </div>
  );
}

export function Loading({ children = "Loading" }) {
  return <div className="state" role="status"><Gears /><p>{children}</p></div>;
}

export function Failed({ error, retry }) {
  return (
    <div className="state" role="alert">
      <h2>This did not load</h2>
      <p>{error?.message || "Something went wrong."}</p>
      {retry && <Button onClick={retry}>Try again</Button>}
    </div>
  );
}

export function Empty({ title, children, action }) {
  return <div className="state"><h2>{title}</h2><p>{children}</p>{action}</div>;
}

export function Dialog({ open, onClose, title, width, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) {
      dialog.showModal();
      play("open");
      // The browser would focus the close button. A form should start in its first field.
      dialog.querySelector(".dialog-body :is(input, select, textarea)")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dialog" data-field="floor" style={width && { "--dialog": width }} aria-label={title} onClose={() => { play("close"); onClose(); }} onMouseDown={(event) => event.target === ref.current && ref.current.close()}>
      {open && (
        <>
          <div className="dialog-head"><h3>{title}</h3><Button kind="quiet" icon={X} label="Close" onClick={() => ref.current.close()} /></div>
          <div className="dialog-body">{children}</div>
        </>
      )}
    </dialog>
  );
}
