"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

const email = z.string().trim().email("Введите корректный email");
const loginSchema = z.object({
  email,
  password: z.string().min(1, "Введите пароль"),
  username: z.string().optional(),
});
const registerSchema = z.object({
  email,
  password: z.string().min(8, "Минимум 8 символов"),
  username: z.string().trim().toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "3–20 символов: латиница, цифры, _"),
});
type Values = { email: string; password: string; username?: string };

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<Values>({ resolver: zodResolver(isRegister ? registerSchema : loginSchema) });

  async function onSubmit({ email, password, username }: Values) {
    setMessage("");
    const supabase = createClient();
    try {
      if (isRegister) {
        const { data: free, error: checkError } = await supabase.rpc("username_available", { name: username });
        // PGRST202: функции username_available нет в базе, тогда имя проверит только триггер
        if (checkError && checkError.code !== "PGRST202") return setMessage("Не удалось проверить имя. Попробуйте ещё раз.");
        if (free === false) return setError("username", { message: "Это имя уже занято" });

        const { data, error } = await supabase.auth.signUp({
          email, password, options: { data: { username } },
        });
        if (error) return setMessage(error.message);
        if (!data.session) return setMessage("Подтвердите email по ссылке из письма, затем войдите.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return setMessage("Не удалось войти: " + error.message);
      }
      router.replace("/friends");
      router.refresh();
    } catch {
      setMessage("Нет связи с сервером. Попробуйте ещё раз.");
    }
  }

  const fields = [
    ...(isRegister ? [{ name: "username", label: "Имя пользователя", type: "text", auto: "username" } as const] : []),
    { name: "email", label: "Email", type: "email", auto: "email" } as const,
    { name: "password", label: "Пароль", type: "password", auto: isRegister ? "new-password" : "current-password" } as const,
  ];

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-gray-100 bg-white p-6 shadow-lg sm:p-8">
        <h1 className="mb-6 text-center text-2xl font-bold text-gray-900">
          {isRegister ? "Регистрация" : "Вход"}
        </h1>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {fields.map((f) => (
            <label key={f.name} className="block text-sm font-medium text-gray-700">
              {f.label}
              <input {...register(f.name)} type={f.type} autoComplete={f.auto}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base font-normal text-gray-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-200" />
              {errors[f.name] && <span role="alert" className="mt-1 block font-normal text-red-600">{errors[f.name]?.message}</span>}
            </label>
          ))}
          {message && <p role="alert" className="rounded-lg bg-gray-100 p-3 text-sm text-gray-800">{message}</p>}
          <button disabled={isSubmitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white transition hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-50">
            {isRegister ? "Зарегистрироваться" : "Войти"}
          </button>
        </form>
        <Link href={isRegister ? "/login" : "/register"}
          className="mt-4 block text-center text-sm text-blue-600 hover:underline">
          {isRegister ? "У меня уже есть аккаунт" : "Создать аккаунт"}
        </Link>
      </div>
    </main>
  );
}
