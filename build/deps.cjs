// Optional helpers for Chrome-based tests and video rendering.
module.exports = {
  get chromium() { return require('playwright-core').chromium },
  get ffmpeg() { return process.env.FFMPEG_PATH || require('ffmpeg-static') }
}
