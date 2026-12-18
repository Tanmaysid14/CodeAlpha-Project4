// Edit this list to add your own songs: put the audio files in the songs folder.
const songs = [
  { title: "Sunrise Drive", artist: "CodeAlpha Demo", src: "songs/sunrise-drive.mp3", colors: ["#f59e0b", "#ef4444"] },
  { title: "Midnight Code", artist: "CodeAlpha Demo", src: "songs/midnight-code.mp3", colors: ["#6366f1", "#06b6d4"] },
  { title: "Slow Monsoon", artist: "CodeAlpha Demo", src: "songs/slow-monsoon.mp3", colors: ["#0ea5e9", "#10b981"] },
  { title: "City Lights", artist: "CodeAlpha Demo", src: "songs/city-lights.mp3", colors: ["#ec4899", "#8b5cf6"] },
];

const $ = (id) => document.getElementById(id);
const audio = $("audio");
const player = document.querySelector(".player");
const playButton = $("play");
const progress = $("progress");
const volume = $("volume");
const muteButton = $("mute");
const shuffleButton = $("shuffle");
const repeatButton = $("repeat");
const playlist = $("playlist");

let index = 0;
let shuffle = false;
let repeat = false;
let seeking = false;

// ---------- Helpers ----------
function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

// Colours the filled part of a slider
function setFill(slider) {
  const percent = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
  slider.style.setProperty("--fill", `${percent}%`);
}

// ---------- Playlist ----------
function renderPlaylist() {
  songs.forEach((song, i) => {
    const item = document.createElement("li");
    item.innerHTML = `
      <button type="button">
        <span class="track-text"><strong></strong><small></small></span>
        <span class="track-time">--:--</span>
      </button>`;
    item.querySelector("strong").textContent = song.title;
    item.querySelector("small").textContent = song.artist;
    item.querySelector("button").addEventListener("click", () => {
      loadSong(i);
      play();
    });
    playlist.appendChild(item);

    // Read each song's length without playing it
    const probe = new Audio();
    probe.preload = "metadata";
    probe.src = song.src;
    probe.addEventListener("loadedmetadata", () => {
      item.querySelector(".track-time").textContent = formatTime(probe.duration);
    });
  });
}

function markActive() {
  [...playlist.children].forEach((item, i) => item.classList.toggle("active", i === index));
}

// ---------- Playback ----------
function loadSong(i) {
  index = (i + songs.length) % songs.length;
  const song = songs[index];

  audio.src = song.src;
  $("title").textContent = song.title;
  $("artist").textContent = song.artist;
  $("current").textContent = "0:00";
  $("duration").textContent = "0:00";
  progress.value = 0;
  setFill(progress);

  const cover = $("cover");
  cover.style.setProperty("--c1", song.colors[0]);
  cover.style.setProperty("--c2", song.colors[1]);
  document.title = `${song.title} | Music Player`;
  markActive();
}

function play() {
  // play() returns a promise that rejects if the browser blocks playback
  audio.play().catch(() => setPlaying(false));
}

function setPlaying(isPlaying) {
  player.classList.toggle("playing", isPlaying);
  playButton.innerHTML = isPlaying ? "&#10074;&#10074;" : "&#9654;&#xFE0E;";
  playButton.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
}

function togglePlay() {
  if (audio.paused) play();
  else audio.pause();
}

function changeSong(step) {
  const wasPlaying = !audio.paused;

  if (shuffle && songs.length > 1) {
    let next;
    do {
      next = Math.floor(Math.random() * songs.length);
    } while (next === index);
    loadSong(next);
  } else {
    loadSong(index + step);
  }

  if (wasPlaying) play();
}

function toggleOption(button, isOn) {
  button.setAttribute("aria-pressed", isOn);
}

// ---------- Audio events ----------
audio.addEventListener("play", () => setPlaying(true));
audio.addEventListener("pause", () => setPlaying(false));

audio.addEventListener("loadedmetadata", () => {
  $("duration").textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  if (seeking || !audio.duration) return;
  progress.value = (audio.currentTime / audio.duration) * 100;
  setFill(progress);
  $("current").textContent = formatTime(audio.currentTime);
});

audio.addEventListener("ended", () => {
  if (repeat) {
    audio.currentTime = 0;
    play();
  } else if ($("autoplay").checked) {
    loadSong(shuffle ? Math.floor(Math.random() * songs.length) : index + 1);
    play();
  }
});

audio.addEventListener("error", () => {
  $("artist").textContent = "Could not load this song";
});

// ---------- Controls ----------
playButton.addEventListener("click", togglePlay);
$("next").addEventListener("click", () => changeSong(1));

$("prev").addEventListener("click", () => {
  // After 3 seconds, Previous restarts the song instead of going back
  if (audio.currentTime > 3) audio.currentTime = 0;
  else changeSong(-1);
});

shuffleButton.addEventListener("click", () => {
  shuffle = !shuffle;
  toggleOption(shuffleButton, shuffle);
});

repeatButton.addEventListener("click", () => {
  repeat = !repeat;
  toggleOption(repeatButton, repeat);
});

// Progress bar: dragging previews the time, releasing jumps there
progress.addEventListener("input", () => {
  seeking = true;
  setFill(progress);
  $("current").textContent = formatTime((progress.value / 100) * audio.duration);
});

progress.addEventListener("change", () => {
  if (audio.duration) audio.currentTime = (progress.value / 100) * audio.duration;
  seeking = false;
});

// Volume
function updateVolumeIcon() {
  const silent = audio.muted || audio.volume === 0;
  muteButton.innerHTML = silent ? "&#128263;&#xFE0E;" : "&#128266;&#xFE0E;";
  muteButton.setAttribute("aria-label", silent ? "Unmute" : "Mute");
}

volume.addEventListener("input", () => {
  audio.volume = Number(volume.value);
  audio.muted = false;
  setFill(volume);
  updateVolumeIcon();
});

muteButton.addEventListener("click", () => {
  audio.muted = !audio.muted;
  updateVolumeIcon();
});

// ---------- Keyboard ----------
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.matches("input[type='range']") && event.key.startsWith("Arrow")) return;
  if (event.target.matches("button") && event.key === " ") return; // let focused buttons handle Space

  const volumeStep = (delta) => {
    volume.value = Math.min(1, Math.max(0, Number(volume.value) + delta));
    volume.dispatchEvent(new Event("input"));
  };

  switch (event.key) {
    case " ": togglePlay(); break;
    case "ArrowRight": changeSong(1); break;
    case "ArrowLeft": changeSong(-1); break;
    case "ArrowUp": volumeStep(0.1); break;
    case "ArrowDown": volumeStep(-0.1); break;
    case "m": case "M": muteButton.click(); break;
    default: return;
  }
  event.preventDefault();
});

// ---------- Start ----------
audio.volume = Number(volume.value);
setFill(volume);
renderPlaylist();
loadSong(0);
