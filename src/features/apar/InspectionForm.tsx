"use client";
import { Alert, Button, Input, Modal, Radio } from "antd";
import { useRef, useState } from "react";
import {
  SignaturePad,
  type SignaturePadHandle,
} from "@/components/form/SignaturePad";
import { Field } from "@/components/form/Field";
import { useSave } from "./AparForm";
import type { Unit } from "./data";
import { inspectApar } from "./actions";
import {
  checksSchema,
  conditions,
  hasIssue,
  keys,
  months,
  parts,
  nextMonth,
  displayDate,
} from "./model";
import css from "./apar.module.css";

export function InspectionForm({
  unit,
  day,
  name,
  onClose,
  onSaved,
}: {
  unit: Unit;
  day: string;
  name: string;
  onClose: () => void;
  onSaved: (year: string) => void;
}) {
  const [date, setDate] = useState(day),
    [notes, setNotes] = useState("");
  const [checks, setChecks] = useState<
    Partial<Record<keyof typeof parts, string>>
  >({});
  const [second, setSecond] = useState(false);
  const pad = useRef<SignaturePadHandle>(null);
  const { busy, error, submit, setError } = useSave();
  const issue = hasIssue(checks);
  return (
    <Modal
      open
      title="Inspeksi APAR"
      footer={null}
      onCancel={onClose}
      mask={{ closable: false }}
      keyboard={!busy}
      closable={!busy}
    >
      <form
        className={"stack " + css.checks}
        onPointerDown={() => setError("")}
        onChange={() => setError("")}
        onSubmit={(e) => {
          e.preventDefault();
          if (!second) {
            const result = checksSchema.safeParse(checks);
            if (!result.success) return setError(result.error.issues[0].message);
            setError("");
            setSecond(true);
            return;
          }
          if (issue && !notes.trim())
            return setError(
              "Keterangan wajib diisi jika ada komponen tidak baik.",
            );
          if (!pad.current || pad.current.isEmpty())
            return setError("Bubuhkan paraf sebelum menyimpan.");
          const signature = pad.current.strokes();
          submit(
            () =>
              inspectApar({
                assetId: unit.id,
                date,
                notes,
                signature,
                ...checks,
              }),
            () => onSaved(date.slice(0, 4)),
          );
        }}
      >
        <div>
          <h3 className="asset-code">{unit.code}</h3>
          <p>
            {unit.name} · {unit.location} · {unit.placement}
          </p>
        </div>
        <div hidden={second}>
          <div className="stack">
            <div className="row">
              <Field id="inspectionDate" label="Tanggal" required>
                <Input
                  type="date"
                  id="inspectionDate"
                  value={date}
                  min="1000-01-01"
                  max={day}
                  required
                  onChange={(e) => setDate(e.target.value)}
                />
              </Field>
              <div>
                <span className="field-title">Bulan</span>
                <p>
                  {date
                    ? months[Number(date.slice(5, 7)) - 1] +
                      " " +
                      date.slice(0, 4)
                    : "—"}
                </p>
              </div>
            </div>
            {keys.map((key) => (
              <fieldset key={key}>
                <legend id={key}>{parts[key]}</legend>
                <Radio.Group
                  aria-labelledby={key}
                  name={key}
                  optionType="button"
                  buttonStyle="solid"
                  options={[...conditions]}
                  value={checks[key]}
                  onChange={(e) =>
                    setChecks({ ...checks, [key]: e.target.value })
                  }
                />
              </fieldset>
            ))}
          </div>
        </div>
        {second && (
          <div className="stack">
            <p>
              {displayDate(date)} ·{" "}
              {issue
                ? "Ada temuan pada " +
                  keys
                    .filter((k) => checks[k] === "Tidak Baik")
                    .map((k) => parts[k])
                    .join(", ")
                : "Tidak ada temuan"}
            </p>
            <Field id="notes" label="Keterangan" required={issue}>
              <Input.TextArea
                rows={3}
                maxLength={191}
                id="notes"
                aria-required={issue}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={busy}
              />
            </Field>
            <div>
              <h3>Paraf pemeriksa · {name}</h3>
              <SignaturePad ref={pad} height={154} />
            </div>
            {date >= unit.last && (
              <p className="muted">
                Inspeksi berikutnya · {displayDate(nextMonth(date))}
              </p>
            )}
          </div>
        )}
        {error && <Alert type="error" title={error} />}
        <div className="actions">
          <Button
            disabled={busy}
            onClick={() => {
              if (second) {
                setSecond(false);
                setError("");
              } else onClose();
            }}
          >
            {second ? "Kembali" : "Batal"}
          </Button>
          <Button loading={busy} htmlType="submit" type="primary">
            {second ? "Simpan inspeksi" : "Lanjutkan"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
