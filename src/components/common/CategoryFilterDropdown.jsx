import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./CategoryFilterDropdown.css";

function CategoryFilterDropdown({
  categories,
  selected,
  onSelect,
  getCount,
  label = "Filter",
  isActive = false,
  toggleClassName = "",
  allLabel = "All",
}) {
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const itemRefs = useRef([]);
  const menuRef = useRef(null);
  const matchesCategory = (left, right) =>
    left?.trim().toLowerCase() === right?.trim().toLowerCase();

  const options = useMemo(
    () => [
      "All",
      ...(categories || []).filter(
        (category) => category.trim().toLowerCase() !== "all",
      ),
    ],
    [categories],
  );

  // The button can be anywhere in the bar, so nudge the menu back on screen.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const keepOnScreen = () => {
      const menu = menuRef.current;
      menu.style.transform = "";
      const { left, right } = menu.getBoundingClientRect();
      const margin = 8;
      const overflow = right - (document.documentElement.clientWidth - margin);
      const shift = left < margin ? margin - left : -Math.max(0, overflow);
      if (shift) menu.style.transform = `translateX(${shift}px)`;
    };
    keepOnScreen();
    window.addEventListener("resize", keepOnScreen);
    return () => window.removeEventListener("resize", keepOnScreen);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const handleOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    const handleFocusOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleEscape);
    document.addEventListener("focusin", handleFocusOutside);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("focusin", handleFocusOutside);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[focusedIndex]?.focus();
  }, [open, focusedIndex]);

  useEffect(() => {
    if (!open) return;
    const currentIndex = options.findIndex((option) =>
      matchesCategory(option, selected),
    );
    setFocusedIndex(currentIndex >= 0 ? currentIndex : 0);
  }, [open, options, selected]);

  const handleButtonKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen((prev) => !prev);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  };

  const handleMenuKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setFocusedIndex((prev) => (prev + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setFocusedIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setFocusedIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setFocusedIndex(options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(options[focusedIndex]);
      setOpen(false);
      buttonRef.current?.focus();
    }
  };

  const buttonLabel = isActive ? `${label}: ${selected}` : label;

  return (
    <div className="filter-dropdown" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`filter-pill filter-dropdown__toggle ${isActive ? "filter-pill--active active" : ""} ${toggleClassName}`.trim()}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleButtonKeyDown}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="filter-pill__label filter-dropdown__label">{buttonLabel}</span>
      </button>

      {open && (
        <div
          ref={menuRef}
          className="filter-dropdown__menu"
          role="menu"
          aria-label={label === "Filter" ? `${label} categories` : `${label} options`}
          onKeyDown={handleMenuKeyDown}
        >
          {options.map((category, index) => {
            const active = matchesCategory(selected, category);
            const count = getCount ? getCount(category) : null;
            const displayText = matchesCategory(category, "All")
              ? allLabel
              : category;

            return (
              <button
                key={category}
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                type="button"
                role="menuitem"
                className={`filter-dropdown__item ${active ? "filter-dropdown__item--active" : ""}`}
                onClick={() => {
                  onSelect(category);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
              >
                <span className="filter-dropdown__item-text" title={displayText}>
                  {displayText}
                </span>
                {count !== null && (
                  <span className="filter-dropdown__count">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CategoryFilterDropdown;
