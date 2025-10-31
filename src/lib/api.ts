// src/lib/api.ts
import axios from "axios";

const DEFAULT_API_URL = "https://msj.gruponbf-testlab.com"; // tu IP de producción
export const API_URL = import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;

/** Ajusta el shape si tu backend devuelve otros campos */
export type LoginPayload = { email: string; password: string };
export type LoginResponse = {
  token: string;
  user: {
    id?: number | string;
    name: string;
    email: string;
    // agrega campos si los devuelves: role, avatar, etc.
  };
};

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});
