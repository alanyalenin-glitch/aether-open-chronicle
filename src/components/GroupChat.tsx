import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  FileText,
  Image as ImageIcon,
  Link2,
  MapPin,
  MoreVertical,
  Music,
  Paperclip,
  Phone,
  Send,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import mountain from "@/assets/post-mountain.jpg";
import { Avatar } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStore, type User } from "@/lib/store";

type PublicGroup = { id: string; name: string; description: string; category: string };
type AttachmentKind = "image" | "audio" | "file" | "location" | "contact";
type GroupAttachment = {
  kind: AttachmentKind;
  name: string;
  url?: string;
  size?: number;
  detail?: string;
};
type GroupMessage = {
  id: string;
  sender: User;
  text: string;
  time: string;
  attachment?: GroupAttachment;
};

const fallbackUsers = {
  u1: { id: "u1", name: "Lucía Ríos", handle: "lucia", bio: "", hue: 185 } satisfies User,
  u2: { id: "u2", name: "Mateo Vega", handle: "mateo", bio: "", hue: 260 } satisfies User,
  u3: { id: "u3", name: "Inés Paredes", handle: "ines", bio: "", hue: 20 } satisfies User,
};

const fileSize = (size?: number) => {
  if (!size) return "";
  return size >= 1_000_000 ? `${(size / 1_000_000).toFixed(1)} MB` : `${Math.ceil(size / 1_000)} KB`;
};

function localTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function GroupChat({
  group,
  memberCount,
  onBack,
}: {
  group: PublicGroup;
  memberCount: number;
  onBack: () => void;
}) {
  const { me, getUser } = useStore();
  const lucia = getUser("u1") ?? fallbackUsers.u1;
  const mateo = getUser("u2") ?? fallbackUsers.u2;
  const ines = getUser("u3") ?? fallbackUsers.u3;
  const currentUser = me ?? { id: "local-member", name: "Miembro Luna", handle: "miembro", bio: "", hue: 190 };
  const [messages, setMessages] = useState<GroupMessage[]>(() => [
    {
      id: `${group.id}-intro`,
      sender: lucia,
      text: "¡Hola a todas y todos! Comparto una muestra de audio para el grupo.",
      time: "10:15",
      attachment: {
        kind: "audio",
        name: "Luna · muestra de audio.wav",
        url: "/audio/luna-muestra-1.wav",
      },
    },
    {
      id: `${group.id}-photo`,
      sender: mateo,
      text: "También dejo esta foto de la caminata de hoy.",
      time: "10:16",
      attachment: { kind: "image", name: "Amanecer en la montaña", url: mountain },
    },
    {
      id: `${group.id}-reply`,
      sender: ines,
      text: "¡Qué bonito! ¿Quién se suma a la próxima?",
      time: "10:17",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [attachOpen, setAttachOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactDetail, setContactDetail] = useState("");
  const [callType, setCallType] = useState<"audio" | "video" | null>(null);
  const [callActive, setCallActive] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const documentRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<string[]>([]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  useEffect(() => () => {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!callActive) return;
    const timer = window.setInterval(() => setCallSeconds((seconds) => seconds + 1), 1000);
    return () => window.clearInterval(timer);
  }, [callActive]);

  const addMessage = (text: string, attachment?: GroupAttachment) => {
    setMessages((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        sender: currentUser,
        text,
        time: localTime(),
        ...(attachment ? { attachment } : {}),
      },
    ]);
    setNotice("");
  };

  const sendText = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    addMessage(clean);
    setDraft("");
  };

  const selectFile = (event: ChangeEvent<HTMLInputElement>, kind: "image" | "audio" | "file") => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    setAttachOpen(false);
    if (!file) return;
    if (file.size > 20_000_000) {
      setNotice("El archivo supera el límite de 20 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrls.current.push(url);
    addMessage("", { kind, name: file.name, size: file.size, url });
  };

  const shareLocation = () => {
    setAttachOpen(false);
    if (!navigator.geolocation) {
      setNotice("Este dispositivo no permite compartir la ubicación.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const detail = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
        addMessage("", { kind: "location", name: "Ubicación compartida", detail });
      },
      () => setNotice("No se pudo obtener la ubicación. Revisa el permiso del dispositivo."),
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 10_000 },
    );
  };

  const sendContact = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!contactName.trim() || !contactDetail.trim()) return;
    addMessage("", { kind: "contact", name: contactName.trim(), detail: contactDetail.trim() });
    setContactName("");
    setContactDetail("");
    setContactOpen(false);
    setAttachOpen(false);
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/grupos?invite=${group.id}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setNotice("No se pudo copiar el enlace de invitación.");
    }
  };

  const finishCall = () => {
    setCallType(null);
    setCallActive(false);
    setCallSeconds(0);
  };

  return (
    <section className="community-stage community-chat-frame -mx-3 px-3 pb-2 pt-2" aria-label={`Chat grupal de ${group.name}`}>
      <div className="flex shrink-0 items-center gap-2 border-b border-community-border bg-community-card px-2 py-2">
        <Button variant="ghost" size="icon" aria-label="Volver a grupos" title="Volver" onClick={onBack} className="text-community-foreground">
          <ArrowLeft />
        </Button>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-community-soft text-primary"><Users size={20} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold text-community-foreground">{group.name}</h2>
          <p className="text-xs text-community-muted">{memberCount.toLocaleString("es-PE")} miembros</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Videollamada grupal" title="Videollamada" onClick={() => setCallType("video")} className="text-primary">
          <Video />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Llamada de audio grupal" title="Llamada de audio" onClick={() => setCallType("audio")} className="text-primary">
          <Phone />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Opciones del grupo" title="Opciones del grupo" onClick={() => setOptionsOpen(true)} className="text-community-foreground">
          <MoreVertical />
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-2 py-4" aria-live="polite">
        <p className="mx-auto rounded-full bg-community-soft px-3 py-1 text-center text-xs text-community-muted">Conversación del grupo</p>
        {messages.map((message) => {
          const mine = message.sender.id === currentUser.id;
          return (
            <article key={message.id} className={`flex max-w-[92%] items-start gap-2 ${mine ? "ml-auto flex-row-reverse" : "mr-auto"}`}>
              <Avatar user={message.sender} size={32} />
              <div className={`min-w-0 flex-1 ${mine ? "text-right" : "text-left"}`}>
                <div className={`mb-1 flex items-center gap-2 text-xs text-community-muted ${mine ? "justify-end" : ""}`}>
                  <span className="font-medium text-community-foreground">{mine ? "Tú" : message.sender.name}</span>
                  <time>{message.time}</time>
                </div>
                <div className={`inline-block max-w-full rounded-lg border border-community-border px-3 py-2 text-left ${mine ? "bg-primary text-primary-foreground" : "bg-community-card text-community-foreground"}`}>
                  {message.text && <p className="whitespace-pre-wrap break-words text-sm">{message.text}</p>}
                  {message.attachment && <AttachmentContent attachment={message.attachment} mine={mine} />}
                </div>
              </div>
            </article>
          );
        })}
        <div ref={endRef} />
      </div>

      {notice && <p role="status" className="mb-2 px-2 text-sm text-community-foreground">{notice}</p>}
      <div className="relative z-10 shrink-0 px-1 pb-1">
        {attachOpen && (
          <div className="fade-up absolute bottom-full left-1 right-1 mb-2 grid grid-cols-2 gap-1 rounded-lg border border-community-border bg-community-card p-2 shadow-lg sm:grid-cols-3">
            <AttachmentOption icon={FileText} label="Documento" onClick={() => documentRef.current?.click()} />
            <AttachmentOption icon={Camera} label="Cámara" onClick={() => cameraRef.current?.click()} />
            <AttachmentOption icon={ImageIcon} label="Galería" onClick={() => galleryRef.current?.click()} />
            <AttachmentOption icon={Music} label="Audio" onClick={() => audioRef.current?.click()} />
            <AttachmentOption icon={MapPin} label="Ubicación" onClick={shareLocation} />
            <AttachmentOption icon={Users} label="Contacto" onClick={() => { setAttachOpen(false); setContactOpen(true); }} />
          </div>
        )}
        <input ref={documentRef} type="file" aria-label="Seleccionar documento" hidden onChange={(event) => selectFile(event, "file")} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" aria-label="Capturar foto" hidden onChange={(event) => selectFile(event, "image")} />
        <input ref={galleryRef} type="file" accept="image/*" aria-label="Seleccionar imagen de galería" hidden onChange={(event) => selectFile(event, "image")} />
        <input ref={audioRef} type="file" accept="audio/*,.mp3,.wav,.m4a" aria-label="Seleccionar audio" hidden onChange={(event) => selectFile(event, "audio")} />
        <form onSubmit={sendText} className="flex items-center gap-1 rounded-lg border border-community-border bg-community-card p-1.5">
          <Button type="button" variant="ghost" size="icon" aria-label="Adjuntar archivo" title="Adjuntar" onClick={() => setAttachOpen((open) => !open)} className={attachOpen ? "bg-community-soft text-primary" : "text-community-muted"}>
            <Paperclip />
          </Button>
          <input
            aria-label="Escribe un mensaje"
            value={draft}
            maxLength={2000}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Escribe un mensaje…"
            className="community-field min-w-0 flex-1 rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <Button type="submit" size="icon" aria-label="Enviar mensaje" title="Enviar mensaje" disabled={!draft.trim()} className="shrink-0">
            <Send />
          </Button>
        </form>
        <p className="mt-1 px-2 text-center text-[11px] text-community-muted">Los mensajes y archivos de esta vista son una demostración local.</p>
      </div>

      <Dialog open={optionsOpen} onOpenChange={setOptionsOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] border-community-border bg-community-card text-community-foreground sm:rounded-lg">
          <DialogTitle>Opciones del grupo</DialogTitle>
          <DialogDescription className="text-community-muted">{group.category} · {memberCount.toLocaleString("es-PE")} miembros</DialogDescription>
          <p className="break-words text-sm text-community-foreground">{group.description || "Comunidad pública de Luna."}</p>
          <Button onClick={copyInvite} className="w-full">
            {copied ? <Check /> : <Link2 />}{copied ? "Enlace copiado" : "Copiar enlace de invitación"}
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] border-community-border bg-community-card text-community-foreground sm:rounded-lg">
          <DialogTitle>Compartir contacto</DialogTitle>
          <DialogDescription className="text-community-muted">Añade los datos que quieres compartir en este chat.</DialogDescription>
          <form onSubmit={sendContact} className="space-y-3">
            <input required maxLength={100} value={contactName} onChange={(event) => setContactName(event.target.value)} placeholder="Nombre del contacto" className="community-field w-full rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
            <input required maxLength={180} value={contactDetail} onChange={(event) => setContactDetail(event.target.value)} placeholder="Teléfono o correo" className="community-field w-full rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
            <Button className="w-full" type="submit">Compartir contacto</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={callType !== null} onOpenChange={(open) => { if (!open) finishCall(); }}>
        <DialogContent className="w-[calc(100%-1.5rem)] border-community-border bg-community-card text-community-foreground sm:rounded-lg">
          <DialogTitle>{callType === "video" ? "Videollamada grupal" : "Llamada de audio grupal"}</DialogTitle>
          <DialogDescription className="text-community-muted">{group.name} · simulada</DialogDescription>
          <div className="flex items-center gap-3 rounded-lg bg-community-soft p-3">
            <Avatar user={currentUser} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{callActive ? "Llamada en curso" : "Listo para iniciar"}</p>
              <p className="text-xs text-community-muted">{callActive ? `${Math.floor(callSeconds / 60)}:${String(callSeconds % 60).padStart(2, "0")}` : "La experiencia de llamada es una simulación."}</p>
            </div>
          </div>
          <DialogFooter>
            {callActive ? (
              <Button variant="destructive" onClick={finishCall} className="w-full">Finalizar llamada</Button>
            ) : (
              <Button onClick={() => setCallActive(true)} className="w-full">Iniciar llamada simulada</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function AttachmentOption({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button type="button" variant="ghost" onClick={onClick} className="h-auto justify-start whitespace-normal px-2 py-2 text-community-foreground">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-community-soft text-primary"><Icon size={17} /></span>
      <span className="text-xs">{label}</span>
    </Button>
  );
}

function AttachmentContent({ attachment, mine }: { attachment: GroupAttachment; mine: boolean }) {
  if (attachment.kind === "image" && attachment.url) {
    return <img src={attachment.url} alt={attachment.name} className="mt-2 max-h-64 w-full rounded-md object-cover" />;
  }
  if (attachment.kind === "audio") {
    return (
      <div className={`mt-1 min-w-0 rounded-md p-2 ${mine ? "bg-background/15" : "bg-community-soft"}`}>
        <p className="mb-2 truncate text-xs font-medium">{attachment.name}</p>
        {attachment.url && <audio controls preload="metadata" src={attachment.url} className="h-9 max-w-full" />}
        {attachment.size && <p className="mt-1 text-[11px] opacity-75">{fileSize(attachment.size)}</p>}
      </div>
    );
  }
  if (attachment.kind === "location") {
    const [latitude, longitude] = (attachment.detail ?? "").split(",").map((part) => part.trim());
    const mapUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}`;
    return <a href={mapUrl} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-2 text-sm underline underline-offset-2"><MapPin size={18} /><span><strong className="block">Ubicación compartida</strong><span className="text-xs opacity-75">{attachment.detail}</span></span></a>;
  }
  if (attachment.kind === "contact") {
    return <div className="mt-1 flex items-center gap-2 text-sm"><Users size={18} /><span><strong>{attachment.name}</strong><br />{attachment.detail}</span></div>;
  }
  return (
    <div className="mt-1 flex min-w-0 items-center gap-2 text-sm">
      <FileText size={19} />
      <span className="min-w-0">
        <span className="block max-w-56 truncate font-medium">{attachment.name}</span>
        <span className="text-xs opacity-75">{fileSize(attachment.size) || "Documento"}</span>
      </span>
      {attachment.url && <a href={attachment.url} download={attachment.name} aria-label={`Descargar ${attachment.name}`} className="ml-auto rounded-md p-1 underline underline-offset-2">Descargar</a>}
    </div>
  );
}