"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { describeError, useAuth } from "@/lib/auth";
import { registerSchema } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";

export default function RegisterPage() {
  const { user, ready, register: registerUser } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  useEffect(() => {
    if (ready && user) {
      router.replace("/");
    }
  }, [ready, user, router]);

  async function onSubmit(data) {
    try {
      await registerUser(data);
      router.replace("/");
    } catch (err) {
      if (err?.response?.data?.email) {
        setError("email", {
          message: "Ten adres e-mail jest już zajęty lub niepoprawny.",
        });
      } else {
        setError("root", {
          message: describeError(err, "Nie udało się założyć konta"),
        });
      }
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
            Utwórz nowe konto
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">

          <h2 className="text-2xl font-semibold text-white">
            Rejestracja
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>

              <Field>
                <FieldLabel htmlFor="name">Imię</FieldLabel>
                <Input
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Wpisz swoje imię"
                  className="bg-zinc-800 border-zinc-700 text-white"
                  {...register("name")}
                />
                {errors.name && <FieldError errors={[errors.name]} />}
              </Field>

              <Field>
                <FieldLabel htmlFor="email">E-mail</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Wpisz swój e-mail"
                  className="bg-zinc-800 border-zinc-700 text-white"
                  {...register("email")}
                />
                {errors.email && <FieldError errors={[errors.email]} />}
              </Field>

              <Field>
                <FieldLabel htmlFor="password">Hasło</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Wpisz hasło"
                  className="bg-zinc-800 border-zinc-700 text-white"
                  {...register("password")}
                />
                {errors.password && <FieldError errors={[errors.password]} />}
              </Field>

              <Field>
                <FieldLabel htmlFor="passwordConfirm">Powtórz hasło</FieldLabel>
                <Input
                  id="passwordConfirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Powtórz hasło"
                  className="bg-zinc-800 border-zinc-700 text-white"
                  {...register("passwordConfirm")}
                />
                {errors.passwordConfirm && (
                  <FieldError errors={[errors.passwordConfirm]} />
                )}
              </Field>

              {errors.root && <FieldError errors={[errors.root]} />}

              <Button
                type="submit"
                className="w-full bg-white text-black hover:bg-gray-200"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Zakładanie konta..." : "Załóż konto"}
              </Button>

              <p className="text-center text-sm text-gray-400">
                Masz już konto?{" "}
                <Link href="/logowanie" className="text-white underline">
                  Zaloguj się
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