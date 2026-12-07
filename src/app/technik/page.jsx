
"use client";

import { useEffect, useState } from "react";
import { pb } from "@/lib/pocketbase";
import { describeError, useRequireAuth } from "@/lib/auth";
import { getFileToken, photoUrl } from "@/lib/files";
import {
  STATUSES,
  PRIORITIES,
  COLLECTIONS,
  F,
  EV,
  labelOf,
  formatDate
} from "@/lib/constants";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

export default function TechnikPage() {
  const { allowed, user } = useRequireAuth("technik");

  const [tickets, setTickets] = useState([]);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");

  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState("");

  
  async function loadTickets() {
    setLoading(true);

    try {
      let options = {
        sort: "-@rowid",
        expand: F.author
      };

      let filters = [];

      if (statusFilter) {
        filters.push(`${F.status} = "${statusFilter}"`);
      }

      if (priorityFilter) {
        filters.push(`${F.priority} = "${priorityFilter}"`);
      }

      if (roomFilter) {
        filters.push(`${F.room} ~ "${roomFilter}"`);
      }

      if (filters.length > 0) {
        options.filter = filters.join(" && ");
      }

      const result = await pb
        .collection(COLLECTIONS.tickets)
        .getFullList(options);

      setTickets(result);
      setToken(await getFileToken());
      setDrafts({});
      setError("");

    } catch (err) {
      setError(describeError(err, "Nie udało się pobrać zgłoszeń"));
    }

    setLoading(false);
  }

  
  useEffect(() => {
    if (allowed) {
      loadTickets();
    }
  }, [allowed, statusFilter, priorityFilter, roomFilter]);

  
  function changeDraft(id, field, value, ticket) {
    const current = drafts[id] || {
      status: ticket[F.status],
      comment: ticket[F.comment] || ""
    };

    setDrafts({
      ...drafts,
      [id]: {
        ...current,
        [field]: value
      }
    });
  }

  
  async function saveTicket(ticket) {
    const draft = drafts[ticket.id];

    if (!draft) return;

    setSavingId(ticket.id);
    setError("");

    try {
      await pb.collection(COLLECTIONS.tickets).update(ticket.id, {
        [F.status]: draft.status,
        [F.comment]: draft.comment
      });

      
      if (draft.status !== ticket[F.status]) {
        await pb.collection(COLLECTIONS.events).create({
          [EV.ticket]: ticket.id,
          [EV.actor]: user.id,
          [EV.from]: ticket[F.status],
          [EV.to]: draft.status
        });
      }

      await loadTickets();

    } catch (err) {
      setError(describeError(err, "Nie udało się zapisać zmian"));
    }

    setSavingId("");
  }

  if (!allowed) {
    return <p className="text-gray-400">Ładowanie...</p>;
  }

  return (
    <main className="min-h-screen bg-black px-4 py-8 text-white">

      <div className="mx-auto max-w-7xl space-y-6">

        <div>
          <h1 className="text-3xl font-bold">
            Szkolny Helpdesk
          </h1>

          <p className="mt-2 text-gray-400">
            Panel technika - wszystkie zgłoszenia
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 space-y-5">

          <h2 className="text-xl font-semibold">
            Filtrowanie zgłoszeń
          </h2>

          <div className="grid gap-4 md:grid-cols-3">

            <Field>
              <FieldLabel className="text-gray-200">
                Status
              </FieldLabel>

              <Select
                value={statusFilter || "all"}
                onValueChange={(v) =>
                  setStatusFilter(v === "all" ? "" : v)
                }
              >
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="Wszystkie" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">Wszystkie</SelectItem>

                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel className="text-gray-200">
                Priorytet
              </FieldLabel>

              <Select
                value={priorityFilter || "all"}
                onValueChange={(v) =>
                  setPriorityFilter(v === "all" ? "" : v)
                }
              >
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="Wszystkie" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">Wszystkie</SelectItem>

                  {PRIORITIES.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel className="text-gray-200">
                Sala
              </FieldLabel>

              <Input
                placeholder="Np. 103"
                value={roomFilter}
                onChange={(e) => setRoomFilter(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-white"
              />
            </Field>

          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-red-900 bg-red-950 p-3 text-red-300">
            {error}
          </p>
        )}

        {loading && (
          <p className="text-gray-400">
            Ładowanie zgłoszeń...
          </p>
        )}

        {!loading && tickets.length === 0 && (
          <p className="text-gray-400">
            Brak zgłoszeń.
          </p>
        )}

        {!loading && tickets.map((ticket) => {
          const draft = drafts[ticket.id] || {
            status: ticket[F.status],
            comment: ticket[F.comment] || ""
          };

          const changed =
            draft.status !== ticket[F.status] ||
            draft.comment !== (ticket[F.comment] || "");

          const author = ticket.expand?.[F.author];
          const image = photoUrl(ticket, token);

          return (
            <div
              key={ticket.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-4"
            >

              <div className="flex flex-wrap items-center justify-between gap-3">

                <h2 className="text-xl font-semibold">
                  {ticket[F.title]}
                </h2>

                <Badge>
                  {labelOf(PRIORITIES, ticket[F.priority])}
                </Badge>

              </div>

              <div className="grid gap-2 text-sm text-gray-400 sm:grid-cols-3">

                <p>Sala: {ticket[F.room]}</p>

                <p>Kategoria: {ticket[F.category]}</p>

                <p>Autor: {author?.name || author?.email || "-"}</p>

              </div>

              {ticket.created && (
                <p className="text-xs text-gray-500">
                  Data: {formatDate(ticket.created)}
                </p>
              )}

              <div>
                <p className="mb-1 font-medium text-gray-200">
                  Opis zgłoszenia
                </p>

                <p className="text-sm text-gray-400">
                  {ticket[F.description]}
                </p>
              </div>

              {image && (
                <a
                  href={image}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-white underline"
                >
                  Zobacz zdjęcie
                </a>
              )}

              <div className="grid gap-4 sm:grid-cols-2">

                <Field>
                  <FieldLabel className="text-gray-200">
                    Status
                  </FieldLabel>

                  <Select
                    value={draft.status}
                    onValueChange={(v) =>
                      changeDraft(ticket.id, "status", v, ticket)
                    }
                  >
                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel className="text-gray-200">
                    Komentarz
                  </FieldLabel>

                  <Input
                    value={draft.comment}
                    maxLength={500}
                    onChange={(e) =>
                      changeDraft(ticket.id, "comment", e.target.value, ticket)
                    }
                    placeholder="Wpisz komentarz"
                    className="bg-zinc-800 border-zinc-700 text-white"
                  />
                </Field>

              </div>

              <Button
                disabled={!changed || savingId === ticket.id}
                onClick={() => saveTicket(ticket)}
                className="w-full bg-white text-black hover:bg-gray-200 sm:w-auto"
              >
                {savingId === ticket.id ? "Zapisywanie..." : "Zapisz zmiany"}
              </Button>

            </div>
          );
        })}

      </div>
    </main>
  );
}
