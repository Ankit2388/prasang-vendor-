'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BottomSheet } from '@/components/ui/modal';
import {
  CUISINE_MAX_LENGTH,
  CUISINE_MAX_SELECTIONS,
  MOBILE_MEDIA_QUERY,
  type CuisineOption,
} from '@/constants/cuisines';
import { useLanguage } from '@/context/language-context';
import { useMediaQuery } from '@/hooks/use-media-query';
import {
  collapseWhitespace,
  dedupe,
  filterMasterCuisines,
  getQuickAddCuisines,
  isStandard,
  normalize,
  shouldShowCustomAdd,
  splitPastedCuisines,
} from '@/lib/cuisine-utils';
import { cn } from '@/lib/utils';

export type CuisineTagPickerProps = {
  value: string[];
  onChange: (next: string[]) => void;
  id?: string;
  label?: string;
  disabled?: boolean;
};

interface CuisineChipProps {
  cuisine: string;
  customBadgeLabel: string;
  removeAriaLabel: string;
  disabled?: boolean;
  onRemove: (cuisine: string) => void;
}

function CuisineChip({
  cuisine,
  customBadgeLabel,
  removeAriaLabel,
  disabled,
  onRemove,
}: CuisineChipProps) {
  const standard = isStandard(cuisine);

  return (
    <Badge
      variant={standard ? 'primary' : 'custom'}
      size="sm"
      shape="rounded"
      className="px-2.5 py-1 text-xs font-semibold gap-1.5 shrink-0"
    >
      <span>{cuisine}</span>
      {!standard && (
        <span className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[var(--app-success-badge-bg)] text-[var(--app-success-badge-text)] leading-none">
          {customBadgeLabel}
        </span>
      )}
      <button
        type="button"
        disabled={disabled}
        aria-label={removeAriaLabel}
        onClick={(e) => {
          e.stopPropagation();
          onRemove(cuisine);
        }}
        className="relative inline-flex items-center justify-center rounded p-0.5 text-current opacity-80 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-ring)] disabled:pointer-events-none disabled:opacity-40 cursor-pointer before:content-[''] before:absolute before:-inset-2 sm:before:hidden"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </Badge>
  );
}

function HighlightedMatchText({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + query.length);
  const after = text.slice(idx + query.length);

  return (
    <>
      {before}
      <mark className="bg-[var(--app-primary-100)] text-[var(--app-primary-text)] font-bold rounded px-0.5">
        {match}
      </mark>
      {after}
    </>
  );
}

interface SuggestionListProps {
  listboxId: string;
  optionIdPrefix: string;
  filteredOptions: CuisineOption[];
  selectedSet: Set<string>;
  trimmedQuery: string;
  showCustomAdd: boolean;
  isAtLimit: boolean;
  activeIndex: number;
  isMobile: boolean;
  onActiveIndexChange: (index: number) => void;
  onToggleOption: (label: string) => void;
  onAddCustom: () => void;
  labels: {
    selected: string;
    enterHint: string;
    customAdd: string;
    empty: string;
    maxReached: string;
  };
}

function SuggestionList({
  listboxId,
  optionIdPrefix,
  filteredOptions,
  selectedSet,
  trimmedQuery,
  showCustomAdd,
  isAtLimit,
  activeIndex,
  isMobile,
  onActiveIndexChange,
  onToggleOption,
  onAddCustom,
  labels,
}: SuggestionListProps) {
  const canShowCustomRow = showCustomAdd && !isAtLimit;
  const hasAnyOption = filteredOptions.length > 0 || canShowCustomRow;

  return (
    <div id={listboxId} role="listbox" className="divide-y divide-[var(--app-border)]/50">
      {!hasAnyOption ? (
        <div
          role="status"
          className="px-4 py-4 text-sm text-center text-[var(--app-text-secondary)]"
        >
          {isAtLimit ? labels.maxReached : labels.empty}
        </div>
      ) : (
        <>
          {filteredOptions.map((option, idx) => {
            const isSelected = selectedSet.has(option.label.toLowerCase());
            const isActive = activeIndex === idx;
            const optionDisabled = isAtLimit && !isSelected;

            return (
              <button
                key={option.id}
                id={`${optionIdPrefix}-${idx}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-disabled={optionDisabled}
                disabled={optionDisabled}
                onMouseDown={(e) => {
                  if (!isMobile) e.preventDefault();
                }}
                onMouseEnter={() => onActiveIndexChange(idx)}
                onClick={() => onToggleOption(option.label)}
                className={cn(
                  'w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                  isMobile && 'min-h-[44px]',
                  isActive
                    ? 'bg-[var(--app-primary-50)] text-[var(--app-text-primary)]'
                    : 'bg-[var(--app-surface)] text-[var(--app-text-primary)] hover:bg-[var(--app-primary-50)]'
                )}
              >
                <span className="truncate">
                  <HighlightedMatchText text={option.label} query={trimmedQuery} />
                </span>

                {isSelected ? (
                  <Badge variant="primary" size="sm" className="shrink-0 font-semibold">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    <span>{labels.selected}</span>
                  </Badge>
                ) : !isMobile && isActive ? (
                  <span className="text-xs font-medium text-[var(--app-primary-text)] shrink-0">
                    {labels.enterHint}
                  </span>
                ) : null}
              </button>
            );
          })}

          {canShowCustomRow && (
            <button
              id={`${optionIdPrefix}-custom`}
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(e) => {
                if (!isMobile) e.preventDefault();
              }}
              onMouseEnter={() => onActiveIndexChange(filteredOptions.length)}
              onClick={onAddCustom}
              className={cn(
                'w-full flex items-center gap-2 px-4 py-3 text-left text-sm font-semibold transition-colors cursor-pointer bg-[var(--app-success-bg)] text-[var(--app-success-text)] border-t border-[var(--app-success-border)]',
                isMobile && 'min-h-[44px]',
                activeIndex === filteredOptions.length &&
                  'ring-2 ring-inset ring-[var(--app-success)]'
              )}
            >
              <span>{labels.customAdd}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function CuisineTagPicker({
  value,
  onChange,
  id,
  label,
  disabled = false,
}: CuisineTagPickerProps) {
  const { t } = useLanguage();
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const generatedId = useId();
  const inputId = id || `${generatedId}-input`;
  const desktopListboxId = `${generatedId}-desktop-listbox`;
  const mobileListboxId = `${generatedId}-mobile-listbox`;
  const optionIdPrefix = `${generatedId}-option`;

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [announcement, setAnnouncement] = useState('');

  const desktopWrapperRef = useRef<HTMLDivElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const selectedCuisines = useMemo(() => value ?? [], [value]);
  const selectedSet = useMemo(
    () => new Set(selectedCuisines.map((c) => collapseWhitespace(c).toLowerCase())),
    [selectedCuisines]
  );

  const trimmedQuery = useMemo(() => collapseWhitespace(query), [query]);
  const filteredOptions = useMemo(() => filterMasterCuisines(trimmedQuery), [trimmedQuery]);
  const showCustomAdd = useMemo(
    () => shouldShowCustomAdd(trimmedQuery, selectedCuisines),
    [trimmedQuery, selectedCuisines]
  );
  const quickAddCuisines = useMemo(
    () => getQuickAddCuisines(selectedCuisines),
    [selectedCuisines]
  );

  const isAtLimit = selectedCuisines.length >= CUISINE_MAX_SELECTIONS;
  const canShowCustomRow = showCustomAdd && !isAtLimit;
  const totalOptions = filteredOptions.length + (canShowCustomRow ? 1 : 0);

  // Close desktop dropdown on outside click
  useEffect(() => {
    if (!isOpen || isMobile) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        desktopWrapperRef.current &&
        !desktopWrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [isOpen, isMobile]);

  // Focus mobile sticky input when bottom sheet opens
  useEffect(() => {
    if (!isOpen || !isMobile) return;
    const rafId = requestAnimationFrame(() => {
      mobileInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, isMobile]);

  const addItems = useCallback(
    (rawCandidates: string[]) => {
      if (disabled) return;

      const next = [...selectedCuisines];
      const existingLower = new Set(next.map((c) => collapseWhitespace(c).toLowerCase()));
      const added: string[] = [];
      let hitLimit = false;
      let duplicateName: string | null = null;

      for (const raw of rawCandidates) {
        const capped = collapseWhitespace(raw).slice(0, CUISINE_MAX_LENGTH).trim();
        if (!capped) continue;

        const normalized = normalize(capped, next);
        if (!normalized) continue;

        const key = normalized.toLowerCase();
        if (existingLower.has(key)) {
          duplicateName = normalized;
          continue;
        }

        if (next.length >= CUISINE_MAX_SELECTIONS) {
          hitLimit = true;
          break;
        }

        existingLower.add(key);
        next.push(normalized);
        added.push(normalized);
      }

      if (added.length > 0) {
        onChange(dedupe(next));
        if (added.length === 1) {
          setAnnouncement(
            t('business.cuisinesAnnounceAdded', 'Added {name}', { name: added[0] })
          );
        } else {
          setAnnouncement(
            t('business.cuisinesAnnounceAddedMultiple', 'Added {count} cuisines', {
              count: added.length,
            })
          );
        }
      } else if (hitLimit) {
        setAnnouncement(
          t('business.cuisinesMaxReached', 'Maximum {max} cuisines can be selected', {
            max: CUISINE_MAX_SELECTIONS,
          })
        );
      } else if (duplicateName) {
        setAnnouncement(
          t('business.cuisinesAnnounceDuplicate', '{name} is already selected', {
            name: duplicateName,
          })
        );
      }
    },
    [disabled, onChange, selectedCuisines, t]
  );

  const removeCuisine = useCallback(
    (target: string) => {
      if (disabled) return;
      const targetLower = collapseWhitespace(target).toLowerCase();
      const next = selectedCuisines.filter(
        (c) => collapseWhitespace(c).toLowerCase() !== targetLower
      );
      if (next.length !== selectedCuisines.length) {
        onChange(next);
        setAnnouncement(
          t('business.cuisinesAnnounceRemoved', 'Removed {name}', { name: target })
        );
      }
    },
    [disabled, onChange, selectedCuisines, t]
  );

  const toggleOption = useCallback(
    (optionLabel: string) => {
      if (disabled) return;
      if (selectedSet.has(optionLabel.toLowerCase())) {
        removeCuisine(optionLabel);
      } else {
        addItems([optionLabel]);
      }
      setQuery('');
      setActiveIndex(-1);
    },
    [addItems, disabled, removeCuisine, selectedSet]
  );

  const handleAddCustomFromQuery = useCallback(() => {
    if (!trimmedQuery) return;
    addItems([trimmedQuery]);
    setQuery('');
    setActiveIndex(-1);
  }, [addItems, trimmedQuery]);

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setActiveIndex(-1);
    if (!isOpen) setIsOpen(true);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData('text');
    if (!pastedText.includes(',')) return;

    e.preventDefault();
    const combined = trimmedQuery ? `${trimmedQuery}, ${pastedText}` : pastedText;
    const parts = splitPastedCuisines(combined);
    if (parts.length > 0) {
      addItems(parts);
    }
    setQuery('');
    setActiveIndex(-1);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(totalOptions > 0 ? 0 : -1);
      } else if (totalOptions > 0) {
        setActiveIndex((prev) => (prev + 1) % totalOptions);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(totalOptions > 0 ? totalOptions - 1 : -1);
      } else if (totalOptions > 0) {
        setActiveIndex((prev) => (prev <= 0 ? totalOptions - 1 : prev - 1));
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < filteredOptions.length) {
        toggleOption(filteredOptions[activeIndex].label);
      } else if (canShowCustomRow && activeIndex === filteredOptions.length) {
        handleAddCustomFromQuery();
      } else if (trimmedQuery) {
        handleAddCustomFromQuery();
      }
      return;
    }

    if (e.key === ',') {
      e.preventDefault();
      if (trimmedQuery) {
        handleAddCustomFromQuery();
      }
      return;
    }

    if (e.key === 'Backspace' && query === '' && selectedCuisines.length > 0 && !isMobile) {
      e.preventDefault();
      removeCuisine(selectedCuisines[selectedCuisines.length - 1]);
      return;
    }

    if (e.key === 'Escape' && !isMobile && isOpen) {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (e.key === 'Tab' && !isMobile) {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const closeSheet = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
    setQuery('');
  }, []);

  const activeDescendantId =
    activeIndex >= 0 && activeIndex < filteredOptions.length
      ? `${optionIdPrefix}-${activeIndex}`
      : canShowCustomRow && activeIndex === filteredOptions.length
        ? `${optionIdPrefix}-custom`
        : undefined;

  const resolvedLabel = label ?? t('business.cuisines', 'Cuisine Specialties');
  const customBadgeLabel = t('business.cuisinesCustomBadge', 'CUSTOM');
  const searchPlaceholder =
    selectedCuisines.length === 0
      ? t('business.cuisinesSearchPlaceholder', 'Search or add cuisines...')
      : '';

  const suggestionLabels = {
    selected: t('business.cuisinesSelected', 'Selected'),
    enterHint: t('business.cuisinesEnterHint', '↵ Enter'),
    customAdd: t('business.cuisinesAddCustom', '+ Add "{query}" as custom cuisine', {
      query: trimmedQuery,
    }),
    empty: t('business.cuisinesEmpty', 'No matching cuisines found'),
    maxReached: t('business.cuisinesMaxReached', 'Maximum {max} cuisines can be selected', {
      max: CUISINE_MAX_SELECTIONS,
    }),
  };

  return (
    <div className="w-full space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-xs font-semibold text-[var(--app-text-secondary)] tracking-wide uppercase"
      >
        {resolvedLabel}
      </label>

      {/* Live region for screen-reader add/remove announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Relative wrapper so desktop dropdown overlays cards below without layout shift */}
      <div ref={desktopWrapperRef} className="relative">
        <div
          onClick={() => {
            if (disabled) return;
            if (isMobile) {
              setIsOpen(true);
            } else {
              desktopInputRef.current?.focus();
              setIsOpen(true);
            }
          }}
          className={cn(
            'w-full min-h-[46px] rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 flex flex-wrap items-center gap-1.5 transition-colors focus-within:border-[var(--app-primary)] focus-within:ring-2 focus-within:ring-[var(--app-ring)]',
            !isMobile && isOpen && 'border-[var(--app-primary)] ring-2 ring-[var(--app-ring)]',
            disabled ? 'bg-[var(--app-surface-2)] cursor-not-allowed opacity-75' : 'cursor-text'
          )}
        >
          {selectedCuisines.map((cuisine) => (
            <CuisineChip
              key={cuisine.toLowerCase()}
              cuisine={cuisine}
              customBadgeLabel={customBadgeLabel}
              removeAriaLabel={t('business.cuisinesRemoveAria', 'Remove {name}', {
                name: cuisine,
              })}
              disabled={disabled}
              onRemove={removeCuisine}
            />
          ))}

          {isMobile ? (
            <button
              id={inputId}
              type="button"
              disabled={disabled}
              aria-label={t('business.cuisinesOpenPickerAria', 'Open cuisine specialties picker')}
              aria-expanded={isOpen}
              aria-haspopup="dialog"
              onClick={(e) => {
                e.stopPropagation();
                if (!disabled) setIsOpen(true);
              }}
              className={cn(
                'flex-1 min-h-[32px] text-left text-sm focus:outline-none cursor-pointer disabled:cursor-not-allowed',
                selectedCuisines.length === 0
                  ? 'min-w-[120px] text-[var(--app-text-muted)]'
                  : 'min-w-[24px]'
              )}
            >
              {selectedCuisines.length === 0 ? (
                t('business.cuisinesSearchPlaceholder', 'Search or add cuisines...')
              ) : (
                <span className="sr-only">
                  {t('business.cuisinesOpenPickerAria', 'Open cuisine specialties picker')}
                </span>
              )}
            </button>
          ) : (
            <input
              ref={desktopInputRef}
              id={inputId}
              type="text"
              role="combobox"
              aria-expanded={isOpen}
              aria-controls={isOpen ? desktopListboxId : undefined}
              aria-activedescendant={isOpen ? activeDescendantId : undefined}
              aria-autocomplete="list"
              disabled={disabled}
              value={query}
              maxLength={CUISINE_MAX_LENGTH}
              placeholder={searchPlaceholder}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => handleQueryChange(e.target.value)}
              onKeyDown={handleInputKeyDown}
              onPaste={handlePaste}
              className="flex-1 min-w-[120px] bg-transparent py-1 text-sm text-[var(--app-text-primary)] placeholder-[var(--app-text-muted)] focus:outline-none disabled:cursor-not-allowed"
            />
          )}
        </div>

        {/* Desktop Popover Dropdown */}
        {!isMobile && isOpen && !disabled && (
          <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-xl overflow-hidden">
            <div className="max-h-64 overflow-y-auto overscroll-contain">
              <SuggestionList
                listboxId={desktopListboxId}
                optionIdPrefix={optionIdPrefix}
                filteredOptions={filteredOptions}
                selectedSet={selectedSet}
                trimmedQuery={trimmedQuery}
                showCustomAdd={showCustomAdd}
                isAtLimit={isAtLimit}
                activeIndex={activeIndex}
                isMobile={false}
                onActiveIndexChange={setActiveIndex}
                onToggleOption={toggleOption}
                onAddCustom={handleAddCustomFromQuery}
                labels={suggestionLabels}
              />
            </div>

            <div className="bg-[var(--app-surface-2)] border-t border-[var(--app-border)] px-4 py-2 text-xs text-[var(--app-text-secondary)]">
              {t(
                'business.cuisinesKeyboardHint',
                '↑↓ navigate · Enter or , to add · Esc to close'
              )}
            </div>
          </div>
        )}
      </div>

      {/* Helper Caption + Quick-Add Pills */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-0.5">
        <p className="text-xs text-[var(--app-text-secondary)]">
          {isAtLimit
            ? t('business.cuisinesMaxReached', 'Maximum {max} cuisines can be selected', {
                max: CUISINE_MAX_SELECTIONS,
              })
            : t('business.cuisinesHelper', 'Separate multiple cuisines with commas')}
        </p>

        {quickAddCuisines.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {quickAddCuisines.map((name) => (
                <button
                key={name}
                type="button"
                disabled={disabled || isAtLimit}
                aria-label={t('business.cuisinesQuickAddAria', 'Add {name} cuisine', { name })}
                onClick={() => addItems([name])}
                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 sm:px-2.5 sm:py-0.5 text-xs font-medium text-[var(--app-text-secondary)] hover:border-[var(--app-primary-border)] hover:bg-[var(--app-primary-50)] hover:text-[var(--app-primary-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-ring)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>{t('business.cuisinesQuickAdd', '+ {name}', { name })}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet */}
      {isMobile && (
        <BottomSheet
          isOpen={isOpen && !disabled}
          onClose={closeSheet}
          title={resolvedLabel}
          headerAction={
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={closeSheet}
              className="min-h-[44px] px-5 font-semibold shrink-0"
            >
              {t('business.cuisinesDone', 'Done')}
            </Button>
          }
          stickyHeader={
            <div className="bg-[var(--app-surface)] border-b border-[var(--app-border)] px-4 py-3 space-y-2.5">
              {selectedCuisines.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {selectedCuisines.map((cuisine) => (
                    <CuisineChip
                      key={cuisine.toLowerCase()}
                      cuisine={cuisine}
                      customBadgeLabel={customBadgeLabel}
                      removeAriaLabel={t('business.cuisinesRemoveAria', 'Remove {name}', {
                        name: cuisine,
                      })}
                      disabled={disabled}
                      onRemove={removeCuisine}
                    />
                  ))}
                </div>
              )}

              <input
                ref={mobileInputRef}
                type="text"
                role="combobox"
                aria-expanded={isOpen}
                aria-controls={mobileListboxId}
                aria-activedescendant={isOpen ? activeDescendantId : undefined}
                aria-autocomplete="list"
                aria-label={resolvedLabel}
                value={query}
                maxLength={CUISINE_MAX_LENGTH}
                placeholder={t(
                  'business.cuisinesSearchPlaceholder',
                  'Search or add cuisines...'
                )}
                onChange={(e) => handleQueryChange(e.target.value)}
                onKeyDown={handleInputKeyDown}
                onPaste={handlePaste}
                className="w-full min-h-[46px] rounded-xl border border-[var(--app-primary)] bg-[var(--app-surface)] px-3.5 py-2.5 text-sm text-[var(--app-text-primary)] placeholder-[var(--app-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--app-ring)]"
              />
            </div>
          }
        >
          <SuggestionList
            listboxId={mobileListboxId}
            optionIdPrefix={optionIdPrefix}
            filteredOptions={filteredOptions}
            selectedSet={selectedSet}
            trimmedQuery={trimmedQuery}
            showCustomAdd={showCustomAdd}
            isAtLimit={isAtLimit}
            activeIndex={activeIndex}
            isMobile={true}
            onActiveIndexChange={setActiveIndex}
            onToggleOption={toggleOption}
            onAddCustom={handleAddCustomFromQuery}
            labels={suggestionLabels}
          />
        </BottomSheet>
      )}
    </div>
  );
}
