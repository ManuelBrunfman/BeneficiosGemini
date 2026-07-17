import React from "react";
import type { FirestoreUser } from "../types";
import { Hash, Trash2 } from "lucide-react";

interface UserCardProps {
  user: FirestoreUser;
  onChange: (updated: FirestoreUser) => void;
  onDelete: () => void;
  disabled?: boolean;
}

export const UserCard: React.FC<UserCardProps> = ({ user, onChange, onDelete, disabled }) => {
  const handleChange = (field: string, value: any) => {
    onChange({
      ...user,
      fields: {
        ...user.fields,
        [field]: value,
      },
    });
  };

  const isTimestampLike = (value: any) =>
    value && typeof value === "object" && typeof value.toDate === "function";

  const formatValue = (value: any) => {
    if (isTimestampLike(value)) {
      try {
        return value.toDate().toLocaleString();
      } catch {
        return String(value);
      }
    }
    if (value === null || value === undefined) return "";
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      return String(value);
    }
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  };

  const orderedFieldKeys = (() => {
    const preferred = [
      "email",
      "firstName",
      "lastName",
      "fullName",
      "telefono",
      "localidad",
      "isAdmin",
      "expoPushToken",
      "expoPushTokenUpdatedAt",
      "createdAt",
    ];
    const keys = Object.keys(user.fields || {});
    const ordered: string[] = [];
    preferred.forEach((key) => {
      if (keys.includes(key)) ordered.push(key);
    });
    keys
      .filter((key) => !ordered.includes(key))
      .sort((a, b) => a.localeCompare(b))
      .forEach((key) => ordered.push(key));
    return ordered;
  })();

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[10px] font-mono text-slate-400 truncate bg-slate-50 px-2 py-1 rounded border border-slate-100">
          ID: {user.id || (typeof user.fields?.email === "string" ? user.fields.email : "") || "sin-id"}
        </div>
        <button
          onClick={onDelete}
          disabled={disabled}
          className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded ${
            disabled ? "bg-slate-200 text-slate-400" : "bg-rose-600 text-white hover:bg-rose-700"
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" /> Eliminar
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase flex items-center gap-1 tracking-wider">
            <Hash className="w-3 h-3" /> UID / Doc ID
          </label>
          <input
            type="text"
            value={user.id}
            onChange={(e) => onChange({ ...user, id: e.target.value })}
            className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg px-3 py-2 focus:border-indigo-500 bg-white shadow-sm"
            placeholder="uid-123"
            disabled={disabled}
          />
        </div>
      </div>

      {orderedFieldKeys.length === 0 ? (
        <div className="text-xs text-slate-500">Usuario sin campos.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {orderedFieldKeys.map((key) => {
            const value = user.fields?.[key];
            const isBool = typeof value === "boolean";
            const isNum = typeof value === "number";
            const isStr = typeof value === "string" || value === null || value === undefined;
            const isTimestamp = isTimestampLike(value);
            const isComplex = !isBool && !isNum && !isStr && !isTimestamp;
            const readOnly = disabled || isTimestamp || isComplex;

            return (
              <div key={key}>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">
                  {key}
                </label>
                {isBool ? (
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={Boolean(value)}
                      onChange={(e) => handleChange(key, e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      disabled={disabled}
                    />
                    {Boolean(value) ? "true" : "false"}
                  </label>
                ) : isNum ? (
                  <input
                    type="number"
                    value={formatValue(value)}
                    onChange={(e) => handleChange(key, Number(e.target.value))}
                    className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg px-3 py-2 focus:border-indigo-500 bg-white shadow-sm"
                    disabled={disabled}
                  />
                ) : isComplex ? (
                  <textarea
                    value={formatValue(value)}
                    readOnly
                    className="w-full text-[10px] text-slate-600 border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 shadow-sm h-20"
                  />
                ) : (
                  <input
                    type="text"
                    value={formatValue(value)}
                    onChange={(e) => handleChange(key, e.target.value)}
                    className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg px-3 py-2 focus:border-indigo-500 bg-white shadow-sm"
                    disabled={readOnly}
                  />
                )}
                {readOnly && (isTimestamp || isComplex) && (
                  <div className="text-[10px] text-slate-400 mt-1">solo lectura</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
