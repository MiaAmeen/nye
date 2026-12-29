// EVERYTHING YOU ARE LIKELY TO CHANGE IS IN THIS FILE.
// Keep the quotes and the comma at the end of each line.

window.SETTINGS = {
  // YouTube playlist or video link (public or unlisted). A single video repeats.
  playlist: "https://youtu.be/1BwDECuA0zs?is=cGLbBL1rs74-O2fD",
  backupVideo: "backup.mov",          // backup video file (.mov or .mp4), uploaded next to this one

  midnightText: "Happy New Year !!! 😱🫪🥳", // replaces the countdown at midnight
  midnightColor: "#ffffff",           // color of that text
  confettiMinutes: 12000,                // how long confetti falls after midnight. Use 0 for none

  // As midnight gets close
  redMinutes: 30,                     // the clock turns red this many minutes before midnight
  alertMinutes: 10,                   // the flashing message appears this many minutes before midnight
  alertText: "JOIN US IN THE BASEMENT !!!", // THE FLASHING MESSAGE. Use "" for none
  flashSeconds: 1.5,                    // seconds from one flash to the next (0.4 is the fastest)
  fullScreenSeconds: 60,              // the countdown fills the whole screen for this many seconds. Use 0 for never

  font: "bold",                       // bold, deco, round or elegant
  clockColor: "#ffffff",
  clockSize: 1.6,                     // bigger number, bigger clock (never wider than the screen)
  clockX: 50,                         // 0 is the left edge, 100 is the right
  clockY: 82,                         // 0 is the top edge, 100 is the bottom
  backgroundColor: "#160b1f",         // behind the videos
};
