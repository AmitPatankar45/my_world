import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Download,
  Edit3,
  MapPin,
  Mic,
  Play,
  Plus,
  Share2,
  Sparkles,
  Square,
  Star,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MediaItem, TripMemory } from '../types/memory';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import {
  addVoiceNoteToTrip,
  getHeroPinnedPhotos,
  getTripMoods,
  getVoiceNotesForTrip,
  MOOD_PRESETS,
  removeVoiceNote,
  setTripMoods,
  toggleTripHeroPins,
  VoiceNoteItem,
} from '../utils/journalExtras';
import { formatAudioDuration } from '../utils/mediaHelpers';
import { downloadTripPostcard } from '../utils/postcardExporter';
import { getSoundscapeForContext, soundscapeEngine } from '../utils/soundscape';
import { ResolvedImage, ResolvedVideo } from './ResolvedMedia';

interface TripDetailViewProps {
  trip: TripMemory;
  placeName: string;
  userId?: string;
  onBack: () => void;
  onEdit: (trip: TripMemory) => void;
  onDelete: (trip: TripMemory) => Promise<void>;
  onToggleShare: (trip: TripMemory) => Promise<void>;
  onOpenLightbox: (
    items: MediaItem[],
    index: number,
    title?: string,
    location?: string,
    autoPlay?: boolean
  ) => void;
  readOnlySharedView?: boolean;
}

function VoiceMemoRow({
  note,
  readOnly,
  onDelete,
}: {
  note: VoiceNoteItem;
  readOnly: boolean;
  onDelete: (id: string) => void;
}) {
  const resolved = useResolvedMedia(note.url);

  return (
    <div className="glass-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-4 sm:p-5">
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-amberGlow">
          <Mic className="h-3 w-3 shrink-0" />
          <span>Voice Memo · {note.durationLabel}</span>
        </div>
        <p className="truncate font-serif text-xl font-light text-parchment">{note.title}</p>
      </div>

      <div className="flex items-center gap-3">
        {resolved ? (
          <audio
            src={resolved}
            controls
            preload="metadata"
            className="h-9 w-full sm:w-64 opacity-90"
          />
        ) : (
          <span className="text-xs uppercase tracking-[0.16em] text-sand/60">Preparing audio…</span>
        )}

        {!readOnly && (
          <button
            type="button"
            onClick={() => onDelete(note.id)}
            title="Remove voice memo"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-parchment/15 text-sand/70 transition-colors hover:border-red-400/50 hover:text-red-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function TripDetailView({
  trip,
  placeName,
  userId,
  onBack,
  onEdit,
  onDelete,
  onToggleShare,
  onOpenLightbox,
  readOnlySharedView = false,
}: TripDetailViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [exportingPostcard, setExportingPostcard] = useState(false);
  const [ambientPlaying, setAmbientPlaying] = useState(false);

  const [moods, setMoods] = useState<string[]>(() => getTripMoods(trip.id));
  const [editingMoods, setEditingMoods] = useState(false);
  const [, setPinRevision] = useState(0);

  const [voiceNotes, setVoiceNotes] = useState<VoiceNoteItem[]>(() => getVoiceNotesForTrip(trip.id));
  const [voiceTitle, setVoiceTitle] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [savingVoice, setSavingVoice] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordSecondsRef = useRef(0);

  const soundscape = getSoundscapeForContext(trip.placeSlug, `${trip.tripName} ${trip.destinationName}`);

  useEffect(() => {
    setMoods(getTripMoods(trip.id));
    setVoiceNotes(getVoiceNotesForTrip(trip.id));
    setAmbientPlaying(false);
    soundscapeEngine.stop();

    return () => {
      soundscapeEngine.stop();
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, [trip.id]);

  const photos = trip.media.filter((m) => m.type === 'photo');
  const videos = trip.media.filter((m) => m.type === 'video');
  const pinnablePhotos = photos.filter(
    (p) => p.url && !/\.(heic|heif)(\?.*)?$/i.test(p.url)
  );
  const pinnedUrls = new Set(getHeroPinnedPhotos().map((p) => p.url));
  const allTripPinned =
    pinnablePhotos.length > 0 && pinnablePhotos.every((p) => pinnedUrls.has(p.url));

  const handleTogglePinTrip = () => {
    toggleTripHeroPins(
      pinnablePhotos.map((p) => ({
        url: p.url,
        title: p.caption || trip.destinationName,
      }))
    );
    setPinRevision((n) => n + 1);
    window.dispatchEvent(new Event('myworld-pins-updated'));
  };

  const toggleAmbient = () => {
    if (ambientPlaying) {
      soundscapeEngine.stop();
      setAmbientPlaying(false);
    } else {
      setAmbientPlaying(soundscapeEngine.start(soundscape.mode));
    }
  };

  const handleSavePostcard = async () => {
    if (exportingPostcard) return;
    setExportingPostcard(true);
    try {
      await downloadTripPostcard(trip);
    } finally {
      setExportingPostcard(false);
    }
  };

  const handleToggleMood = (mood: string) => {
    const next = moods.includes(mood) ? moods.filter((m) => m !== mood) : [...moods, mood];
    setMoods(setTripMoods(trip.id, next));
  };

  const handleStartRecording = async () => {
    setVoiceError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceError('Microphone recording is not supported in this browser. You can upload an audio clip instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordChunksRef.current = [];
      recordSecondsRef.current = 0;
      setRecordSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setRecording(false);
        const blob = new Blob(recordChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size === 0) return;

        setSavingVoice(true);
        try {
          const item = await addVoiceNoteToTrip(
            trip.id,
            blob,
            voiceTitle || `${trip.destinationName} Note`,
            formatAudioDuration(recordSecondsRef.current),
            userId
          );
          setVoiceNotes((prev) => [item, ...prev]);
          setVoiceTitle('');
        } catch {
          setVoiceError('Could not preserve voice memo locally.');
        } finally {
          setSavingVoice(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        recordSecondsRef.current += 1;
        setRecordSeconds(recordSecondsRef.current);
      }, 1000);
    } catch {
      setVoiceError('Microphone permission was declined. You can still upload an audio file.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleUploadAudio = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setVoiceError(null);
    setSavingVoice(true);
    try {
      const label = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
      const item = await addVoiceNoteToTrip(
        trip.id,
        file,
        voiceTitle || label,
        'Audio Clip',
        userId
      );
      setVoiceNotes((prev) => [item, ...prev]);
      setVoiceTitle('');
    } catch {
      setVoiceError('Could not attach that audio file.');
    } finally {
      setSavingVoice(false);
    }
  };

  const handleDeleteVoiceNote = (noteId: string) => {
    removeVoiceNote(noteId);
    setVoiceNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(trip);
    } finally {
      setDeleting(false);
    }
  };

  const handleShare = async () => {
    await onToggleShare(trip);
    if (!trip.isShared) {
      const shareCode = trip.shareId || trip.id.slice(0, 8);
      const url = `${window.location.origin}${window.location.pathname}?shared=${shareCode}`;
      try {
        await navigator.clipboard.writeText(url);
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2600);
      } catch {
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2600);
      }
    }
  };

  return (
    <article className="animate-fade-up relative z-10 pb-32 sm:pb-36">
      <div className="relative h-[62vh] min-h-[430px] sm:h-[78vh] sm:min-h-[520px] w-full overflow-hidden">
        <div className="h-full w-full">
          <ResolvedImage
            src={trip.coverImage}
            alt={trip.destinationName}
            loading="eager"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/55 to-obsidian/35" />

        <div className="absolute inset-0 mx-auto flex max-w-6xl flex-col justify-between px-5 sm:px-10 pt-24 sm:pt-28 pb-8 sm:pb-12">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full glass-pill px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-parchment transition-colors hover:text-amberGlow"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {photos.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenLightbox(photos, 0, trip.tripName, trip.destinationName, true)
                  }
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-amberGlow/45 bg-amberGlow/15 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] text-parchment backdrop-blur-md transition-colors hover:bg-amberGlow/25"
                >
                  <Play className="h-3.5 w-3.5 text-amberGlow" />
                  <span>Relive Story</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleAmbient}
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-full glass-pill px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors ${
                  ambientPlaying
                    ? 'border-amberGlow/55 text-amberGlow'
                    : 'text-sand hover:text-parchment'
                }`}
              >
                {ambientPlaying ? (
                  <Volume2 className="h-3.5 w-3.5 text-amberGlow" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span>{soundscape.label}</span>
              </button>

              {pinnablePhotos.length > 0 && (
                <button
                  type="button"
                  onClick={handleTogglePinTrip}
                  title={
                    allTripPinned
                      ? 'Pinned to 3D Hero Globe — click to unpin'
                      : 'Pin trip photos to 3D Hero Globe'
                  }
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-full glass-pill px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors ${
                    allTripPinned
                      ? 'border-amberGlow/55 text-amberGlow'
                      : 'text-sand hover:text-parchment'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${allTripPinned ? 'fill-amberGlow text-amberGlow' : ''}`} />
                  <span>{allTripPinned ? 'Pinned' : 'Pin to World'}</span>
                </button>
              )}

              <button
                type="button"
                disabled={exportingPostcard}
                onClick={handleSavePostcard}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full glass-pill px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] text-sand transition-colors hover:border-amberGlow/50 hover:text-parchment disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-amberGlow" />
                <span>{exportingPostcard ? 'Creating…' : 'Postcard'}</span>
              </button>

              {!readOnlySharedView && (
                <>
                  <button
                    type="button"
                    onClick={handleShare}
                    title={
                      trip.isShared
                        ? 'Shared publicly — click to make private again'
                        : 'Private — click to intentionally share a link'
                    }
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-full glass-pill px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors ${
                      trip.isShared
                        ? 'text-amberGlow border-amberGlow/45'
                        : 'text-sand hover:text-parchment'
                    }`}
                  >
                    {copiedShare ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-amberGlow" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        {trip.isShared ? 'Shared' : 'Private'}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onEdit(trip)}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-full glass-pill px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] text-parchment transition-colors hover:border-amberGlow/50 hover:text-amberGlow"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full glass-pill text-sand/80 transition-colors hover:border-red-400/50 hover:text-red-300"
                    title="Delete memory"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="max-w-4xl space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-[11px] uppercase tracking-[0.24em] text-amberGlow">
              <span>{placeName}</span>
              <span className="h-1 w-1 rounded-full bg-amberGlow/60" />
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {trip.dateDisplay}
              </span>
              <span className="h-1 w-1 rounded-full bg-amberGlow/60" />
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {trip.locationName}
              </span>
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-light leading-[1.06] text-parchment">
              {trip.tripName}
            </h1>

            <p className="font-serif text-xl sm:text-2xl italic font-light text-goldSoft/90">
              {trip.destinationName}
            </p>
          </div>
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/85 px-6 backdrop-blur-md">
          <div className="animate-fade-up glass-surface max-w-md w-full rounded-3xl p-8 text-center space-y-5">
            <h3 className="font-serif text-3xl font-light text-parchment">
              Release this memory?
            </h3>
            <p className="text-sm font-light text-sand/85">
              &ldquo;{trip.tripName}&rdquo; and its attached photos and videos will be permanently
              removed from your journal.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-full border border-parchment/15 px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-parchment hover:border-parchment/40"
              >
                Keep It
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-full border border-red-400/50 bg-red-500/20 px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-red-200 hover:bg-red-500/30 disabled:opacity-50"
              >
                {deleting ? 'Removing…' : 'Delete Memory'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-6xl px-5 sm:px-10 pt-10 sm:pt-16 space-y-14 sm:space-y-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.26em] text-amberGlow">The Story</p>
            <p className="font-serif text-2xl italic font-light leading-snug text-parchment/95">
              &ldquo;{trip.shortMemory}&rdquo;
            </p>
          </div>
          <div className="lg:col-span-8 space-y-6">
            <p className="text-base sm:text-lg font-light leading-[1.9] text-sand/95 whitespace-pre-line">
              {trip.description}
            </p>

            {(moods.length > 0 || !readOnlySharedView) && (
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  {moods.map((mood) => (
                    <span
                      key={mood}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amberGlow/35 bg-amberGlow/10 px-3.5 py-1 text-[10px] uppercase tracking-[0.18em] text-goldSoft"
                    >
                      <Sparkles className="h-3 w-3 text-amberGlow" />
                      {mood}
                    </span>
                  ))}
                  {!readOnlySharedView && (
                    <button
                      type="button"
                      onClick={() => setEditingMoods((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-parchment/15 px-3.5 py-1 text-[10px] uppercase tracking-[0.18em] text-sand/75 transition-colors hover:border-amberGlow/45 hover:text-parchment"
                    >
                      <Plus className="h-3 w-3 text-amberGlow" />
                      {editingMoods ? 'Done' : moods.length > 0 ? 'Moods' : 'Add Mood'}
                    </button>
                  )}
                </div>

                {editingMoods && !readOnlySharedView && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {MOOD_PRESETS.map((preset) => {
                      const active = moods.includes(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleToggleMood(preset)}
                          className={`rounded-full px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-all ${
                            active
                              ? 'border border-amberGlow/60 bg-amberGlow/20 text-parchment'
                              : 'border border-parchment/10 bg-midnight/60 text-sand/75 hover:border-parchment/30'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Voice Memos from the Road */}
        {(voiceNotes.length > 0 || !readOnlySharedView) && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.26em] text-amberGlow">
                  Sounds Kept
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-parchment">
                  Voice Notes From the Road
                </h2>
              </div>

              {!readOnlySharedView && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    value={voiceTitle}
                    onChange={(e) => setVoiceTitle(e.target.value)}
                    placeholder="Title (optional)..."
                    className="w-44 rounded-full border border-parchment/15 bg-midnight/65 px-4 py-2 text-base sm:text-xs text-parchment placeholder:text-sand/40 focus:border-amberGlow focus:outline-none"
                  />

                  {!recording ? (
                    <button
                      type="button"
                      disabled={savingVoice}
                      onClick={handleStartRecording}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-amberGlow/45 bg-amberGlow/15 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-parchment transition-all hover:bg-amberGlow/25 disabled:opacity-50"
                    >
                      <Mic className="h-3.5 w-3.5 text-amberGlow" />
                      {savingVoice ? 'Saving…' : 'Record Note'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopRecording}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-red-400/60 bg-red-500/20 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-red-200 animate-pulse"
                    >
                      <Square className="h-3 w-3 fill-current" />
                      Stop · {formatAudioDuration(recordSeconds)}
                    </button>
                  )}

                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-parchment/15 bg-midnight/60 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-sand transition-colors hover:border-amberGlow/45 hover:text-parchment">
                    <span>Attach Audio</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={(e) => handleUploadAudio(e.target.files)}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

            {voiceError && (
              <p className="rounded-xl border border-amberGlow/30 bg-midnight/60 px-4 py-2.5 text-xs text-sand/85">
                {voiceError}
              </p>
            )}

            {voiceNotes.length > 0 && (
              <div className="space-y-3">
                {voiceNotes.map((note) => (
                  <VoiceMemoRow
                    key={note.id}
                    note={note}
                    readOnly={readOnlySharedView}
                    onDelete={handleDeleteVoiceNote}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {trip.memories.length > 0 && (
          <div className="space-y-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.26em] text-amberGlow">
                Moments Remembered
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-parchment">
                Personal Journal Entries
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {trip.memories.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="glass-surface rounded-3xl p-7 sm:p-8 space-y-4 transition-transform duration-500 hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.22em] text-amberGlow">
                    <span>{entry.dateLabel || `Memory 0${idx + 1}`}</span>
                    <Sparkles className="h-3.5 w-3.5 opacity-75" />
                  </div>
                  <h3 className="font-serif text-2xl sm:text-3xl font-light text-parchment">
                    {entry.title}
                  </h3>
                  <p className="text-sm sm:text-base font-light leading-relaxed text-sand/90 whitespace-pre-line">
                    {entry.story}
                  </p>
                  {entry.specialMoment && (
                    <div className="border-t border-parchment/10 pt-4">
                      <p className="text-[10px] uppercase tracking-[0.22em] text-amberGlow/85">
                        Special Moment
                      </p>
                      <p className="mt-1 font-serif text-lg italic font-light text-goldSoft">
                        {entry.specialMoment}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {photos.length > 0 && (
          <div className="space-y-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.26em] text-amberGlow">
                  Photographs
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-parchment">
                  Moments Frozen in Light
                </h2>
              </div>
              <p className="text-xs uppercase tracking-[0.2em] text-sand/70">
                Click any photograph to view full-screen
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {photos.map((photo, idx) => (
                <figure
                  key={photo.id}
                  onClick={() =>
                    onOpenLightbox(photos, idx, trip.tripName, trip.destinationName)
                  }
                  className={`group relative cursor-zoom-in overflow-hidden rounded-[24px] border border-parchment/10 bg-midnight/60 ${
                    idx === 0 && photos.length % 2 === 1 ? 'md:col-span-2 aspect-[16/9]' : 'aspect-[4/3]'
                  }`}
                >
                  <ResolvedImage
                    src={photo.url}
                    alt={photo.caption || trip.destinationName}
                    className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.05]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-95" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                    <p className="text-sm sm:text-base font-light text-parchment">
                      {photo.caption}
                    </p>
                    {photo.story && (
                      <p className="mt-1.5 font-serif text-base italic text-sand/85">
                        &ldquo;{photo.story}&rdquo;
                      </p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}

        {videos.length > 0 && (
          <div className="space-y-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.26em] text-amberGlow">
                Travel Films
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-parchment">
                Living Motion
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-8">
              {videos.map((video) => (
                <div
                  key={video.id}
                  className="glass-surface overflow-hidden rounded-[28px] p-4 sm:p-6 space-y-4"
                >
                  <ResolvedVideo
                    src={video.url}
                    className="aspect-video w-full rounded-2xl bg-obsidian object-cover"
                  />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-2">
                    <div>
                      <p className="text-base font-light text-parchment">{video.caption}</p>
                      {video.story && (
                        <p className="mt-1 font-serif text-base italic text-sand/85">
                          {video.story}
                        </p>
                      )}
                    </div>
                    {video.takenAt && (
                      <span className="text-[11px] uppercase tracking-[0.2em] text-amberGlow">
                        {video.takenAt}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
