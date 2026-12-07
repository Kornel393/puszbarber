
"use client";

import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { pb } from "@/lib/pocketbase";
import { describeError, useRequireAuth } from "@/lib/auth";
import { ticketSchema } from "@/lib/schemas";
import { getFileToken, photoUrl } from "@/lib/files";
import {
  CATEGORIES, PRIORITIES, STATUSES, COLLECTIONS, F,
  labelOf, formatDate, statusVariant, priorityVariant,
} from "@/lib/constants";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function MojePage() {
  const { allowed, user } = useRequireAuth();
  const userId = user?.id;

  const [tickets, setTickets] = useState(null);
  const [token, setToken] = useState();
  const [loadError, setLoadError] = useState("");
  const [success, setSuccess] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      title: "",
      description: "",
      room: "",
      category: "",
      priority: "",
    },
  });

  const load = useCallback(async () => {
    if (!userId) return;

    try {
      const result = await pb.collection(COLLECTIONS.tickets).getFullList({
        sort: "-@rowid",
        filter: pb.filter(`${F.author} = {:id}`, { id: userId }),
      });

      setTickets(result);
      setToken(await getFileToken());
      setLoadError("");
    } catch (err) {
      setLoadError(describeError(err, "Nie udało się pobrać zgłoszeń"));
    }
  }, [userId]);

  useEffect(() => {
    if (allowed) {
      load();
    }
  }, [allowed, load]);

  async function onSubmit(data) {
    setSuccess(false);

    const fd = new FormData();

    fd.append(F.title, data.title);
    fd.append(F.description, data.description);
    fd.append(F.room, data.room);
    fd.append(F.category, labelOf(CATEGORIES, data.category));
    fd.append(F.priority, data.priority);
    fd.append(F.status, STATUSES[0].value);
    fd.append(F.author, userId);

    if (data.photo?.length > 0) {
      fd.append(F.photo, data.photo[0]);
    }

    try {
      await pb.collection(COLLECTIONS.tickets).create(fd);

      reset();
      setSuccess(true);
      load();
    } catch (err) {
      setError("root", {
        message: describeError(err, "Nie udało się dodać zgłoszenia"),
      });
    }
  }

  if (!allowed) {
    return <p className="text-gray-400">Ładowanie...</p>;
  }

  return (
    <main className="min-h-screen bg-black text-white p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-8">

        <div>
          <h1 className="text-3xl font-bold">Moje zgłoszenia</h1>
          <p className="mt-2 text-gray-400">
            Dodawaj usterki i sprawdzaj ich status.
          </p>
        </div>

        <Card className="bg-zinc-900 border-zinc-800 text-white">
          <CardHeader>
            <CardTitle>Nowe zgłoszenie</CardTitle>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup>

                <Field>
                  <FieldLabel htmlFor="title">Tytuł</FieldLabel>
                  <Input
                    id="title"
                    placeholder="Np. Niedziałający komputer"
                    className="bg-zinc-800 border-zinc-700 text-white"
                    {...register("title")}
                  />
                  {errors.title && <FieldError errors={[errors.title]} />}
                </Field>

                <Field>
                  <FieldLabel htmlFor="description">Opis</FieldLabel>
                  <Textarea
                    id="description"
                    rows={4}
                    placeholder="Opisz dokładnie problem..."
                    className="bg-zinc-800 border-zinc-700 text-white"
                    {...register("description")}
                  />
                  {errors.description && <FieldError errors={[errors.description]} />}
                </Field>

                <div className="grid gap-4 sm:grid-cols-3">

                  <Field>
                    <FieldLabel htmlFor="room">Sala</FieldLabel>
                    <Input
                      id="room"
                      placeholder="Np. 103"
                      className="bg-zinc-800 border-zinc-700 text-white"
                      {...register("room")}
                    />
                    {errors.room && <FieldError errors={[errors.room]} />}
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="category">Kategoria</FieldLabel>
                    <Controller
                      name="category"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger id="category" className="w-full bg-zinc-800 border-zinc-700">
                            <SelectValue placeholder="Wybierz kategorię">
                              {field.value ? labelOf(CATEGORIES, field.value) : undefined}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {CATEGORIES.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.category && <FieldError errors={[errors.category]} />}
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="priority">Priorytet</FieldLabel>
                    <Controller
                      name="priority"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger id="priority" className="w-full bg-zinc-800 border-zinc-700">
                            <SelectValue placeholder="Wybierz priorytet">
                              {field.value ? labelOf(PRIORITIES, field.value) : undefined}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {PRIORITIES.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.priority && <FieldError errors={[errors.priority]} />}
                  </Field>

                </div>

                <Field>
                  <FieldLabel htmlFor="photo">
                    Zdjęcie usterki (opcjonalnie, maks. 5 MB)
                  </FieldLabel>
                  <Input
                    id="photo"
                    type="file"
                    accept="image/*"
                    className="bg-zinc-800 border-zinc-700 text-white"
                    {...register("photo")}
                  />
                  {errors.photo && <FieldError errors={[errors.photo]} />}
                </Field>

                {errors.root && <FieldError errors={[errors.root]} />}

                {success && (
                  <p className="text-sm text-green-500">
                    Zgłoszenie zostało dodane.
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-fit bg-white text-black hover:bg-gray-200"
                >
                  {isSubmitting ? "Wysyłanie..." : "Dodaj zgłoszenie"}
                </Button>

              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Twoje zgłoszenia</h2>

          {loadError && (
            <p className="text-red-500">{loadError}</p>
          )}

          {!tickets && !loadError && (
            <p className="text-gray-400">Ładowanie zgłoszeń...</p>
          )}

          {tickets && tickets.length === 0 && (
            <p className="text-gray-400">
              Nie masz jeszcze żadnych zgłoszeń.
            </p>
          )}

          {tickets && tickets.map((t) => {
            const img = photoUrl(t, token);

            return (
              <Card key={t.id} className="bg-zinc-900 border-zinc-800 text-white">
                <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:justify-between">

                  <div className="space-y-2">

                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{t[F.title]}</h3>

                      <Badge variant={statusVariant(t[F.status])}>
                        {labelOf(STATUSES, t[F.status])}
                      </Badge>

                      <Badge variant={priorityVariant(t[F.priority])}>
                        {labelOf(PRIORITIES, t[F.priority])}
                      </Badge>
                    </div>

                    <p className="text-sm text-gray-400">
                      Sala {t[F.room]} | {t[F.category]} | {formatDate(t.created)}
                    </p>

                    <p className="text-sm whitespace-pre-wrap">
                      {t[F.description]}
                    </p>

                    {t[F.comment] && (
                      <p className="text-sm text-gray-300">
                        <span className="font-semibold">Komentarz technika:</span>{" "}
                        {t[F.comment]}
                      </p>
                    )}

                  </div>

                  {img && (
                    <a href={img} target="_blank" rel="noreferrer" className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={`Zdjęcie usterki: ${t[F.title]}`}
                        className="h-24 w-24 rounded-md border border-zinc-700 object-cover"
                      />
                    </a>
                  )}

                </CardContent>
              </Card>
            );
          })}
        </section>

      </div>
    </main>
  );
}
