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
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-6 text-2xl font-bold">{isRegister ? "Регистрация" : "Вход"}</h1>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {fields.map((f) => (
          <label key={f.name} className="block">
            {f.label}
            <input {...register(f.name)} type={f.type} autoComplete={f.auto}
              className="mt-1 w-full rounded border border-gray-400 p-2" />
            {errors[f.name] && <span role="alert" className="text-sm text-red-600">{errors[f.name]?.message}</span>}
          </label>
        ))}
        {message && <p role="alert">{message}</p>}
        <button disabled={isSubmitting} className="w-full rounded bg-blue-700 p-2 text-white disabled:opacity-50">
          {isRegister ? "Зарегистрироваться" : "Войти"}
        </button>
      </form>
      <Link href={isRegister ? "/login" : "/register"} className="mt-4 inline-block underline">
        {isRegister ? "У меня уже есть аккаунт" : "Создать аккаунт"}
      </Link>
    </main>
  );
}
