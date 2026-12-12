import React, { useEffect, useId, useRef, useState } from "react";

function classNames(base, extra) {
  return extra ? `${base} ${extra}` : base;
}

export function Surface({ as: Element = "section", className, children, ...props }) {
  return <Element {...props} className={classNames("pd-surface", className)}>{children}</Element>;
}

export function Button({ variant = "secondary", className, type = "button", children, ...props }) {
  return <button {...props} type={type} className={classNames("pd-button", className)} data-variant={variant}>{children}</button>;
}

export function Metric({ label, value, unit, note, className }) {
  return <div className={classNames("pd-metric", className)}>
    <dt>{label}</dt>
    <dd><strong>{value ?? "—"}</strong>{value != null && unit && <small>{unit}</small>}</dd>
    {note && <dd className="pd-context">{note}</dd>}
  </div>;
}

export function StatusNotice({ tone = "neutral", title, children, className, ...props }) {
  return <div {...props} className={classNames("pd-status", className)} data-tone={tone}>
    {title && <strong>{title}</strong>}
    {children && <div className="pd-status-copy">{children}</div>}
  </div>;
}

export function Disclosure({ label, className, children, ...props }) {
  return <details {...props} className={classNames("pd-disclosure", className)}>
    <summary>{label}</summary>
    <div className="pd-disclosure-body">{children}</div>
  </details>;
}

export function Tabs({ label, items, selected, onSelect, preserve = false }) {
  const id = useId();
  const refs = useRef([]);
  const active = items.findIndex((item) => item.key === selected);
  const activeIndex = active < 0 ? 0 : active;
  const [visited, setVisited] = useState(() => new Set());
  const activeKey = items[activeIndex]?.key;
  useEffect(() => {
    if (preserve && activeKey) setVisited((current) => current.has(activeKey) ? current : new Set([...current, activeKey]));
  }, [activeKey, preserve]);
  function onKeyDown(event, index) {
    let next;
    switch (event.key) {
      case "ArrowLeft": next = (index + items.length - 1) % items.length; break;
      case "ArrowRight": next = (index + 1) % items.length; break;
      case "Home": next = 0; break;
      case "End": next = items.length - 1; break;
      default: return;
    }
    event.preventDefault();
    refs.current[next]?.focus();
    onSelect(items[next].key);
  }
  return <>
    <div role="tablist" aria-label={label} className="pd-tab-list">
      {items.map(({ key, label: title }, index) => <button key={key} type="button" className="pd-tab"
        ref={(element) => { refs.current[index] = element; }} role="tab" id={`${id}-tab-${index}`}
        aria-selected={index === activeIndex} aria-controls={`${id}-panel-${index}`} tabIndex={index === activeIndex ? 0 : -1}
        onKeyDown={(event) => onKeyDown(event, index)} onClick={() => onSelect(key)}>{title}</button>)}
    </div>
    {items.map(({ key, content }, index) => <div key={key} role="tabpanel" className="pd-tab-panel"
      hidden={index !== activeIndex} id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
      tabIndex={index === activeIndex ? 0 : -1}>{(index === activeIndex || (preserve && visited.has(key))) && content}</div>)}
  </>;
}

export function Modal({ open, onClose, title, closeLabel, presentation, children, id: dialogId }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} id={dialogId} className="pd-dialog" data-presentation={presentation} aria-labelledby={id}
    onClose={() => { if (open) onClose(); }}>
    <header>
      <h2 id={id}>{title}</h2>
      <Button variant="quiet" onClick={onClose}>{closeLabel}</Button>
    </header>
    {children}
  </dialog>;
}
