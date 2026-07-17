export const getFirebaseAuthErrorMessage = (err: any) => {
  const code = err?.code || "";

  if (code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password") {
    return "Email o contrasena incorrectos, usuario inexistente, o el usuario pertenece a otro proyecto Firebase.";
  }

  if (code === "auth/invalid-email") {
    return "El email no tiene un formato valido.";
  }

  if (code === "auth/too-many-requests") {
    return "Firebase bloqueo temporalmente los intentos por demasiados errores. Espera unos minutos e intenta de nuevo.";
  }

  if (code === "auth/operation-not-allowed") {
    return "El login con email/contrasena no esta habilitado en Firebase Authentication.";
  }

  if (code === "auth/network-request-failed") {
    return "No se pudo conectar con Firebase. Revisa tu conexion e intenta de nuevo.";
  }

  return err?.message || "Error al iniciar sesion.";
};
