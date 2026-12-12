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

export function DisclosureHeading({ as: Element = "button", label, subtitle, badge, heading: Heading, className, ...props }) {
  const labelId = useId();
  const subtitleId = useId();
  const toggle = <Element {...props} className={classNames("pd-disclosure-heading", className)}
    {...(Element === "button" && { type: "button", "aria-labelledby": labelId, "aria-describedby": subtitle ? subtitleId : undefined })}>
    <span className="pd-disclosure-copy"><span id={labelId}>{label}</span>
      {subtitle && <span id={subtitleId} className="pd-disclosure-subtitle">{subtitle}</span>}
    </span>
    {badge && <span className="pd-disclosure-badge">{badge}</span>}
    <span className="pd-disclosure-chevron" aria-hidden="true"/>
  </Element>;
  return Heading ? <Heading className="pd-disclosure-title" aria-labelledby={labelId}>{toggle}</Heading> : toggle;
}

export function Disclosure({ label, subtitle, className, children, ...props }) {
  return <details {...props} className={classNames("pd-disclosure", className)}>
    <DisclosureHeading as="summary" {...{ label, subtitle }}/>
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

export function Modal({ open, onClose, title, subtitle, closeLabel, presentation, className, headerActions, children, id: dialogId, closeOnBackdrop = false }) {
  const ref = useRef(null);
  const backdropPointer = useRef(null);
  const id = useId();
  const subtitleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const hitsBackdrop = (event) => {
    if (event.target !== event.currentTarget) return false;
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  };
  return <dialog ref={ref} id={dialogId} className={classNames("pd-dialog", className)} data-presentation={presentation}
    aria-labelledby={id} aria-describedby={subtitle ? subtitleId : undefined}
    onPointerDown={(event) => {
      backdropPointer.current = closeOnBackdrop && event.button === 0 && hitsBackdrop(event) ? event.pointerId : null;
    }}
    onPointerUp={(event) => {
      const dismiss = backdropPointer.current === event.pointerId && hitsBackdrop(event);
      backdropPointer.current = null;
      if (dismiss) ref.current.close();
    }}
    onPointerCancel={() => { backdropPointer.current = null; }}
    onClose={() => { if (open) onClose(); }}>
    <header>
      <div><h2 id={id}>{title}</h2>{subtitle && <p id={subtitleId}>{subtitle}</p>}</div>
      <div className="pd-dialog-actions">{headerActions}<Button variant="quiet" className="pd-dialog-close" autoFocus onClick={() => ref.current.close()}>{closeLabel}</Button></div>
    </header>
    {children}
  </dialog>;
}
