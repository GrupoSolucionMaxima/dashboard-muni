import { useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import logo from "../../public/escudo.svg";
import adornoSuperior from "../../public/adorno-superior.png";
import adornoInferior from "../../public/adorno-inferior.png";

type LoginPayload = { email: string; password: string };
type LoginResponse = {
  token: string;
  user: { id?: number | string; name: string; email: string };
};

// Config rápida (puedes mover esto a src/lib/api.ts si prefieres)
const API_BASE = import.meta.env.VITE_API_URL ?? "https://msj.gruponbf-testlab.com";
// Si API_BASE = "http://51.222.27.194" ⇒ usa "/api/login"
// Si API_BASE = "http://51.222.27.194/api" ⇒ usa "/login"
const LOGIN_PATH = "/api/login"; // cámbialo a "/login" si tu base ya incluye /api

const Login = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = email.trim().length > 0 && password.length > 0;

  const handleLogin = async () => {
    if (!canSubmit || busy) return;
    setError(null);
    setBusy(true);
    try {
      const payload: LoginPayload = {
        email: email.trim().toLowerCase(),
        password,
      };

      const { data } = await axios.post<LoginResponse>(
        `${API_BASE}${LOGIN_PATH}`,
        payload,
        {
          timeout: 15000,
          headers: { "Content-Type": "application/json" },
        }
      );

      // Guarda sesión
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/dashboard");
    } catch (e: any) {
      if (e?.code === "ECONNABORTED") {
        setError("La solicitud tardó demasiado. Reintenta.");
      } else if (!e?.response) {
        setError("Sin conexión al servidor. ¿Backend activo?");
      } else if (e.response.status === 422) {
        setError(e?.response?.data?.message || "Email o contraseña inválidos");
      } else if (e.response.status === 429) {
        setError("Demasiados intentos. Espera e intenta de nuevo.");
      } else if (e.response.status === 401) {
        setError("Token inválido o expirado");
      } else {
        setError(e.response.data?.message || "No se pudo iniciar sesión");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* ▶️ ADORNOS PNG (solo desktop) */}
      <img
        src={adornoSuperior}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="
          hidden md:block
          absolute top-0 right-0
          w-[150px] lg:w-[180px] xl:w-[200px]
          select-none pointer-events-none
          z-0
        "
      />
      <img
        src={adornoInferior}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="
          hidden md:block
          absolute bottom-0 left-0
          w/[250px] lg:w-[280px] xl:w-[300px]
          select-none pointer-events-none
          z-0
        "
      />

      <div className="w-full max-w-md z-10">
        <div className="bg-card rounded-2xl shadow-xl p-8 border border-border">
          {/* Logo */}
          <div className="mb-8 w-full">
            <div className="flex justify-center">
              <img src={logo} alt="Logo" width={300} height={300} />
            </div>
          </div>

          <div className="space-y-4">
            <Input
              type="email"
              placeholder="Correo electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
            <Input
              type="password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />

            {/* Error */}
            {error && (
              <p className="text-red-600 text-sm font-medium whitespace-pre-wrap">
                {error}
              </p>
            )}

            <Button
              className="w-full"
              onClick={handleLogin}
              disabled={!canSubmit || busy}
            >
              {busy ? "Ingresando..." : "Continuar"}
            </Button>

            {/* <button
              type="button"
              className="w-full text-center text-xs font-semibold underline opacity-80"
              onClick={() => {
                // Ej: navigate("/recuperar-cuenta")
              }}
            >
              ¿Olvidó su contraseña?
            </button> */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
