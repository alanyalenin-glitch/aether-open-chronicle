import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Check, Link as LinkIcon, Music, Palette, Plus, Sprout, Users, Utensils, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { GroupChat } from "@/components/GroupChat";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/lib/account";
import { createGroup } from "@/lib/account.functions";

export const Route = createFileRoute("/grupos")({
  validateSearch: (search: Record<string, unknown>) => ({ invite: typeof search["invite"] === "string" ? search["invite"] : "" }),
  head: () => ({ meta: [
    { title: "Comunidades y grupos públicos — Luna" },
    { name: "description", content: "Crea comunidades, comparte enlaces y únete a grupos de Luna al instante." },
    { property: "og:title", content: "Comunidades y grupos públicos — Luna" },
    { property: "og:description", content: "Grupos públicos de Luna por categorías, con conversaciones y archivos compartidos." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Groups,
});

const categories = ["Todos", "Arte", "Música", "Naturaleza", "Tecnología", "Cocina", "Otros"];
type PublicGroup = { id: string; name: string; description: string; category: string };

function categoryIcon(category: string) {
  if (category === "Arte") return Palette;
  if (category === "Música") return Music;
  if (category === "Naturaleza") return Sprout;
  if (category === "Cocina") return Utensils;
  if (category === "Tecnología") return Wrench;
  return Users;
}

function Groups() {
  const { user } = useAccount();
  const { invite } = Route.useSearch();
  const queries = useQueryClient();
  const create = useServerFn(createGroup);
  const [category, setCategory] = useState("Todos");
  const [open, setOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState<PublicGroup | null>(null);
  const [form, setForm] = useState({ name: "", description: "", category: "Otros" });
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState("");

  const groups = useQuery({
    queryKey: ["groups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("groups").select("id,name,description,category").order("created_at", { ascending: false }).limit(500);
      if (error) throw new Error("No se pudieron cargar los grupos.");
      return data;
    },
  });
  const members = useQuery({
    queryKey: ["group-members", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("group_members").select("group_id,user_id").limit(1000);
      if (error) throw new Error("No se pudieron cargar las membresías.");
      return data;
    },
  });
  const join = useMutation({
    mutationFn: async ({ id, joined }: { id: string; joined: boolean; openAfterJoin: boolean; group: PublicGroup }) => {
      if (!user) throw new Error("Inicia sesión para unirte.");
      const result = joined
        ? await supabase.from("group_members").delete().eq("group_id", id).eq("user_id", user.id)
        : await supabase.from("group_members").upsert({ group_id: id, user_id: user.id }, { onConflict: "group_id,user_id", ignoreDuplicates: true });
      if (result.error) throw new Error("No se pudo actualizar tu membresía.");
    },
    onSuccess: (_result, variables) => {
      void queries.invalidateQueries({ queryKey: ["group-members"] });
      if (!variables.joined && variables.openAfterJoin) setActiveGroup(variables.group);
    },
    onError: (error) => setMessage(error instanceof Error ? error.message : "No se pudo actualizar tu membresía."),
  });
  const make = useMutation({
    mutationFn: () => create({ data: form }),
    onSuccess: () => {
      setOpen(false);
      setForm({ name: "", description: "", category: "Otros" });
      void queries.invalidateQueries({ queryKey: ["groups"] });
      void queries.invalidateQueries({ queryKey: ["group-members"] });
    },
    onError: (error) => setMessage(error instanceof Error ? error.message : "No se pudo crear el grupo."),
  });

  const items = (groups.data ?? []).filter((group) => invite
    ? group.id === invite
    : category === "Todos" || group.category === category);
  const memberCount = (groupId: string) => members.data?.filter((member) => member.group_id === groupId).length ?? 0;
  const joined = (groupId: string) => members.data?.some((member) => member.group_id === groupId && member.user_id === user?.id) ?? false;

  return (
    <AppShell title="Grupos públicos">
      <div className="community-stage -mx-3 min-h-[calc(100dvh-7rem)] px-3 pb-10 pt-5">
        {activeGroup ? (
          <GroupChat
            key={activeGroup.id}
            group={activeGroup}
            memberCount={memberCount(activeGroup.id)}
            onBack={() => setActiveGroup(null)}
          />
        ) : (
          <div className="mx-auto max-w-2xl">
            <header className="mb-5 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase text-community-muted">Luna · comunidades</p>
                <h2 className="mt-1 text-2xl font-semibold text-community-foreground">Grupos Públicos</h2>
              </div>
              <Button size="icon" aria-label="Crear grupo" title="Crear grupo" disabled={!user} onClick={() => { setMessage(""); setOpen(true); }}>
                <Plus />
              </Button>
            </header>

            <p className="mb-3 text-sm text-community-muted">Categoría: <span className="font-semibold text-community-foreground">{category === "Todos" ? "Todas" : category}</span></p>
            <div className="mb-5 flex gap-2 overflow-x-auto pb-2" aria-label="Categorías de grupos">
              {categories.map((item) => (
                <Button
                  key={item}
                  size="sm"
                  variant={category === item ? "default" : "ghost"}
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                  className={category === item ? "shrink-0" : "shrink-0 text-community-muted hover:text-community-foreground"}
                >
                  {item}
                </Button>
              ))}
            </div>

            {invite && (
              <p className="mb-3 text-sm text-community-foreground">
                Invitación a una comunidad · <Link to="/grupos" search={{ invite: "" }} className="font-semibold text-primary underline underline-offset-2">Ver todos</Link>
              </p>
            )}
            {message && <p role="alert" className="my-3 text-sm text-destructive">{message}</p>}
            {groups.isPending && <p role="status" className="py-8 text-center text-community-muted">Cargando comunidades…</p>}
            {groups.isError && <Button variant="ghost" onClick={() => groups.refetch()} className="text-community-foreground">Reintentar</Button>}

            <ul className="space-y-3">
              {items.map((group) => {
                const isJoined = joined(group.id);
                const GroupIcon = categoryIcon(group.category);
                return (
                  <li key={group.id} className="rounded-lg border border-community-border bg-community-card p-4 text-community-foreground">
                    <div className="flex items-start gap-3">
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-community-soft text-primary"><GroupIcon size={26} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-community-muted">{group.category}</p>
                        <h3 className="mt-0.5 break-words font-semibold">{group.name}</h3>
                        <p className="mt-1 break-words text-sm text-community-muted">{group.description || "Comunidad pública de Luna."}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="mr-auto flex items-center gap-1.5 text-xs text-community-muted"><Users size={15} />{memberCount(group.id).toLocaleString("es-PE")} miembros</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Copiar enlace de ${group.name}`}
                        title={copied === group.id ? "Enlace copiado" : "Copiar invitación"}
                        className="text-community-muted"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(`${window.location.origin}/grupos?invite=${group.id}`);
                            setCopied(group.id);
                          } catch {
                            setMessage("No se pudo copiar el enlace.");
                          }
                        }}
                      >
                        {copied === group.id ? <Check /> : <LinkIcon />}
                      </Button>
                      {isJoined ? (
                        <Button variant="default" onClick={() => setActiveGroup(group)}>Abrir chat</Button>
                      ) : (
                        <Button
                          disabled={!user || join.isPending}
                          onClick={() => join.mutate({ id: group.id, joined: false, openAfterJoin: true, group })}
                        >
                          {join.isPending ? "Uniéndome…" : "Unirme al instante"}
                        </Button>
                      )}
                    </div>
                    {isJoined && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={join.isPending}
                        onClick={() => join.mutate({ id: group.id, joined: true, openAfterJoin: false, group })}
                        className="mt-1 text-xs text-community-muted"
                      >
                        Salir del grupo
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>

            {!groups.isPending && !items.length && (
              <p className="py-10 text-center text-community-muted">
                {invite ? "No se encontró esta comunidad." : "Aún no hay comunidades en esta categoría."}
              </p>
            )}
            <p className="mt-5 text-xs text-community-muted">Cualquier tema legítimo, sin publicidad ni promociones comerciales.</p>
          </div>
        )}

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="w-[calc(100%-1.5rem)] border-community-border bg-community-card text-community-foreground sm:rounded-lg">
            <DialogTitle>Crear grupo</DialogTitle>
            <DialogDescription className="text-community-muted">Comunidad pública · sin aprobación previa</DialogDescription>
            <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); make.mutate(); }}>
              <input required maxLength={100} placeholder="Nombre del grupo" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="community-field w-full rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
              <textarea maxLength={500} placeholder="Descripción" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="community-field min-h-24 w-full rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
              <select aria-label="Categoría" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="community-field w-full rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring">
                {categories.filter((item) => item !== "Todos").map((item) => <option key={item}>{item}</option>)}
              </select>
              {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
              <Button disabled={make.isPending} className="w-full">{make.isPending ? "Creando…" : "Crear grupo"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}