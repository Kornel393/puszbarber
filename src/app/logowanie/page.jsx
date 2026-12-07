"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth, describeError } from "@/lib/auth";
import { loginSchema } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";

export default function LoginPage() {
  const { user, ready, login } = useAuth();
  const router = useRouter();

  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema)
  });

  useEffect(() => {
    if (ready && user) {
      router.replace("/");
    }
  }, [ready, user, router]);

  async function onSubmit(data) {
    try {
      await login(data.email, data.password);
      router.replace("/");
    } catch (err) {
      setError("root", {
        message: err?.status === 400
          ? "Nieprawidłowy e-mail lub hasło."
          : describeError(err, "Nie udało się zalogować")
      });
    }
  }

  return (
    <main className="min-h-screen bg-black flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">

        <div className="text-center">
          <h1 className="text-3xl font-bold text-white">
            Szkolny Helpdesk
          </h1>
          <p className="text-gray-400 mt-2">
            Zaloguj się do swojego konta
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
          <h2 className="text-2xl font-semibold text-white">
            Logowanie
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>

              <Field>
                <FieldLabel htmlFor="email" className="text-gray-200">
                  E-mail
                </FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="Wpisz swój e-mail"
                  className="bg-zinc-800 border-zinc-700 text-white"
                  {...register("email")}
                />
                {errors.email && (
                  <FieldError errors={[errors.email]} />
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="password" className="text-gray-200">
                  Hasło
                </FieldLabel>
                <Input
                  id="password"
                  type="password"
                  placeholder="Wpisz hasło"
                  className="bg-zinc-800 border-zinc-700 text-white"
                  {...register("password")}
                />
                {errors.password && (
                  <FieldError errors={[errors.password]} />
                )}
              </Field>

              {errors.root && (
                <FieldError errors={[errors.root]} />
              )}

              <Button
                type="submit"
                className="w-full bg-white text-black hover:bg-gray-200"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Logowanie..." : "Zaloguj się"}
              </Button>

              <p className="text-center text-sm text-gray-400">
                Nie masz konta?{" "}
                <Link href="/rejestracja" className="text-white underline">
                  Załóż konto
                </Link>
              </p>

            </FieldGroup>
          </form>
        </div>

        <p className="text-center text-xs text-gray-500">
          System zgłaszania usterek w szkole
        </p>

      </div>
    </main>
  );
}