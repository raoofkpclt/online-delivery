import { useEffect } from "react";
import { useAuth } from "../../routes/AuthContext";
import { watchIncoming } from "../../service/notificationService";
// put the sound file here: src/assets/notification.wav
import soundUrl from "../../assets/notification.wav";

/* One shared audio element, created once and reused. */
let audio: HTMLAudioElement | null = null;
let unlocked = false;

function getAudio() {
  if (!audio) {
    audio = new Audio(soundUrl);
    audio.preload = "auto";
  }
  return audio;
}

/** Plays the sound. Never throws: a blocked or failed sound must not break the app. */
function playSound() {
  try {
    const a = getAudio();
    a.currentTime = 0;
    void a.play().catch(() => {});
  } catch {
    /* ignore */
  }
}

/** Browsers only allow sound after the person has touched the page once, so "unlock" it on the first tap. */
function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  try {
    const a = getAudio();
    a.muted = true;
    void a
      .play()
      .then(() => {
        a.pause();
        a.currentTime = 0;
        a.muted = false;
      })
      .catch(() => {
        a.muted = false;
        unlocked = false; // try again on the next tap
      });
  } catch {
    unlocked = false;
  }
}

/**
 * Renders nothing. Plays a sound whenever a NEW notification arrives while the app is open:
 * customers hear it for their own notifications, admins also for the shared admin inbox (new orders).
 * Put it once inside your Router + AuthProvider, next to <PushSetup />.
 */
export default function NotificationSound() {
  const { user, profile } = useAuth();
  const uid = user?.uid;
  const isAdmin = !!profile?.isAdmin;

  // unlock sound on the first touch or click
  useEffect(() => {
    const events = ["pointerdown", "touchstart", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, unlockAudio, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, unlockAudio));
  }, []);

  // listen for new notifications
  useEffect(() => {
    if (!uid) return;
    const stops = [watchIncoming(uid, playSound)];
    if (isAdmin) stops.push(watchIncoming("admin", playSound));
    return () => stops.forEach((stop) => stop());
  }, [uid, isAdmin]);

  return null;
}