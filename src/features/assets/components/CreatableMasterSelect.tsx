"use client";

import { useMemo, useRef, useState } from "react";
import { Button, Input, Select, type InputRef } from "antd";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { XIcon } from "@phosphor-icons/react/dist/csr/X";

import type { SelectOption } from "@/types/datagrid";
import styles from "./asset-form.module.css";

export type ExtraFieldDef = {
  key: string;
  label: string;
  placeholder: string;
};

export type CreatableMasterSelectResult =
  | { success: true; option: SelectOption; message: string }
  | { success: false; message: string };

type CreatableMasterSelectProps = {
  id: string;
  value: string;
  options: SelectOption[];
  placeholder: string;
  status?: "error";
  ariaRequired?: boolean;
  ariaDescribedBy?: string;
  entityLabel: string;
  codeLabel: string;
  codePlaceholder: string;
  codeMinLength?: number;
  codeMaxLength: number;
  parentMissingHint?: string;
  parentContextLabel?: string;
  extraFields?: ExtraFieldDef[];
  onChange: (value: string) => void;
  onBlur?: () => void;
  onCreate: (payload: {
    code: string;
    name: string;
    extras: Record<string, string>;
  }) => Promise<CreatableMasterSelectResult>;
};

const CODE_PATTERN = /^[A-Z0-9_-]+$/;

function suggestMasterCode(name: string, minLen: number, maxLen: number) {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim();

  if (!cleaned) return "";

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const initials = words
      .map((word) => word[0] ?? "")
      .join("")
      .toUpperCase();
    if (initials.length >= minLen) {
      return initials.slice(0, maxLen);
    }
  }

  const joined = words.join("").toUpperCase();
  const targetLen = Math.min(Math.max(minLen, 3), maxLen);
  return joined.slice(0, Math.min(joined.length, Math.max(targetLen, 4)));
}

function buildEmptyExtras(extraFields?: ExtraFieldDef[]) {
  const map: Record<string, string> = {};
  if (!extraFields) return map;
  for (const field of extraFields) {
    map[field.key] = "";
  }
  return map;
}

export function CreatableMasterSelect({
  id,
  value,
  options,
  placeholder,
  status,
  ariaRequired,
  ariaDescribedBy,
  entityLabel,
  codeLabel,
  codePlaceholder,
  codeMinLength = 2,
  codeMaxLength,
  parentMissingHint,
  parentContextLabel,
  extraFields,
  onChange,
  onBlur,
  onCreate,
}: CreatableMasterSelectProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [extras, setExtras] = useState<Record<string, string>>(() =>
    buildEmptyExtras(extraFields),
  );
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const codeInputRef = useRef<InputRef>(null);

  const normalizedSearch = searchValue.trim();
  const entityLower = entityLabel.toLowerCase();

  const hasExactMatch = useMemo(() => {
    if (!normalizedSearch) return false;
    const query = normalizedSearch.toLowerCase();
    return options.some((opt) => {
      const label = opt.label.toLowerCase();
      if (label === query) return true;
      const parts = label.split(" - ");
      return parts.some((part) => part.trim() === query);
    });
  }, [normalizedSearch, options]);

  function resetInlineForm() {
    setIsCreating(false);
    setCode("");
    setName("");
    setExtras(buildEmptyExtras(extraFields));
    setCodeManuallyEdited(false);
    setInlineError(null);
  }

  function handleOpenCreate() {
    const initialName = normalizedSearch;
    const suggestedCode = suggestMasterCode(
      initialName,
      codeMinLength,
      codeMaxLength,
    );
    setName(initialName);
    setCode(suggestedCode);
    setExtras(buildEmptyExtras(extraFields));
    setCodeManuallyEdited(false);
    setInlineError(null);
    setIsCreating(true);
    requestAnimationFrame(() => {
      codeInputRef.current?.focus();
    });
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSaving) return;
    setOpen(nextOpen);
    if (!nextOpen) {
      resetInlineForm();
      setSearchValue("");
    }
  }

  function handleNameChange(nextName: string) {
    setName(nextName);
    setInlineError(null);
    if (!codeManuallyEdited) {
      setCode(suggestMasterCode(nextName, codeMinLength, codeMaxLength));
    }
  }

  function handleCodeChange(rawCode: string) {
    setCodeManuallyEdited(true);
    setInlineError(null);
    setCode(rawCode.toUpperCase().replace(/\s+/g, ""));
  }

  async function handleSubmitCreate() {
    if (isSaving || parentMissingHint) return;

    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();

    if (trimmedCode.length < codeMinLength) {
      setInlineError(`${codeLabel} minimal ${codeMinLength} karakter.`);
      return;
    }
    if (trimmedCode.length > codeMaxLength) {
      setInlineError(`${codeLabel} maksimal ${codeMaxLength} karakter.`);
      return;
    }
    if (!CODE_PATTERN.test(trimmedCode)) {
      setInlineError(
        `${codeLabel} hanya boleh berisi huruf, angka, garis bawah (_), atau tanda hubung (-).`,
      );
      return;
    }
    if (trimmedName.length < 2) {
      setInlineError(`Nama ${entityLower} minimal 2 karakter.`);
      return;
    }

    const trimmedExtras: Record<string, string> = {};
    for (const [key, val] of Object.entries(extras)) {
      trimmedExtras[key] = val.trim();
    }

    setIsSaving(true);
    setInlineError(null);
    try {
      const result = await onCreate({
        code: trimmedCode,
        name: trimmedName,
        extras: trimmedExtras,
      });

      if (!result.success) {
        setInlineError(result.message);
        return;
      }

      onChange(result.option.value);
      resetInlineForm();
      setSearchValue("");
      setOpen(false);
    } catch {
      setInlineError(`Gagal menambahkan ${entityLower}. Silakan coba lagi.`);
    } finally {
      setIsSaving(false);
    }
  }

  function handleInlineKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      void handleSubmitCreate();
    } else if (e.key === "Escape") {
      e.preventDefault();
      resetInlineForm();
    }
  }

  const triggerText =
    normalizedSearch && !hasExactMatch
      ? `Tambah "${normalizedSearch}" sebagai ${entityLower} baru`
      : `Tambah ${entityLower} baru`;

  return (
    <Select
      id={id}
      allowClear
      open={open}
      onOpenChange={handleOpenChange}
      value={value || undefined}
      options={options}
      placeholder={placeholder}
      status={status}
      aria-required={ariaRequired}
      aria-describedby={ariaDescribedBy}
      onBlur={onBlur}
      onChange={(nextValue) => {
        onChange(nextValue ?? "");
        setSearchValue("");
      }}
      showSearch={{
        optionFilterProp: "label",
        searchValue,
        onSearch: (val) => setSearchValue(val),
      }}
      notFoundContent={
        <div className={styles.notFoundMsg}>
          {parentMissingHint
            ? "Tidak ditemukan di daftar."
            : "Tidak ditemukan di daftar. Anda dapat menambahkannya di bawah."}
        </div>
      }
      popupRender={(menu) => (
        <div>
          {menu}
          <div
            className={styles.inlineCreateFooter}
            onMouseDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {parentMissingHint ? (
              <div className={styles.inlineParentHint}>{parentMissingHint}</div>
            ) : !isCreating ? (
              <button
                type="button"
                className={styles.inlineTriggerBtn}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleOpenCreate();
                }}
              >
                <PlusIcon size={15} weight="bold" />
                <span className={styles.inlineTriggerText}>{triggerText}</span>
              </button>
            ) : (
              <div className={styles.inlineCreatePanel}>
                <div className={styles.inlineCreateHead}>
                  <span className={styles.inlineCreateTitle}>
                    Tambah {entityLower} baru
                  </span>
                  <button
                    type="button"
                    className={styles.inlineCloseBtn}
                    aria-label={`Tutup formulir tambah ${entityLower}`}
                    disabled={isSaving}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      resetInlineForm();
                    }}
                  >
                    <XIcon size={14} weight="bold" />
                  </button>
                </div>

                {parentContextLabel && (
                  <span className={styles.inlineContextPill}>
                    {parentContextLabel}
                  </span>
                )}

                <div className={styles.inlineFormGrid}>
                  <div className={styles.inlineMiniField}>
                    <label
                      htmlFor={`${id}-quick-code`}
                      className={styles.inlineMiniLabel}
                    >
                      {codeLabel} <span className="error">*</span>
                    </label>
                    <Input
                      ref={codeInputRef}
                      id={`${id}-quick-code`}
                      size="small"
                      value={code}
                      maxLength={codeMaxLength}
                      placeholder={codePlaceholder}
                      disabled={isSaving}
                      className={styles.uppercaseInput}
                      onChange={(e) => handleCodeChange(e.target.value)}
                      onKeyDown={handleInlineKeyDown}
                    />
                    <span className={styles.inlineMiniHint}>
                      {codeMinLength}–{codeMaxLength} karakter
                    </span>
                  </div>

                  <div className={styles.inlineMiniField}>
                    <label
                      htmlFor={`${id}-quick-name`}
                      className={styles.inlineMiniLabel}
                    >
                      Nama {entityLower} <span className="error">*</span>
                    </label>
                    <Input
                      id={`${id}-quick-name`}
                      size="small"
                      value={name}
                      placeholder={`Masukkan nama ${entityLower}`}
                      disabled={isSaving}
                      onChange={(e) => handleNameChange(e.target.value)}
                      onKeyDown={handleInlineKeyDown}
                    />
                  </div>
                </div>

                {extraFields && extraFields.length > 0 && (
                  <div
                    className={`${styles.inlineExtrasGrid} ${
                      extraFields.length === 1 ? styles.inlineExtrasSingle : ""
                    }`}
                  >
                    {extraFields.map((extra) => (
                      <div key={extra.key} className={styles.inlineMiniField}>
                        <label
                          htmlFor={`${id}-quick-${extra.key}`}
                          className={styles.inlineMiniLabel}
                        >
                          {extra.label}
                        </label>
                        <Input
                          id={`${id}-quick-${extra.key}`}
                          size="small"
                          value={extras[extra.key] ?? ""}
                          placeholder={extra.placeholder}
                          disabled={isSaving}
                          onChange={(e) =>
                            setExtras((prev) => ({
                              ...prev,
                              [extra.key]: e.target.value,
                            }))
                          }
                          onKeyDown={handleInlineKeyDown}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {inlineError && (
                  <div role="alert" className={styles.inlineError}>
                    {inlineError}
                  </div>
                )}

                <div className={styles.inlineActions}>
                  <Button
                    size="small"
                    disabled={isSaving}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      resetInlineForm();
                    }}
                  >
                    Batal
                  </Button>
                  <Button
                    size="small"
                    type="primary"
                    loading={isSaving}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      void handleSubmitCreate();
                    }}
                  >
                    Simpan &amp; Pilih
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    />
  );
}
