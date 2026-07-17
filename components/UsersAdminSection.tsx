import React, { useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import type { FirestoreUser } from "../types";
import { getFirebaseAuth, getUsersCollectionName } from "../services/firebaseClient";
import { getFirebaseAuthErrorMessage } from "../services/firebaseAuthErrors";
import { deleteUserDoc, deleteUsersCollection, fetchUsersFromFirestore, upsertUsersToFirestore } from "../services/usersFirestore";
import { UserCard } from "./UserCard";

export const UsersAdminSection: React.FC = () => {
  const usersCollectionName = getUsersCollectionName();
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authWorking, setAuthWorking] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [users, setUsers] = useState<FirestoreUser[]>([]);
  const [usersState, setUsersState] = useState<"idle" | "loading" | "saving" | "deleting" | "success" | "error">("idle");
  const [usersMessage, setUsersMessage] = useState<string | null>(null);

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const usersBusy = usersState === "loading" || usersState === "saving" || usersState === "deleting";

  const handleUserUpdate = (index: number, updated: FirestoreUser) => {
    setUsers((prev) => {
      const next = [...prev];
      next[index] = updated;
      return next;
    });
    setUsersState("idle");
    setUsersMessage(null);
  };

  const handleUserAdd = () => {
    setUsers((prev) => [
      {
        id: "",
        fields: {
          email: "",
          firstName: "",
          lastName: "",
          fullName: "",
          telefono: "",
          localidad: "",
          isAdmin: false,
        },
      },
      ...prev,
    ]);
    setUsersState("idle");
    setUsersMessage(null);
  };

  const handleUserDelete = async (index: number) => {
    const user = users[index];
    if (!user) return;
    if (!authReady) {
      setUsersState("error");
      setUsersMessage("Esperando estado de sesion. Intenta de nuevo en unos segundos.");
      return;
    }
    if (!authUser) {
      setUsersState("error");
      setUsersMessage("Inicia sesion para poder borrar usuarios.");
      return;
    }
    const confirmed = window.confirm("Esta accion borra el usuario en Firebase. Continuar?");
    if (!confirmed) return;
    setUsersState("deleting");
    setUsersMessage(null);
    try {
      const email = typeof user.fields?.email === "string" ? user.fields.email.trim() : "";
      const docId = user.id?.trim() || email;
      if (docId) {
        await deleteUserDoc(docId);
      }
      setUsers((prev) => prev.filter((_, i) => i !== index));
      setUsersState("success");
      setUsersMessage("Usuario eliminado.");
    } catch (err: any) {
      setUsersState("error");
      setUsersMessage(err?.message || "Error al borrar usuario.");
    }
  };

  const handleUsersLoad = async () => {
    if (!authReady) {
      setUsersState("error");
      setUsersMessage("Esperando estado de sesion. Intenta de nuevo en unos segundos.");
      return;
    }
    if (!authUser) {
      setUsersState("error");
      setUsersMessage("Inicia sesion para poder cargar usuarios.");
      return;
    }
    setUsersState("loading");
    setUsersMessage(null);
    try {
      const loaded = await fetchUsersFromFirestore();
      setUsers(loaded);
      setUsersState("success");
      setUsersMessage(`Usuarios cargados: ${loaded.length}.`);
    } catch (err: any) {
      setUsersState("error");
      setUsersMessage(err?.message || "Error al cargar usuarios.");
    }
  };

  const handleUsersSave = async () => {
    if (!authReady) {
      setUsersState("error");
      setUsersMessage("Esperando estado de sesion. Intenta de nuevo en unos segundos.");
      return;
    }
    if (!authUser) {
      setUsersState("error");
      setUsersMessage("Inicia sesion para poder guardar usuarios.");
      return;
    }
    if (users.length === 0) {
      setUsersState("error");
      setUsersMessage("No hay usuarios para guardar.");
      return;
    }
    setUsersState("saving");
    setUsersMessage(null);
    try {
      const result = await upsertUsersToFirestore(users);
      setUsers((prev) =>
        prev.map((user) => {
          const trimmedId = user.id.trim();
          const trimmedEmail = typeof user.fields?.email === "string" ? user.fields.email.trim() : "";
          if (!trimmedId && trimmedEmail) {
            return { ...user, id: trimmedEmail };
          }
          return user;
        }),
      );
      setUsersState("success");
      setUsersMessage(`Guardados: ${result.uploaded}. Omitidos: ${result.skipped}.`);
    } catch (err: any) {
      setUsersState("error");
      setUsersMessage(err?.message || "Error al guardar usuarios.");
    }
  };

  const handleUsersDeleteCollection = async () => {
    if (!authReady) {
      setUsersState("error");
      setUsersMessage("Esperando estado de sesion. Intenta de nuevo en unos segundos.");
      return;
    }
    if (!authUser) {
      setUsersState("error");
      setUsersMessage("Inicia sesion para poder borrar usuarios.");
      return;
    }
    const confirmed = window.confirm("Esta accion borra toda la coleccion de users. Continuar?");
    if (!confirmed) return;
    setUsersState("deleting");
    setUsersMessage(null);
    try {
      const result = await deleteUsersCollection();
      setUsersState("success");
      setUsersMessage(`Coleccion borrada. Documentos eliminados: ${result.deleted}.`);
      setUsers([]);
    } catch (err: any) {
      setUsersState("error");
      setUsersMessage(err?.message || "Error al borrar la coleccion de users.");
    }
  };

  const handleSignIn = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!authEmail.trim() || !authPassword) {
      setAuthError("Completa email y contrasena.");
      return;
    }
    setAuthWorking(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(getFirebaseAuth(), authEmail.trim(), authPassword);
      setAuthPassword("");
    } catch (err: any) {
      setAuthError(getFirebaseAuthErrorMessage(err));
    } finally {
      setAuthWorking(false);
    }
  };

  const handleSignOut = async () => {
    setAuthWorking(true);
    setAuthError(null);
    try {
      await signOut(getFirebaseAuth());
    } catch (err: any) {
      setAuthError(err?.message || "Error al cerrar sesion.");
    } finally {
      setAuthWorking(false);
    }
  };

  return (
    <section className="mt-10 space-y-4">
      <div className="flex items-center gap-3">
        <span className="bg-indigo-100 text-indigo-700 p-2 rounded-lg">
          <Users className="w-5 h-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-slate-900">Administrar usuarios</h2>
          <p className="text-xs text-slate-500">Coleccion Firebase: {usersCollectionName}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-wrap items-center gap-3 justify-between">
        {!authReady ? (
          <div className="text-xs text-slate-500">Verificando sesion...</div>
        ) : authUser ? (
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Sesion activa</span>
            <span>{authUser.email || "Sin email"}</span>
            <span className="font-mono text-[10px] bg-slate-100 px-2 py-1 rounded">UID: {authUser.uid}</span>
            <button
              onClick={handleSignOut}
              disabled={authWorking}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cerrar sesion
            </button>
          </div>
        ) : (
          <form onSubmit={handleSignIn} className="flex flex-wrap items-center gap-2">
            <input
              type="email"
              placeholder="Email"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              className="text-xs border border-slate-200 rounded px-3 py-2 bg-white shadow-sm"
              autoComplete="email"
            />
            <input
              type="password"
              placeholder="Contrasena"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              className="text-xs border border-slate-200 rounded px-3 py-2 bg-white shadow-sm"
              autoComplete="current-password"
            />
            <button
              type="submit"
              disabled={authWorking}
              className={`text-xs font-semibold px-3 py-2 rounded ${
                authWorking ? "bg-slate-200 text-slate-400" : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              Entrar
            </button>
          </form>
        )}
        {authError && <div className="text-xs text-rose-600">{authError}</div>}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Usuarios</h3>
            <p className="text-xs text-slate-500">Total: {users.length}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleUsersLoad}
              disabled={usersBusy}
              className={`text-xs font-semibold px-3 py-2 rounded-lg shadow-sm transition-all ${
                usersBusy ? "bg-slate-200 text-slate-400" : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              {usersState === "loading" ? "Cargando..." : "Cargar"}
            </button>
            <button
              onClick={handleUserAdd}
              disabled={usersBusy}
              className={`text-xs font-semibold px-3 py-2 rounded-lg shadow-sm transition-all ${
                usersBusy ? "bg-slate-200 text-slate-400" : "bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              <Plus className="w-3.5 h-3.5 inline-block mr-1" /> Agregar
            </button>
            <button
              onClick={handleUsersSave}
              disabled={usersBusy || users.length === 0}
              className={`text-xs font-semibold px-3 py-2 rounded-lg shadow-sm transition-all ${
                usersBusy || users.length === 0
                  ? "bg-slate-200 text-slate-400"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {usersState === "saving" ? "Guardando..." : "Guardar cambios"}
            </button>
            <button
              onClick={handleUsersDeleteCollection}
              disabled={usersBusy}
              className={`text-xs font-semibold px-3 py-2 rounded-lg shadow-sm transition-all ${
                usersBusy ? "bg-slate-200 text-slate-400" : "bg-rose-600 text-white hover:bg-rose-700"
              }`}
            >
              {usersState === "deleting" ? "Borrando..." : "Borrar coleccion"}
            </button>
          </div>
        </div>
        {usersMessage && (
          <div
            className={`text-xs px-3 py-2 rounded-lg border ${
              usersState === "error"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            {usersMessage}
          </div>
        )}
        {users.length === 0 ? (
          <div className="text-xs text-slate-500">No hay usuarios cargados.</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {users.map((user, index) => (
              <UserCard
                key={`${user.id || (typeof user.fields?.email === "string" ? user.fields.email : "user")}-${index}`}
                user={user}
                onChange={(updated) => handleUserUpdate(index, updated)}
                onDelete={() => handleUserDelete(index)}
                disabled={usersBusy}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
