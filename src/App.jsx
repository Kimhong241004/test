import React, { useState, useRef, useEffect } from "react";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

// ---------- date helpers ----------
const MS_DAY = 86400000;

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d, n) {
  return new Date(d.getTime() + n * MS_DAY);
}

function addMonths(d, n) {
  const x = new Date(d);
  x.setDate(1);
  x.setMonth(x.getMonth() + n);
  return x;
}

function addYears(d, n) {
  const x = new Date(d);
  x.setDate(1);
  x.setFullYear(x.getFullYear() + n);
  return x;
}

function parseShort(str) {
  const m = str.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const mm = Number(m[1]);
  const dd = Number(m[2]);
  const yyyy = Number(m[3]);
  const d = new Date(yyyy, mm - 1, dd);
  if (d.getMonth() !== mm - 1 || d.getDate() !== dd) return null;
  return startOfDay(d);
}

function sameDay(a, b) {
  return (
    a &&
    b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatLong(d) {
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatShort(d) {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}/${d.getFullYear()}`;
}

function daysInMonthGrid(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const totalDays = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(new Date(year, month, d));
  return cells;
}

const PRESETS = [
  { label: "7d", days: 7 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
  { label: "1y", days: 365 },
  { label: "Custom", custom: true },
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

// ---------- Calendar grid (shared) ----------
function CalendarGrid({ viewDate, setViewDate, selected, range, hoverDate, setHoverDate, onPick, today }) {
  const cells = daysInMonthGrid(viewDate);

  const isInRange = (d) => {
    if (!range || !range.start) return false;
    const end = range.end || hoverDate;
    if (!end) return false;
    const s = startOfDay(range.start).getTime();
    const e = startOfDay(end).getTime();
    const t = startOfDay(d).getTime();
    return t >= Math.min(s, e) && t <= Math.max(s, e);
  };

  const isEdge = (d) => {
    if (!range) return false;
    return sameDay(d, range.start) || sameDay(d, range.end);
  };

  return (
    <div>
      <div className="di-cal-header">
        <div className="di-cal-nav-group">
          <button
            type="button"
            className="di-nav-btn"
            aria-label="Previous month"
            onClick={() => setViewDate(addMonths(viewDate, -1))}
          >
            <ChevronLeft size={14} />
          </button>
          <span className="di-cal-menu-btn">
            {viewDate.toLocaleDateString("en-US", { month: "short" })}
          </span>
          <button
            type="button"
            className="di-nav-btn"
            aria-label="Next month"
            onClick={() => setViewDate(addMonths(viewDate, 1))}
          >
            <ChevronRight size={14} />
          </button>
        </div>
        <div className="di-cal-nav-group">
          <button
            type="button"
            className="di-nav-btn"
            aria-label="Previous year"
            onClick={() => setViewDate(addYears(viewDate, -1))}
          >
            <ChevronLeft size={14} />
          </button>
          <span className="di-cal-menu-btn">{viewDate.getFullYear()}</span>
          <button
            type="button"
            className="di-nav-btn"
            aria-label="Next year"
            onClick={() => setViewDate(addYears(viewDate, 1))}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="di-weekday-row">
        {WEEKDAYS.map((w) => (
          <span key={w} className="di-weekday">
            {w}
          </span>
        ))}
      </div>

      <div className="di-day-grid">
        {cells.map((d, i) => {
          if (!d) return <span key={i} className="di-day-cell di-day-empty" />;

          const isSelected = range
            ? isEdge(d)
            : sameDay(d, selected);
          const inRange = range && isInRange(d) && !isEdge(d);
          const isToday = sameDay(d, today);

          return (
            <button
              key={i}
              type="button"
              className={[
                "di-day-cell",
                "di-day-btn",
                isSelected ? "di-day-selected" : "",
                inRange ? "di-day-inrange" : "",
                isToday && !isSelected ? "di-day-today" : "",
              ]
                .join(" ")
                .trim()}
              onMouseEnter={() => range && setHoverDate && setHoverDate(d)}
              onClick={() => onPick(d)}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Main component ----------
export default function DateInput() {
  const today = startOfDay(new Date());

  const [mode, setMode] = useState("single"); // "single" | "range"
  const [display, setDisplay] = useState("docked"); // "docked" | "modal"

  const [singleDate, setSingleDate] = useState(addDays(today, 365));
  const [draftSingle, setDraftSingle] = useState(singleDate);

  const [range, setRange] = useState({ start: addDays(today, 3), end: addDays(today, 17) });
  const [draftRange, setDraftRange] = useState(range);
  const [pendingEdge, setPendingEdge] = useState("start"); // which edge to set next
  const [hoverDate, setHoverDate] = useState(null);

  const [activePreset, setActivePreset] = useState(null);
  const [customEditing, setCustomEditing] = useState(false);
  const [customParts, setCustomParts] = useState({ mm: "", dd: "", yyyy: "" });
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(
    startOfDay(mode === "single" ? today : range.start)
  );

  const containerRef = useRef(null);
  const modalRef = useRef(null);
  const monthInputRef = useRef(null);
  const dayInputRef = useRef(null);
  const yearInputRef = useRef(null);

  useEffect(() => {
    if (customEditing) monthInputRef.current?.focus();
  }, [customEditing]);

  useEffect(() => {
    if (display !== "modal") return;
    function handleClick(e) {
      const insideContainer = containerRef.current && containerRef.current.contains(e.target);
      const insideModal = modalRef.current && modalRef.current.contains(e.target);
      if (!insideContainer && !insideModal) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open, display]);

  function applyPreset(p) {
    setActivePreset(p.label);

    if (!p.custom) setCustomEditing(false);

    if (p.custom) {
      // Turn the preset pill itself into a quick text-entry field.
      // In modal mode, make sure the picker is open so the user can pick right away.
      if (display === "modal") setOpen(true);
      if (mode === "range") setPendingEdge("start");
      setCustomEditing(true);
      setCustomParts({ mm: "", dd: "", yyyy: "" });
      return;
    }

    const target = addDays(today, p.days);
    if (mode === "single") {
      setDraftSingle(target);
      setSingleDate(target);
      setViewDate(startOfDay(target));
    } else {
      const newRange = { start: today, end: target };
      setDraftRange(newRange);
      setRange(newRange);
      setViewDate(startOfDay(today));
    }
  }

  function parseCustomParts(parts) {
    return parseShort(`${parts.mm}/${parts.dd}/${parts.yyyy}`);
  }

  function applyCustomDate(parsed) {
    if (mode === "single") {
      setDraftSingle(parsed);
      setViewDate(parsed);
      if (display === "docked") setSingleDate(parsed);
      setCustomEditing(false);
      setCustomParts({ mm: "", dd: "", yyyy: "" });
      return;
    }

    if (pendingEdge === "start" || (draftRange.start && parsed < draftRange.start)) {
      setDraftRange({ start: parsed, end: null });
      setViewDate(parsed);
      setPendingEdge("end");
      setCustomParts({ mm: "", dd: "", yyyy: "" });
      monthInputRef.current?.focus();
    } else {
      const newRange = { start: draftRange.start, end: parsed };
      setDraftRange(newRange);
      setPendingEdge("start");
      if (display === "docked") setRange(newRange);
      setCustomEditing(false);
      setCustomParts({ mm: "", dd: "", yyyy: "" });
    }
  }

  function handlePartChange(field, maxLen, nextRef) {
    return (e) => {
      const val = e.target.value.replace(/\D/g, "").slice(0, maxLen);
      const newParts = { ...customParts, [field]: val };
      setCustomParts(newParts);
      if (val.length === maxLen) {
        if (nextRef) {
          nextRef.current?.focus();
        } else {
          const parsed = parseCustomParts(newParts);
          if (parsed) applyCustomDate(parsed);
        }
      }
    };
  }

  function handlePartKeyDown(field, prevRef) {
    return (e) => {
      if (e.key === "Backspace" && e.target.value === "" && prevRef) {
        prevRef.current?.focus();
      } else if (e.key === "Enter") {
        e.preventDefault();
        const parsed = parseCustomParts(customParts);
        if (parsed) applyCustomDate(parsed);
      } else if (e.key === "Escape") {
        setCustomEditing(false);
        setCustomParts({ mm: "", dd: "", yyyy: "" });
      }
    };
  }

  function handleCustomGroupBlur(e) {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    const parsed = parseCustomParts(customParts);
    if (parsed) {
      applyCustomDate(parsed);
    } else {
      setCustomEditing(false);
      setCustomParts({ mm: "", dd: "", yyyy: "" });
    }
  }

  function handlePickSingle(d) {
    setActivePreset(null);
    setCustomEditing(false);
    setDraftSingle(d);
    if (display === "docked") {
      setSingleDate(d);
    }
  }

  function handlePickRange(d) {
    setActivePreset(null);
    setCustomEditing(false);
    if (pendingEdge === "start" || (draftRange.start && d < draftRange.start)) {
      setDraftRange({ start: d, end: null });
      setPendingEdge("end");
    } else {
      const newRange = { start: draftRange.start, end: d };
      setDraftRange(newRange);
      setPendingEdge("start");
      if (display === "docked") setRange(newRange);
    }
  }

  function confirm() {
    if (mode === "single") {
      setSingleDate(draftSingle);
    } else {
      const finalRange = draftRange.end ? draftRange : { ...draftRange, end: draftRange.start };
      setRange(finalRange);
      setDraftRange(finalRange);
    }
    setOpen(false);
  }

  function cancel() {
    setDraftSingle(singleDate);
    setDraftRange(range);
    setPendingEdge("start");
    setCustomEditing(false);
    setOpen(false);
  }

  function clearSingle(e) {
    e.stopPropagation();
    setActivePreset(null);
    setCustomEditing(false);
    const t = today;
    setSingleDate(t);
    setDraftSingle(t);
  }

  function switchMode(next) {
    setMode(next);
    setActivePreset(null);
    setCustomEditing(false);
    setPendingEdge("start");
    if (next === "single") {
      setViewDate(startOfDay(today));
    } else {
      setViewDate(startOfDay(range.start));
    }
  }

  const calendarBlock = (
    <CalendarGrid
      viewDate={viewDate}
      setViewDate={setViewDate}
      selected={mode === "single" ? draftSingle : null}
      range={mode === "range" ? draftRange : null}
      hoverDate={hoverDate}
      setHoverDate={setHoverDate}
      onPick={mode === "single" ? handlePickSingle : handlePickRange}
      today={today}
    />
  );

  const headerLabel =
    mode === "single"
      ? formatLong(draftSingle)
      : draftRange.start
      ? `${formatLong(draftRange.start)}${draftRange.end ? "  →  " + formatLong(draftRange.end) : "  →  …"}`
      : "Select a date";

  return (
    <div className="di-root">
      <style>{`
        .di-root {
          --bg: #14131a;
          --panel: #1b1a22;
          --border: #2c2a35;
          --border-focus: #ff6a39;
          --accent: #ff6a39;
          --accent-soft: rgba(255, 106, 57, 0.16);
          --text: #f3f1ef;
          --text-dim: #8d8a97;
          --text-faint: #5c5965;
          --radius: 14px;
          --radius-sm: 10px;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          color: var(--text);
          max-width: 460px;
          width: 100%;
        }
        .di-card {
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 20px;
        }
        .di-top-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          gap: 12px;
        }
        .di-segment {
          display: inline-flex;
          background: #100f15;
          border: 1px solid var(--border);
          border-radius: 999px;
          padding: 3px;
          gap: 2px;
        }
        .di-segment button {
          appearance: none;
          background: transparent;
          border: none;
          color: var(--text-dim);
          font-size: 12.5px;
          font-weight: 500;
          padding: 6px 13px;
          border-radius: 999px;
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          font-family: inherit;
        }
        .di-segment button.active {
          background: var(--accent);
          color: #1a0f0a;
        }
        .di-label {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-dim);
          margin-bottom: 8px;
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .di-label .req {
          color: var(--accent);
        }
        .di-field-row {
          display: flex;
          gap: 10px;
        }
        .di-field-wrap {
          flex: 1;
          position: relative;
        }
        .di-input-box {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #100f15;
          border: 1.5px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 11px 13px;
          cursor: pointer;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .di-input-box:hover {
          border-color: #423f4d;
        }
        .di-input-box.focused {
          border-color: var(--border-focus);
          box-shadow: 0 0 0 3px var(--accent-soft);
        }
        .di-input-box svg.di-cal-icon {
          color: var(--accent);
          flex-shrink: 0;
        }
        .di-input-text {
          flex: 1;
          font-size: 14.5px;
          color: var(--text);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .di-input-text.placeholder {
          color: var(--text-faint);
        }
        .di-input-editable {
          background: transparent;
          border: none;
          outline: none;
          padding: 0;
          font-family: inherit;
        }
        .di-input-editable::placeholder {
          color: var(--text-faint);
        }
        .di-clear-btn {
          background: transparent;
          border: none;
          color: var(--text-faint);
          cursor: pointer;
          display: flex;
          padding: 2px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .di-clear-btn:hover {
          color: var(--text-dim);
          background: #232129;
        }
        .di-presets {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 8px;
          margin: 16px 0;
        }
        .di-preset-btn {
          appearance: none;
          background: #100f15;
          border: 1px solid var(--border);
          color: var(--text-dim);
          font-size: 12.5px;
          font-weight: 500;
          padding: 9px 4px;
          border-radius: 999px;
          cursor: pointer;
          font-family: inherit;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .di-preset-btn:hover {
          border-color: #423f4d;
          color: var(--text);
        }
        .di-preset-btn.active {
          background: var(--accent-soft);
          border-color: var(--accent);
          color: var(--accent);
        }
        .di-preset-input-group {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 1px;
          background: var(--accent-soft);
          border: 1px solid var(--accent);
          border-radius: 999px;
          padding: 9px 4px;
        }
        .di-preset-input-sep {
          color: var(--text-dim);
          font-size: 11px;
        }
        .di-preset-input-seg {
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-family: inherit;
          font-size: 11.5px;
          font-weight: 600;
          text-align: center;
          padding: 0;
        }
        .di-preset-input-seg.mm, .di-preset-input-seg.dd {
          width: 16px;
        }
        .di-preset-input-seg.yyyy {
          width: 30px;
        }
        .di-preset-input-seg::placeholder {
          color: var(--text-faint);
          font-weight: 400;
        }
        .di-cal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
          gap: 8px;
        }
        .di-cal-nav-group {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .di-cal-menu-btn {
          font-size: 13px;
          font-weight: 600;
          color: var(--text);
          background: #100f15;
          border: 1px solid var(--border);
          border-radius: 999px;
          padding: 5px 12px;
          min-width: 52px;
          text-align: center;
        }
        .di-nav-btn {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text-dim);
          border-radius: 8px;
          width: 26px;
          height: 26px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s;
        }
        .di-nav-btn:hover {
          border-color: #423f4d;
          color: var(--text);
        }
        .di-weekday-row {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          margin-bottom: 4px;
        }
        .di-weekday {
          text-align: center;
          font-size: 11.5px;
          font-weight: 600;
          color: var(--text-faint);
          text-transform: uppercase;
          letter-spacing: 0.03em;
          padding: 4px 0;
        }
        .di-day-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 2px;
        }
        .di-day-cell {
          aspect-ratio: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 13.5px;
        }
        .di-day-empty {
          visibility: hidden;
        }
        .di-day-btn {
          appearance: none;
          background: transparent;
          border: none;
          color: var(--text);
          border-radius: 50%;
          cursor: pointer;
          font-family: inherit;
          transition: background 0.12s;
        }
        .di-day-btn:hover {
          background: #232129;
        }
        .di-day-btn.di-day-today {
          color: var(--accent);
          font-weight: 700;
        }
        .di-day-btn.di-day-inrange {
          background: var(--accent-soft);
          border-radius: 0;
        }
        .di-day-btn.di-day-selected {
          background: var(--accent);
          color: #1a0f0a;
          font-weight: 700;
        }
        .di-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.55);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 50;
          padding: 16px;
        }
        .di-modal-panel {
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 20px;
          width: 100%;
          max-width: 360px;
        }
        .di-modal-heading {
          font-size: 12.5px;
          color: var(--text-dim);
          margin-bottom: 4px;
        }
        .di-modal-date {
          font-size: 19px;
          font-weight: 600;
          margin-bottom: 16px;
        }
        .di-footer-row {
          display: flex;
          justify-content: flex-end;
          gap: 18px;
          margin-top: 16px;
        }
        .di-text-btn {
          appearance: none;
          background: transparent;
          border: none;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          padding: 4px 2px;
        }
        .di-text-btn.confirm {
          color: var(--accent);
        }
        .di-text-btn.cancel {
          color: var(--text-dim);
        }
        .di-text-btn.confirm:hover, .di-text-btn.cancel:hover {
          text-decoration: underline;
        }
        .di-hint {
          font-size: 11.5px;
          color: var(--text-faint);
          margin-top: 10px;
        }
        .di-day-btn:focus-visible, .di-nav-btn:focus-visible,
        .di-preset-btn:focus-visible, .di-segment button:focus-visible,
        .di-text-btn:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
        }
      `}</style>

      <div className="di-card" ref={containerRef}>
        <div className="di-top-controls">
          <div className="di-segment" role="tablist" aria-label="Date mode">
            <button
              type="button"
              className={mode === "single" ? "active" : ""}
              onClick={() => switchMode("single")}
            >
              Single date
            </button>
            <button
              type="button"
              className={mode === "range" ? "active" : ""}
              onClick={() => switchMode("range")}
            >
              Date range
            </button>
          </div>
          <div className="di-segment" role="tablist" aria-label="Display style">
            <button
              type="button"
              className={display === "docked" ? "active" : ""}
              onClick={() => setDisplay("docked")}
            >
              Docked
            </button>
            <button
              type="button"
              className={display === "modal" ? "active" : ""}
              onClick={() => setDisplay("modal")}
            >
              Modal
            </button>
          </div>
        </div>

        <div className="di-label">
          {mode === "single" ? "Expires At" : "Date Range"} <span className="req">*</span>
        </div>

        {mode === "single" ? (
          <div className="di-field-wrap">
            <div
              className={"di-input-box" + (open && display === "modal" ? " focused" : "")}
              onClick={() => (display === "modal" ? setOpen(true) : null)}
              tabIndex={display === "docked" ? -1 : 0}
            >
              <Calendar size={16} className="di-cal-icon" />
              <span className="di-input-text">{formatLong(display === "modal" ? draftSingle : singleDate)}</span>
              <button type="button" className="di-clear-btn" onClick={clearSingle} aria-label="Clear date">
                <X size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="di-field-row">
            <div className="di-field-wrap">
              <div
                className={"di-input-box" + (open && display === "modal" && pendingEdge === "start" ? " focused" : "")}
                onClick={() => (display === "modal" ? setOpen(true) : null)}
              >
                <Calendar size={16} className="di-cal-icon" />
                <span className="di-input-text">
                  {(display === "modal" ? draftRange.start : range.start) ? formatShort(display === "modal" ? draftRange.start : range.start) : "Start date"}
                </span>
              </div>
            </div>
            <div className="di-field-wrap">
              <div
                className={"di-input-box" + (open && display === "modal" && pendingEdge === "end" ? " focused" : "")}
                onClick={() => (display === "modal" ? setOpen(true) : null)}
              >
                <Calendar size={16} className="di-cal-icon" />
                <span className="di-input-text">
                  {(display === "modal" ? draftRange.end : range.end) ? formatShort(display === "modal" ? draftRange.end : range.end) : "End date"}
                </span>
              </div>
            </div>
          </div>
        )}

        {display === "docked" && (
          <>
            <div className="di-presets">
              {PRESETS.map((p) =>
                p.custom && customEditing ? (
                  <div key={p.label} className="di-preset-input-group" onBlur={handleCustomGroupBlur}>
                    <input
                      ref={monthInputRef}
                      type="text"
                      inputMode="numeric"
                      className="di-preset-input-seg mm"
                      value={customParts.mm}
                      onChange={handlePartChange("mm", 2, dayInputRef)}
                      onKeyDown={handlePartKeyDown("mm", null)}
                    />
                    <span className="di-preset-input-sep">/</span>
                    <input
                      ref={dayInputRef}
                      type="text"
                      inputMode="numeric"
                      className="di-preset-input-seg dd"
                      value={customParts.dd}
                      onChange={handlePartChange("dd", 2, yearInputRef)}
                      onKeyDown={handlePartKeyDown("dd", monthInputRef)}
                    />
                    <span className="di-preset-input-sep">/</span>
                    <input
                      ref={yearInputRef}
                      type="text"
                      inputMode="numeric"
                      className="di-preset-input-seg yyyy"
                      value={customParts.yyyy}
                      onChange={handlePartChange("yyyy", 4, null)}
                      onKeyDown={handlePartKeyDown("yyyy", dayInputRef)}
                    />
                  </div>
                ) : (
                  <button
                    key={p.label}
                    type="button"
                    className={"di-preset-btn" + (activePreset === p.label ? " active" : "")}
                    onClick={() => applyPreset(p)}
                  >
                    {p.label}
                  </button>
                )
              )}
            </div>
            {calendarBlock}
            {mode === "range" && (
              <p className="di-hint">
                {pendingEdge === "start" ? "Pick a start date" : "Pick an end date"}
              </p>
            )}
          </>
        )}
      </div>

      {display === "modal" && open && (
        <div className="di-modal-overlay" onClick={(e) => e.target === e.currentTarget && cancel()}>
          <div className="di-modal-panel" ref={modalRef}>
            <div className="di-modal-heading">{mode === "single" ? "Select Date" : "Select Range"}</div>
            <div className="di-modal-date">{headerLabel}</div>

            <div className="di-presets">
              {PRESETS.map((p) =>
                p.custom && customEditing ? (
                  <div key={p.label} className="di-preset-input-group" onBlur={handleCustomGroupBlur}>
                    <input
                      ref={monthInputRef}
                      type="text"
                      inputMode="numeric"
                      className="di-preset-input-seg mm"
                      value={customParts.mm}
                      onChange={handlePartChange("mm", 2, dayInputRef)}
                      onKeyDown={handlePartKeyDown("mm", null)}
                    />
                    <span className="di-preset-input-sep">/</span>
                    <input
                      ref={dayInputRef}
                      type="text"
                      inputMode="numeric"
                      className="di-preset-input-seg dd"
                      value={customParts.dd}
                      onChange={handlePartChange("dd", 2, yearInputRef)}
                      onKeyDown={handlePartKeyDown("dd", monthInputRef)}
                    />
                    <span className="di-preset-input-sep">/</span>
                    <input
                      ref={yearInputRef}
                      type="text"
                      inputMode="numeric"
                      className="di-preset-input-seg yyyy"
                      value={customParts.yyyy}
                      onChange={handlePartChange("yyyy", 4, null)}
                      onKeyDown={handlePartKeyDown("yyyy", dayInputRef)}
                    />
                  </div>
                ) : (
                  <button
                    key={p.label}
                    type="button"
                    className={"di-preset-btn" + (activePreset === p.label ? " active" : "")}
                    onClick={() => applyPreset(p)}
                  >
                    {p.label}
                  </button>
                )
              )}
            </div>

            {calendarBlock}

            <div className="di-footer-row">
              <button type="button" className="di-text-btn cancel" onClick={cancel}>
                Cancel
              </button>
              <button type="button" className="di-text-btn confirm" onClick={confirm}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
