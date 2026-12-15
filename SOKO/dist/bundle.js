var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "../home/sandbox/node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio) {
          var self = this || Howler3;
          if (audio._unlocked) {
            self._html5AudioPool.push(audio);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key) {
              xhr.setRequestHeader(key, self._xhr.headers[key]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/main.ts
import * as THREE2 from "three";

// src/types.ts
var GRID_W = 25;
var GRID_H = 20;
var PART_NAMES = {
  [0 /* Floor */]: "\u5E8A",
  [1 /* Wall */]: "\u58C1",
  [2 /* Box */]: "\u8377\u7269",
  [3 /* Target */]: "\u8377\u7269\u7F6E\u304D\u5834",
  [4 /* Player */]: "\u30D7\u30EC\u30A4\u30E4\u30FC\u30ED\u30DC",
  [5 /* BoxOnTarget */]: "\u7F6E\u304D\u5834\u306E\u4E0A\u306E\u8377\u7269",
  [6 /* PlayerOnTarget */]: "\u7F6E\u304D\u5834\u306E\u4E0A\u306E\u30ED\u30DC"
};
var EDIT_PART_ORDER = [
  0 /* Floor */,
  1 /* Wall */,
  2 /* Box */,
  3 /* Target */,
  4 /* Player */,
  5 /* BoxOnTarget */
];

// src/stages.ts
function buildCenteredStage(id, name, ascii) {
  const grid = new Array(GRID_W * GRID_H).fill(0 /* Floor */);
  for (let x = 0; x < GRID_W; x++) {
    grid[0 * GRID_W + x] = 1 /* Wall */;
    grid[(GRID_H - 1) * GRID_W + x] = 1 /* Wall */;
  }
  for (let y = 0; y < GRID_H; y++) {
    grid[y * GRID_W + 0] = 1 /* Wall */;
    grid[y * GRID_W + (GRID_W - 1)] = 1 /* Wall */;
  }
  const h = ascii.length;
  const w = Math.max(...ascii.map((r) => r.length));
  const offX = Math.floor((GRID_W - w) / 2);
  const offY = Math.floor((GRID_H - h) / 2);
  for (let r = 0; r < h; r++) {
    const line = ascii[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      const gx = offX + c;
      const gy = offY + r;
      if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) continue;
      const idx = gy * GRID_W + gx;
      switch (ch) {
        case "#":
          grid[idx] = 1 /* Wall */;
          break;
        case "$":
          grid[idx] = 2 /* Box */;
          break;
        case "o":
          grid[idx] = 3 /* Target */;
          break;
        case "@":
          grid[idx] = 4 /* Player */;
          break;
        default:
          grid[idx] = 0 /* Floor */;
          break;
      }
    }
  }
  return { id, name, isBuiltIn: true, grid };
}
var BUILT_IN_STAGES = [
  // Stage 1: Gentle intro — 2 boxes straight push + simple turn
  buildCenteredStage("builtin_1", "\u30B9\u30C6\u30FC\u30B8 1\uFF1A\u306F\u3058\u3081\u3066\u306E\u5009\u5EAB", [
    "#########",
    "#.......#",
    "#.@.$..o#",
    "#.......#",
    "#...$..o#",
    "#.......#",
    "#########"
  ]),
  // Stage 2: Corner turns & room maneuvering (3 boxes)
  buildCenteredStage("builtin_2", "\u30B9\u30C6\u30FC\u30B8 2\uFF1A\u304B\u3069\u3063\u3053\u904B\u3073", [
    "##########",
    "#..o..o..#",
    "#..####..#",
    "#.$....$.#",
    "#...@....#",
    "#...$....#",
    "#...o....#",
    "##########"
  ]),
  // Stage 3: Two chambers with a doorway (3 boxes)
  buildCenteredStage("builtin_3", "\u30B9\u30C6\u30FC\u30B8 3\uFF1A\u3075\u305F\u3064\u306E\u5C0F\u90E8\u5C4B", [
    "###########",
    "#....#....#",
    "#.@$.#..o.#",
    "#..$.#..o.#",
    "#....#....#",
    "#..$....o.#",
    "#....#....#",
    "###########"
  ]),
  // Stage 4: Central pillar push-around (4 boxes)
  buildCenteredStage("builtin_4", "\u30B9\u30C6\u30FC\u30B8 4\uFF1A\u3050\u308B\u3063\u3068\u56DE\u3063\u3066", [
    "###########",
    "#....o....#",
    "#..#.#.#..#",
    "#.o.$@$.o.#",
    "#...$#$...#",
    "#....o....#",
    "#.........#",
    "###########"
  ]),
  // Stage 5: Classic compact warehouse challenge (5 boxes)
  buildCenteredStage("builtin_5", "\u30B9\u30C6\u30FC\u30B8 5\uFF1A\u30DE\u30B9\u30BF\u30FC\u5009\u5EAB", [
    "############",
    "#....##....#",
    "#..o.##.o..#",
    "#..$.##.$..#",
    "#....@.....#",
    "#..$.##.$..#",
    "#..o.$..o..#",
    "#....o.....#",
    "############"
  ])
];
function createBlankRoomGrid() {
  const grid = new Array(GRID_W * GRID_H).fill(0 /* Floor */);
  for (let x = 0; x < GRID_W; x++) {
    grid[0 * GRID_W + x] = 1 /* Wall */;
    grid[(GRID_H - 1) * GRID_W + x] = 1 /* Wall */;
  }
  for (let y = 0; y < GRID_H; y++) {
    grid[y * GRID_W + 0] = 1 /* Wall */;
    grid[y * GRID_W + (GRID_W - 1)] = 1 /* Wall */;
  }
  const cx = Math.floor(GRID_W / 2);
  const cy = Math.floor(GRID_H / 2);
  grid[cy * GRID_W + (cx - 2)] = 4 /* Player */;
  grid[cy * GRID_W + cx] = 2 /* Box */;
  grid[cy * GRID_W + (cx + 2)] = 3 /* Target */;
  return grid;
}
function validateStageGrid(grid) {
  let robotCount = 0;
  let boxCount = 0;
  let targetCount = 0;
  for (let i = 0; i < grid.length; i++) {
    const p = grid[i];
    if (p === 4 /* Player */) {
      robotCount++;
    } else if (p === 2 /* Box */) {
      boxCount++;
    } else if (p === 3 /* Target */) {
      targetCount++;
    } else if (p === 5 /* BoxOnTarget */) {
      boxCount++;
      targetCount++;
    } else if (p === 6 /* PlayerOnTarget */) {
      robotCount++;
      targetCount++;
    }
  }
  if (robotCount !== 1) {
    return { ok: false, reason: "\u30D7\u30EC\u30A4\u30E4\u30FC\u30ED\u30DC\u30921\u4F53\u914D\u7F6E\u3057\u3066\u304F\u3060\u3055\u3044", robotCount, boxCount, targetCount };
  }
  if (boxCount < 1) {
    return { ok: false, reason: "\u8377\u7269\u30921\u500B\u4EE5\u4E0A\u914D\u7F6E\u3057\u3066\u304F\u3060\u3055\u3044", robotCount, boxCount, targetCount };
  }
  if (targetCount < boxCount) {
    return { ok: false, reason: `\u8377\u7269\u7F6E\u304D\u5834\u304C\u8DB3\u308A\u307E\u305B\u3093\uFF08\u8377\u7269${boxCount}\u500B / \u7F6E\u304D\u5834${targetCount}\u500B\uFF09`, robotCount, boxCount, targetCount };
  }
  return { ok: true, robotCount, boxCount, targetCount };
}
function parseSokobanText(rawText) {
  const rawLines = rawText.replace(/\r\n?/g, "\n").replace(/\u3000/g, " ").split("\n");
  let firstNonEmpty = 0;
  while (firstNonEmpty < rawLines.length && rawLines[firstNonEmpty].trim().length === 0) {
    firstNonEmpty++;
  }
  let lastNonEmpty = rawLines.length - 1;
  while (lastNonEmpty >= firstNonEmpty && rawLines[lastNonEmpty].trim().length === 0) {
    lastNonEmpty--;
  }
  if (firstNonEmpty > lastNonEmpty) {
    return { ok: false, reason: "\u30DE\u30C3\u30D7\u306E\u30C6\u30AD\u30B9\u30C8\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044" };
  }
  const trimmedLines = rawLines.slice(firstNonEmpty, lastNonEmpty + 1).map((l) => l.replace(/\s+$/, ""));
  const nonEmptyLengths = trimmedLines.filter((l) => l.length > 0).map((l) => l.match(/^ */)?.[0].length ?? 0);
  const minIndent = nonEmptyLengths.length > 0 ? Math.min(...nonEmptyLengths) : 0;
  const lines = trimmedLines.map((l) => l.slice(minIndent));
  const rawH = lines.length;
  const rawW = Math.max(...lines.map((l) => l.length));
  if (rawW === 0 || rawH === 0) {
    return { ok: false, reason: "\u30DE\u30C3\u30D7\u306E\u30C6\u30AD\u30B9\u30C8\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044" };
  }
  const truncated = rawW > GRID_W || rawH > GRID_H;
  const h = Math.min(rawH, GRID_H);
  const w = Math.min(rawW, GRID_W);
  const grid = new Array(GRID_W * GRID_H).fill(0 /* Floor */);
  if (w <= GRID_W - 2 && h <= GRID_H - 2) {
    for (let x = 0; x < GRID_W; x++) {
      grid[0 * GRID_W + x] = 1 /* Wall */;
      grid[(GRID_H - 1) * GRID_W + x] = 1 /* Wall */;
    }
    for (let y = 0; y < GRID_H; y++) {
      grid[y * GRID_W + 0] = 1 /* Wall */;
      grid[y * GRID_W + (GRID_W - 1)] = 1 /* Wall */;
    }
  }
  const offX = Math.floor((GRID_W - w) / 2);
  const offY = Math.floor((GRID_H - h) / 2);
  for (let r = 0; r < h; r++) {
    const line = lines[r];
    const maxC = Math.min(line.length, w);
    for (let c = 0; c < maxC; c++) {
      const ch = line[c];
      const idx = (offY + r) * GRID_W + (offX + c);
      switch (ch) {
        case "#":
        case "\uFF03":
          grid[idx] = 1 /* Wall */;
          break;
        case "$":
        case "\uFF04":
        case "B":
        case "b":
          grid[idx] = 2 /* Box */;
          break;
        case ".":
        case "\uFF0E":
        case "G":
        case "g":
          grid[idx] = 3 /* Target */;
          break;
        case "@":
        case "\uFF20":
        case "P":
        case "p":
          grid[idx] = 4 /* Player */;
          break;
        case "&":
        case "\uFF06":
        case "*":
        case "\uFF0A":
          grid[idx] = 5 /* BoxOnTarget */;
          break;
        case "+":
        case "\uFF0B":
          grid[idx] = 6 /* PlayerOnTarget */;
          break;
        case " ":
        case "-":
        case "_":
        default:
          grid[idx] = 0 /* Floor */;
          break;
      }
    }
  }
  const val = validateStageGrid(grid);
  return {
    ok: true,
    grid,
    width: w,
    height: h,
    truncated,
    robotCount: val.robotCount,
    boxCount: val.boxCount,
    targetCount: val.targetCount
  };
}
function exportGridToSokobanText(grid) {
  let hasPerimeterContent = false;
  for (let x = 0; x < GRID_W; x++) {
    const top = grid[x];
    const bot = grid[(GRID_H - 1) * GRID_W + x];
    if (top !== 1 /* Wall */ && top !== 0 /* Floor */ || bot !== 1 /* Wall */ && bot !== 0 /* Floor */) {
      hasPerimeterContent = true;
    }
  }
  for (let y = 0; y < GRID_H; y++) {
    const left = grid[y * GRID_W];
    const right = grid[y * GRID_W + (GRID_W - 1)];
    if (left !== 1 /* Wall */ && left !== 0 /* Floor */ || right !== 1 /* Wall */ && right !== 0 /* Floor */) {
      hasPerimeterContent = true;
    }
  }
  const yStart = hasPerimeterContent ? 0 : 1;
  const yEnd = hasPerimeterContent ? GRID_H - 1 : GRID_H - 2;
  const xStart = hasPerimeterContent ? 0 : 1;
  const xEnd = hasPerimeterContent ? GRID_W - 1 : GRID_W - 2;
  let minX = GRID_W - 1;
  let maxX = 0;
  let minY = GRID_H - 1;
  let maxY = 0;
  let found = false;
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      if (grid[y * GRID_W + x] !== 0 /* Floor */) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }
  if (!found) return "";
  const lines = [];
  for (let y = minY; y <= maxY; y++) {
    let line = "";
    for (let x = minX; x <= maxX; x++) {
      const p = grid[y * GRID_W + x];
      switch (p) {
        case 1 /* Wall */:
          line += "#";
          break;
        case 2 /* Box */:
          line += "$";
          break;
        case 3 /* Target */:
          line += ".";
          break;
        case 4 /* Player */:
          line += "@";
          break;
        case 5 /* BoxOnTarget */:
          line += "&";
          break;
        case 6 /* PlayerOnTarget */:
          line += "+";
          break;
        default:
          line += " ";
          break;
      }
    }
    lines.push(line.replace(/\s+$/, ""));
  }
  return lines.join("\n");
}
function computeStageFocusBounds(grid) {
  let minX = GRID_W - 1;
  let maxX = 0;
  let minY = GRID_H - 1;
  let maxY = 0;
  let foundInterior = false;
  for (let y = 1; y < GRID_H - 1; y++) {
    for (let x = 1; x < GRID_W - 1; x++) {
      const p = grid[y * GRID_W + x];
      if (p !== 0 /* Floor */) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        foundInterior = true;
      }
    }
  }
  if (!foundInterior) {
    return { minX: 0, maxX: GRID_W - 1, minY: 0, maxY: GRID_H - 1 };
  }
  return {
    minX: Math.max(0, minX - 1),
    maxX: Math.min(GRID_W - 1, maxX + 1),
    minY: Math.max(0, minY - 1),
    maxY: Math.min(GRID_H - 1, maxY + 1)
  };
}
function drawStageThumbnail(canvas, grid) {
  const scale = 6;
  canvas.width = GRID_W * scale;
  canvas.height = GRID_H * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const p = grid[y * GRID_W + x];
      const px = x * scale;
      const py = y * scale;
      ctx.fillStyle = (x + y) % 2 === 0 ? "#f6fff9" : "#eaf8f0";
      ctx.fillRect(px, py, scale, scale);
      if (p === 1 /* Wall */) {
        ctx.fillStyle = (x + y) % 3 === 0 ? "#c3b5f8" : (x + y) % 3 === 1 ? "#b2cdfa" : "#f7b9c8";
        ctx.fillRect(px, py, scale, scale);
      } else if (p === 3 /* Target */) {
        ctx.fillStyle = "#4be0be";
        ctx.fillRect(px + 1, py + 1, scale - 2, scale - 2);
      } else if (p === 2 /* Box */) {
        ctx.fillStyle = "#ffbe55";
        ctx.fillRect(px + 0.5, py + 0.5, scale - 1, scale - 1);
      } else if (p === 4 /* Player */) {
        ctx.fillStyle = "#45a8f0";
        ctx.beginPath();
        ctx.arc(px + scale / 2, py + scale / 2, scale * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (p === 5 /* BoxOnTarget */) {
        ctx.fillStyle = "#4be0be";
        ctx.fillRect(px, py, scale, scale);
        ctx.fillStyle = "#ff6b78";
        ctx.fillRect(px + 1, py + 1, scale - 2, scale - 2);
      } else if (p === 6 /* PlayerOnTarget */) {
        ctx.fillStyle = "#4be0be";
        ctx.fillRect(px + 0.5, py + 0.5, scale - 1, scale - 1);
        ctx.fillStyle = "#45a8f0";
        ctx.beginPath();
        ctx.arc(px + scale / 2, py + scale / 2, scale * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// src/platform.ts
var SAVE_KEY = "robot_warehouse_save_v1";
var LEGACY_GRID_W = 32;
var LEGACY_GRID_H = 28;
var memoryFallback = /* @__PURE__ */ new Map();
var DEFAULT_SAVE = {
  schemaVersion: 1,
  unlockedBuiltInCount: 1,
  clearedStageIds: [],
  deletedBuiltInIds: [],
  editedBuiltInStages: {},
  customStages: [],
  muted: false
};
function sanitizeCellValue(v) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 6 ? n : 0 /* Floor */;
}
function migrateLegacyGrid(rawGrid) {
  const src = rawGrid.map(sanitizeCellValue);
  const dst = new Array(GRID_W * GRID_H).fill(0 /* Floor */);
  let minX = LEGACY_GRID_W - 1;
  let maxX = 0;
  let minY = LEGACY_GRID_H - 1;
  let maxY = 0;
  let foundInterior = false;
  for (let y = 1; y < LEGACY_GRID_H - 1; y++) {
    for (let x = 1; x < LEGACY_GRID_W - 1; x++) {
      if (src[y * LEGACY_GRID_W + x] !== 0 /* Floor */) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        foundInterior = true;
      }
    }
  }
  const addPerimeter = () => {
    for (let x = 0; x < GRID_W; x++) {
      dst[x] = 1 /* Wall */;
      dst[(GRID_H - 1) * GRID_W + x] = 1 /* Wall */;
    }
    for (let y = 0; y < GRID_H; y++) {
      dst[y * GRID_W] = 1 /* Wall */;
      dst[y * GRID_W + (GRID_W - 1)] = 1 /* Wall */;
    }
  };
  if (!foundInterior) {
    addPerimeter();
    return dst;
  }
  const contentW = maxX - minX + 1;
  const contentH = maxY - minY + 1;
  if (contentW <= GRID_W - 2 && contentH <= GRID_H - 2) {
    addPerimeter();
    const offX = Math.floor((GRID_W - contentW) / 2);
    const offY = Math.floor((GRID_H - contentH) / 2);
    for (let r = 0; r < contentH; r++) {
      for (let c = 0; c < contentW; c++) {
        dst[(offY + r) * GRID_W + (offX + c)] = src[(minY + r) * LEGACY_GRID_W + (minX + c)];
      }
    }
    return dst;
  }
  const srcStartX = Math.max(0, Math.min(LEGACY_GRID_W - GRID_W, Math.floor((minX + maxX + 1 - GRID_W) / 2)));
  const srcStartY = Math.max(0, Math.min(LEGACY_GRID_H - GRID_H, Math.floor((minY + maxY + 1 - GRID_H) / 2)));
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      dst[y * GRID_W + x] = src[(srcStartY + y) * LEGACY_GRID_W + (srcStartX + x)];
    }
  }
  return dst;
}
function sanitizeOrMigrateGrid(rawGrid) {
  if (!Array.isArray(rawGrid)) return null;
  if (rawGrid.length === GRID_W * GRID_H) {
    return rawGrid.map(sanitizeCellValue);
  }
  if (rawGrid.length === LEGACY_GRID_W * LEGACY_GRID_H) {
    return migrateLegacyGrid(rawGrid);
  }
  return null;
}
function sanitizeStage(raw, idx) {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw;
  const grid = sanitizeOrMigrateGrid(obj.grid);
  if (!grid) return null;
  return {
    id: typeof obj.id === "string" && obj.id ? obj.id : `custom_${Date.now()}_${idx}`,
    name: typeof obj.name === "string" && obj.name.trim() ? obj.name.trim().slice(0, 24) : `\u30DE\u30A4\u30B9\u30C6\u30FC\u30B8 ${idx + 1}`,
    isBuiltIn: false,
    grid
  };
}
function hydrateSave(raw) {
  if (!raw || typeof raw !== "object") {
    return structuredClone(DEFAULT_SAVE);
  }
  const obj = raw;
  const unlocked = Number.isFinite(obj.unlockedBuiltInCount) ? Math.max(1, Math.floor(Number(obj.unlockedBuiltInCount))) : DEFAULT_SAVE.unlockedBuiltInCount;
  const clearedStageIds = Array.isArray(obj.clearedStageIds) ? obj.clearedStageIds.filter((s) => typeof s === "string") : [];
  const deletedBuiltInIds = Array.isArray(obj.deletedBuiltInIds) ? obj.deletedBuiltInIds.filter((s) => typeof s === "string") : [];
  const editedBuiltInStages = {};
  if (obj.editedBuiltInStages && typeof obj.editedBuiltInStages === "object") {
    for (const [id, val] of Object.entries(obj.editedBuiltInStages)) {
      if (!val || typeof val !== "object") continue;
      const entry = val;
      const grid = sanitizeOrMigrateGrid(entry.grid);
      if (!grid) continue;
      const name = typeof entry.name === "string" && entry.name.trim() ? entry.name.trim().slice(0, 24) : id;
      editedBuiltInStages[id] = { name, grid };
    }
  }
  const customStages = Array.isArray(obj.customStages) ? obj.customStages.map((s, i) => sanitizeStage(s, i)).filter((s) => s !== null) : [];
  return {
    schemaVersion: 1,
    unlockedBuiltInCount: unlocked,
    clearedStageIds,
    deletedBuiltInIds,
    editedBuiltInStages,
    customStages,
    muted: Boolean(obj.muted)
  };
}
async function loadSaveData() {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage) {
    try {
      const raw = await Promise.race([
        pfStorage.get(SAVE_KEY, null),
        new Promise((resolve) => setTimeout(() => resolve(null), 900))
      ]);
      if (raw) return hydrateSave(raw);
    } catch {
    }
  }
  try {
    const str = window.localStorage?.getItem(SAVE_KEY);
    if (str) return hydrateSave(JSON.parse(str));
  } catch {
    const mem = memoryFallback.get(SAVE_KEY);
    if (mem) {
      try {
        return hydrateSave(JSON.parse(mem));
      } catch {
      }
    }
  }
  return structuredClone(DEFAULT_SAVE);
}
async function persistSaveData(data) {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage) {
    try {
      await pfStorage.set(SAVE_KEY, data);
      return;
    } catch {
    }
  }
  const serialized = JSON.stringify(data);
  memoryFallback.set(SAVE_KEY, serialized);
  try {
    window.localStorage?.setItem(SAVE_KEY, serialized);
  } catch {
  }
}
function registerAutoSave(getSaveData) {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage?.onAutoSave) {
    return pfStorage.onAutoSave(
      () => ({ [SAVE_KEY]: getSaveData() }),
      { intervalMs: 12e3 }
    );
  }
  return () => {
  };
}
function setTouchGamepadGameplay(active) {
  if (!active) {
    window.pillowfort?.gamepad?.setControls(null);
    return;
  }
  window.pillowfort?.gamepad?.setControls({
    dpad: "arrows",
    a: { label: "\u30E1\u30CB\u30E5\u30FC", key: "M" },
    b: { label: "\u623B\u308B", key: "Z" },
    x: { label: "\u30AB\u30E1\u30E9", key: "L" },
    y: { label: "\u3084\u308A\u76F4\u3057", key: "R" }
  });
}

// src/audio.ts
var import_howler = __toESM(require_howler());
var AudioManager = class {
  bgm = null;
  sfx = {};
  muted = false;
  unlocked = false;
  initialized = false;
  init(initialMuted) {
    if (this.initialized) return;
    this.initialized = true;
    this.muted = initialMuted;
    import_howler.Howler.mute(this.muted);
    this.bgm = new import_howler.Howl({
      src: ["assets/audio/bgm_pop_warehouse.mp3"],
      loop: true,
      volume: 0.36,
      preload: true
    });
    const sfxMap = {
      move: ["assets/audio/sfx_move.wav", 0.42],
      push: ["assets/audio/sfx_push.wav", 0.55],
      target: ["assets/audio/sfx_target.wav", 0.62],
      undo: ["assets/audio/sfx_undo.wav", 0.48],
      click: ["assets/audio/sfx_click.wav", 0.45],
      place: ["assets/audio/sfx_place.wav", 0.35],
      eyedropper: ["assets/audio/sfx_eyedropper.wav", 0.5],
      clear: ["assets/audio/sfx_clear.wav", 0.68]
    };
    for (const [name, [src, volume]] of Object.entries(sfxMap)) {
      this.sfx[name] = new import_howler.Howl({
        src: [src],
        volume,
        preload: true
      });
    }
  }
  unlockAndStartBgm() {
    if (this.unlocked) return;
    this.unlocked = true;
    if (import_howler.Howler.ctx && import_howler.Howler.ctx.state === "suspended") {
      import_howler.Howler.ctx.resume().catch(() => {
      });
    }
    if (this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
  }
  play(name) {
    if (!this.unlocked) {
      this.unlockAndStartBgm();
    }
    if (this.muted) return;
    const sound = this.sfx[name];
    if (sound) {
      sound.play();
    }
  }
  isMuted() {
    return this.muted;
  }
  setMuted(muted) {
    this.muted = muted;
    import_howler.Howler.mute(muted);
  }
  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlockAndStartBgm();
      this.play("click");
    }
    return this.muted;
  }
};

// src/world.ts
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
var WALL_PALETTE = [
  new THREE.Color("#ad9aff"),
  // rich pastel lavender
  new THREE.Color("#7ec4ff"),
  // rich pastel sky
  new THREE.Color("#ff9db5")
  // rich pastel coral pink
];
var FLOOR_LIGHT = new THREE.Color("#f7fcf9");
var FLOOR_ALT = new THREE.Color("#dff3e9");
var CONFETTI_COLORS = [16743324, 16762949, 3527847, 5945845, 11572471, 16752488];
var WarehouseWorld = class {
  scene;
  camera;
  renderer;
  canvas;
  loader = new GLTFLoader();
  raycaster = new THREE.Raycaster();
  groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  // Loaded GLB templates
  robotTemplate = null;
  crateTemplate = null;
  wallTemplate = null;
  targetTemplate = null;
  // Dynamic scene groups
  stageGroup = new THREE.Group();
  confettiGroup = new THREE.Group();
  floorMesh = null;
  wallGroup = new THREE.Group();
  targetGroup = new THREE.Group();
  boxGroup = new THREE.Group();
  robotObj = null;
  robotCurrentPos = new THREE.Vector3(GRID_W / 2, 0, GRID_H / 2);
  robotTargetPos = new THREE.Vector3(GRID_W / 2, 0, GRID_H / 2);
  robotCurrentYaw = 0;
  robotTargetYaw = 0;
  robotPushAnim = 0;
  robotCelebrateTime = 0;
  robotCelebrating = false;
  boxVisuals = [];
  targetMeshes = [];
  confetti = [];
  // Edit mode cursor highlight (pad + 3D wireframe box for high visibility over walls/crates)
  editCursor;
  editCursorCell = null;
  // Camera state
  cameraMode = "topdown";
  isEditCamera = false;
  isTitleCamera = true;
  titleOrbitAngle = 0;
  focusCenter = new THREE.Vector3(GRID_W / 2 - 0.5, 0, GRID_H / 2 - 0.5);
  focusRadius = 8;
  camPosCurrent = new THREE.Vector3(GRID_W / 2, 16, GRID_H);
  camLookCurrent = new THREE.Vector3(GRID_W / 2, 0, GRID_H / 2);
  // Interactive Edit camera offsets (zoom, orbit/tilt, pan/slide)
  editPanTarget = new THREE.Vector3(GRID_W / 2 - 0.5, 0, GRID_H / 2 + 1.5);
  editZoom = 1;
  editYaw = 0;
  editPitch = 1.48;
  // ~85 deg, nearly top-down by default
  // Interactive Play camera offsets (zoom, orbit/tilt)
  playZoom = 1;
  playYaw = 0;
  playPitchOffset = 0;
  elapsed = 0;
  modelsReady = false;
  resizeHandler;
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#d8f1ff");
    this.scene.fog = new THREE.Fog("#d8f1ff", 68, 150);
    const w = canvas.clientWidth || window.innerWidth || 1280;
    const h = canvas.clientHeight || window.innerHeight || 720;
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 200);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const hemi = new THREE.HemisphereLight(16777215, 16768972, 1.25);
    hemi.position.set(0, 30, 0);
    this.scene.add(hemi);
    const dir = new THREE.DirectionalLight(16775662, 1.75);
    dir.position.set(GRID_W * 0.75, 30, GRID_H * 0.95);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 5;
    dir.shadow.camera.far = 85;
    const s = 18;
    dir.shadow.camera.left = -s;
    dir.shadow.camera.right = s;
    dir.shadow.camera.top = s;
    dir.shadow.camera.bottom = -s;
    dir.shadow.bias = -5e-4;
    dir.target.position.set(GRID_W / 2, 0, GRID_H / 2);
    this.scene.add(dir);
    this.scene.add(dir.target);
    const rim = new THREE.DirectionalLight(12773119, 0.65);
    rim.position.set(-14, 18, -12);
    this.scene.add(rim);
    const plinthGeo = new THREE.BoxGeometry(GRID_W + 1.2, 0.8, GRID_H + 1.2);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 16765151,
      roughness: 0.55,
      metalness: 0.02
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(GRID_W / 2 - 0.5, -0.45, GRID_H / 2 - 0.5);
    plinth.receiveShadow = true;
    this.scene.add(plinth);
    this.buildFloorInstancedMesh();
    this.stageGroup.add(this.wallGroup);
    this.stageGroup.add(this.targetGroup);
    this.stageGroup.add(this.boxGroup);
    this.scene.add(this.stageGroup);
    this.scene.add(this.confettiGroup);
    this.editCursor = new THREE.Group();
    const cursorPadGeo = new THREE.BoxGeometry(0.98, 0.14, 0.98);
    const cursorPadMat = new THREE.MeshBasicMaterial({
      color: 16735370,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    const cursorPad = new THREE.Mesh(cursorPadGeo, cursorPadMat);
    cursorPad.position.y = 0.08;
    this.editCursor.add(cursorPad);
    const cageGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.06, 1.04));
    const cageMat = new THREE.LineBasicMaterial({
      color: 16727415,
      transparent: true,
      opacity: 0.95
    });
    const cageLines = new THREE.LineSegments(cageGeo, cageMat);
    cageLines.position.y = 0.54;
    this.editCursor.add(cageLines);
    this.editCursor.visible = false;
    this.scene.add(this.editCursor);
    this.resizeHandler = () => this.handleResize();
    window.addEventListener("resize", this.resizeHandler);
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
  }
  buildFloorInstancedMesh() {
    const count = GRID_W * GRID_H;
    const tileGeo = new THREE.BoxGeometry(0.96, 0.12, 0.96);
    const tileMat = new THREE.MeshStandardMaterial({
      color: 16777215,
      roughness: 0.58,
      metalness: 0.02
    });
    const inst = new THREE.InstancedMesh(tileGeo, tileMat, count);
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        dummy.position.set(x, -0.06, y);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        inst.setColorAt(idx, (x + y) % 2 === 0 ? FLOOR_LIGHT : FLOOR_ALT);
        idx++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.floorMesh = inst;
    this.scene.add(inst);
  }
  async loadModels() {
    const loadOne = (url) => new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          root.traverse((obj) => {
            if (obj.isMesh) {
              const m = obj;
              m.castShadow = true;
              m.receiveShadow = true;
            }
          });
          const box = new THREE.Box3().setFromObject(root);
          root.position.y -= box.min.y;
          const wrapper = new THREE.Group();
          wrapper.add(root);
          resolve(wrapper);
        },
        void 0,
        reject
      );
    });
    const [robot, crate, wall, target] = await Promise.all([
      loadOne("assets/models/robot.glb"),
      loadOne("assets/models/crate.glb"),
      loadOne("assets/models/wall.glb"),
      loadOne("assets/models/target.glb")
    ]);
    this.robotTemplate = robot;
    this.crateTemplate = crate;
    this.wallTemplate = wall;
    this.targetTemplate = target;
    this.crateTemplate.traverse((o) => {
      if (o.isMesh) {
        const mat = o.material;
        if (mat.name === "CrateMain") mat.color.set("#ffc145");
        else if (mat.name === "CrateFrame") mat.color.set("#ff9248");
      }
    });
    this.targetTemplate.traverse((o) => {
      if (o.isMesh) {
        const mat = o.material;
        if (mat.name === "TargetPad") mat.color.set("#7ef0d2");
        else if (mat.name === "TargetGlow") {
          mat.color.set("#14c99a");
          mat.emissive.set("#18e0ac");
          mat.emissiveIntensity = 0.85;
        }
      }
    });
    this.modelsReady = true;
  }
  isReady() {
    return this.modelsReady;
  }
  handleResize() {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }
  clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }
  syncStaticStage(grid, isEdit) {
    this.clearGroup(this.wallGroup);
    this.clearGroup(this.targetGroup);
    this.targetMeshes = [];
    const bounds = isEdit ? { minX: 0, maxX: GRID_W - 1, minY: 0, maxY: GRID_H - 1 } : computeStageFocusBounds(grid);
    const spanX = bounds.maxX - bounds.minX + 1;
    const spanY = bounds.maxY - bounds.minY + 1;
    this.focusCenter.set(
      (bounds.minX + bounds.maxX) * 0.5,
      0,
      (bounds.minY + bounds.maxY) * 0.5
    );
    this.focusRadius = Math.max(spanX * 0.65, spanY * 0.85, 6.5);
    const wallPositions = [];
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const p = grid[y * GRID_W + x];
        if (p === 1 /* Wall */) {
          wallPositions.push({ x, y });
        } else if (p === 3 /* Target */) {
          if (this.targetTemplate) {
            const tObj = this.targetTemplate.clone(true);
            tObj.position.set(x, 5e-3, y);
            this.targetGroup.add(tObj);
            this.targetMeshes.push(tObj);
          }
        }
      }
    }
    if (wallPositions.length > 0 && this.wallTemplate) {
      const subMeshes = [];
      this.wallTemplate.traverse((o) => {
        if (o.isMesh) {
          subMeshes.push(o);
        }
      });
      const dummy = new THREE.Object3D();
      for (let mIdx = 0; mIdx < subMeshes.length; mIdx++) {
        const src = subMeshes[mIdx];
        const mat = src.material.clone();
        if (mIdx === 0) {
          mat.color.setHex(16777215);
        }
        const inst = new THREE.InstancedMesh(src.geometry, mat, wallPositions.length);
        inst.castShadow = true;
        inst.receiveShadow = true;
        src.updateWorldMatrix(true, false);
        const localPos = new THREE.Vector3();
        const localQuat = new THREE.Quaternion();
        const localScale = new THREE.Vector3();
        src.matrixWorld.decompose(localPos, localQuat, localScale);
        for (let i = 0; i < wallPositions.length; i++) {
          const wp = wallPositions[i];
          dummy.position.set(wp.x + localPos.x, localPos.y, wp.y + localPos.z);
          dummy.quaternion.copy(localQuat);
          dummy.scale.copy(localScale);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          if (mIdx === 0) {
            const col = WALL_PALETTE[(wp.x + wp.y) % WALL_PALETTE.length];
            inst.setColorAt(i, col);
          }
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        this.wallGroup.add(inst);
      }
    }
  }
  syncDynamicEntities(player, playerDir, boxes, targets, instant) {
    if (player && this.robotTemplate) {
      if (!this.robotObj) {
        this.robotObj = this.robotTemplate.clone(true);
        this.stageGroup.add(this.robotObj);
      }
      this.robotObj.visible = true;
      this.robotTargetPos.set(player.x, 0, player.y);
      this.robotTargetYaw = playerDir;
      if (instant) {
        this.robotCurrentPos.copy(this.robotTargetPos);
        this.robotCurrentYaw = playerDir;
        this.robotObj.position.copy(this.robotCurrentPos);
        this.robotObj.rotation.set(0, this.robotCurrentYaw, 0);
      }
    } else if (this.robotObj) {
      this.robotObj.visible = false;
    }
    if (instant || this.boxVisuals.length !== boxes.length) {
      this.clearGroup(this.boxGroup);
      this.boxVisuals = [];
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const group = new THREE.Group();
        if (this.crateTemplate) {
          const clone = this.crateTemplate.clone(true);
          clone.traverse((o) => {
            if (o.isMesh) {
              const mesh = o;
              if (Array.isArray(mesh.material)) {
                mesh.material = mesh.material.map((m) => m.clone());
              } else {
                mesh.material = mesh.material.clone();
              }
            }
          });
          group.add(clone);
        }
        const ringGeo = new THREE.RingGeometry(0.42, 0.52, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 16739197,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.y = 0.08;
        ringMesh.visible = false;
        group.add(ringMesh);
        group.position.set(b.x, 0, b.y);
        this.boxGroup.add(group);
        const onTarget = targets.has(b.y * GRID_W + b.x);
        const vis = {
          group,
          currentPos: new THREE.Vector3(b.x, 0, b.y),
          targetPos: new THREE.Vector3(b.x, 0, b.y),
          onTarget,
          bounceT: 0,
          ringMesh
        };
        this.applyBoxTargetStyle(vis, onTarget);
        this.boxVisuals.push(vis);
      }
    } else {
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const vis = this.boxVisuals[i];
        const moved = Math.abs(vis.targetPos.x - b.x) > 0.01 || Math.abs(vis.targetPos.z - b.y) > 0.01;
        vis.targetPos.set(b.x, 0, b.y);
        const onTarget = targets.has(b.y * GRID_W + b.x);
        if (onTarget !== vis.onTarget || moved) {
          vis.bounceT = 1;
        }
        if (onTarget !== vis.onTarget) {
          vis.onTarget = onTarget;
          this.applyBoxTargetStyle(vis, onTarget);
        }
      }
    }
  }
  applyBoxTargetStyle(vis, onTarget) {
    vis.ringMesh.visible = onTarget;
    vis.group.traverse((o) => {
      if (o.isMesh && o !== vis.ringMesh) {
        const mesh = o;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const rawMat of mats) {
          const mat = rawMat;
          if (!mat || !mat.color) continue;
          if (onTarget) {
            if (mat.name === "CrateMain") {
              mat.color.set("#ff6b78");
            } else if (mat.name === "CrateFrame") {
              mat.color.set("#e8485b");
            } else if (mat.name === "CrateBadge") {
              mat.color.set("#fff0f2");
            } else {
              mat.color.set("#ff6b78");
            }
            if (mat.emissive) {
              mat.emissive.set("#ff4d63");
              mat.emissiveIntensity = 0.22;
            }
          } else {
            if (mat.name === "CrateMain") {
              mat.color.set("#ffc145");
            } else if (mat.name === "CrateFrame") {
              mat.color.set("#ff9248");
            } else if (mat.name === "CrateBadge") {
              mat.color.set("#fff5e0");
            } else {
              mat.color.set("#ffc145");
            }
            if (mat.emissive) {
              mat.emissive.setHex(0);
              mat.emissiveIntensity = 0;
            }
          }
        }
      }
    });
  }
  triggerPushAnim() {
    this.robotPushAnim = 1;
  }
  triggerCelebration() {
    this.robotCelebrating = true;
    this.robotCelebrateTime = 0;
    this.spawnConfettiBurst();
  }
  stopCelebration() {
    this.robotCelebrating = false;
    this.robotCelebrateTime = 0;
    this.clearGroup(this.confettiGroup);
    this.confetti = [];
  }
  spawnConfettiBurst() {
    this.clearGroup(this.confettiGroup);
    this.confetti = [];
    const geo = new THREE.PlaneGeometry(0.24, 0.14);
    const origin = this.robotCurrentPos.clone().add(new THREE.Vector3(0, 1, 0));
    for (let i = 0; i < 75; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4.5;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        4.5 + Math.random() * 4.5,
        Math.sin(angle) * speed
      );
      const rotVel = new THREE.Vector3(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
      );
      this.confettiGroup.add(mesh);
      this.confetti.push({ mesh, vel, rotVel, life: 3.5 + Math.random() * 1.5 });
    }
  }
  setCameraState(mode, isEdit, isTitle, snap = false) {
    this.cameraMode = mode;
    this.isEditCamera = isEdit;
    this.isTitleCamera = isTitle;
    this.editCursor.visible = isEdit && this.editCursorCell !== null;
    if (snap) {
      const { pos, look } = this.computeDesiredCamera();
      this.camPosCurrent.copy(pos);
      this.camLookCurrent.copy(look);
      this.camera.position.copy(pos);
      this.camera.lookAt(look);
    }
  }
  resetEditCamera(snap = false) {
    this.editPanTarget.set(GRID_W / 2 - 0.5, 0, GRID_H / 2 + 1.5);
    this.editZoom = 1;
    this.editYaw = 0;
    this.editPitch = 1.48;
    if (snap && this.isEditCamera) {
      const { pos, look } = this.computeDesiredCamera();
      this.camPosCurrent.copy(pos);
      this.camLookCurrent.copy(look);
      this.camera.position.copy(pos);
      this.camera.lookAt(look);
    }
  }
  resetPlayCamera(snap = false) {
    this.playZoom = 1;
    this.playYaw = 0;
    this.playPitchOffset = 0;
    if (snap && !this.isEditCamera && !this.isTitleCamera) {
      const { pos, look } = this.computeDesiredCamera();
      this.camPosCurrent.copy(pos);
      this.camLookCurrent.copy(look);
      this.camera.position.copy(pos);
      this.camera.lookAt(look);
    }
  }
  getEditBaseFitDistance() {
    const aspect = Math.max(this.camera.aspect, 0.5);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const halfH = GRID_H * 0.65;
    const halfW = GRID_W * 0.55;
    const distV = halfH / Math.tan(fovRad / 2);
    const distH = halfW / (Math.tan(fovRad / 2) * aspect);
    return Math.max(distV, distH) * 1.12;
  }
  zoomEditCamera(factor) {
    this.editZoom = THREE.MathUtils.clamp(this.editZoom * factor, 0.22, 1.85);
  }
  orbitEditCamera(dYaw, dPitch) {
    this.editYaw += dYaw;
    this.editPitch = THREE.MathUtils.clamp(this.editPitch + dPitch, 0.35, 1.54);
  }
  panEditCameraByPixels(dxPx, dyPx) {
    const h = Math.max(this.canvas.clientHeight || window.innerHeight || 720, 200);
    const dist = this.getEditBaseFitDistance() * this.editZoom;
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const worldPerPx = 2 * dist * Math.tan(fovRad / 2) / h;
    const cosY = Math.cos(this.editYaw);
    const sinY = Math.sin(this.editYaw);
    const moveRight = -dxPx * worldPerPx;
    const moveForward = dyPx * worldPerPx;
    this.editPanTarget.x += cosY * moveRight - sinY * moveForward;
    this.editPanTarget.z += -sinY * moveRight - cosY * moveForward;
    this.editPanTarget.x = THREE.MathUtils.clamp(this.editPanTarget.x, -2, GRID_W + 1);
    this.editPanTarget.z = THREE.MathUtils.clamp(this.editPanTarget.z, -2, GRID_H + 2);
  }
  panEditCameraByStick(stickX, stickY, dt) {
    const speed = 18 * Math.max(0.35, this.editZoom);
    const cosY = Math.cos(this.editYaw);
    const sinY = Math.sin(this.editYaw);
    const moveRight = stickX * speed * dt;
    const moveForward = -stickY * speed * dt;
    this.editPanTarget.x += cosY * moveRight - sinY * moveForward;
    this.editPanTarget.z += -sinY * moveRight - cosY * moveForward;
    this.editPanTarget.x = THREE.MathUtils.clamp(this.editPanTarget.x, -2, GRID_W + 1);
    this.editPanTarget.z = THREE.MathUtils.clamp(this.editPanTarget.z, -2, GRID_H + 2);
  }
  zoomPlayCamera(factor) {
    this.playZoom = THREE.MathUtils.clamp(this.playZoom * factor, 0.45, 2.2);
  }
  orbitPlayCamera(dYaw, dPitch) {
    this.playYaw += dYaw;
    const basePitch = this.cameraMode === "thirdperson" ? Math.atan2(4.8, 5.8) : Math.atan2(1, 0.34);
    const minOffset = 0.28 - basePitch;
    const maxOffset = 1.52 - basePitch;
    this.playPitchOffset = THREE.MathUtils.clamp(this.playPitchOffset + dPitch, minOffset, maxOffset);
  }
  getActiveCameraYaw() {
    if (this.isEditCamera) return this.editYaw;
    if (!this.isTitleCamera) return this.playYaw;
    return 0;
  }
  getCameraDebugState() {
    if (this.isEditCamera) {
      return { zoom: this.editZoom, yaw: this.editYaw, pitch: this.editPitch };
    }
    const basePitch = this.cameraMode === "thirdperson" ? Math.atan2(4.8, 5.8) : Math.atan2(1, 0.34);
    return { zoom: this.playZoom, yaw: this.playYaw, pitch: basePitch + this.playPitchOffset };
  }
  setEditCursor(cell) {
    this.editCursorCell = cell;
    if (cell && this.isEditCamera) {
      this.editCursor.visible = true;
      this.editCursor.position.set(cell.x, 0, cell.y);
    } else {
      this.editCursor.visible = false;
    }
  }
  screenToGridCell(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = (clientX - rect.left) / rect.width * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return null;
    const gx = Math.round(hit.x);
    const gy = Math.round(hit.z);
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return null;
    return { x: gx, y: gy };
  }
  computeDesiredCamera() {
    const aspect = Math.max(this.camera.aspect, 0.5);
    if (this.isTitleCamera) {
      const r = this.focusRadius * 1.45;
      const pos2 = new THREE.Vector3(
        this.focusCenter.x + Math.sin(this.titleOrbitAngle) * r * 0.72,
        r * 0.92,
        this.focusCenter.z + Math.cos(this.titleOrbitAngle) * r * 0.72
      );
      return { pos: pos2, look: this.focusCenter.clone() };
    }
    if (this.isEditCamera) {
      const dist2 = this.getEditBaseFitDistance() * this.editZoom;
      const horiz2 = Math.cos(this.editPitch) * dist2;
      const vert2 = Math.sin(this.editPitch) * dist2;
      const look = this.editPanTarget.clone();
      const pos2 = new THREE.Vector3(
        look.x + Math.sin(this.editYaw) * horiz2,
        Math.max(1.2, vert2),
        look.z + Math.cos(this.editYaw) * horiz2
      );
      return { pos: pos2, look };
    }
    if (this.cameraMode === "thirdperson") {
      const baseDist2 = Math.hypot(4.8, 5.8);
      const basePitch2 = Math.atan2(4.8, 5.8);
      const dist2 = baseDist2 * this.playZoom;
      const pitch2 = THREE.MathUtils.clamp(basePitch2 + this.playPitchOffset, 0.28, 1.52);
      const horiz2 = Math.cos(pitch2) * dist2;
      const vert2 = Math.sin(pitch2) * dist2;
      const look = new THREE.Vector3(
        this.robotCurrentPos.x - Math.sin(this.playYaw) * 0.6,
        0.65,
        this.robotCurrentPos.z - Math.cos(this.playYaw) * 0.6
      );
      const pos2 = new THREE.Vector3(
        this.robotCurrentPos.x + Math.sin(this.playYaw) * horiz2,
        Math.max(1.2, vert2),
        this.robotCurrentPos.z + Math.cos(this.playYaw) * horiz2
      );
      return { pos: pos2, look };
    }
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const distBase = this.focusRadius * 0.88 / Math.tan(fovRad / 2);
    const aspectScale = aspect < 1 ? 1 / aspect : 1;
    const baseHeight = Math.max(8.8, distBase * Math.min(aspectScale, 1.42));
    const baseDist = Math.hypot(baseHeight, baseHeight * 0.34);
    const basePitch = Math.atan2(1, 0.34);
    const dist = baseDist * this.playZoom;
    const pitch = THREE.MathUtils.clamp(basePitch + this.playPitchOffset, 0.28, 1.52);
    const horiz = Math.cos(pitch) * dist;
    const vert = Math.sin(pitch) * dist;
    const pos = new THREE.Vector3(
      this.focusCenter.x + Math.sin(this.playYaw) * horiz,
      Math.max(2, vert),
      this.focusCenter.z + Math.cos(this.playYaw) * horiz
    );
    return { pos, look: this.focusCenter.clone() };
  }
  update(dt) {
    this.elapsed += dt;
    if (this.isTitleCamera) {
      this.titleOrbitAngle += dt * 0.25;
    }
    if (this.editCursor.visible) {
      const pulse = 1 + Math.sin(this.elapsed * 6.5) * 0.035;
      this.editCursor.scale.set(pulse, 1, pulse);
    }
    const lerpSpeed = Math.min(1, dt * 16);
    this.robotCurrentPos.lerp(this.robotTargetPos, lerpSpeed);
    let yawDiff = this.robotTargetYaw - this.robotCurrentYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.robotCurrentYaw += yawDiff * Math.min(1, dt * 18);
    if (this.robotPushAnim > 0) {
      this.robotPushAnim = Math.max(0, this.robotPushAnim - dt * 5.5);
    }
    if (this.robotObj) {
      const dist = this.robotCurrentPos.distanceTo(this.robotTargetPos);
      const walkBob = dist > 0.02 ? Math.abs(Math.sin(this.elapsed * 22)) * 0.09 : Math.sin(this.elapsed * 3.2) * 0.02;
      if (this.robotCelebrating) {
        this.robotCelebrateTime += dt;
        const jump = Math.abs(Math.sin(this.robotCelebrateTime * 7.5)) * 0.55;
        this.robotObj.position.set(
          this.robotCurrentPos.x,
          jump,
          this.robotCurrentPos.z
        );
        this.robotObj.rotation.set(0, this.robotCurrentYaw + this.robotCelebrateTime * 8.5, 0);
        const s = 1 + Math.sin(this.robotCelebrateTime * 15) * 0.06;
        this.robotObj.scale.set(s, 1 / s, s);
      } else {
        this.robotObj.position.set(
          this.robotCurrentPos.x,
          walkBob,
          this.robotCurrentPos.z
        );
        const lean = Math.sin(this.robotPushAnim * Math.PI) * 0.24;
        this.robotObj.rotation.set(lean, this.robotCurrentYaw, 0);
        this.robotObj.scale.set(1, 1, 1);
      }
    }
    for (const vis of this.boxVisuals) {
      vis.currentPos.lerp(vis.targetPos, lerpSpeed);
      if (vis.bounceT > 0) {
        vis.bounceT = Math.max(0, vis.bounceT - dt * 5);
      }
      const squash = Math.sin(vis.bounceT * Math.PI) * 0.12;
      vis.group.position.set(vis.currentPos.x, squash * 0.5, vis.currentPos.z);
      vis.group.scale.set(1 + squash * 0.5, 1 - squash * 0.35, 1 + squash * 0.5);
      if (vis.ringMesh.visible) {
        const pulse = 0.96 + Math.sin(this.elapsed * 4.5) * 0.08;
        vis.ringMesh.scale.set(pulse, pulse, 1);
      }
    }
    const targetPulse = 1 + Math.sin(this.elapsed * 3.8) * 0.05;
    for (const tm of this.targetMeshes) {
      tm.scale.set(targetPulse, 1, targetPulse);
    }
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vel.y -= 9.2 * dt;
      c.vel.multiplyScalar(1 - Math.min(0.4, dt * 0.5));
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rotVel.x * dt;
      c.mesh.rotation.y += c.rotVel.y * dt;
      c.mesh.rotation.z += c.rotVel.z * dt;
      if (c.mesh.position.y < 0.05) {
        c.mesh.position.y = 0.05;
        c.vel.set(0, 0, 0);
        c.rotVel.set(0, 0, 0);
      }
      if (c.life <= 0) {
        this.confettiGroup.remove(c.mesh);
        this.confetti.splice(i, 1);
      }
    }
    const desired = this.computeDesiredCamera();
    const camLerp = Math.min(1, dt * 7.5);
    this.camPosCurrent.lerp(desired.pos, camLerp);
    this.camLookCurrent.lerp(desired.look, camLerp);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);
  }
  render() {
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    window.removeEventListener("resize", this.resizeHandler);
    this.renderer.dispose();
  }
};

// src/ui.ts
var STAGES_PER_PAGE = 10;
var UIManager = class {
  root;
  toastEl;
  cb;
  toastTimer = null;
  stageSelectPage = 0;
  editStageSelectPage = 0;
  modalKind = "none";
  gpFocusedEl = null;
  // Persistent HUD sections
  titleEl;
  gameHudEl;
  editHudEl;
  modalLayerEl;
  // Dynamic HUD references
  stageTitleEl;
  movesStatEl;
  boxesStatEl;
  cameraBtnEl;
  muteBtnEl;
  titleMuteBtnEl;
  testBannerEl;
  editStageTitleEl;
  editStatsEl;
  editCursorEl;
  paletteButtons = /* @__PURE__ */ new Map();
  constructor(root, toastEl, cb) {
    this.root = root;
    this.toastEl = toastEl;
    this.cb = cb;
    this.buildBaseDom();
  }
  buildBaseDom() {
    this.root.innerHTML = "";
    this.titleEl = document.createElement("div");
    this.titleEl.id = "title-screen";
    this.titleEl.innerHTML = `
      <div class="title-header">
        <div class="title-badge">3D \u30D1\u30B9\u30C6\u30EB\u5009\u5EAB\u30D1\u30BA\u30EB</div>
        <h1 class="title-logo">\u30ED\u30DC\u30C3\u30C8\u5009\u5EAB\u30D1\u30BA\u30EB</h1>
        <p class="title-sub">\u8377\u7269\u3092\u62BC\u3057\u3066\u6307\u5B9A\u306E\u5834\u6240\u3078\u904B\u307C\u3046\uFF01\u81EA\u4F5C\u30B9\u30C6\u30FC\u30B8\u3082\u4F5C\u308C\u308B\u3088</p>
      </div>
      <div class="title-actions">
        <button class="pop-btn btn-coral btn-lg" id="btn-title-start">\u30B2\u30FC\u30E0\u30B9\u30BF\u30FC\u30C8</button>
        <div class="title-row-btns">
          <button class="pop-btn btn-sky" id="btn-title-stages">\u30B9\u30C6\u30FC\u30B8\u9078\u629E</button>
          <button class="pop-btn btn-lavender" id="btn-title-edit">\u30A8\u30C7\u30A3\u30C3\u30C8\u30E2\u30FC\u30C9</button>
        </div>
        <button class="pop-btn btn-cream btn-sm" id="btn-title-mute" style="width:auto;min-width:140px;">\u97F3\u58F0\uFF1A\u30AA\u30F3</button>
      </div>
    `;
    this.root.appendChild(this.titleEl);
    this.titleEl.querySelector("#btn-title-start").addEventListener("click", () => this.cb.onStartGame());
    this.titleEl.querySelector("#btn-title-stages").addEventListener("click", () => this.cb.onOpenStageSelect());
    this.titleEl.querySelector("#btn-title-edit").addEventListener("click", () => this.cb.onOpenEditMode());
    this.titleMuteBtnEl = this.titleEl.querySelector("#btn-title-mute");
    this.titleMuteBtnEl.addEventListener("click", () => this.cb.onToggleMute());
    this.gameHudEl = document.createElement("div");
    this.gameHudEl.id = "game-hud";
    this.gameHudEl.className = "hidden";
    this.gameHudEl.innerHTML = `
      <div class="hud-top">
        <div class="hud-pill">
          <span class="hud-stage-title" id="hud-stage-title">\u30B9\u30C6\u30FC\u30B8 1</span>
          <span class="hud-stat" id="hud-moves">\u624B\u6570\uFF1A0</span>
          <span class="hud-stat" id="hud-boxes">\u8377\u7269\uFF1A0 / 0</span>
        </div>
        <div class="hud-controls-row">
          <button class="pop-btn btn-yellow btn-sm" id="btn-hud-undo" title="\u3072\u3068\u3064\u623B\u308B (Z / B)">\u3072\u3068\u3064\u623B\u308B</button>
          <button class="pop-btn btn-cream btn-sm" id="btn-hud-restart" title="\u3084\u308A\u76F4\u3057 (R / Y)">\u3084\u308A\u76F4\u3057</button>
          <button class="pop-btn btn-sky btn-sm" id="btn-hud-cam" title="\u30AB\u30E1\u30E9\u5207\u66FF (L / LB)">\u898B\u4E0B\u308D\u3057</button>
          <button class="pop-btn btn-cream btn-sm" id="btn-hud-mute">\u97F3\u58F0\u30AA\u30F3</button>
          <button class="pop-btn btn-lavender btn-sm" id="btn-hud-menu" title="\u30E1\u30CB\u30E5\u30FC (M / A / Start)">\u30E1\u30CB\u30E5\u30FC</button>
        </div>
      </div>
      <div class="test-banner hidden" id="hud-test-banner">
        <span>\u30C6\u30B9\u30C8\u30D7\u30EC\u30A4\u4E2D</span>
        <button class="pop-btn btn-coral btn-sm" id="btn-return-edit">\u30A8\u30C7\u30A3\u30C3\u30C8\u306B\u623B\u308B (X)</button>
      </div>
      <div class="hud-bottom-hint">\u79FB\u52D5\uFF1A\u77E2\u5370/WASD/\u5DE6\u30B9\u30C6\u30A3\u30C3\u30AF \u30FB \u8996\u70B9\uFF1A\u30C9\u30E9\u30C3\u30B0/\u53F3\u30B9\u30C6\u30A3\u30C3\u30AF \u30FB \u62E1\u5927\uFF1A\u30DB\u30A4\u30FC\u30EB/LT\u30FBRT \u30FB \u623B\u308B\uFF1AZ/B \u30FB \u30AB\u30E1\u30E9\uFF1AL/LB \u30FB \u30E1\u30CB\u30E5\u30FC\uFF1AM/A</div>
    `;
    this.root.appendChild(this.gameHudEl);
    this.stageTitleEl = this.gameHudEl.querySelector("#hud-stage-title");
    this.movesStatEl = this.gameHudEl.querySelector("#hud-moves");
    this.boxesStatEl = this.gameHudEl.querySelector("#hud-boxes");
    this.cameraBtnEl = this.gameHudEl.querySelector("#btn-hud-cam");
    this.muteBtnEl = this.gameHudEl.querySelector("#btn-hud-mute");
    this.testBannerEl = this.gameHudEl.querySelector("#hud-test-banner");
    this.gameHudEl.querySelector("#btn-hud-undo").addEventListener("click", () => this.cb.onUndo());
    this.gameHudEl.querySelector("#btn-hud-restart").addEventListener("click", () => this.cb.onRestart());
    this.cameraBtnEl.addEventListener("click", () => this.cb.onToggleCamera());
    this.muteBtnEl.addEventListener("click", () => this.cb.onToggleMute());
    this.gameHudEl.querySelector("#btn-hud-menu").addEventListener("click", () => this.cb.onOpenMenu());
    this.gameHudEl.querySelector("#btn-return-edit").addEventListener("click", () => this.cb.onReturnToEdit());
    this.editHudEl = document.createElement("div");
    this.editHudEl.id = "edit-hud";
    this.editHudEl.className = "hidden";
    this.editHudEl.innerHTML = `
      <div class="hud-top">
        <div class="hud-pill">
          <span class="hud-stage-title" id="edit-stage-title">\u7DE8\u96C6\u4E2D\uFF1A\u65B0\u898F\u30B9\u30C6\u30FC\u30B8</span>
          <span class="hud-stat" id="edit-stats">\u8377\u7269\uFF1A0 / \u7F6E\u304D\u5834\uFF1A0</span>
          <span class="hud-stat" id="edit-cursor">\u4F4D\u7F6E\uFF1A--</span>
        </div>
        <div class="hud-controls-row">
          <button class="pop-btn btn-sky btn-sm" id="btn-edit-stages" title="\u7DE8\u96C6\u3059\u308B\u30B9\u30C6\u30FC\u30B8\u3092\u9078\u629E">\u30B9\u30C6\u30FC\u30B8\u9078\u629E</button>
          <button class="pop-btn btn-mint btn-sm" id="btn-edit-test" title="\u30C6\u30B9\u30C8\u30D7\u30EC\u30A4 (X)">\u30C6\u30B9\u30C8</button>
          <button class="pop-btn btn-coral btn-sm" id="btn-edit-save" title="\u30B9\u30C6\u30FC\u30B8\u4FDD\u5B58 (Y)">\u4FDD\u5B58</button>
          <button class="pop-btn btn-yellow btn-sm" id="btn-edit-import" title="\u30C6\u30AD\u30B9\u30C8\u304B\u3089\u30B9\u30C6\u30FC\u30B8\u8AAD\u8FBC\u30FB\u66F8\u51FA">\u30C6\u30AD\u30B9\u30C8\u8AAD\u8FBC</button>
          <button class="pop-btn btn-cream btn-sm" id="btn-edit-new" title="\u65B0\u898F\u306E25\xD720\u30B9\u30C6\u30FC\u30B8\u3092\u4F5C\u6210">\u65B0\u898F\u4F5C\u6210</button>
          <button class="pop-btn btn-cream btn-sm" id="btn-edit-cam-reset" title="\u8996\u70B9\u30EA\u30BB\u30C3\u30C8 (Select)">\u8996\u70B9\u30EA\u30BB\u30C3\u30C8</button>
          <button class="pop-btn btn-lavender btn-sm" id="btn-edit-menu" title="\u30E1\u30CB\u30E5\u30FC (M / Start)">\u30E1\u30CB\u30E5\u30FC</button>
        </div>
      </div>
      <div class="edit-bottom-wrap">
        <div class="hud-bottom-hint">\u914D\u7F6E\uFF1A\u5DE6\u30C9\u30E9\u30C3\u30B0/A \u30FB \u30B9\u30DD\u30A4\u30C8\uFF1A\u53F3\u30AF\u30EA\u30C3\u30AF/B \u30FB \u30D1\u30FC\u30C4\uFF1A1\u301C6/LB\u30FBRB \u30FB \u62E1\u5927\uFF1A\u30DB\u30A4\u30FC\u30EB/LT\u30FBRT \u30FB \u56DE\u8EE2\uFF1A\u53F3\u30C9\u30E9\u30C3\u30B0 \u30FB \u79FB\u52D5\uFF1A\u4E2D\u30C9\u30E9\u30C3\u30B0/\u53F3\u30B9\u30C6\u30A3\u30C3\u30AF(R3\u5207\u66FF)</div>
        <div class="palette-bar" id="edit-palette"></div>
      </div>
    `;
    this.root.appendChild(this.editHudEl);
    this.editStageTitleEl = this.editHudEl.querySelector("#edit-stage-title");
    this.editStatsEl = this.editHudEl.querySelector("#edit-stats");
    this.editCursorEl = this.editHudEl.querySelector("#edit-cursor");
    this.editHudEl.querySelector("#btn-edit-stages").addEventListener("click", () => this.cb.onOpenEditStageSelect());
    this.editHudEl.querySelector("#btn-edit-test").addEventListener("click", () => this.cb.onTestPlay());
    this.editHudEl.querySelector("#btn-edit-save").addEventListener("click", () => this.cb.onOpenSaveModal());
    this.editHudEl.querySelector("#btn-edit-import").addEventListener("click", () => this.cb.onOpenTextImportModal());
    this.editHudEl.querySelector("#btn-edit-cam-reset").addEventListener("click", () => this.cb.onResetCamera());
    this.editHudEl.querySelector("#btn-edit-new").addEventListener("click", () => this.cb.onNewBlankRoom());
    this.editHudEl.querySelector("#btn-edit-menu").addEventListener("click", () => this.cb.onOpenMenu());
    const paletteEl = this.editHudEl.querySelector("#edit-palette");
    const swatchClassByPart = {
      [0 /* Floor */]: "swatch-floor",
      [1 /* Wall */]: "swatch-wall",
      [2 /* Box */]: "swatch-box",
      [3 /* Target */]: "swatch-target",
      [4 /* Player */]: "swatch-robot",
      [5 /* BoxOnTarget */]: "swatch-box-on-target",
      [6 /* PlayerOnTarget */]: "swatch-robot"
    };
    for (const part of EDIT_PART_ORDER) {
      const btn = document.createElement("button");
      btn.className = "palette-item";
      btn.dataset.part = String(part);
      btn.innerHTML = `<span class="swatch ${swatchClassByPart[part]}"></span><span>${PART_NAMES[part]}</span>`;
      btn.addEventListener("click", () => this.cb.onSelectPart(part));
      paletteEl.appendChild(btn);
      this.paletteButtons.set(part, btn);
    }
    this.modalLayerEl = document.createElement("div");
    this.modalLayerEl.id = "modal-layer";
    this.root.appendChild(this.modalLayerEl);
  }
  showTitle() {
    this.titleEl.classList.remove("hidden");
    this.gameHudEl.classList.add("hidden");
    this.editHudEl.classList.add("hidden");
    this.closeModal();
  }
  showGameHud(isTestPlay) {
    this.titleEl.classList.add("hidden");
    this.gameHudEl.classList.remove("hidden");
    this.editHudEl.classList.add("hidden");
    this.testBannerEl.classList.toggle("hidden", !isTestPlay);
  }
  showEditHud() {
    this.titleEl.classList.add("hidden");
    this.gameHudEl.classList.add("hidden");
    this.editHudEl.classList.remove("hidden");
  }
  updateGameHud(stageName, moves, onTarget, totalBoxes, camMode) {
    this.stageTitleEl.textContent = stageName;
    this.movesStatEl.textContent = `\u624B\u6570\uFF1A${moves}`;
    this.boxesStatEl.textContent = `\u8377\u7269\uFF1A${onTarget} / ${totalBoxes}`;
    this.boxesStatEl.classList.toggle("goal-ok", totalBoxes > 0 && onTarget === totalBoxes);
    this.cameraBtnEl.textContent = camMode === "topdown" ? "\u898B\u4E0B\u308D\u3057" : "\u4E09\u4EBA\u79F0";
  }
  updateMuteButton(muted) {
    this.muteBtnEl.textContent = muted ? "\u97F3\u58F0\u30AA\u30D5" : "\u97F3\u58F0\u30AA\u30F3";
    this.titleMuteBtnEl.textContent = muted ? "\u97F3\u58F0\uFF1A\u30AA\u30D5" : "\u97F3\u58F0\uFF1A\u30AA\u30F3";
  }
  updateEditPalette(selected) {
    for (const [part, btn] of this.paletteButtons.entries()) {
      btn.classList.toggle("active", part === selected);
    }
  }
  updateEditStageLabel(stageName) {
    this.editStageTitleEl.textContent = stageName ? `\u7DE8\u96C6\u4E2D\uFF1A${stageName}` : "\u7DE8\u96C6\u4E2D\uFF1A\u65B0\u898F\u30B9\u30C6\u30FC\u30B8";
  }
  updateEditStats(robotCount, boxCount, targetCount) {
    this.editStatsEl.textContent = `\u30ED\u30DC\uFF1A${robotCount} / \u8377\u7269\uFF1A${boxCount} / \u7F6E\u304D\u5834\uFF1A${targetCount}`;
    this.editStatsEl.classList.toggle("goal-ok", robotCount === 1 && boxCount >= 1 && targetCount >= boxCount);
  }
  updateEditCursor(cell) {
    this.editCursorEl.textContent = cell ? `\u4F4D\u7F6E\uFF1A${cell.x + 1}, ${cell.y + 1}` : "\u4F4D\u7F6E\uFF1A--";
  }
  showToast(msg, durationMs = 2e3) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add("show");
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove("show");
      this.toastTimer = null;
    }, durationMs);
  }
  closeModal() {
    this.clearGamepadFocus();
    this.modalLayerEl.innerHTML = "";
    this.modalKind = "none";
  }
  isModalOpen() {
    return this.modalLayerEl.children.length > 0;
  }
  getModalKind() {
    return this.modalKind;
  }
  // ==================== GAMEPAD UI FOCUS NAVIGATION ====================
  getActiveFocusContainer() {
    if (this.isModalOpen()) return this.modalLayerEl;
    if (!this.titleEl.classList.contains("hidden")) return this.titleEl;
    return null;
  }
  getFocusableElements() {
    const container = this.getActiveFocusContainer();
    if (!container) return [];
    const nodes = Array.from(
      container.querySelectorAll(
        "button:not(:disabled), .stage-card"
      )
    );
    return nodes.filter((el) => {
      if (el.offsetParent === null) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }
  setGamepadFocusEl(el) {
    if (this.gpFocusedEl && this.gpFocusedEl !== el) {
      this.gpFocusedEl.classList.remove("gp-focus");
    }
    this.gpFocusedEl = el;
    if (el) {
      el.classList.add("gp-focus");
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
  clearGamepadFocus() {
    if (this.gpFocusedEl) {
      this.gpFocusedEl.classList.remove("gp-focus");
      this.gpFocusedEl = null;
    }
  }
  initGamepadFocus() {
    const list = this.getFocusableElements();
    if (list.length === 0) {
      this.clearGamepadFocus();
      return;
    }
    if (this.gpFocusedEl && list.includes(this.gpFocusedEl)) {
      this.setGamepadFocusEl(this.gpFocusedEl);
      return;
    }
    this.setGamepadFocusEl(list[0]);
  }
  moveGamepadFocus(dx, dy) {
    const list = this.getFocusableElements();
    if (list.length === 0) return false;
    if (!this.gpFocusedEl || !list.includes(this.gpFocusedEl)) {
      this.setGamepadFocusEl(list[0]);
      return true;
    }
    const cur = this.gpFocusedEl;
    const curRect = cur.getBoundingClientRect();
    const cx = curRect.left + curRect.width * 0.5;
    const cy = curRect.top + curRect.height * 0.5;
    let best = null;
    let bestScore = Infinity;
    for (const el of list) {
      if (el === cur) continue;
      const r = el.getBoundingClientRect();
      const tx = r.left + r.width * 0.5;
      const ty = r.top + r.height * 0.5;
      const vx = tx - cx;
      const vy = ty - cy;
      if (dx > 0 && vx <= 4) continue;
      if (dx < 0 && vx >= -4) continue;
      if (dy > 0 && vy <= 4) continue;
      if (dy < 0 && vy >= -4) continue;
      const primary = dx !== 0 ? Math.abs(vx) : Math.abs(vy);
      const secondary = dx !== 0 ? Math.abs(vy) : Math.abs(vx);
      const score = primary + secondary * 2.6;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    if (!best) {
      const idx = list.indexOf(cur);
      const step = dx !== 0 ? dx : dy;
      best = list[(idx + step + list.length) % list.length];
    }
    this.setGamepadFocusEl(best);
    return true;
  }
  activateGamepadFocus() {
    const list = this.getFocusableElements();
    if (list.length === 0) return false;
    if (!this.gpFocusedEl || !list.includes(this.gpFocusedEl)) {
      this.setGamepadFocusEl(list[0]);
    }
    const target = this.gpFocusedEl;
    if (!target) return false;
    if (target.classList.contains("locked")) {
      this.showToast("\u524D\u306E\u30B9\u30C6\u30FC\u30B8\u3092\u30AF\u30EA\u30A2\u3059\u308B\u3068\u89E3\u653E\u3055\u308C\u307E\u3059\uFF01", 1600);
      return true;
    }
    target.click();
    return true;
  }
  pageStageSelect(delta) {
    if (this.modalKind !== "stages" && this.modalKind !== "edit-stages") return false;
    const btn = this.modalLayerEl.querySelector(
      delta < 0 ? "#pg-prev" : "#pg-next"
    );
    if (btn && !btn.disabled) {
      btn.click();
      this.initGamepadFocus();
      return true;
    }
    return false;
  }
  openInGameMenu(inEditMode) {
    this.clearGamepadFocus();
    this.modalKind = "menu";
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title">${inEditMode ? "\u30A8\u30C7\u30A3\u30C3\u30C8\u30E1\u30CB\u30E5\u30FC" : "\u30E1\u30CB\u30E5\u30FC"}</h2>
          <div class="modal-btn-stack">
            <button class="pop-btn btn-mint" id="m-resume">${inEditMode ? "\u30A8\u30C7\u30A3\u30C3\u30C8\u306B\u623B\u308B" : "\u30B2\u30FC\u30E0\u306B\u623B\u308B"}</button>
            ${inEditMode ? `
                  <button class="pop-btn btn-sky" id="m-edit-stages">\u7DE8\u96C6\u3059\u308B\u30B9\u30C6\u30FC\u30B8\u3092\u9078\u629E</button>
                  <button class="pop-btn btn-coral" id="m-edit-test">\u30C6\u30B9\u30C8\u30D7\u30EC\u30A4</button>
                  <button class="pop-btn btn-yellow" id="m-edit-save">\u30B9\u30C6\u30FC\u30B8\u4FDD\u5B58</button>
                  <button class="pop-btn btn-yellow" id="m-edit-import">\u30C6\u30AD\u30B9\u30C8\u8AAD\u8FBC / \u66F8\u51FA</button>
                  <button class="pop-btn btn-cream" id="m-edit-new">\u65B0\u898F\u4F5C\u6210\uFF0825\xD720\uFF09</button>
                  <button class="pop-btn btn-cream" id="m-cam-reset">\u8996\u70B9\u3092\u30EA\u30BB\u30C3\u30C8</button>
                ` : `
                  <button class="pop-btn btn-yellow" id="m-restart">\u3053\u306E\u30B9\u30C6\u30FC\u30B8\u3092\u3084\u308A\u76F4\u3059</button>
                  <button class="pop-btn btn-sky" id="m-cam-reset">\u8996\u70B9\u3092\u30EA\u30BB\u30C3\u30C8</button>
                  <button class="pop-btn btn-lavender" id="m-edit">\u30A8\u30C7\u30A3\u30C3\u30C8\u30E2\u30FC\u30C9\u3078</button>
                `}
            <button class="pop-btn btn-sky" id="m-stages">${inEditMode ? "\u30D7\u30EC\u30A4\u7528\u30B9\u30C6\u30FC\u30B8\u9078\u629E" : "\u30B9\u30C6\u30FC\u30B8\u9078\u629E"}</button>
            <button class="pop-btn btn-cream" id="m-title">\u30BF\u30A4\u30C8\u30EB\u3078\u623B\u308B</button>
          </div>
          <div class="controls-box">
            ${inEditMode ? `
                  <strong>\u30A8\u30C7\u30A3\u30C3\u30C8\u64CD\u4F5C\u30AC\u30A4\u30C9</strong><br/>
                  \u30FB\u30AB\u30FC\u30BD\u30EB\uFF06\u914D\u7F6E\uFF1A\u5DE6\u30C9\u30E9\u30C3\u30B0 / \u5DE6\u30B9\u30C6\u30A3\u30C3\u30AF\u30FB\u5341\u5B57\u30AD\u30FC\uFF0BA\u9577\u62BC\u3057<br/>
                  \u30FB\u30B9\u30DD\u30A4\u30C8\uFF1A\u53F3\u30AF\u30EA\u30C3\u30AF / \u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC B<br/>
                  \u30FB\u30D1\u30FC\u30C4\u5207\u66FF\uFF1A1\u301C6\u30AD\u30FC / \u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC LB\u30FBRB<br/>
                  \u30FB\u62E1\u5927\u7E2E\u5C0F\uFF1A\u30DE\u30A6\u30B9\u30DB\u30A4\u30FC\u30EB / LT\u30FBRT<br/>
                  \u30FB\u8996\u70B9\u56DE\u8EE2\uFF1A\u53F3\u30C9\u30E9\u30C3\u30B0 / \u53F3\u30B9\u30C6\u30A3\u30C3\u30AF\uFF08R3\u3067\u79FB\u52D5\u21D4\u56DE\u8EE2\u5207\u66FF\uFF09<br/>
                  \u30FB\u8996\u70B9\u30B9\u30E9\u30A4\u30C9\uFF1A\u4E2D\u30C9\u30E9\u30C3\u30B0\u30FBShift+\u53F3\u30C9\u30E9\u30C3\u30B0\u30FBSpace+\u5DE6\u30C9\u30E9\u30C3\u30B0 / \u53F3\u30B9\u30C6\u30A3\u30C3\u30AF<br/>
                  \u30FB\u30C6\u30B9\u30C8\u30D7\u30EC\u30A4\uFF1AX \u30FB \u4FDD\u5B58\uFF1AY \u30FB \u8996\u70B9\u30EA\u30BB\u30C3\u30C8\uFF1ASelect \u30FB \u30E1\u30CB\u30E5\u30FC\uFF1AStart
                ` : `
                  <strong>\u30D7\u30EC\u30A4\u64CD\u4F5C\u30AC\u30A4\u30C9</strong><br/>
                  \u30FB\u79FB\u52D5\uFF1A\u77E2\u5370\u30AD\u30FC / WASD / \u5341\u5B57\u30AD\u30FC\u30FB\u5DE6\u30B9\u30C6\u30A3\u30C3\u30AF<br/>
                  \u30FB\u3072\u3068\u3064\u623B\u308B\uFF1AZ / Backspace / \u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC B<br/>
                  \u30FB\u3084\u308A\u76F4\u3057\uFF1AR / \u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC Y<br/>
                  \u30FB\u30AB\u30E1\u30E9\u5207\u66FF\uFF08\u898B\u4E0B\u308D\u3057\u21D4\u4E09\u4EBA\u79F0\uFF09\uFF1AL / \u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC LB<br/>
                  \u30FB\u8996\u70B9\u56DE\u8EE2\uFF06\u62E1\u5927\uFF1A\u30DE\u30A6\u30B9\u30C9\u30E9\u30C3\u30B0\u30FB\u30DB\u30A4\u30FC\u30EB / \u53F3\u30B9\u30C6\u30A3\u30C3\u30AF\u30FBLT\u30FBRT<br/>
                  \u30FB\u30E1\u30CB\u30E5\u30FC\u958B\u9589\uFF1AM / Esc / \u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC A\u30FBStart
                `}
          </div>
        </div>
      </div>
    `;
    this.modalLayerEl.querySelector("#m-resume").addEventListener("click", () => this.cb.onCloseMenu());
    this.modalLayerEl.querySelector("#m-restart")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onRestart();
    });
    this.modalLayerEl.querySelector("#m-cam-reset")?.addEventListener("click", () => {
      this.cb.onResetCamera();
      this.cb.onCloseMenu();
    });
    this.modalLayerEl.querySelector("#m-edit-stages")?.addEventListener("click", () => {
      this.cb.onOpenEditStageSelect();
    });
    this.modalLayerEl.querySelector("#m-edit-test")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onTestPlay();
    });
    this.modalLayerEl.querySelector("#m-edit-save")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onOpenSaveModal();
    });
    this.modalLayerEl.querySelector("#m-edit-import")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onOpenTextImportModal();
    });
    this.modalLayerEl.querySelector("#m-edit-new")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onNewBlankRoom();
    });
    this.modalLayerEl.querySelector("#m-stages").addEventListener("click", () => this.cb.onOpenStageSelect());
    this.modalLayerEl.querySelector("#m-edit")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onOpenEditMode();
    });
    this.modalLayerEl.querySelector("#m-title").addEventListener("click", () => {
      this.closeModal();
      this.cb.onReturnToTitle();
    });
  }
  openStageClearModal(stageName, moves, isTestPlay, nextStageName, newlyUnlockedNext, autoAdvanceSeconds) {
    this.clearGamepadFocus();
    this.modalKind = "clear";
    const hasNextStage = !isTestPlay && nextStageName !== null;
    const safeStageName = stageName.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeNextName = (nextStageName || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const unlockHtml = !isTestPlay && newlyUnlockedNext && nextStageName ? `<div class="unlock-notice">\u{1F513} \u300C${safeNextName}\u300D\u304C\u89E3\u653E\u3055\u308C\u307E\u3057\u305F\uFF01</div>` : "";
    const autoNextHtml = hasNextStage && typeof autoAdvanceSeconds === "number" && autoAdvanceSeconds > 0 ? `<p class="auto-next-note" id="c-auto-note">\u307E\u3082\u306A\u304F\u6B21\u306E\u30B9\u30C6\u30FC\u30B8\u3078\u81EA\u52D5\u3067\u9032\u307F\u307E\u3059\uFF08\u3042\u3068 ${Math.ceil(autoAdvanceSeconds)} \u79D2\uFF09</p>` : !isTestPlay && !hasNextStage ? `<div class="unlock-notice">\u{1F3C6} \u5168\u30B9\u30C6\u30FC\u30B8\u30AF\u30EA\u30A2\u304A\u3081\u3067\u3068\u3046\uFF01</div>` : "";
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title">\u{1F389} ${isTestPlay ? "\u30C6\u30B9\u30C8\u30AF\u30EA\u30A2\uFF01" : "\u30B9\u30C6\u30FC\u30B8\u30AF\u30EA\u30A2\uFF01"}</h2>
          <p class="modal-desc">
            <strong>${safeStageName}</strong> \u3092\u30AF\u30EA\u30A2\u3057\u307E\u3057\u305F\uFF01<br/>
            \u30AF\u30EA\u30A2\u624B\u6570\uFF1A<strong>${moves} \u624B</strong>
          </p>
          ${unlockHtml}
          ${autoNextHtml}
          <div class="modal-btn-stack">
            ${isTestPlay ? `
                  <button class="pop-btn btn-coral" id="c-save">\u3053\u306E\u30B9\u30C6\u30FC\u30B8\u3092\u4FDD\u5B58\u3059\u308B</button>
                  <button class="pop-btn btn-lavender" id="c-back-edit">\u30A8\u30C7\u30A3\u30C3\u30C8\u306B\u623B\u308B</button>
                ` : `
                  ${hasNextStage ? '<button class="pop-btn btn-coral" id="c-next">\u4ECA\u3059\u3050\u6B21\u306E\u30B9\u30C6\u30FC\u30B8\u3078</button>' : ""}
                  <button class="pop-btn btn-sky" id="c-stages">\u30B9\u30C6\u30FC\u30B8\u9078\u629E</button>
                  <button class="pop-btn btn-cream" id="c-replay">\u3082\u3046\u4E00\u5EA6\u3042\u305D\u3076</button>
                `}
          </div>
        </div>
      </div>
    `;
    this.modalLayerEl.querySelector("#c-next")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onNextStage();
    });
    this.modalLayerEl.querySelector("#c-stages")?.addEventListener("click", () => this.cb.onOpenStageSelect());
    this.modalLayerEl.querySelector("#c-replay")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onRestart();
    });
    this.modalLayerEl.querySelector("#c-save")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onReturnToEdit();
      this.cb.onOpenSaveModal();
    });
    this.modalLayerEl.querySelector("#c-back-edit")?.addEventListener("click", () => {
      this.closeModal();
      this.cb.onReturnToEdit();
    });
  }
  updateClearAutoAdvanceCountdown(remainingSeconds) {
    if (this.modalKind !== "clear") return;
    const noteEl = this.modalLayerEl.querySelector("#c-auto-note");
    if (noteEl) {
      const sec = Math.max(1, Math.ceil(remainingSeconds));
      noteEl.textContent = `\u307E\u3082\u306A\u304F\u6B21\u306E\u30B9\u30C6\u30FC\u30B8\u3078\u81EA\u52D5\u3067\u9032\u307F\u307E\u3059\uFF08\u3042\u3068 ${sec} \u79D2\uFF09`;
    }
  }
  openStageSelectModal(builtInStages, customStages, unlockedBuiltInCount, clearedIds, page) {
    this.clearGamepadFocus();
    this.modalKind = "stages";
    const allStages = [
      ...builtInStages.map((stage, i) => ({
        stage,
        unlocked: i < unlockedBuiltInCount,
        cleared: clearedIds.has(stage.id)
      })),
      ...customStages.map((stage) => ({
        stage,
        unlocked: true,
        cleared: clearedIds.has(stage.id)
      }))
    ];
    const totalPages = Math.max(1, Math.ceil(allStages.length / STAGES_PER_PAGE));
    if (typeof page === "number") {
      this.stageSelectPage = Math.max(0, Math.min(totalPages - 1, page));
    } else {
      this.stageSelectPage = Math.max(0, Math.min(totalPages - 1, this.stageSelectPage));
    }
    const start = this.stageSelectPage * STAGES_PER_PAGE;
    const slice = allStages.slice(start, start + STAGES_PER_PAGE);
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card wide">
          <h2 class="modal-title">\u30B9\u30C6\u30FC\u30B8\u9078\u629E</h2>
          <p class="modal-desc">\u30B9\u30C6\u30FC\u30B8\u3092\u30AF\u30EA\u30A2\u3059\u308B\u3068\u6B21\u306E\u30B9\u30C6\u30FC\u30B8\u304C\u81EA\u52D5\u3067\u89E3\u653E\u3055\u308C\u307E\u3059</p>
          <div class="stage-grid" id="stage-grid"></div>
          <div class="pagination-bar">
            <button class="pop-btn btn-cream btn-sm" id="pg-prev" ${this.stageSelectPage <= 0 ? "disabled" : ""}>\u25C0 \u524D\u306E\u30DA\u30FC\u30B8 (LB)</button>
            <span class="page-indicator">${this.stageSelectPage + 1} / ${totalPages} \u30DA\u30FC\u30B8\uFF08\u5168 ${allStages.length} \u30B9\u30C6\u30FC\u30B8\uFF09</span>
            <button class="pop-btn btn-cream btn-sm" id="pg-next" ${this.stageSelectPage >= totalPages - 1 ? "disabled" : ""}>\u6B21\u306E\u30DA\u30FC\u30B8 (RB) \u25B6</button>
          </div>
          <div class="modal-btn-row">
            <button class="pop-btn btn-lavender btn-sm" id="pg-new-edit">\u65B0\u3057\u304F\u30B9\u30C6\u30FC\u30B8\u3092\u4F5C\u308B</button>
            <button class="pop-btn btn-cream btn-sm" id="pg-close">\u3068\u3058\u308B (B)</button>
          </div>
        </div>
      </div>
    `;
    const gridEl = this.modalLayerEl.querySelector("#stage-grid");
    if (allStages.length === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "stage-empty-state";
      emptyEl.innerHTML = `
        <strong>\u30B9\u30C6\u30FC\u30B8\u304C\u3042\u308A\u307E\u305B\u3093</strong>
        <span>\u30A8\u30C7\u30A3\u30C3\u30C8\u30E2\u30FC\u30C9\u3067\u65B0\u3057\u304F\u4F5C\u6210\u3059\u308B\u304B\u3001\u30C6\u30AD\u30B9\u30C8\u304B\u3089\u8AAD\u307F\u8FBC\u3093\u3067\u8FFD\u52A0\u3067\u304D\u307E\u3059\u3002</span>
        <div class="modal-btn-row" style="margin-top:4px;">
          <button class="pop-btn btn-lavender btn-sm" id="empty-new-edit">\u30A8\u30C7\u30A3\u30C3\u30C8\u3067\u4F5C\u6210</button>
          <button class="pop-btn btn-yellow btn-sm" id="empty-text-import">\u30C6\u30AD\u30B9\u30C8\u304B\u3089\u8AAD\u8FBC</button>
        </div>
      `;
      emptyEl.querySelector("#empty-new-edit").addEventListener("click", () => {
        this.closeModal();
        this.cb.onOpenEditMode();
      });
      emptyEl.querySelector("#empty-text-import").addEventListener("click", () => {
        this.closeModal();
        this.cb.onOpenEditMode();
        this.cb.onOpenTextImportModal();
      });
      gridEl.appendChild(emptyEl);
    }
    for (const item of slice) {
      const card = document.createElement("div");
      card.className = `stage-card${item.unlocked ? "" : " locked"}`;
      card.setAttribute("data-stage-id", item.stage.id);
      card.setAttribute("data-locked", item.unlocked ? "false" : "true");
      card.setAttribute("role", "button");
      card.setAttribute("aria-disabled", item.unlocked ? "false" : "true");
      card.tabIndex = item.unlocked ? 0 : -1;
      const thumbWrap = document.createElement("div");
      thumbWrap.className = "stage-thumb-wrap";
      const thumbCanvas = document.createElement("canvas");
      drawStageThumbnail(thumbCanvas, item.stage.grid);
      thumbWrap.appendChild(thumbCanvas);
      if (!item.unlocked) {
        const lockOv = document.createElement("div");
        lockOv.className = "stage-lock-overlay";
        lockOv.innerHTML = '<span class="stage-lock-icon">\u{1F512}</span><span>\u30ED\u30C3\u30AF\u4E2D</span>';
        thumbWrap.appendChild(lockOv);
      }
      card.appendChild(thumbWrap);
      const nameEl = document.createElement("div");
      nameEl.className = "stage-card-name";
      nameEl.textContent = item.stage.name;
      card.appendChild(nameEl);
      const metaEl = document.createElement("div");
      metaEl.className = "stage-card-meta";
      if (item.cleared) {
        metaEl.innerHTML += '<span class="badge badge-clear">\u30AF\u30EA\u30A2\u6E08</span>';
      } else if (item.unlocked) {
        metaEl.innerHTML += '<span class="badge badge-new">\u3042\u305D\u3079\u308B</span>';
      } else {
        metaEl.innerHTML += '<span class="badge badge-lock">\u{1F512} \u30ED\u30C3\u30AF\u4E2D</span>';
      }
      if (item.stage.isBuiltIn) {
        metaEl.innerHTML += '<span class="badge badge-sample">\u30B5\u30F3\u30D7\u30EB</span>';
      } else {
        metaEl.innerHTML += '<span class="badge badge-custom">\u81EA\u4F5C</span>';
      }
      card.appendChild(metaEl);
      if (item.unlocked) {
        card.addEventListener("click", () => {
          this.closeModal();
          this.cb.onSelectStage(item.stage);
        });
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.closeModal();
            this.cb.onSelectStage(item.stage);
          }
        });
        const actions = document.createElement("div");
        actions.className = "stage-card-actions";
        const editBtn = document.createElement("button");
        editBtn.className = "mini-action-btn";
        editBtn.textContent = "\u7DE8\u96C6";
        editBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.closeModal();
          this.cb.onOpenEditMode(item.stage);
        });
        actions.appendChild(editBtn);
        const delBtn = document.createElement("button");
        delBtn.className = "mini-action-btn danger";
        delBtn.textContent = "\u524A\u9664";
        delBtn.setAttribute("data-delete-stage", item.stage.id);
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.cb.onRequestDeleteStage(item.stage);
        });
        actions.appendChild(delBtn);
        card.appendChild(actions);
      } else {
        card.addEventListener("click", () => {
          this.showToast("\u524D\u306E\u30B9\u30C6\u30FC\u30B8\u3092\u30AF\u30EA\u30A2\u3059\u308B\u3068\u89E3\u653E\u3055\u308C\u307E\u3059\uFF01", 1800);
        });
        const hintEl = document.createElement("div");
        hintEl.className = "stage-locked-hint";
        hintEl.textContent = "\u524D\u30B9\u30C6\u30FC\u30B8\u30AF\u30EA\u30A2\u3067\u89E3\u653E";
        card.appendChild(hintEl);
      }
      gridEl.appendChild(card);
    }
    this.modalLayerEl.querySelector("#pg-prev").addEventListener("click", () => {
      if (this.stageSelectPage > 0) {
        this.openStageSelectModal(builtInStages, customStages, unlockedBuiltInCount, clearedIds, this.stageSelectPage - 1);
      }
    });
    this.modalLayerEl.querySelector("#pg-next").addEventListener("click", () => {
      if (this.stageSelectPage < totalPages - 1) {
        this.openStageSelectModal(builtInStages, customStages, unlockedBuiltInCount, clearedIds, this.stageSelectPage + 1);
      }
    });
    this.modalLayerEl.querySelector("#pg-new-edit").addEventListener("click", () => {
      this.closeModal();
      this.cb.onOpenEditMode();
    });
    this.modalLayerEl.querySelector("#pg-close").addEventListener("click", () => this.cb.onCloseMenu());
  }
  openEditStageSelectModal(builtInStages, customStages, currentEditingStageId, page) {
    this.clearGamepadFocus();
    this.modalKind = "edit-stages";
    const allStages = [...builtInStages, ...customStages];
    const totalPages = Math.max(1, Math.ceil(allStages.length / STAGES_PER_PAGE));
    if (typeof page === "number") {
      this.editStageSelectPage = Math.max(0, Math.min(totalPages - 1, page));
    } else {
      this.editStageSelectPage = Math.max(0, Math.min(totalPages - 1, this.editStageSelectPage));
    }
    const start = this.editStageSelectPage * STAGES_PER_PAGE;
    const slice = allStages.slice(start, start + STAGES_PER_PAGE);
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card wide">
          <h2 class="modal-title">\u7DE8\u96C6\u3059\u308B\u30B9\u30C6\u30FC\u30B8\u3092\u9078\u629E</h2>
          <p class="modal-desc">\u5909\u66F4\u3057\u305F\u3044\u30B9\u30C6\u30FC\u30B8\u3092\u9078\u3076\u3068\u30A8\u30C7\u30A3\u30C3\u30C8\u753B\u9762\u306B\u8AAD\u307F\u8FBC\u307F\u307E\u3059\uFF08\u30B5\u30F3\u30D7\u30EB\u30FB\u81EA\u4F5C\u3069\u3061\u3089\u3082\u7DE8\u96C6\u3067\u304D\u307E\u3059\uFF09</p>
          <div class="stage-grid" id="edit-stage-grid"></div>
          <div class="pagination-bar">
            <button class="pop-btn btn-cream btn-sm" id="pg-prev" ${this.editStageSelectPage <= 0 ? "disabled" : ""}>\u25C0 \u524D\u306E\u30DA\u30FC\u30B8 (LB)</button>
            <span class="page-indicator">${this.editStageSelectPage + 1} / ${totalPages} \u30DA\u30FC\u30B8\uFF08\u5168 ${allStages.length} \u30B9\u30C6\u30FC\u30B8\uFF09</span>
            <button class="pop-btn btn-cream btn-sm" id="pg-next" ${this.editStageSelectPage >= totalPages - 1 ? "disabled" : ""}>\u6B21\u306E\u30DA\u30FC\u30B8 (RB) \u25B6</button>
          </div>
          <div class="modal-btn-row">
            <button class="pop-btn btn-lavender btn-sm" id="epg-new">\u65B0\u898F\u4F5C\u6210\uFF0825\xD720\uFF09</button>
            <button class="pop-btn btn-cream btn-sm" id="epg-close">\u3068\u3058\u308B (B)</button>
          </div>
        </div>
      </div>
    `;
    const gridEl = this.modalLayerEl.querySelector("#edit-stage-grid");
    if (allStages.length === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "stage-empty-state";
      emptyEl.innerHTML = `
        <strong>\u7DE8\u96C6\u3067\u304D\u308B\u30B9\u30C6\u30FC\u30B8\u304C\u3042\u308A\u307E\u305B\u3093</strong>
        <span>\u300C\u65B0\u898F\u4F5C\u6210\u300D\u304B\u3089\u65B0\u3057\u3044\u30B9\u30C6\u30FC\u30B8\u3092\u4F5C\u308B\u304B\u3001\u30C6\u30AD\u30B9\u30C8\u304B\u3089\u8AAD\u307F\u8FBC\u3081\u307E\u3059\u3002</span>
      `;
      gridEl.appendChild(emptyEl);
    }
    for (const stage of slice) {
      const isCurrent = currentEditingStageId !== null && stage.id === currentEditingStageId;
      const card = document.createElement("div");
      card.className = `stage-card${isCurrent ? " editing-current" : ""}`;
      card.setAttribute("role", "button");
      card.setAttribute("data-edit-stage-id", stage.id);
      const thumbWrap = document.createElement("div");
      thumbWrap.className = "stage-thumb-wrap";
      const thumbCanvas = document.createElement("canvas");
      drawStageThumbnail(thumbCanvas, stage.grid);
      thumbWrap.appendChild(thumbCanvas);
      card.appendChild(thumbWrap);
      const nameEl = document.createElement("div");
      nameEl.className = "stage-card-name";
      nameEl.textContent = stage.name;
      card.appendChild(nameEl);
      const metaEl = document.createElement("div");
      metaEl.className = "stage-card-meta";
      if (isCurrent) {
        metaEl.innerHTML += '<span class="badge badge-editing">\u7DE8\u96C6\u4E2D</span>';
      }
      if (stage.isBuiltIn) {
        metaEl.innerHTML += '<span class="badge badge-sample">\u30B5\u30F3\u30D7\u30EB</span>';
      } else {
        metaEl.innerHTML += '<span class="badge badge-custom">\u81EA\u4F5C</span>';
      }
      card.appendChild(metaEl);
      card.addEventListener("click", () => {
        this.closeModal();
        this.cb.onSelectStageToEdit(stage);
      });
      gridEl.appendChild(card);
    }
    this.modalLayerEl.querySelector("#pg-prev").addEventListener("click", () => {
      if (this.editStageSelectPage > 0) {
        this.openEditStageSelectModal(builtInStages, customStages, currentEditingStageId, this.editStageSelectPage - 1);
      }
    });
    this.modalLayerEl.querySelector("#pg-next").addEventListener("click", () => {
      if (this.editStageSelectPage < totalPages - 1) {
        this.openEditStageSelectModal(builtInStages, customStages, currentEditingStageId, this.editStageSelectPage + 1);
      }
    });
    this.modalLayerEl.querySelector("#epg-new").addEventListener("click", () => {
      this.closeModal();
      this.cb.onNewBlankRoom();
    });
    this.modalLayerEl.querySelector("#epg-close").addEventListener("click", () => this.cb.onCloseMenu());
  }
  openConfirmDeleteModal(stage) {
    this.clearGamepadFocus();
    this.modalKind = "confirm-delete";
    const safeName = stage.name.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title">\u30B9\u30C6\u30FC\u30B8\u3092\u524A\u9664</h2>
          <p class="modal-desc">
            \u300C<strong>${safeName}</strong>\u300D\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F<br/>
            <small>\u3053\u306E\u64CD\u4F5C\u306F\u5143\u306B\u623B\u305B\u307E\u305B\u3093\u3002</small>
          </p>
          <div class="modal-btn-stack">
            <button class="pop-btn btn-coral" id="btn-confirm-delete">\u524A\u9664\u3059\u308B</button>
            <button class="pop-btn btn-cream" id="btn-cancel-delete">\u30AD\u30E3\u30F3\u30BB\u30EB (B)</button>
          </div>
        </div>
      </div>
    `;
    this.modalLayerEl.querySelector("#btn-confirm-delete").addEventListener("click", () => {
      this.cb.onConfirmDeleteStage(stage.id);
    });
    this.modalLayerEl.querySelector("#btn-cancel-delete").addEventListener("click", () => {
      this.cb.onOpenStageSelect();
    });
  }
  openTextImportModal() {
    this.clearGamepadFocus();
    this.modalKind = "import";
    const placeholder = [
      "#######",
      "# @ $ .#",
      "#######"
    ].join("\n");
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(580px, 95vw);">
          <h2 class="modal-title">\u30C6\u30AD\u30B9\u30C8\u8AAD\u8FBC / \u66F8\u51FA</h2>
          <div class="format-legend">
            <div class="format-legend-title">\u5BFE\u5FDC\u30D5\u30A9\u30FC\u30DE\u30C3\u30C8\uFF08\u6A19\u6E96\u5009\u5EAB\u756A\u5F62\u5F0F \u30FB \u6700\u5927 25\xD720 \u30DE\u30B9 / \u81EA\u52D5\u4E2D\u592E\u914D\u7F6E\uFF09</div>
            <div class="format-chip-grid">
              <span class="format-chip"><code>#</code> \u58C1</span>
              <span class="format-chip"><code>\u30B9\u30DA\u30FC\u30B9</code> <code>-</code> <code>_</code> \u5E8A</span>
              <span class="format-chip"><code>$</code> <code>B</code> \u8377\u7269</span>
              <span class="format-chip"><code>.</code> <code>G</code> \u8377\u7269\u7F6E\u304D\u5834</span>
              <span class="format-chip"><code>@</code> <code>P</code> \u30D7\u30EC\u30A4\u30E4\u30FC\u30ED\u30DC</span>
              <span class="format-chip"><code>&amp;</code> <code>*</code> \u8377\u7269\u7F6E\u304D\u5834\u306E\u4E0A\u306E\u8377\u7269</span>
              <span class="format-chip"><code>+</code> \u7F6E\u304D\u5834\u306E\u4E0A\u306E\u30ED\u30DC</span>
            </div>
          </div>
          <textarea class="pop-textarea" id="import-stage-text" spellcheck="false" placeholder="\u4F8B\uFF1A
${placeholder}"></textarea>
          <div class="import-error hidden" id="import-error"></div>
          <div class="modal-btn-row">
            <button class="pop-btn btn-sky btn-sm" id="btn-import-export">\u73FE\u5728\u306E\u30DE\u30C3\u30D7\u3092\u66F8\u51FA</button>
            <button class="pop-btn btn-coral" id="btn-import-apply">\u8AAD\u307F\u8FBC\u3080</button>
            <button class="pop-btn btn-cream" id="btn-import-cancel">\u30AD\u30E3\u30F3\u30BB\u30EB (B)</button>
          </div>
        </div>
      </div>
    `;
    const textarea = this.modalLayerEl.querySelector("#import-stage-text");
    const errorEl = this.modalLayerEl.querySelector("#import-error");
    textarea.focus();
    const doImport = () => {
      const res = this.cb.onImportTextStage(textarea.value);
      if (!res.ok) {
        errorEl.textContent = res.reason || "\u8AAD\u307F\u8FBC\u307F\u306B\u5931\u6557\u3057\u307E\u3057\u305F";
        errorEl.classList.remove("hidden");
        return;
      }
      this.closeModal();
    };
    this.modalLayerEl.querySelector("#btn-import-apply").addEventListener("click", doImport);
    this.modalLayerEl.querySelector("#btn-import-cancel").addEventListener("click", () => this.cb.onCloseMenu());
    this.modalLayerEl.querySelector("#btn-import-export").addEventListener("click", () => {
      const text = this.cb.onGetCurrentExportText();
      textarea.value = text;
      errorEl.classList.add("hidden");
      textarea.focus();
      textarea.select();
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(
          () => this.showToast("\u73FE\u5728\u306E\u30DE\u30C3\u30D7\u3092\u66F8\u304D\u51FA\u3057\uFF06\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F\uFF01"),
          () => this.showToast("\u73FE\u5728\u306E\u30DE\u30C3\u30D7\u3092\u30C6\u30AD\u30B9\u30C8\u6B04\u306B\u66F8\u304D\u51FA\u3057\u307E\u3057\u305F")
        );
      } else {
        this.showToast("\u73FE\u5728\u306E\u30DE\u30C3\u30D7\u3092\u30C6\u30AD\u30B9\u30C8\u6B04\u306B\u66F8\u304D\u51FA\u3057\u307E\u3057\u305F");
      }
    });
    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.cb.onCloseMenu();
      }
    });
  }
  openSaveStageModal(defaultName, canOverwrite, editingStageLabel) {
    this.clearGamepadFocus();
    this.modalKind = "save";
    const safeLabel = (editingStageLabel || defaultName).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const descHtml = canOverwrite ? `\u7DE8\u96C6\u4E2D\uFF1A\u300C<strong>${safeLabel}</strong>\u300D\u3092\u4E0A\u66F8\u304D\u3001\u307E\u305F\u306F\u5225\u540D\u3067\u65B0\u3057\u304F\u4FDD\u5B58\u3067\u304D\u307E\u3059\u3002<br/><small>\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC\uFF1A\u4E0A\u4E0B\u3067\u9078\u629E \u30FB A\u3067\u6C7A\u5B9A \u30FB B\u3067\u30AD\u30E3\u30F3\u30BB\u30EB</small>` : `\u30B9\u30C6\u30FC\u30B8\u306E\u540D\u524D\u3092\u5165\u529B\u3057\u3066\u4FDD\u5B58\u3059\u308B\u3068\u3001\u30B9\u30C6\u30FC\u30B8\u9078\u629E\u304B\u3089\u3044\u3064\u3067\u3082\u904A\u3079\u307E\u3059\u3002<br/><small>\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC\uFF1A\u4E0A\u4E0B\u3067\u9078\u629E \u30FB A\u3067\u6C7A\u5B9A \u30FB B\u3067\u30AD\u30E3\u30F3\u30BB\u30EB</small>`;
    this.modalLayerEl.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title">\u30B9\u30C6\u30FC\u30B8\u3092\u4FDD\u5B58</h2>
          <p class="modal-desc">${descHtml}</p>
          <input type="text" class="pop-input" id="save-stage-name" maxlength="24" value="${defaultName.replace(/"/g, "&quot;")}" placeholder="\u30DE\u30A4\u30B9\u30C6\u30FC\u30B8\u540D" />
          <div class="modal-btn-stack">
            ${canOverwrite ? '<button class="pop-btn btn-mint" id="btn-save-overwrite">\u4E0A\u66F8\u304D\u4FDD\u5B58\u3059\u308B</button>' : ""}
            <button class="pop-btn btn-coral" id="btn-save-new">${canOverwrite ? "\u5225\u540D\u3067\u65B0\u3057\u304F\u4FDD\u5B58" : "\u4FDD\u5B58\u3059\u308B"}</button>
            <button class="pop-btn btn-cream" id="btn-save-cancel">\u30AD\u30E3\u30F3\u30BB\u30EB (B)</button>
          </div>
        </div>
      </div>
    `;
    const input = this.modalLayerEl.querySelector("#save-stage-name");
    input.focus();
    input.select();
    const doSave = (overwrite) => {
      const name = input.value.trim() || defaultName;
      this.closeModal();
      this.cb.onSaveStage(name, overwrite);
    };
    this.modalLayerEl.querySelector("#btn-save-overwrite")?.addEventListener("click", () => doSave(true));
    this.modalLayerEl.querySelector("#btn-save-new").addEventListener("click", () => doSave(false));
    this.modalLayerEl.querySelector("#btn-save-cancel").addEventListener("click", () => this.closeModal());
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doSave(canOverwrite);
      if (e.key === "Escape") this.closeModal();
    });
  }
};

// src/main.ts
var RobotWarehouseGame = class {
  world;
  audio = new AudioManager();
  ui;
  timer = new THREE2.Timer();
  save = structuredClone(DEFAULT_SAVE);
  mode = "title";
  cameraMode = "topdown";
  paused = false;
  // Active gameplay stage state
  currentStage = BUILT_IN_STAGES[0];
  isTestPlay = false;
  staticGrid = [];
  targetSet = /* @__PURE__ */ new Set();
  player = { x: 14, y: 14 };
  playerDir = 0;
  // Yaw radians (0 = +Z south, PI = -Z north, PI/2 = +X east, -PI/2 = -X west)
  boxes = [];
  moves = 0;
  undoStack = [];
  clearModalDelay = -1;
  clearAutoAdvanceTimer = -1;
  pendingNextStage = null;
  pendingNewlyUnlockedNext = false;
  // Edit mode state
  editGrid = createBlankRoomGrid();
  editingStageId = null;
  editingStageIsBuiltIn = false;
  editingStageName = "";
  selectedPart = 1 /* Wall */;
  editCursor = { x: Math.floor(GRID_W / 2), y: Math.floor(GRID_H / 2) };
  lastPaintedIdx = -1;
  // Mouse / Pointer camera drag state
  dragMode = "none";
  dragStartPos = { x: 0, y: 0 };
  dragLastPos = { x: 0, y: 0 };
  dragStartCell = null;
  spaceDown = false;
  swipeStart = null;
  // Gamepad polling state
  gpPrevButtons = [];
  gpMoveCooldown = 0;
  gpUiCooldown = 0;
  gpEditMoveCooldown = 0;
  gpEditMoveHeld = false;
  gpEditRightStickMode = "pan";
  gpActive = false;
  constructor() {
    const canvas = document.getElementById("game-canvas");
    const uiRoot = document.getElementById("ui-root");
    const toastEl = document.getElementById("toast");
    this.world = new WarehouseWorld(canvas);
    this.ui = new UIManager(uiRoot, toastEl, {
      onStartGame: () => this.startGameFromTitle(),
      onOpenStageSelect: () => this.openStageSelect(),
      onOpenEditMode: (stage) => this.enterEditMode(stage),
      onUndo: () => this.undo(),
      onRestart: () => this.restartStage(),
      onToggleCamera: () => this.toggleCamera(),
      onResetCamera: () => this.resetCamera(),
      onToggleMute: () => this.toggleMute(),
      onOpenMenu: () => this.openMenu(),
      onCloseMenu: () => this.closeMenu(),
      onReturnToTitle: () => this.returnToTitle(),
      onSelectStage: (stage) => this.startStage(stage, false),
      onRequestDeleteStage: (stage) => this.requestDeleteStage(stage),
      onConfirmDeleteStage: (id) => this.confirmDeleteStage(id),
      onNextStage: () => this.goToNextStage(),
      onSelectPart: (part) => this.selectEditPart(part),
      onTestPlay: () => this.startTestPlay(),
      onReturnToEdit: () => this.returnToEditMode(),
      onOpenSaveModal: () => this.openSaveModal(),
      onSaveStage: (name, overwrite) => this.saveEditedStage(name, overwrite),
      onNewBlankRoom: () => this.resetEditToBlank(),
      onOpenEditStageSelect: () => this.openEditStageSelect(),
      onSelectStageToEdit: (stage) => this.loadStageIntoEditor(stage),
      onOpenTextImportModal: () => this.openTextImportModal(),
      onImportTextStage: (rawText) => this.importTextIntoEditor(rawText),
      onGetCurrentExportText: () => exportGridToSokobanText(this.editGrid)
    });
    this.bindInputEvents(canvas);
    this.registerWindowHandle();
    this.boot();
  }
  async boot() {
    this.audio.init(false);
    const [loadedSave] = await Promise.all([
      loadSaveData(),
      this.world.loadModels()
    ]);
    this.save = loadedSave;
    this.audio.setMuted(this.save.muted);
    this.ui.updateMuteButton(this.save.muted);
    registerAutoSave(() => this.save);
    if (this.mode === "title") {
      this.currentStage = this.getFallbackShowcaseStage();
      this.loadStageIntoWorld(this.currentStage, true);
      this.world.setCameraState("topdown", false, true, true);
      this.ui.showTitle();
      this.syncWindowState();
    }
    const tick = (time) => {
      requestAnimationFrame(tick);
      this.timer.update(time);
      const dt = Math.min(this.timer.getDelta(), 0.05);
      if (!this.paused) {
        this.step(dt);
      }
      this.world.render();
    };
    requestAnimationFrame(tick);
  }
  step(dt) {
    this.pollGamepad(dt);
    this.world.update(dt);
    if (this.mode === "clear") {
      if (this.clearModalDelay > 0) {
        this.clearModalDelay -= dt;
        if (this.clearModalDelay <= 0) {
          this.clearModalDelay = -1;
          const autoSec = !this.isTestPlay && this.pendingNextStage ? 2 : void 0;
          this.ui.openStageClearModal(
            this.currentStage.name,
            this.moves,
            this.isTestPlay,
            this.pendingNextStage ? this.pendingNextStage.name : null,
            this.pendingNewlyUnlockedNext,
            autoSec
          );
          if (autoSec !== void 0) {
            this.clearAutoAdvanceTimer = autoSec;
          }
          if (this.gpActive) this.ui.initGamepadFocus();
        }
      } else if (this.clearAutoAdvanceTimer > 0) {
        if (this.ui.getModalKind() !== "clear") {
          this.clearAutoAdvanceTimer = -1;
        } else {
          this.clearAutoAdvanceTimer -= dt;
          if (this.clearAutoAdvanceTimer <= 0) {
            this.clearAutoAdvanceTimer = -1;
            this.ui.closeModal();
            this.goToNextStage();
          } else {
            this.ui.updateClearAutoAdvanceCountdown(this.clearAutoAdvanceTimer);
          }
        }
      }
    }
  }
  cancelClearTimers() {
    this.clearModalDelay = -1;
    this.clearAutoAdvanceTimer = -1;
    this.pendingNextStage = null;
    this.pendingNewlyUnlockedNext = false;
  }
  getActiveBuiltInStages() {
    const deleted = new Set(this.save.deletedBuiltInIds);
    return BUILT_IN_STAGES.filter((s) => !deleted.has(s.id)).map((s) => {
      const override = this.save.editedBuiltInStages[s.id];
      if (override) {
        return { ...s, name: override.name, grid: [...override.grid] };
      }
      return s;
    });
  }
  getAllPlayableStages() {
    return [...this.getActiveBuiltInStages(), ...this.save.customStages];
  }
  isStageUnlocked(stage) {
    if (!stage.isBuiltIn) return true;
    const activeBuiltIn = this.getActiveBuiltInStages();
    const idx = activeBuiltIn.findIndex((s) => s.id === stage.id);
    if (idx < 0) return false;
    return idx < this.save.unlockedBuiltInCount;
  }
  getNextStage(stage) {
    const activeBuiltIn = this.getActiveBuiltInStages();
    const builtInIdx = activeBuiltIn.findIndex((s) => s.id === stage.id);
    if (builtInIdx >= 0) {
      if (builtInIdx + 1 < activeBuiltIn.length) {
        return activeBuiltIn[builtInIdx + 1];
      }
      return null;
    }
    const customIdx = this.save.customStages.findIndex((s) => s.id === stage.id);
    if (customIdx >= 0 && customIdx + 1 < this.save.customStages.length) {
      return this.save.customStages[customIdx + 1];
    }
    return null;
  }
  getFallbackShowcaseStage() {
    const activeBuiltIn = this.getActiveBuiltInStages();
    if (activeBuiltIn.length > 0) return activeBuiltIn[0];
    if (this.save.customStages.length > 0) return this.save.customStages[0];
    return {
      id: "empty_room",
      name: "\u304B\u3089\u306E\u5009\u5EAB",
      isBuiltIn: false,
      grid: createBlankRoomGrid()
    };
  }
  startGameFromTitle() {
    this.audio.unlockAndStartBgm();
    this.audio.play("click");
    const activeBuiltIn = this.getActiveBuiltInStages();
    if (activeBuiltIn.length > 0) {
      const idx = Math.min(this.save.unlockedBuiltInCount - 1, activeBuiltIn.length - 1);
      this.startStage(activeBuiltIn[Math.max(0, idx)], false);
      return;
    }
    if (this.save.customStages.length > 0) {
      this.startStage(this.save.customStages[0], false);
      return;
    }
    this.enterEditMode();
    this.ui.showToast("\u30B9\u30C6\u30FC\u30B8\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u30A8\u30C7\u30A3\u30C3\u30C8\u3067\u4F5C\u6210\u307E\u305F\u306F\u30C6\u30AD\u30B9\u30C8\u8AAD\u8FBC\u3057\u3066\u304F\u3060\u3055\u3044\uFF01", 2600);
  }
  startStage(stage, isTestPlay) {
    if (!isTestPlay && !this.isStageUnlocked(stage)) {
      this.audio.play("undo");
      this.ui.showToast("\u524D\u306E\u30B9\u30C6\u30FC\u30B8\u3092\u30AF\u30EA\u30A2\u3059\u308B\u3068\u89E3\u653E\u3055\u308C\u307E\u3059\uFF01", 1800);
      return;
    }
    this.cancelClearTimers();
    this.audio.unlockAndStartBgm();
    this.audio.play("click");
    this.currentStage = { ...stage, grid: [...stage.grid] };
    this.isTestPlay = isTestPlay;
    this.mode = "playing";
    this.world.stopCelebration();
    this.loadStageIntoWorld(this.currentStage, true);
    this.world.resetPlayCamera(false);
    this.world.setCameraState(this.cameraMode, false, false, true);
    this.ui.closeModal();
    this.ui.showGameHud(isTestPlay);
    this.updateHudStats();
    setTouchGamepadGameplay(true);
    this.syncWindowState();
  }
  loadStageIntoWorld(stage, instant) {
    this.staticGrid = new Array(GRID_W * GRID_H).fill(0 /* Floor */);
    this.targetSet = /* @__PURE__ */ new Set();
    this.boxes = [];
    this.player = { x: Math.floor(GRID_W / 2), y: Math.floor(GRID_H / 2) };
    this.playerDir = 0;
    this.moves = 0;
    this.undoStack = [];
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const idx = y * GRID_W + x;
        const p = stage.grid[idx];
        if (p === 1 /* Wall */) {
          this.staticGrid[idx] = 1 /* Wall */;
        } else if (p === 3 /* Target */) {
          this.staticGrid[idx] = 3 /* Target */;
          this.targetSet.add(idx);
        } else if (p === 2 /* Box */) {
          this.boxes.push({ x, y });
        } else if (p === 4 /* Player */) {
          this.player = { x, y };
        } else if (p === 5 /* BoxOnTarget */) {
          this.staticGrid[idx] = 3 /* Target */;
          this.targetSet.add(idx);
          this.boxes.push({ x, y });
        } else if (p === 6 /* PlayerOnTarget */) {
          this.staticGrid[idx] = 3 /* Target */;
          this.targetSet.add(idx);
          this.player = { x, y };
        }
      }
    }
    this.world.syncStaticStage(this.staticGrid, false);
    this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, instant);
  }
  countBoxesOnTarget() {
    let n = 0;
    for (const b of this.boxes) {
      if (this.targetSet.has(b.y * GRID_W + b.x)) n++;
    }
    return n;
  }
  updateHudStats() {
    this.ui.updateGameHud(
      this.currentStage.name,
      this.moves,
      this.countBoxesOnTarget(),
      this.boxes.length,
      this.cameraMode
    );
  }
  move(dx, dy) {
    if (this.mode !== "playing" || this.ui.isModalOpen()) return false;
    this.audio.unlockAndStartBgm();
    if (dx === 1) this.playerDir = Math.PI / 2;
    else if (dx === -1) this.playerDir = -Math.PI / 2;
    else if (dy === 1) this.playerDir = 0;
    else if (dy === -1) this.playerDir = Math.PI;
    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H) return false;
    if (this.staticGrid[ny * GRID_W + nx] === 1 /* Wall */) {
      this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
      return false;
    }
    const boxIdx = this.boxes.findIndex((b) => b.x === nx && b.y === ny);
    let pushed = false;
    let snappedToTarget = false;
    if (boxIdx >= 0) {
      const bx = nx + dx;
      const by = ny + dy;
      if (bx < 0 || bx >= GRID_W || by < 0 || by >= GRID_H) {
        this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
        return false;
      }
      if (this.staticGrid[by * GRID_W + bx] === 1 /* Wall */) {
        this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
        return false;
      }
      if (this.boxes.some((b) => b.x === bx && b.y === by)) {
        this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
        return false;
      }
      this.pushUndoSnapshot();
      this.boxes[boxIdx] = { x: bx, y: by };
      pushed = true;
      snappedToTarget = this.targetSet.has(by * GRID_W + bx);
    } else {
      this.pushUndoSnapshot();
    }
    this.player = { x: nx, y: ny };
    this.moves++;
    if (pushed) {
      this.world.triggerPushAnim();
      this.audio.play(snappedToTarget ? "target" : "push");
      navigator.vibrate?.(snappedToTarget ? 22 : 12);
    } else {
      this.audio.play("move");
    }
    this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
    this.updateHudStats();
    this.syncWindowState();
    if (this.boxes.length > 0 && this.countBoxesOnTarget() === this.boxes.length) {
      this.handleStageClear();
    }
    return true;
  }
  pushUndoSnapshot() {
    this.undoStack.push({
      player: { ...this.player },
      playerDir: this.playerDir,
      boxes: this.boxes.map((b) => ({ ...b })),
      moves: this.moves
    });
    if (this.undoStack.length > 500) {
      this.undoStack.shift();
    }
  }
  undo() {
    if (this.mode !== "playing" || this.ui.isModalOpen()) return false;
    const snap = this.undoStack.pop();
    if (!snap) return false;
    this.player = snap.player;
    this.playerDir = snap.playerDir;
    this.boxes = snap.boxes;
    this.moves = snap.moves;
    this.audio.play("undo");
    this.world.syncDynamicEntities(this.player, this.playerDir, this.boxes, this.targetSet, false);
    this.updateHudStats();
    this.syncWindowState();
    return true;
  }
  restartStage() {
    if (this.mode !== "playing" && this.mode !== "clear") return;
    this.cancelClearTimers();
    this.audio.play("click");
    this.mode = "playing";
    this.world.stopCelebration();
    this.loadStageIntoWorld(this.currentStage, true);
    this.ui.closeModal();
    this.updateHudStats();
    setTouchGamepadGameplay(true);
    this.syncWindowState();
  }
  toggleCamera() {
    this.audio.play("click");
    this.cameraMode = this.cameraMode === "topdown" ? "thirdperson" : "topdown";
    if (this.mode === "playing" || this.mode === "clear") {
      this.world.resetPlayCamera(false);
      this.world.setCameraState(this.cameraMode, false, false, false);
      this.updateHudStats();
      this.ui.showToast(
        this.cameraMode === "topdown" ? "\u30AB\u30E1\u30E9\uFF1A\u898B\u4E0B\u308D\u3057\u8996\u70B9" : "\u30AB\u30E1\u30E9\uFF1A\u4E09\u4EBA\u79F0\u8996\u70B9",
        1400
      );
    }
    this.syncWindowState();
    return this.cameraMode;
  }
  resetCamera() {
    this.audio.play("click");
    if (this.mode === "edit") {
      this.world.resetEditCamera(false);
      this.ui.showToast("\u30A8\u30C7\u30A3\u30C3\u30C8\u8996\u70B9\u3092\u30EA\u30BB\u30C3\u30C8\u3057\u307E\u3057\u305F", 1300);
    } else if (this.mode === "playing" || this.mode === "clear") {
      this.world.resetPlayCamera(false);
      this.ui.showToast("\u30D7\u30EC\u30A4\u8996\u70B9\u3092\u30EA\u30BB\u30C3\u30C8\u3057\u307E\u3057\u305F", 1300);
    }
    this.syncWindowState();
  }
  toggleMute() {
    const muted = this.audio.toggleMute();
    this.save.muted = muted;
    this.ui.updateMuteButton(muted);
    persistSaveData(this.save);
  }
  handleStageClear() {
    this.cancelClearTimers();
    this.mode = "clear";
    setTouchGamepadGameplay(false);
    this.world.triggerCelebration();
    this.audio.play("clear");
    const activeBuiltIn = this.getActiveBuiltInStages();
    let newlyUnlockedNext = false;
    if (!this.isTestPlay) {
      if (!this.save.clearedStageIds.includes(this.currentStage.id)) {
        this.save.clearedStageIds.push(this.currentStage.id);
      }
      const builtInIdx = activeBuiltIn.findIndex((s) => s.id === this.currentStage.id);
      if (builtInIdx >= 0 && builtInIdx + 2 > this.save.unlockedBuiltInCount) {
        if (builtInIdx + 1 < activeBuiltIn.length) {
          newlyUnlockedNext = true;
        }
        this.save.unlockedBuiltInCount = Math.min(activeBuiltIn.length, builtInIdx + 2);
      }
      persistSaveData(this.save);
    }
    const nextStage = this.isTestPlay ? null : this.getNextStage(this.currentStage);
    this.pendingNextStage = nextStage;
    this.pendingNewlyUnlockedNext = newlyUnlockedNext;
    if (newlyUnlockedNext && nextStage) {
      this.ui.showToast(`\u{1F513} \u300C${nextStage.name}\u300D\u304C\u89E3\u653E\u3055\u308C\u307E\u3057\u305F\uFF01`, 2600);
    }
    this.clearModalDelay = 0.85;
    this.syncWindowState();
  }
  goToNextStage() {
    this.cancelClearTimers();
    const nextStage = this.getNextStage(this.currentStage);
    if (nextStage) {
      this.startStage(nextStage, false);
    } else {
      this.openStageSelect();
    }
  }
  openMenu() {
    this.cancelClearTimers();
    this.audio.unlockAndStartBgm();
    this.audio.play("click");
    setTouchGamepadGameplay(false);
    this.ui.openInGameMenu(this.mode === "edit");
    if (this.gpActive) this.ui.initGamepadFocus();
  }
  closeMenu() {
    this.audio.play("click");
    const prevKind = this.ui.getModalKind();
    if (prevKind === "confirm-delete") {
      this.openStageSelect();
      return;
    }
    if (prevKind === "clear") {
      this.cancelClearTimers();
    }
    this.ui.closeModal();
    if (prevKind === "stages" && (this.mode === "playing" || this.mode === "clear") && !this.isTestPlay && this.getAllPlayableStages().length === 0) {
      this.enterEditMode();
      this.ui.showToast("\u30B9\u30C6\u30FC\u30B8\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u65B0\u3057\u304F\u4F5C\u6210\u3059\u308B\u304B\u30C6\u30AD\u30B9\u30C8\u8AAD\u8FBC\u3057\u3066\u304F\u3060\u3055\u3044", 2400);
      return;
    }
    if (this.mode === "playing") {
      setTouchGamepadGameplay(true);
    } else if (this.mode === "title" && this.gpActive) {
      this.ui.initGamepadFocus();
    }
  }
  returnToTitle() {
    this.cancelClearTimers();
    this.audio.play("click");
    this.mode = "title";
    this.isTestPlay = false;
    this.world.stopCelebration();
    setTouchGamepadGameplay(false);
    this.currentStage = this.getFallbackShowcaseStage();
    this.loadStageIntoWorld(this.currentStage, true);
    this.world.setCameraState("topdown", false, true, false);
    this.ui.showTitle();
    if (this.gpActive) this.ui.initGamepadFocus();
    this.syncWindowState();
  }
  openStageSelect() {
    this.cancelClearTimers();
    this.audio.unlockAndStartBgm();
    this.audio.play("click");
    setTouchGamepadGameplay(false);
    this.ui.openStageSelectModal(
      this.getActiveBuiltInStages(),
      this.save.customStages,
      this.save.unlockedBuiltInCount,
      new Set(this.save.clearedStageIds)
    );
    if (this.gpActive) this.ui.initGamepadFocus();
  }
  requestDeleteStage(stage) {
    this.audio.play("click");
    this.ui.openConfirmDeleteModal(stage);
    if (this.gpActive) this.ui.initGamepadFocus();
  }
  confirmDeleteStage(stageId) {
    this.audio.play("click");
    const isBuiltIn = BUILT_IN_STAGES.some((s) => s.id === stageId);
    if (isBuiltIn) {
      const activeBefore = this.getActiveBuiltInStages();
      const deletedIdx = activeBefore.findIndex((s) => s.id === stageId);
      if (!this.save.deletedBuiltInIds.includes(stageId)) {
        this.save.deletedBuiltInIds.push(stageId);
      }
      delete this.save.editedBuiltInStages[stageId];
      if (deletedIdx >= 0 && deletedIdx < this.save.unlockedBuiltInCount) {
        this.save.unlockedBuiltInCount = Math.max(1, this.save.unlockedBuiltInCount - 1);
      }
    } else {
      this.save.customStages = this.save.customStages.filter((s) => s.id !== stageId);
    }
    if (this.editingStageId === stageId) {
      this.editingStageId = null;
      this.editingStageIsBuiltIn = false;
      this.editingStageName = "";
      this.ui.updateEditStageLabel(null);
    }
    this.save.clearedStageIds = this.save.clearedStageIds.filter((id) => id !== stageId);
    persistSaveData(this.save);
    if (this.currentStage.id === stageId) {
      const remaining = this.getAllPlayableStages();
      if (remaining.length > 0) {
        this.currentStage = { ...remaining[0], grid: [...remaining[0].grid] };
        this.loadStageIntoWorld(this.currentStage, true);
        if (this.mode === "playing" || this.mode === "clear") {
          this.mode = "playing";
          this.world.stopCelebration();
          this.updateHudStats();
        }
      } else {
        this.currentStage = this.getFallbackShowcaseStage();
        this.loadStageIntoWorld(this.currentStage, true);
        if (this.mode === "playing" || this.mode === "clear") {
          this.updateHudStats();
        }
      }
    }
    this.ui.showToast("\u30B9\u30C6\u30FC\u30B8\u3092\u524A\u9664\u3057\u307E\u3057\u305F");
    this.openStageSelect();
    this.syncWindowState();
  }
  // ==================== EDIT MODE ====================
  enterEditMode(stageToEdit) {
    this.cancelClearTimers();
    this.audio.unlockAndStartBgm();
    this.audio.play("click");
    this.mode = "edit";
    this.isTestPlay = false;
    this.world.stopCelebration();
    setTouchGamepadGameplay(false);
    if (stageToEdit) {
      this.editGrid = [...stageToEdit.grid];
      this.editingStageId = stageToEdit.id;
      this.editingStageIsBuiltIn = stageToEdit.isBuiltIn;
      this.editingStageName = stageToEdit.name;
    } else if (!this.editingStageId && this.editGrid.length !== GRID_W * GRID_H) {
      this.editGrid = createBlankRoomGrid();
    }
    this.ui.closeModal();
    this.ui.showEditHud();
    this.ui.updateEditStageLabel(this.editingStageId ? this.editingStageName : null);
    this.ui.updateEditPalette(this.selectedPart);
    this.refreshEditWorld();
    this.world.resetEditCamera(false);
    this.world.setCameraState("topdown", true, false, true);
    this.world.setEditCursor(this.editCursor);
    this.ui.updateEditCursor(this.editCursor);
    this.syncWindowState();
  }
  openEditStageSelect() {
    this.audio.unlockAndStartBgm();
    this.audio.play("click");
    setTouchGamepadGameplay(false);
    this.ui.openEditStageSelectModal(
      this.getActiveBuiltInStages(),
      this.save.customStages,
      this.editingStageId
    );
    if (this.gpActive) this.ui.initGamepadFocus();
  }
  loadStageIntoEditor(stage) {
    this.audio.play("click");
    this.editGrid = [...stage.grid];
    this.editingStageId = stage.id;
    this.editingStageIsBuiltIn = stage.isBuiltIn;
    this.editingStageName = stage.name;
    this.ui.updateEditStageLabel(this.editingStageName);
    this.refreshEditWorld();
    this.world.resetEditCamera(false);
    this.world.setCameraState("topdown", true, false, true);
    this.world.setEditCursor(this.editCursor);
    this.ui.updateEditCursor(this.editCursor);
    this.ui.showToast(`\u300C${stage.name}\u300D\u3092\u30A8\u30C7\u30A3\u30C3\u30C8\u306B\u8AAD\u307F\u8FBC\u307F\u307E\u3057\u305F`);
    this.syncWindowState();
  }
  returnToEditMode() {
    this.cancelClearTimers();
    this.audio.play("click");
    this.mode = "edit";
    this.isTestPlay = false;
    this.world.stopCelebration();
    setTouchGamepadGameplay(false);
    this.ui.closeModal();
    this.ui.showEditHud();
    this.ui.updateEditStageLabel(this.editingStageId ? this.editingStageName : null);
    this.ui.updateEditPalette(this.selectedPart);
    this.refreshEditWorld();
    this.world.setCameraState("topdown", true, false, true);
    this.world.setEditCursor(this.editCursor);
    this.ui.updateEditCursor(this.editCursor);
    this.syncWindowState();
  }
  resetEditToBlank() {
    this.audio.play("click");
    this.editGrid = createBlankRoomGrid();
    this.editingStageId = null;
    this.editingStageIsBuiltIn = false;
    this.editingStageName = "";
    this.ui.updateEditStageLabel(null);
    this.refreshEditWorld();
    this.world.resetEditCamera(false);
    this.world.setCameraState("topdown", true, false, true);
    this.ui.showToast("25\xD720 \u306E\u65B0\u898F\u30B9\u30C6\u30FC\u30B8\u3092\u4F5C\u6210\u3057\u307E\u3057\u305F");
    this.syncWindowState();
  }
  openTextImportModal() {
    this.audio.play("click");
    this.ui.openTextImportModal();
    if (this.gpActive) this.ui.initGamepadFocus();
  }
  importTextIntoEditor(rawText) {
    const res = parseSokobanText(rawText);
    if (!res.ok || !res.grid) {
      this.audio.play("undo");
      return { ok: false, reason: res.reason };
    }
    this.editGrid = res.grid;
    this.editingStageId = null;
    this.editingStageIsBuiltIn = false;
    this.editingStageName = "";
    this.ui.updateEditStageLabel(null);
    this.audio.play("target");
    this.refreshEditWorld();
    this.world.resetEditCamera(false);
    this.world.setCameraState("topdown", true, false, true);
    const note = res.truncated ? "\uFF0825\xD720\u3092\u8D85\u3048\u308B\u90E8\u5206\u306F\u5207\u308A\u8A70\u3081\u307E\u3057\u305F\uFF09" : "";
    this.ui.showToast(
      `\u30C6\u30AD\u30B9\u30C8\u304B\u3089\u8AAD\u307F\u8FBC\u307F\u307E\u3057\u305F\uFF08${res.width}\xD7${res.height}\uFF09${note}`,
      2600
    );
    this.syncWindowState();
    return { ok: true };
  }
  selectEditPart(part) {
    this.selectedPart = part;
    this.audio.play("click");
    this.ui.updateEditPalette(part);
    this.syncWindowState();
  }
  refreshEditWorld() {
    const staticEdit = new Array(GRID_W * GRID_H).fill(0 /* Floor */);
    const editTargets = /* @__PURE__ */ new Set();
    const editBoxes = [];
    let editPlayer = null;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const idx = y * GRID_W + x;
        const p = this.editGrid[idx];
        if (p === 1 /* Wall */) staticEdit[idx] = 1 /* Wall */;
        else if (p === 3 /* Target */) {
          staticEdit[idx] = 3 /* Target */;
          editTargets.add(idx);
        } else if (p === 2 /* Box */) {
          editBoxes.push({ x, y });
        } else if (p === 4 /* Player */) {
          editPlayer = { x, y };
        } else if (p === 5 /* BoxOnTarget */) {
          staticEdit[idx] = 3 /* Target */;
          editTargets.add(idx);
          editBoxes.push({ x, y });
        } else if (p === 6 /* PlayerOnTarget */) {
          staticEdit[idx] = 3 /* Target */;
          editTargets.add(idx);
          editPlayer = { x, y };
        }
      }
    }
    this.world.syncStaticStage(staticEdit, true);
    this.world.syncDynamicEntities(editPlayer, 0, editBoxes, editTargets, true);
    const val = validateStageGrid(this.editGrid);
    this.ui.updateEditStats(val.robotCount, val.boxCount, val.targetCount);
  }
  paintEditCell(cell) {
    const idx = cell.y * GRID_W + cell.x;
    if (idx === this.lastPaintedIdx && this.editGrid[idx] === this.selectedPart) return;
    this.lastPaintedIdx = idx;
    if (this.selectedPart === 4 /* Player */) {
      for (let i = 0; i < this.editGrid.length; i++) {
        if (this.editGrid[i] === 4 /* Player */) {
          this.editGrid[i] = 0 /* Floor */;
        } else if (this.editGrid[i] === 6 /* PlayerOnTarget */) {
          this.editGrid[i] = 3 /* Target */;
        }
      }
    }
    if (this.editGrid[idx] !== this.selectedPart) {
      this.editGrid[idx] = this.selectedPart;
      this.audio.play("place");
      this.refreshEditWorld();
    }
  }
  eyedropEditCell(cell) {
    const idx = cell.y * GRID_W + cell.x;
    const rawPicked = this.editGrid[idx];
    const picked = rawPicked === 6 /* PlayerOnTarget */ ? 4 /* Player */ : rawPicked;
    this.selectedPart = picked;
    this.audio.play("eyedropper");
    this.ui.updateEditPalette(picked);
    this.ui.showToast(`\u30B9\u30DD\u30A4\u30C8\uFF1A${PART_NAMES[picked]} \u3092\u9078\u629E`, 1400);
    this.syncWindowState();
  }
  startTestPlay() {
    const check = validateStageGrid(this.editGrid);
    if (!check.ok) {
      this.audio.play("undo");
      this.ui.showToast(check.reason || "\u30B9\u30C6\u30FC\u30B8\u8A2D\u5B9A\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044", 2400);
      return;
    }
    const testStage = {
      id: this.editingStageId || "edit_test_stage",
      name: this.editingStageName || "\u30C6\u30B9\u30C8\u30B9\u30C6\u30FC\u30B8",
      isBuiltIn: this.editingStageIsBuiltIn,
      grid: [...this.editGrid]
    };
    this.startStage(testStage, true);
  }
  openSaveModal() {
    const check = validateStageGrid(this.editGrid);
    if (!check.ok) {
      this.audio.play("undo");
      this.ui.showToast(check.reason || "\u4FDD\u5B58\u524D\u306B\u30D1\u30FC\u30C4\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044", 2400);
      return;
    }
    const defaultName = this.editingStageName || `\u30DE\u30A4\u30B9\u30C6\u30FC\u30B8 ${this.save.customStages.length + 1}`;
    this.ui.openSaveStageModal(defaultName, this.editingStageId !== null, this.editingStageName);
    if (this.gpActive) this.ui.initGamepadFocus();
  }
  saveEditedStage(name, overwriteExisting) {
    this.audio.play("target");
    if (overwriteExisting && this.editingStageId) {
      if (this.editingStageIsBuiltIn) {
        this.save.editedBuiltInStages[this.editingStageId] = {
          name,
          grid: [...this.editGrid]
        };
        this.editingStageName = name;
        this.ui.updateEditStageLabel(name);
        if (this.currentStage.id === this.editingStageId) {
          this.currentStage = { ...this.currentStage, name, grid: [...this.editGrid] };
        }
        persistSaveData(this.save);
        this.ui.showToast(`\u300C${name}\u300D\u3092\u4E0A\u66F8\u304D\u4FDD\u5B58\u3057\u307E\u3057\u305F\uFF01`);
        this.syncWindowState();
        return;
      }
      const idx = this.save.customStages.findIndex((s) => s.id === this.editingStageId);
      if (idx >= 0) {
        this.save.customStages[idx] = {
          ...this.save.customStages[idx],
          name,
          grid: [...this.editGrid]
        };
        this.editingStageName = name;
        this.ui.updateEditStageLabel(name);
        if (this.currentStage.id === this.editingStageId) {
          this.currentStage = { ...this.currentStage, name, grid: [...this.editGrid] };
        }
        persistSaveData(this.save);
        this.ui.showToast(`\u300C${name}\u300D\u3092\u4E0A\u66F8\u304D\u4FDD\u5B58\u3057\u307E\u3057\u305F\uFF01`);
        this.syncWindowState();
        return;
      }
    }
    const newStage = {
      id: `custom_${Date.now()}_${Math.floor(Math.random() * 1e3)}`,
      name,
      isBuiltIn: false,
      grid: [...this.editGrid]
    };
    this.save.customStages.push(newStage);
    this.editingStageId = newStage.id;
    this.editingStageIsBuiltIn = false;
    this.editingStageName = name;
    this.ui.updateEditStageLabel(name);
    persistSaveData(this.save);
    this.ui.showToast(`\u300C${name}\u300D\u3092\u4FDD\u5B58\u3057\u307E\u3057\u305F\uFF01\u30B9\u30C6\u30FC\u30B8\u9078\u629E\u304B\u3089\u904A\u3079\u307E\u3059`);
    this.syncWindowState();
  }
  cycleEditPart(delta) {
    const idx = EDIT_PART_ORDER.indexOf(this.selectedPart);
    const base = idx >= 0 ? idx : 0;
    const next = EDIT_PART_ORDER[(base + delta + EDIT_PART_ORDER.length) % EDIT_PART_ORDER.length];
    this.selectEditPart(next);
    this.ui.showToast(`\u30D1\u30FC\u30C4\uFF1A${PART_NAMES[next]}`, 1e3);
  }
  transformDirByCameraYaw(ix, iy) {
    const yaw = this.world.getActiveCameraYaw();
    const k = Math.round(yaw / (Math.PI / 2));
    const c = Math.round(Math.cos(k * (Math.PI / 2)));
    const s = Math.round(Math.sin(k * (Math.PI / 2)));
    return {
      dx: ix * c + iy * s,
      dy: -ix * s + iy * c
    };
  }
  // ==================== INPUT & GAMEPAD ====================
  bindInputEvents(canvas) {
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") {
        this.spaceDown = true;
      }
      if (document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")) {
        return;
      }
      if (this.ui.isModalOpen()) {
        if (e.key === "Escape" || (e.key === "m" || e.key === "M") && this.ui.getModalKind() === "menu") {
          e.preventDefault();
          this.closeMenu();
          return;
        }
        const kind = this.ui.getModalKind();
        if (kind === "stages" || kind === "edit-stages" || kind === "menu" || kind === "clear" || kind === "confirm-delete") {
          if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
            e.preventDefault();
            this.ui.moveGamepadFocus(0, -1);
            this.audio.play("click");
            return;
          }
          if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
            e.preventDefault();
            this.ui.moveGamepadFocus(0, 1);
            this.audio.play("click");
            return;
          }
          if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            e.preventDefault();
            this.ui.moveGamepadFocus(-1, 0);
            this.audio.play("click");
            return;
          }
          if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            e.preventDefault();
            this.ui.moveGamepadFocus(1, 0);
            this.audio.play("click");
            return;
          }
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.ui.activateGamepadFocus();
            return;
          }
        }
        return;
      }
      if (this.mode === "title") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.startGameFromTitle();
        }
        return;
      }
      if (e.key === "Escape" || e.key === "m" || e.key === "M") {
        e.preventDefault();
        this.openMenu();
        return;
      }
      if (this.mode === "edit" && !this.ui.isModalOpen()) {
        if (e.key >= "1" && e.key <= String(EDIT_PART_ORDER.length)) {
          this.selectEditPart(EDIT_PART_ORDER[Number(e.key) - 1]);
        } else if (e.key === "0") {
          this.resetCamera();
        }
        return;
      }
      if (this.mode !== "playing" || this.ui.isModalOpen()) return;
      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W": {
          e.preventDefault();
          const d = this.transformDirByCameraYaw(0, -1);
          this.move(d.dx, d.dy);
          break;
        }
        case "ArrowDown":
        case "s":
        case "S": {
          e.preventDefault();
          const d = this.transformDirByCameraYaw(0, 1);
          this.move(d.dx, d.dy);
          break;
        }
        case "ArrowLeft":
        case "a":
        case "A": {
          e.preventDefault();
          const d = this.transformDirByCameraYaw(-1, 0);
          this.move(d.dx, d.dy);
          break;
        }
        case "ArrowRight":
        case "d":
        case "D": {
          e.preventDefault();
          const d = this.transformDirByCameraYaw(1, 0);
          this.move(d.dx, d.dy);
          break;
        }
        case "z":
        case "Z":
        case "Backspace":
          e.preventDefault();
          this.undo();
          break;
        case "r":
        case "R":
          e.preventDefault();
          this.restartStage();
          break;
        case "l":
        case "L":
        case "c":
        case "C":
          e.preventDefault();
          this.toggleCamera();
          break;
        case "0":
          e.preventDefault();
          this.resetCamera();
          break;
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        this.spaceDown = false;
      }
    });
    window.addEventListener("blur", () => {
      this.spaceDown = false;
      this.dragMode = "none";
      this.lastPaintedIdx = -1;
    });
    canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });
    canvas.addEventListener(
      "wheel",
      (e) => {
        if (this.ui.isModalOpen()) return;
        if (this.mode === "edit") {
          e.preventDefault();
          const factor = Math.exp(e.deltaY * 12e-4);
          this.world.zoomEditCamera(factor);
          this.syncWindowState();
        } else if (this.mode === "playing" || this.mode === "clear") {
          e.preventDefault();
          const factor = Math.exp(e.deltaY * 12e-4);
          this.world.zoomPlayCamera(factor);
          this.syncWindowState();
        }
      },
      { passive: false }
    );
    canvas.addEventListener("pointerdown", (e) => {
      this.audio.unlockAndStartBgm();
      this.ui.clearGamepadFocus();
      this.gpActive = false;
      if (this.mode === "edit" && !this.ui.isModalOpen()) {
        this.dragStartPos = { x: e.clientX, y: e.clientY };
        this.dragLastPos = { x: e.clientX, y: e.clientY };
        if (e.button === 1 || e.button === 0 && this.spaceDown || e.button === 2 && e.shiftKey) {
          e.preventDefault();
          this.dragMode = "edit-pan";
          return;
        }
        const cell = this.world.screenToGridCell(e.clientX, e.clientY);
        if (e.button === 2) {
          this.dragMode = "edit-right-pending";
          this.dragStartCell = cell;
          return;
        }
        if (e.button === 0 && cell) {
          this.dragMode = "edit-paint";
          this.lastPaintedIdx = -1;
          this.editCursor = { ...cell };
          this.world.setEditCursor(this.editCursor);
          this.ui.updateEditCursor(this.editCursor);
          this.paintEditCell(cell);
        }
        return;
      }
      if ((this.mode === "playing" || this.mode === "clear") && !this.ui.isModalOpen()) {
        if (e.pointerType === "touch") {
          if (this.mode === "playing") {
            this.swipeStart = { x: e.clientX, y: e.clientY };
          }
        } else if (e.button === 0 || e.button === 1 || e.button === 2) {
          if (e.button === 1) e.preventDefault();
          this.dragMode = "play-orbit";
          this.dragStartPos = { x: e.clientX, y: e.clientY };
          this.dragLastPos = { x: e.clientX, y: e.clientY };
        }
      }
    });
    window.addEventListener("pointermove", (e) => {
      const dx = e.clientX - this.dragLastPos.x;
      const dy = e.clientY - this.dragLastPos.y;
      this.dragLastPos = { x: e.clientX, y: e.clientY };
      if (this.dragMode === "edit-pan") {
        this.world.panEditCameraByPixels(dx, dy);
        this.syncWindowState();
        return;
      }
      if (this.dragMode === "edit-right-pending") {
        const dist = Math.hypot(
          e.clientX - this.dragStartPos.x,
          e.clientY - this.dragStartPos.y
        );
        if (dist > 6) {
          this.dragMode = "edit-orbit";
          this.world.orbitEditCamera(
            -(e.clientX - this.dragStartPos.x) * 75e-4,
            (e.clientY - this.dragStartPos.y) * 65e-4
          );
          this.syncWindowState();
        }
        return;
      }
      if (this.dragMode === "edit-orbit") {
        this.world.orbitEditCamera(-dx * 75e-4, dy * 65e-4);
        this.syncWindowState();
        return;
      }
      if (this.dragMode === "play-orbit") {
        this.world.orbitPlayCamera(-dx * 75e-4, dy * 65e-4);
        this.syncWindowState();
        return;
      }
      if (this.mode === "edit" && !this.ui.isModalOpen()) {
        if (this.dragMode === "edit-paint" || e.target === canvas) {
          const cell = this.world.screenToGridCell(e.clientX, e.clientY);
          if (cell) {
            this.editCursor = { ...cell };
            this.world.setEditCursor(this.editCursor);
            this.ui.updateEditCursor(this.editCursor);
            if (this.dragMode === "edit-paint") {
              this.paintEditCell(cell);
            }
          }
        }
      }
    });
    const endPointer = (e) => {
      if (this.dragMode === "edit-right-pending" && this.dragStartCell) {
        this.editCursor = { ...this.dragStartCell };
        this.world.setEditCursor(this.editCursor);
        this.ui.updateEditCursor(this.editCursor);
        this.eyedropEditCell(this.dragStartCell);
      }
      this.dragMode = "none";
      this.dragStartCell = null;
      this.lastPaintedIdx = -1;
      if (this.swipeStart && this.mode === "playing") {
        const dx = e.clientX - this.swipeStart.x;
        const dy = e.clientY - this.swipeStart.y;
        this.swipeStart = null;
        const dist = Math.hypot(dx, dy);
        if (dist > 28) {
          const dir = Math.abs(dx) > Math.abs(dy) ? this.transformDirByCameraYaw(dx > 0 ? 1 : -1, 0) : this.transformDirByCameraYaw(0, dy > 0 ? 1 : -1);
          this.move(dir.dx, dir.dy);
        }
      }
    };
    window.addEventListener("pointerup", endPointer);
    window.addEventListener("pointercancel", () => {
      this.dragMode = "none";
      this.dragStartCell = null;
      this.lastPaintedIdx = -1;
      this.swipeStart = null;
    });
  }
  pollGamepad(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;
    this.gpMoveCooldown = Math.max(0, this.gpMoveCooldown - dt);
    this.gpUiCooldown = Math.max(0, this.gpUiCooldown - dt);
    this.gpEditMoveCooldown = Math.max(0, this.gpEditMoveCooldown - dt);
    const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
    const btnValue = (idx) => {
      const b = pad.buttons[idx];
      if (!b) return 0;
      return typeof b.value === "number" ? b.value : b.pressed ? 1 : 0;
    };
    const justPressed = (idx) => pressed(idx) && !this.gpPrevButtons[idx];
    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    const rx = pad.axes[2] ?? 0;
    const ry = pad.axes[3] ?? 0;
    const anyButtonNow = pad.buttons.some((b) => b.pressed);
    const anyAxisNow = Math.abs(lx) > 0.35 || Math.abs(ly) > 0.35 || Math.abs(rx) > 0.25 || Math.abs(ry) > 0.25;
    if (anyButtonNow || anyAxisNow) {
      if (!this.gpActive) {
        this.gpActive = true;
        if (this.ui.isModalOpen() || this.mode === "title") {
          this.ui.initGamepadFocus();
        }
      }
    }
    let dirX = 0;
    let dirY = 0;
    if (pressed(12) || ly < -0.52) dirY = -1;
    else if (pressed(13) || ly > 0.52) dirY = 1;
    else if (pressed(14) || lx < -0.52) dirX = -1;
    else if (pressed(15) || lx > 0.52) dirX = 1;
    if (this.ui.isModalOpen() || this.mode === "title") {
      if ((dirX !== 0 || dirY !== 0) && this.gpUiCooldown <= 0) {
        this.audio.unlockAndStartBgm();
        this.ui.moveGamepadFocus(dirX, dirY);
        this.audio.play("click");
        this.gpUiCooldown = 0.17;
      }
      if (this.ui.getModalKind() === "stages" || this.ui.getModalKind() === "edit-stages") {
        if (justPressed(4)) this.ui.pageStageSelect(-1);
        else if (justPressed(5)) this.ui.pageStageSelect(1);
      }
      if (justPressed(0)) {
        this.audio.unlockAndStartBgm();
        this.ui.activateGamepadFocus();
      } else if (justPressed(9)) {
        this.audio.unlockAndStartBgm();
        if (this.mode === "title" && !this.ui.isModalOpen()) {
          this.ui.activateGamepadFocus();
        } else if (this.ui.getModalKind() === "menu") {
          this.closeMenu();
        } else {
          this.ui.activateGamepadFocus();
        }
      }
      if (justPressed(1) && this.ui.isModalOpen()) {
        if (this.ui.getModalKind() === "clear") {
          if (this.isTestPlay) this.returnToEditMode();
          else this.openStageSelect();
        } else {
          this.closeMenu();
        }
      }
      this.gpPrevButtons = pad.buttons.map((b) => b.pressed);
      return;
    }
    if (this.mode === "edit") {
      if (dirX !== 0 || dirY !== 0) {
        if (this.gpEditMoveCooldown <= 0) {
          const d = this.transformDirByCameraYaw(dirX, dirY);
          const nx = Math.max(0, Math.min(GRID_W - 1, this.editCursor.x + d.dx));
          const ny = Math.max(0, Math.min(GRID_H - 1, this.editCursor.y + d.dy));
          if (nx !== this.editCursor.x || ny !== this.editCursor.y) {
            this.editCursor = { x: nx, y: ny };
            this.world.setEditCursor(this.editCursor);
            this.ui.updateEditCursor(this.editCursor);
            if (pressed(0)) {
              this.paintEditCell(this.editCursor);
            }
            this.syncWindowState();
          }
          this.gpEditMoveCooldown = this.gpEditMoveHeld ? 0.075 : 0.19;
          this.gpEditMoveHeld = true;
        }
      } else {
        this.gpEditMoveHeld = false;
        this.gpEditMoveCooldown = 0;
      }
      if (justPressed(0)) {
        this.audio.unlockAndStartBgm();
        this.lastPaintedIdx = -1;
        this.paintEditCell(this.editCursor);
      }
      if (justPressed(1)) {
        this.eyedropEditCell(this.editCursor);
      }
      if (justPressed(4)) this.cycleEditPart(-1);
      if (justPressed(5)) this.cycleEditPart(1);
      if (justPressed(2)) this.startTestPlay();
      if (justPressed(3)) this.openSaveModal();
      if (justPressed(8)) this.resetCamera();
      if (justPressed(9)) this.openMenu();
      if (justPressed(11)) {
        this.gpEditRightStickMode = this.gpEditRightStickMode === "pan" ? "orbit" : "pan";
        this.audio.play("click");
        this.ui.showToast(
          this.gpEditRightStickMode === "pan" ? "\u53F3\u30B9\u30C6\u30A3\u30C3\u30AF\uFF1A\u8996\u70B9\u30B9\u30E9\u30A4\u30C9" : "\u53F3\u30B9\u30C6\u30A3\u30C3\u30AF\uFF1A\u8996\u70B9\u56DE\u8EE2\u30FB\u30C1\u30EB\u30C8",
          1400
        );
      }
      let editCamChanged = false;
      if (Math.abs(rx) > 0.18 || Math.abs(ry) > 0.18) {
        const sx = Math.abs(rx) > 0.18 ? rx : 0;
        const sy = Math.abs(ry) > 0.18 ? ry : 0;
        if (this.gpEditRightStickMode === "pan") {
          this.world.panEditCameraByStick(sx, sy, dt);
        } else {
          this.world.orbitEditCamera(-sx * 2 * dt, sy * 1.45 * dt);
        }
        editCamChanged = true;
      }
      const lt = btnValue(6);
      const rt = btnValue(7);
      if (lt > 0.1) {
        this.world.zoomEditCamera(Math.exp(lt * 1.35 * dt));
        editCamChanged = true;
      }
      if (rt > 0.1) {
        this.world.zoomEditCamera(Math.exp(-rt * 1.35 * dt));
        editCamChanged = true;
      }
      if (editCamChanged) {
        this.syncWindowState();
      }
      this.gpPrevButtons = pad.buttons.map((b) => b.pressed);
      return;
    }
    if (this.mode === "playing") {
      if (justPressed(0) || justPressed(9)) {
        this.openMenu();
      }
      if (justPressed(1)) {
        this.undo();
      }
      if (justPressed(4)) {
        this.toggleCamera();
      }
      if (justPressed(3)) {
        this.restartStage();
      }
      if (justPressed(2)) {
        if (this.isTestPlay) this.returnToEditMode();
        else this.resetCamera();
      }
      if (justPressed(5) || justPressed(8) || justPressed(11)) {
        this.resetCamera();
      }
      let playCamChanged = false;
      if (Math.abs(rx) > 0.18 || Math.abs(ry) > 0.18) {
        const sx = Math.abs(rx) > 0.18 ? rx : 0;
        const sy = Math.abs(ry) > 0.18 ? ry : 0;
        this.world.orbitPlayCamera(-sx * 2.1 * dt, sy * 1.45 * dt);
        playCamChanged = true;
      }
      const lt = btnValue(6);
      const rt = btnValue(7);
      if (lt > 0.1) {
        this.world.zoomPlayCamera(Math.exp(lt * 1.35 * dt));
        playCamChanged = true;
      }
      if (rt > 0.1) {
        this.world.zoomPlayCamera(Math.exp(-rt * 1.35 * dt));
        playCamChanged = true;
      }
      if (playCamChanged) {
        this.syncWindowState();
      }
      if ((dirX !== 0 || dirY !== 0) && this.gpMoveCooldown <= 0) {
        const d = this.transformDirByCameraYaw(dirX, dirY);
        this.move(d.dx, d.dy);
        this.gpMoveCooldown = 0.19;
      }
    }
    this.gpPrevButtons = pad.buttons.map((b) => b.pressed);
  }
  // ==================== WINDOW.GAME HANDLE ====================
  syncWindowState() {
    if (!window.game) return;
    const cam = this.world.getCameraDebugState();
    window.game.state = {
      screen: this.mode === "title" ? "title" : "playing",
      mode: this.mode,
      cameraMode: this.cameraMode,
      stageId: this.currentStage.id,
      stageName: this.currentStage.name,
      score: this.countBoxesOnTarget(),
      moves: this.moves,
      boxesOnTarget: this.countBoxesOnTarget(),
      totalBoxes: this.boxes.length,
      lives: 1,
      player: { x: this.player.x, y: this.player.y },
      customStageCount: this.save.customStages.length,
      unlockedBuiltInCount: this.save.unlockedBuiltInCount,
      clearedStageIds: [...this.save.clearedStageIds],
      editCursor: this.mode === "edit" ? { ...this.editCursor } : null,
      editingStageId: this.editingStageId,
      editingStageName: this.editingStageName,
      selectedPart: this.selectedPart,
      cameraZoom: Number(cam.zoom.toFixed(3)),
      cameraYaw: Number(cam.yaw.toFixed(3)),
      cameraPitch: Number(cam.pitch.toFixed(3))
    };
  }
  registerWindowHandle() {
    window.game = {
      state: {
        screen: "title",
        mode: "title",
        cameraMode: "topdown",
        stageId: BUILT_IN_STAGES[0].id,
        stageName: BUILT_IN_STAGES[0].name,
        score: 0,
        moves: 0,
        boxesOnTarget: 0,
        totalBoxes: 0,
        lives: 1,
        player: { x: 0, y: 0 },
        customStageCount: 0,
        unlockedBuiltInCount: 1,
        clearedStageIds: []
      },
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      move: (dx, dy) => this.move(dx, dy),
      undo: () => this.undo(),
      restart: () => this.restartStage(),
      toggleCamera: () => this.toggleCamera(),
      openEditMode: () => this.enterEditMode(),
      openStageSelect: () => this.openStageSelect(),
      openEditStageSelect: () => this.openEditStageSelect()
    };
  }
};
new RobotWarehouseGame();
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL21haW4udHMiLCAiLi4vc3JjL3R5cGVzLnRzIiwgIi4uL3NyYy9zdGFnZXMudHMiLCAiLi4vc3JjL3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvd29ybGQudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKiFcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8qKiBHbG9iYWwgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIHRoZSBnbG9iYWwgY29udHJvbGxlci4gQWxsIGNvbnRhaW5lZCBtZXRob2RzIGFuZCBwcm9wZXJ0aWVzIGFwcGx5XG4gICAqIHRvIGFsbCBzb3VuZHMgdGhhdCBhcmUgY3VycmVudGx5IHBsYXlpbmcgb3Igd2lsbCBiZSBpbiB0aGUgZnV0dXJlLlxuICAgKi9cbiAgdmFyIEhvd2xlckdsb2JhbCA9IGZ1bmN0aW9uKCkge1xuICAgIHRoaXMuaW5pdCgpO1xuICB9O1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgdGhlIGdsb2JhbCBIb3dsZXIgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIENyZWF0ZSBhIGdsb2JhbCBJRCBjb3VudGVyLlxuICAgICAgc2VsZi5fY291bnRlciA9IDEwMDA7XG5cbiAgICAgIC8vIFBvb2wgb2YgdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0cy5cbiAgICAgIHNlbGYuX2h0bWw1QXVkaW9Qb29sID0gW107XG4gICAgICBzZWxmLmh0bWw1UG9vbFNpemUgPSAxMDtcblxuICAgICAgLy8gSW50ZXJuYWwgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2NvZGVjcyA9IHt9O1xuICAgICAgc2VsZi5faG93bHMgPSBbXTtcbiAgICAgIHNlbGYuX211dGVkID0gZmFsc2U7XG4gICAgICBzZWxmLl92b2x1bWUgPSAxO1xuICAgICAgc2VsZi5fY2FuUGxheUV2ZW50ID0gJ2NhbnBsYXl0aHJvdWdoJztcbiAgICAgIHNlbGYuX25hdmlnYXRvciA9ICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubmF2aWdhdG9yKSA/IHdpbmRvdy5uYXZpZ2F0b3IgOiBudWxsO1xuXG4gICAgICAvLyBQdWJsaWMgcHJvcGVydGllcy5cbiAgICAgIHNlbGYubWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBzZWxmLm5vQXVkaW8gPSBmYWxzZTtcbiAgICAgIHNlbGYudXNpbmdXZWJBdWRpbyA9IHRydWU7XG4gICAgICBzZWxmLmF1dG9TdXNwZW5kID0gdHJ1ZTtcbiAgICAgIHNlbGYuY3R4ID0gbnVsbDtcblxuICAgICAgLy8gU2V0IHRvIGZhbHNlIHRvIGRpc2FibGUgdGhlIGF1dG8gYXVkaW8gdW5sb2NrZXIuXG4gICAgICBzZWxmLmF1dG9VbmxvY2sgPSB0cnVlO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgdmFyaW91cyBzdGF0ZSB2YWx1ZXMgZm9yIGdsb2JhbCB0cmFja2luZy5cbiAgICAgIHNlbGYuX3NldHVwKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBnbG9iYWwgdm9sdW1lIGZvciBhbGwgc291bmRzLlxuICAgICAqIEBwYXJhbSAge0Zsb2F0fSB2b2wgVm9sdW1lIGZyb20gMC4wIHRvIDEuMC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXIvRmxvYXR9ICAgICBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbih2b2wpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2b2wgPSBwYXJzZUZsb2F0KHZvbCk7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgIC8vIERvbid0IHVwZGF0ZSBhbnkgb2YgdGhlIG5vZGVzIGlmIHdlIGFyZSBtdXRlZC5cbiAgICAgICAgaWYgKHNlbGYuX211dGVkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHVzaW5nIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIGFkanVzdCB0aGUgbWFzdGVyIGdhaW4uXG4gICAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFuZCBjaGFuZ2Ugdm9sdW1lIGZvciBhbGwgSFRNTDUgYXVkaW8gbm9kZXMuXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgY2hhbmdlIHRoZSB2b2x1bWVzLlxuICAgICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUudm9sdW1lID0gc291bmQuX3ZvbHVtZSAqIHZvbDtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZi5fdm9sdW1lO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgbXV0aW5nIGFuZCB1bm11dGluZyBnbG9iYWxseS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBtdXRlZCBJcyBtdXRlZCBvciBub3QuXG4gICAgICovXG4gICAgbXV0ZTogZnVuY3Rpb24obXV0ZWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9tdXRlZCA9IG11dGVkO1xuXG4gICAgICAvLyBXaXRoIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIG11dGUgdGhlIG1hc3RlciBnYWluLlxuICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzZWxmLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfVxuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYW5kIG11dGUgYWxsIEhUTUw1IEF1ZGlvIG5vZGVzLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgbWFyayB0aGUgYXVkaW8gbm9kZSBhcyBtdXRlZC5cbiAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IChtdXRlZCkgPyB0cnVlIDogc291bmQuX211dGVkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSGFuZGxlIHN0b3BwaW5nIGFsbCBzb3VuZHMgZ2xvYmFsbHkuXG4gICAgICovXG4gICAgc3RvcDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCBzdG9wIHRoZW0uXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgc2VsZi5faG93bHNbaV0uc3RvcCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogVW5sb2FkIGFuZCBkZXN0cm95IGFsbCBjdXJyZW50bHkgbG9hZGVkIEhvd2wgb2JqZWN0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIGZvciAodmFyIGk9c2VsZi5faG93bHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICBzZWxmLl9ob3dsc1tpXS51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB0byBtYWtlIHN1cmUgaXQgaXMgZnVsbHkgcmVzZXQuXG4gICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvICYmIHNlbGYuY3R4ICYmIHR5cGVvZiBzZWxmLmN0eC5jbG9zZSAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHguY2xvc2UoKTtcbiAgICAgICAgc2VsZi5jdHggPSBudWxsO1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgZm9yIGNvZGVjIHN1cHBvcnQgb2Ygc3BlY2lmaWMgZXh0ZW5zaW9uLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gZXh0IEF1ZGlvIGZpbGUgZXh0ZW50aW9uLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59XG4gICAgICovXG4gICAgY29kZWNzOiBmdW5jdGlvbihleHQpIHtcbiAgICAgIHJldHVybiAodGhpcyB8fCBIb3dsZXIpLl9jb2RlY3NbZXh0LnJlcGxhY2UoL154LS8sICcnKV07XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNldHVwIHZhcmlvdXMgc3RhdGUgdmFsdWVzIGZvciBnbG9iYWwgdHJhY2tpbmcuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9zZXR1cDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBLZWVwcyB0cmFjayBvZiB0aGUgc3VzcGVuZC9yZXN1bWUgc3RhdGUgb2YgdGhlIEF1ZGlvQ29udGV4dC5cbiAgICAgIHNlbGYuc3RhdGUgPSBzZWxmLmN0eCA/IHNlbGYuY3R4LnN0YXRlIHx8ICdzdXNwZW5kZWQnIDogJ3N1c3BlbmRlZCc7XG5cbiAgICAgIC8vIEF1dG9tYXRpY2FsbHkgYmVnaW4gdGhlIDMwLXNlY29uZCBzdXNwZW5kIHByb2Nlc3NcbiAgICAgIHNlbGYuX2F1dG9TdXNwZW5kKCk7XG5cbiAgICAgIC8vIENoZWNrIGlmIGF1ZGlvIGlzIGF2YWlsYWJsZS5cbiAgICAgIGlmICghc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIE5vIGF1ZGlvIGlzIGF2YWlsYWJsZSBvbiB0aGlzIHN5c3RlbSBpZiBub0F1ZGlvIGlzIHNldCB0byB0cnVlLlxuICAgICAgICBpZiAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGUgY2FucGxheXRocm91Z2ggZXZlbnQgaXMgYXZhaWxhYmxlLlxuICAgICAgICAgICAgaWYgKHR5cGVvZiB0ZXN0Lm9uY2FucGxheXRocm91Z2ggPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2NhblBsYXlFdmVudCA9ICdjYW5wbGF5JztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGNhdGNoKGUpIHtcbiAgICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gVGVzdCB0byBtYWtlIHN1cmUgYXVkaW8gaXNuJ3QgZGlzYWJsZWQgaW4gSW50ZXJuZXQgRXhwbG9yZXIuXG4gICAgICB0cnkge1xuICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuICAgICAgICBpZiAodGVzdC5tdXRlZCkge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gY2F0Y2ggKGUpIHt9XG5cbiAgICAgIC8vIENoZWNrIGZvciBzdXBwb3J0ZWQgY29kZWNzLlxuICAgICAgaWYgKCFzZWxmLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fc2V0dXBDb2RlY3MoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGZvciBicm93c2VyIHN1cHBvcnQgZm9yIHZhcmlvdXMgY29kZWNzIGFuZCBjYWNoZSB0aGUgcmVzdWx0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3NldHVwQ29kZWNzOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2YXIgYXVkaW9UZXN0ID0gbnVsbDtcblxuICAgICAgLy8gTXVzdCB3cmFwIGluIGEgdHJ5L2NhdGNoIGJlY2F1c2UgSUUxMSBpbiBzZXJ2ZXIgbW9kZSB0aHJvd3MgYW4gZXJyb3IuXG4gICAgICB0cnkge1xuICAgICAgICBhdWRpb1Rlc3QgPSAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykgPyBuZXcgQXVkaW8oKSA6IG51bGw7XG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIGlmICghYXVkaW9UZXN0IHx8IHR5cGVvZiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUgIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIHZhciBtcGVnVGVzdCA9IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXBlZzsnKS5yZXBsYWNlKC9ebm8kLywgJycpO1xuXG4gICAgICAvLyBPcGVyYSB2ZXJzaW9uIDwzMyBoYXMgbWl4ZWQgTVAzIHN1cHBvcnQsIHNvIHdlIG5lZWQgdG8gY2hlY2sgZm9yIGFuZCBibG9jayBpdC5cbiAgICAgIHZhciB1YSA9IHNlbGYuX25hdmlnYXRvciA/IHNlbGYuX25hdmlnYXRvci51c2VyQWdlbnQgOiAnJztcbiAgICAgIHZhciBjaGVja09wZXJhID0gdWEubWF0Y2goL09QUlxcLyhcXGQrKS9nKTtcbiAgICAgIHZhciBpc09sZE9wZXJhID0gKGNoZWNrT3BlcmEgJiYgcGFyc2VJbnQoY2hlY2tPcGVyYVswXS5zcGxpdCgnLycpWzFdLCAxMCkgPCAzMyk7XG4gICAgICB2YXIgY2hlY2tTYWZhcmkgPSB1YS5pbmRleE9mKCdTYWZhcmknKSAhPT0gLTEgJiYgdWEuaW5kZXhPZignQ2hyb21lJykgPT09IC0xO1xuICAgICAgdmFyIHNhZmFyaVZlcnNpb24gPSB1YS5tYXRjaCgvVmVyc2lvblxcLyguKj8pIC8pO1xuICAgICAgdmFyIGlzT2xkU2FmYXJpID0gKGNoZWNrU2FmYXJpICYmIHNhZmFyaVZlcnNpb24gJiYgcGFyc2VJbnQoc2FmYXJpVmVyc2lvblsxXSwgMTApIDwgMTUpO1xuXG4gICAgICBzZWxmLl9jb2RlY3MgPSB7XG4gICAgICAgIG1wMzogISEoIWlzT2xkT3BlcmEgJiYgKG1wZWdUZXN0IHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXAzOycpLnJlcGxhY2UoL15ubyQvLCAnJykpKSxcbiAgICAgICAgbXBlZzogISFtcGVnVGVzdCxcbiAgICAgICAgb3B1czogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwib3B1c1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgb2dnOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG9nYTogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICB3YXY6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2F2OyBjb2RlY3M9XCIxXCInKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dhdicpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBhYWM6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgY2FmOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1jYWY7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbTRhOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtNGI6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG1wNDogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW1wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgd2ViYTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgd2VibTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgZG9sYnk6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDQ7IGNvZGVjcz1cImVjLTNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGZsYWM6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1mbGFjOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vZmxhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKVxuICAgICAgfTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNvbWUgYnJvd3NlcnMvZGV2aWNlcyB3aWxsIG9ubHkgYWxsb3cgYXVkaW8gdG8gYmUgcGxheWVkIGFmdGVyIGEgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgKiBBdHRlbXB0IHRvIGF1dG9tYXRpY2FsbHkgdW5sb2NrIGF1ZGlvIG9uIHRoZSBmaXJzdCB1c2VyIGludGVyYWN0aW9uLlxuICAgICAqIENvbmNlcHQgZnJvbTogaHR0cDovL3BhdWxiYWthdXMuY29tL3R1dG9yaWFscy9odG1sNS93ZWItYXVkaW8tb24taW9zL1xuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfdW5sb2NrQXVkaW86IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gT25seSBydW4gdGhpcyBpZiBXZWIgQXVkaW8gaXMgc3VwcG9ydGVkIGFuZCBpdCBoYXNuJ3QgYWxyZWFkeSBiZWVuIHVubG9ja2VkLlxuICAgICAgaWYgKHNlbGYuX2F1ZGlvVW5sb2NrZWQgfHwgIXNlbGYuY3R4KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xuICAgICAgc2VsZi5hdXRvVW5sb2NrID0gZmFsc2U7XG5cbiAgICAgIC8vIFNvbWUgbW9iaWxlIGRldmljZXMvcGxhdGZvcm1zIGhhdmUgZGlzdG9ydGlvbiBpc3N1ZXMgd2hlbiBvcGVuaW5nL2Nsb3NpbmcgdGFicyBhbmQvb3Igd2ViIHZpZXdzLlxuICAgICAgLy8gQnVncyBpbiB0aGUgYnJvd3NlciAoZXNwZWNpYWxseSBNb2JpbGUgU2FmYXJpKSBjYW4gY2F1c2UgdGhlIHNhbXBsZVJhdGUgdG8gY2hhbmdlIGZyb20gNDQxMDAgdG8gNDgwMDAuXG4gICAgICAvLyBCeSBjYWxsaW5nIEhvd2xlci51bmxvYWQoKSwgd2UgY3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB3aXRoIHRoZSBjb3JyZWN0IHNhbXBsZVJhdGUuXG4gICAgICBpZiAoIXNlbGYuX21vYmlsZVVubG9hZGVkICYmIHNlbGYuY3R4LnNhbXBsZVJhdGUgIT09IDQ0MTAwKSB7XG4gICAgICAgIHNlbGYuX21vYmlsZVVubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2NyYXRjaCBidWZmZXIgZm9yIGVuYWJsaW5nIGlPUyB0byBkaXNwb3NlIG9mIHdlYiBhdWRpbyBidWZmZXJzIGNvcnJlY3RseSwgYXMgcGVyOlxuICAgICAgLy8gaHR0cDovL3N0YWNrb3ZlcmZsb3cuY29tL3F1ZXN0aW9ucy8yNDExOTY4NFxuICAgICAgc2VsZi5fc2NyYXRjaEJ1ZmZlciA9IHNlbGYuY3R4LmNyZWF0ZUJ1ZmZlcigxLCAxLCAyMjA1MCk7XG5cbiAgICAgIC8vIENhbGwgdGhpcyBtZXRob2Qgb24gdG91Y2ggc3RhcnQgdG8gY3JlYXRlIGFuZCBwbGF5IGEgYnVmZmVyLFxuICAgICAgLy8gdGhlbiBjaGVjayBpZiB0aGUgYXVkaW8gYWN0dWFsbHkgcGxheWVkIHRvIGRldGVybWluZSBpZlxuICAgICAgLy8gYXVkaW8gaGFzIG5vdyBiZWVuIHVubG9ja2VkIG9uIGlPUywgQW5kcm9pZCwgZXRjLlxuICAgICAgdmFyIHVubG9jayA9IGZ1bmN0aW9uKGUpIHtcbiAgICAgICAgLy8gQ3JlYXRlIGEgcG9vbCBvZiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3RzIHRoYXQgY2FuXG4gICAgICAgIC8vIGJlIHVzZWQgZm9yIHBsYXlpbmcgc291bmRzIHdpdGhvdXQgdXNlciBpbnRlcmFjdGlvbi4gSFRNTDVcbiAgICAgICAgLy8gQXVkaW8gb2JqZWN0cyBtdXN0IGJlIGluZGl2aWR1YWxseSB1bmxvY2tlZCwgYXMgb3Bwb3NlZFxuICAgICAgICAvLyB0byB0aGUgV2ViQXVkaW8gQVBJIHdoaWNoIG9ubHkgbmVlZHMgYSBzaW5nbGUgYWN0aXZhdGlvbi5cbiAgICAgICAgLy8gVGhpcyBtdXN0IG9jY3VyIGJlZm9yZSBXZWJBdWRpbyBzZXR1cCBvciB0aGUgc291cmNlLm9uZW5kZWRcbiAgICAgICAgLy8gZXZlbnQgd2lsbCBub3QgZmlyZS5cbiAgICAgICAgd2hpbGUgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCA8IHNlbGYuaHRtbDVQb29sU2l6ZSkge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgYXVkaW9Ob2RlID0gbmV3IEF1ZGlvKCk7XG5cbiAgICAgICAgICAgIC8vIE1hcmsgdGhpcyBBdWRpbyBvYmplY3QgYXMgdW5sb2NrZWQgdG8gZW5zdXJlIGl0IGNhbiBnZXQgcmV0dXJuZWRcbiAgICAgICAgICAgIC8vIHRvIHRoZSB1bmxvY2tlZCBwb29sIHdoZW4gcmVsZWFzZWQuXG4gICAgICAgICAgICBhdWRpb05vZGUuX3VubG9ja2VkID0gdHJ1ZTtcblxuICAgICAgICAgICAgLy8gQWRkIHRoZSBhdWRpbyBub2RlIHRvIHRoZSBwb29sLlxuICAgICAgICAgICAgc2VsZi5fcmVsZWFzZUh0bWw1QXVkaW8oYXVkaW9Ob2RlKTtcbiAgICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFueSBhc3NpZ25lZCBhdWRpbyBub2RlcyBhbmQgdW5sb2NrIHRoZW0uXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgdW5sb2NrIHRoZSBhdWRpbyBub2Rlcy5cbiAgICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX25vZGUuX3VubG9ja2VkKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuX3VubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5sb2FkKCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBGaXggQW5kcm9pZCBjYW4gbm90IHBsYXkgaW4gc3VzcGVuZCBzdGF0ZS5cbiAgICAgICAgc2VsZi5fYXV0b1Jlc3VtZSgpO1xuXG4gICAgICAgIC8vIENyZWF0ZSBhbiBlbXB0eSBidWZmZXIuXG4gICAgICAgIHZhciBzb3VyY2UgPSBzZWxmLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IHNlbGYuX3NjcmF0Y2hCdWZmZXI7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KHNlbGYuY3R4LmRlc3RpbmF0aW9uKTtcblxuICAgICAgICAvLyBQbGF5IHRoZSBlbXB0eSBidWZmZXIuXG4gICAgICAgIGlmICh0eXBlb2Ygc291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNvdXJjZS5ub3RlT24oMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc291cmNlLnN0YXJ0KDApO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2FsbGluZyByZXN1bWUoKSBvbiBhIHN0YWNrIGluaXRpYXRlZCBieSB1c2VyIGdlc3R1cmUgaXMgd2hhdCBhY3R1YWxseSB1bmxvY2tzIHRoZSBhdWRpbyBvbiBBbmRyb2lkIENocm9tZSA+PSA1NS5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICBzZWxmLmN0eC5yZXN1bWUoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldHVwIGEgdGltZW91dCB0byBjaGVjayB0aGF0IHdlIGFyZSB1bmxvY2tlZCBvbiB0aGUgbmV4dCBldmVudCBsb29wLlxuICAgICAgICBzb3VyY2Uub25lbmRlZCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNvdXJjZS5kaXNjb25uZWN0KDApO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSB1bmxvY2tlZCBzdGF0ZSBhbmQgcHJldmVudCB0aGlzIGNoZWNrIGZyb20gaGFwcGVuaW5nIGFnYWluLlxuICAgICAgICAgIHNlbGYuX2F1ZGlvVW5sb2NrZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gUmVtb3ZlIHRoZSB0b3VjaCBzdGFydCBsaXN0ZW5lci5cbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICAgICAgLy8gTGV0IGFsbCBzb3VuZHMga25vdyB0aGF0IGF1ZGlvIGhhcyBiZWVuIHVubG9ja2VkLlxuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgc2VsZi5faG93bHNbaV0uX2VtaXQoJ3VubG9jaycpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGEgdG91Y2ggc3RhcnQgbGlzdGVuZXIgdG8gYXR0ZW1wdCBhbiB1bmxvY2sgaW4uXG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoZW5kJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IGFuIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdCBmcm9tIHRoZSBwb29sLiBJZiBub25lIGFyZSBsZWZ0LFxuICAgICAqIHJldHVybiBhIG5ldyBBdWRpbyBvYmplY3QgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgKiBAcmV0dXJuIHtBdWRpb30gSFRNTDUgQXVkaW8gb2JqZWN0LlxuICAgICAqL1xuICAgIF9vYnRhaW5IdG1sNUF1ZGlvOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIFJldHVybiB0aGUgbmV4dCBvYmplY3QgZnJvbSB0aGUgcG9vbCBpZiBvbmUgZXhpc3RzLlxuICAgICAgaWYgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCkge1xuICAgICAgICByZXR1cm4gc2VsZi5faHRtbDVBdWRpb1Bvb2wucG9wKCk7XG4gICAgICB9XG5cbiAgICAgIC8vLkNoZWNrIGlmIHRoZSBhdWRpbyBpcyBsb2NrZWQgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgIHZhciB0ZXN0UGxheSA9IG5ldyBBdWRpbygpLnBsYXkoKTtcbiAgICAgIGlmICh0ZXN0UGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHRlc3RQbGF5IGluc3RhbmNlb2YgUHJvbWlzZSB8fCB0eXBlb2YgdGVzdFBsYXkudGhlbiA9PT0gJ2Z1bmN0aW9uJykpIHtcbiAgICAgICAgdGVzdFBsYXkuY2F0Y2goZnVuY3Rpb24oKSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdIVE1MNSBBdWRpbyBwb29sIGV4aGF1c3RlZCwgcmV0dXJuaW5nIHBvdGVudGlhbGx5IGxvY2tlZCBhdWRpbyBvYmplY3QuJyk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gbmV3IEF1ZGlvKCk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiBhbiBhY3RpdmF0ZWQgSFRNTDUgQXVkaW8gb2JqZWN0IHRvIHRoZSBwb29sLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfcmVsZWFzZUh0bWw1QXVkaW86IGZ1bmN0aW9uKGF1ZGlvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBEb24ndCBhZGQgYXVkaW8gdG8gdGhlIHBvb2wgaWYgd2UgZG9uJ3Qga25vdyBpZiBpdCBoYXMgYmVlbiB1bmxvY2tlZC5cbiAgICAgIGlmIChhdWRpby5fdW5sb2NrZWQpIHtcbiAgICAgICAgc2VsZi5faHRtbDVBdWRpb1Bvb2wucHVzaChhdWRpbyk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHN1c3BlbmQgdGhlIFdlYiBBdWRpbyBBdWRpb0NvbnRleHQgYWZ0ZXIgbm8gc291bmQgaGFzIHBsYXllZCBmb3IgMzAgc2Vjb25kcy5cbiAgICAgKiBUaGlzIHNhdmVzIHByb2Nlc3NpbmcvZW5lcmd5IGFuZCBmaXhlcyB2YXJpb3VzIGJyb3dzZXItc3BlY2lmaWMgYnVncyB3aXRoIGF1ZGlvIGdldHRpbmcgc3R1Y2suXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9hdXRvU3VzcGVuZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICghc2VsZi5hdXRvU3VzcGVuZCB8fCAhc2VsZi5jdHggfHwgdHlwZW9mIHNlbGYuY3R4LnN1c3BlbmQgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGlmIGFueSBzb3VuZHMgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgIGZvciAodmFyIGo9MDsgajxzZWxmLl9ob3dsc1tpXS5fc291bmRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl9zb3VuZHNbal0uX3BhdXNlZCkge1xuICAgICAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gc291bmQgaGFzIHBsYXllZCBhZnRlciAzMCBzZWNvbmRzLCBzdXNwZW5kIHRoZSBjb250ZXh0LlxuICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgaWYgKCFzZWxmLmF1dG9TdXNwZW5kKSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kaW5nJztcblxuICAgICAgICAvLyBIYW5kbGUgdXBkYXRpbmcgdGhlIHN0YXRlIG9mIHRoZSBhdWRpbyBjb250ZXh0IGFmdGVyIHN1c3BlbmRpbmcuXG4gICAgICAgIHZhciBoYW5kbGVTdXNwZW5zaW9uID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kZWQnO1xuXG4gICAgICAgICAgaWYgKHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZCkge1xuICAgICAgICAgICAgZGVsZXRlIHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZDtcbiAgICAgICAgICAgIHNlbGYuX2F1dG9SZXN1bWUoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gRWl0aGVyIHRoZSBzdGF0ZSBnZXRzIHN1c3BlbmRlZCBvciBpdCBpcyBpbnRlcnJ1cHRlZC5cbiAgICAgICAgLy8gRWl0aGVyIHdheSwgd2UgbmVlZCB0byB1cGRhdGUgdGhlIHN0YXRlIHRvIHN1c3BlbmRlZC5cbiAgICAgICAgc2VsZi5jdHguc3VzcGVuZCgpLnRoZW4oaGFuZGxlU3VzcGVuc2lvbiwgaGFuZGxlU3VzcGVuc2lvbik7XG4gICAgICB9LCAzMDAwMCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHJlc3VtZSB0aGUgV2ViIEF1ZGlvIEF1ZGlvQ29udGV4dCB3aGVuIGEgbmV3IHNvdW5kIGlzIHBsYXllZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX2F1dG9SZXN1bWU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoIXNlbGYuY3R4IHx8IHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgIT09ICdpbnRlcnJ1cHRlZCcgJiYgc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCBzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgPT09ICdpbnRlcnJ1cHRlZCcpIHtcbiAgICAgICAgc2VsZi5jdHgucmVzdW1lKCkudGhlbihmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0YXRlID0gJ3J1bm5pbmcnO1xuXG4gICAgICAgICAgLy8gRW1pdCB0byBhbGwgSG93bHMgdGhhdCB0aGUgYXVkaW8gaGFzIHJlc3VtZWQuXG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBzZWxmLl9ob3dsc1tpXS5fZW1pdCgncmVzdW1lJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGluZycpIHtcbiAgICAgICAgc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuICB9O1xuXG4gIC8vIFNldHVwIHRoZSBnbG9iYWwgYXVkaW8gY29udHJvbGxlci5cbiAgdmFyIEhvd2xlciA9IG5ldyBIb3dsZXJHbG9iYWwoKTtcblxuICAvKiogR3JvdXAgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGFuIGF1ZGlvIGdyb3VwIGNvbnRyb2xsZXIuXG4gICAqIEBwYXJhbSB7T2JqZWN0fSBvIFBhc3NlZCBpbiBwcm9wZXJ0aWVzIGZvciB0aGlzIGdyb3VwLlxuICAgKi9cbiAgdmFyIEhvd2wgPSBmdW5jdGlvbihvKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gVGhyb3cgYW4gZXJyb3IgaWYgbm8gc291cmNlIGlzIHByb3ZpZGVkLlxuICAgIGlmICghby5zcmMgfHwgby5zcmMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdBbiBhcnJheSBvZiBzb3VyY2UgZmlsZXMgbXVzdCBiZSBwYXNzZWQgd2l0aCBhbnkgbmV3IEhvd2wuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgc2VsZi5pbml0KG8pO1xuICB9O1xuICBIb3dsLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIGEgbmV3IEhvd2wgZ3JvdXAgb2JqZWN0LlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbyBQYXNzZWQgaW4gcHJvcGVydGllcyBmb3IgdGhpcyBncm91cC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKG8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIUhvd2xlci5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2F1dG9wbGF5ID0gby5hdXRvcGxheSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX2Zvcm1hdCA9ICh0eXBlb2Ygby5mb3JtYXQgIT09ICdzdHJpbmcnKSA/IG8uZm9ybWF0IDogW28uZm9ybWF0XTtcbiAgICAgIHNlbGYuX2h0bWw1ID0gby5odG1sNSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX211dGVkID0gby5tdXRlIHx8IGZhbHNlO1xuICAgICAgc2VsZi5fbG9vcCA9IG8ubG9vcCB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX3Bvb2wgPSBvLnBvb2wgfHwgNTtcbiAgICAgIHNlbGYuX3ByZWxvYWQgPSAodHlwZW9mIG8ucHJlbG9hZCA9PT0gJ2Jvb2xlYW4nIHx8IG8ucHJlbG9hZCA9PT0gJ21ldGFkYXRhJykgPyBvLnByZWxvYWQgOiB0cnVlO1xuICAgICAgc2VsZi5fcmF0ZSA9IG8ucmF0ZSB8fCAxO1xuICAgICAgc2VsZi5fc3ByaXRlID0gby5zcHJpdGUgfHwge307XG4gICAgICBzZWxmLl9zcmMgPSAodHlwZW9mIG8uc3JjICE9PSAnc3RyaW5nJykgPyBvLnNyYyA6IFtvLnNyY107XG4gICAgICBzZWxmLl92b2x1bWUgPSBvLnZvbHVtZSAhPT0gdW5kZWZpbmVkID8gby52b2x1bWUgOiAxO1xuICAgICAgc2VsZi5feGhyID0ge1xuICAgICAgICBtZXRob2Q6IG8ueGhyICYmIG8ueGhyLm1ldGhvZCA/IG8ueGhyLm1ldGhvZCA6ICdHRVQnLFxuICAgICAgICBoZWFkZXJzOiBvLnhociAmJiBvLnhoci5oZWFkZXJzID8gby54aHIuaGVhZGVycyA6IG51bGwsXG4gICAgICAgIHdpdGhDcmVkZW50aWFsczogby54aHIgJiYgby54aHIud2l0aENyZWRlbnRpYWxzID8gby54aHIud2l0aENyZWRlbnRpYWxzIDogZmFsc2UsXG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBhbGwgb3RoZXIgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSAwO1xuICAgICAgc2VsZi5fc3RhdGUgPSAndW5sb2FkZWQnO1xuICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICBzZWxmLl9lbmRUaW1lcnMgPSB7fTtcbiAgICAgIHNlbGYuX3F1ZXVlID0gW107XG4gICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuXG4gICAgICAvLyBTZXR1cCBldmVudCBsaXN0ZW5lcnMuXG4gICAgICBzZWxmLl9vbmVuZCA9IG8ub25lbmQgPyBbe2ZuOiBvLm9uZW5kfV0gOiBbXTtcbiAgICAgIHNlbGYuX29uZmFkZSA9IG8ub25mYWRlID8gW3tmbjogby5vbmZhZGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25sb2FkID0gby5vbmxvYWQgPyBbe2ZuOiBvLm9ubG9hZH1dIDogW107XG4gICAgICBzZWxmLl9vbmxvYWRlcnJvciA9IG8ub25sb2FkZXJyb3IgPyBbe2ZuOiBvLm9ubG9hZGVycm9yfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGxheWVycm9yID0gby5vbnBsYXllcnJvciA/IFt7Zm46IG8ub25wbGF5ZXJyb3J9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wYXVzZSA9IG8ub25wYXVzZSA/IFt7Zm46IG8ub25wYXVzZX1dIDogW107XG4gICAgICBzZWxmLl9vbnBsYXkgPSBvLm9ucGxheSA/IFt7Zm46IG8ub25wbGF5fV0gOiBbXTtcbiAgICAgIHNlbGYuX29uc3RvcCA9IG8ub25zdG9wID8gW3tmbjogby5vbnN0b3B9XSA6IFtdO1xuICAgICAgc2VsZi5fb25tdXRlID0gby5vbm11dGUgPyBbe2ZuOiBvLm9ubXV0ZX1dIDogW107XG4gICAgICBzZWxmLl9vbnZvbHVtZSA9IG8ub252b2x1bWUgPyBbe2ZuOiBvLm9udm9sdW1lfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmF0ZSA9IG8ub25yYXRlID8gW3tmbjogby5vbnJhdGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25zZWVrID0gby5vbnNlZWsgPyBbe2ZuOiBvLm9uc2Vla31dIDogW107XG4gICAgICBzZWxmLl9vbnVubG9jayA9IG8ub251bmxvY2sgPyBbe2ZuOiBvLm9udW5sb2NrfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmVzdW1lID0gW107XG5cbiAgICAgIC8vIFdlYiBBdWRpbyBvciBIVE1MNSBBdWRpbz9cbiAgICAgIHNlbGYuX3dlYkF1ZGlvID0gSG93bGVyLnVzaW5nV2ViQXVkaW8gJiYgIXNlbGYuX2h0bWw1O1xuXG4gICAgICAvLyBBdXRvbWF0aWNhbGx5IHRyeSB0byBlbmFibGUgYXVkaW8uXG4gICAgICBpZiAodHlwZW9mIEhvd2xlci5jdHggIT09ICd1bmRlZmluZWQnICYmIEhvd2xlci5jdHggJiYgSG93bGVyLmF1dG9VbmxvY2spIHtcbiAgICAgICAgSG93bGVyLl91bmxvY2tBdWRpbygpO1xuICAgICAgfVxuXG4gICAgICAvLyBLZWVwIHRyYWNrIG9mIHRoaXMgSG93bCBncm91cCBpbiB0aGUgZ2xvYmFsIGNvbnRyb2xsZXIuXG4gICAgICBIb3dsZXIuX2hvd2xzLnB1c2goc2VsZik7XG5cbiAgICAgIC8vIElmIHRoZXkgc2VsZWN0ZWQgYXV0b3BsYXksIGFkZCBhIHBsYXkgZXZlbnQgdG8gdGhlIGxvYWQgcXVldWUuXG4gICAgICBpZiAoc2VsZi5fYXV0b3BsYXkpIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwbGF5JyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wbGF5KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9hZCB0aGUgc291cmNlIGZpbGUgdW5sZXNzIG90aGVyd2lzZSBzcGVjaWZpZWQuXG4gICAgICBpZiAoc2VsZi5fcHJlbG9hZCAmJiBzZWxmLl9wcmVsb2FkICE9PSAnbm9uZScpIHtcbiAgICAgICAgc2VsZi5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMb2FkIHRoZSBhdWRpbyBmaWxlLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBsb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciB1cmwgPSBudWxsO1xuXG4gICAgICAvLyBJZiBubyBhdWRpbyBpcyBhdmFpbGFibGUsIHF1aXQgaW1tZWRpYXRlbHkuXG4gICAgICBpZiAoSG93bGVyLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vIGF1ZGlvIHN1cHBvcnQuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIG91ciBzb3VyY2UgaXMgaW4gYW4gYXJyYXkuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuX3NyYyA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgc2VsZi5fc3JjID0gW3NlbGYuX3NyY107XG4gICAgICB9XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCB0aGUgc291cmNlcyBhbmQgcGljayB0aGUgZmlyc3Qgb25lIHRoYXQgaXMgY29tcGF0aWJsZS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zcmMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdmFyIGV4dCwgc3RyO1xuXG4gICAgICAgIGlmIChzZWxmLl9mb3JtYXQgJiYgc2VsZi5fZm9ybWF0W2ldKSB7XG4gICAgICAgICAgLy8gSWYgYW4gZXh0ZW5zaW9uIHdhcyBzcGVjaWZpZWQsIHVzZSB0aGF0IGluc3RlYWQuXG4gICAgICAgICAgZXh0ID0gc2VsZi5fZm9ybWF0W2ldO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291cmNlIGlzIGEgc3RyaW5nLlxuICAgICAgICAgIHN0ciA9IHNlbGYuX3NyY1tpXTtcbiAgICAgICAgICBpZiAodHlwZW9mIHN0ciAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdOb24tc3RyaW5nIGZvdW5kIGluIHNlbGVjdGVkIGF1ZGlvIHNvdXJjZXMgLSBpZ25vcmluZy4nKTtcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIEV4dHJhY3QgdGhlIGZpbGUgZXh0ZW5zaW9uIGZyb20gdGhlIFVSTCBvciBiYXNlNjQgZGF0YSBVUkkuXG4gICAgICAgICAgZXh0ID0gL15kYXRhOmF1ZGlvXFwvKFteOyxdKyk7L2kuZXhlYyhzdHIpO1xuICAgICAgICAgIGlmICghZXh0KSB7XG4gICAgICAgICAgICBleHQgPSAvXFwuKFteLl0rKSQvLmV4ZWMoc3RyLnNwbGl0KCc/JywgMSlbMF0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChleHQpIHtcbiAgICAgICAgICAgIGV4dCA9IGV4dFsxXS50b0xvd2VyQ2FzZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvZyBhIHdhcm5pbmcgaWYgbm8gZXh0ZW5zaW9uIHdhcyBmb3VuZC5cbiAgICAgICAgaWYgKCFleHQpIHtcbiAgICAgICAgICBjb25zb2xlLndhcm4oJ05vIGZpbGUgZXh0ZW5zaW9uIHdhcyBmb3VuZC4gQ29uc2lkZXIgdXNpbmcgdGhlIFwiZm9ybWF0XCIgcHJvcGVydHkgb3Igc3BlY2lmeSBhbiBleHRlbnNpb24uJyk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGVjayBpZiB0aGlzIGV4dGVuc2lvbiBpcyBhdmFpbGFibGUuXG4gICAgICAgIGlmIChleHQgJiYgSG93bGVyLmNvZGVjcyhleHQpKSB7XG4gICAgICAgICAgdXJsID0gc2VsZi5fc3JjW2ldO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICghdXJsKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdObyBjb2RlYyBzdXBwb3J0IGZvciBzZWxlY3RlZCBhdWRpbyBzb3VyY2VzLicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX3NyYyA9IHVybDtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAvLyBJZiB0aGUgaG9zdGluZyBwYWdlIGlzIEhUVFBTIGFuZCB0aGUgc291cmNlIGlzbid0LFxuICAgICAgLy8gZHJvcCBkb3duIHRvIEhUTUw1IEF1ZGlvIHRvIGF2b2lkIE1peGVkIENvbnRlbnQgZXJyb3JzLlxuICAgICAgaWYgKHdpbmRvdy5sb2NhdGlvbi5wcm90b2NvbCA9PT0gJ2h0dHBzOicgJiYgdXJsLnNsaWNlKDAsIDUpID09PSAnaHR0cDonKSB7XG4gICAgICAgIHNlbGYuX2h0bWw1ID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IHNvdW5kIG9iamVjdCBhbmQgYWRkIGl0IHRvIHRoZSBwb29sLlxuICAgICAgbmV3IFNvdW5kKHNlbGYpO1xuXG4gICAgICAvLyBMb2FkIGFuZCBkZWNvZGUgdGhlIGF1ZGlvIGRhdGEgZm9yIHBsYXliYWNrLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIGxvYWRCdWZmZXIoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQbGF5IGEgc291bmQgb3IgcmVzdW1lIHByZXZpb3VzIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge1N0cmluZy9OdW1iZXJ9IHNwcml0ZSAgIFNwcml0ZSBuYW1lIGZvciBzcHJpdGUgcGxheWJhY2sgb3Igc291bmQgaWQgdG8gY29udGludWUgcHJldmlvdXMuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaW50ZXJuYWwgSW50ZXJuYWwgVXNlOiB0cnVlIHByZXZlbnRzIGV2ZW50IGZpcmluZy5cbiAgICAgKiBAcmV0dXJuIHtOdW1iZXJ9ICAgICAgICAgIFNvdW5kIElELlxuICAgICAqL1xuICAgIHBsYXk6IGZ1bmN0aW9uKHNwcml0ZSwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBpZCA9IG51bGw7XG5cbiAgICAgIC8vIERldGVybWluZSBpZiBhIHNwcml0ZSwgc291bmQgaWQgb3Igbm90aGluZyB3YXMgcGFzc2VkXG4gICAgICBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgaWQgPSBzcHJpdGU7XG4gICAgICAgIHNwcml0ZSA9IG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICdzdHJpbmcnICYmIHNlbGYuX3N0YXRlID09PSAnbG9hZGVkJyAmJiAhc2VsZi5fc3ByaXRlW3Nwcml0ZV0pIHtcbiAgICAgICAgLy8gSWYgdGhlIHBhc3NlZCBzcHJpdGUgZG9lc24ndCBleGlzdCwgZG8gbm90aGluZy5cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIFVzZSB0aGUgZGVmYXVsdCBzb3VuZCBzcHJpdGUgKHBsYXlzIHRoZSBmdWxsIGF1ZGlvIGxlbmd0aCkuXG4gICAgICAgIHNwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgc2luZ2xlIHBhdXNlZCBzb3VuZCB0aGF0IGlzbid0IGVuZGVkLlxuICAgICAgICAvLyBJZiB0aGVyZSBpcywgcGxheSB0aGF0IHNvdW5kLiBJZiBub3QsIGNvbnRpbnVlIGFzIHVzdWFsLlxuICAgICAgICBpZiAoIXNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgdmFyIG51bSA9IDA7XG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fcGF1c2VkICYmICFzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgICAgIG51bSsrO1xuICAgICAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1tpXS5faWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKG51bSA9PT0gMSkge1xuICAgICAgICAgICAgc3ByaXRlID0gbnVsbDtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgaWQgPSBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBHZXQgdGhlIHNlbGVjdGVkIG5vZGUsIG9yIGdldCBvbmUgZnJvbSB0aGUgcG9vbC5cbiAgICAgIHZhciBzb3VuZCA9IGlkID8gc2VsZi5fc291bmRCeUlkKGlkKSA6IHNlbGYuX2luYWN0aXZlU291bmQoKTtcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGRvZXNuJ3QgZXhpc3QsIGRvIG5vdGhpbmcuXG4gICAgICBpZiAoIXNvdW5kKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWxlY3QgdGhlIHNwcml0ZSBkZWZpbml0aW9uLlxuICAgICAgaWYgKGlkICYmICFzcHJpdGUpIHtcbiAgICAgICAgc3ByaXRlID0gc291bmQuX3Nwcml0ZSB8fCAnX19kZWZhdWx0JztcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIHdlIG11c3Qgd2FpdCB0byBnZXQgdGhlIGF1ZGlvJ3MgZHVyYXRpb24uXG4gICAgICAvLyBXZSBhbHNvIG5lZWQgdG8gd2FpdCB0byBtYWtlIHN1cmUgd2UgZG9uJ3QgcnVuIGludG8gcmFjZSBjb25kaXRpb25zIHdpdGhcbiAgICAgIC8vIHRoZSBvcmRlciBvZiBmdW5jdGlvbiBjYWxscy5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgLy8gU2V0IHRoZSBzcHJpdGUgdmFsdWUgb24gdGhpcyBzb3VuZC5cbiAgICAgICAgc291bmQuX3Nwcml0ZSA9IHNwcml0ZTtcblxuICAgICAgICAvLyBNYXJrIHRoaXMgc291bmQgYXMgbm90IGVuZGVkIGluIGNhc2UgYW5vdGhlciBzb3VuZCBpcyBwbGF5ZWQgYmVmb3JlIHRoaXMgb25lIGxvYWRzLlxuICAgICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgICAvLyBBZGQgdGhlIHNvdW5kIHRvIHRoZSBxdWV1ZSB0byBiZSBwbGF5ZWQgb24gbG9hZC5cbiAgICAgICAgdmFyIHNvdW5kSWQgPSBzb3VuZC5faWQ7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGxheScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGxheShzb3VuZElkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzb3VuZElkO1xuICAgICAgfVxuXG4gICAgICAvLyBEb24ndCBwbGF5IHRoZSBzb3VuZCBpZiBhbiBpZCB3YXMgcGFzc2VkIGFuZCBpdCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICBpZiAoaWQgJiYgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgLy8gVHJpZ2dlciB0aGUgcGxheSBldmVudCwgaW4gb3JkZXIgdG8ga2VlcCBpdGVyYXRpbmcgdGhyb3VnaCBxdWV1ZS5cbiAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgncGxheScpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHNvdW5kLl9pZDtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIHRoZSBBdWRpb0NvbnRleHQgaXNuJ3Qgc3VzcGVuZGVkLCBhbmQgcmVzdW1lIGl0IGlmIGl0IGlzLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIEhvd2xlci5fYXV0b1Jlc3VtZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZXRlcm1pbmUgaG93IGxvbmcgdG8gcGxheSBmb3IgYW5kIHdoZXJlIHRvIHN0YXJ0IHBsYXlpbmcuXG4gICAgICB2YXIgc2VlayA9IE1hdGgubWF4KDAsIHNvdW5kLl9zZWVrID4gMCA/IHNvdW5kLl9zZWVrIDogc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gLyAxMDAwKTtcbiAgICAgIHZhciBkdXJhdGlvbiA9IE1hdGgubWF4KDAsICgoc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc3ByaXRlXVsxXSkgLyAxMDAwKSAtIHNlZWspO1xuICAgICAgdmFyIHRpbWVvdXQgPSAoZHVyYXRpb24gKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcbiAgICAgIHZhciBzdGFydCA9IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdIC8gMTAwMDtcbiAgICAgIHZhciBzdG9wID0gKHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMV0pIC8gMTAwMDtcbiAgICAgIHNvdW5kLl9zcHJpdGUgPSBzcHJpdGU7XG5cbiAgICAgIC8vIE1hcmsgdGhlIHNvdW5kIGFzIGVuZGVkIGluc3RhbnRseSBzbyB0aGF0IHRoaXMgYXN5bmMgcGxheWJhY2tcbiAgICAgIC8vIGRvZXNuJ3QgZ2V0IGdyYWJiZWQgYnkgYW5vdGhlciBjYWxsIHRvIHBsYXkgd2hpbGUgdGhpcyBvbmUgd2FpdHMgdG8gc3RhcnQuXG4gICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgLy8gVXBkYXRlIHRoZSBwYXJhbWV0ZXJzIG9mIHRoZSBzb3VuZC5cbiAgICAgIHZhciBzZXRQYXJhbXMgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgc291bmQuX3BhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNlZWs7XG4gICAgICAgIHNvdW5kLl9zdGFydCA9IHN0YXJ0O1xuICAgICAgICBzb3VuZC5fc3RvcCA9IHN0b3A7XG4gICAgICAgIHNvdW5kLl9sb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuICAgICAgfTtcblxuICAgICAgLy8gRW5kIHRoZSBzb3VuZCBpbnN0YW50bHkgaWYgc2VlayBpcyBhdCB0aGUgZW5kLlxuICAgICAgaWYgKHNlZWsgPj0gc3RvcCkge1xuICAgICAgICBzZWxmLl9lbmRlZChzb3VuZCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQmVnaW4gdGhlIGFjdHVhbCBwbGF5YmFjay5cbiAgICAgIHZhciBub2RlID0gc291bmQuX25vZGU7XG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gV2ViIEF1ZGlvIHBsYXliYWNrLlxuICAgICAgICB2YXIgcGxheVdlYkF1ZGlvID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICBzZWxmLl9yZWZyZXNoQnVmZmVyKHNvdW5kKTtcblxuICAgICAgICAgIC8vIFNldHVwIHRoZSBwbGF5YmFjayBwYXJhbXMuXG4gICAgICAgICAgdmFyIHZvbCA9IChzb3VuZC5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQpID8gMCA6IHNvdW5kLl92b2x1bWU7XG4gICAgICAgICAgbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgICAvLyBQbGF5IHRoZSBzb3VuZCB1c2luZyB0aGUgc3VwcG9ydGVkIG1ldGhvZC5cbiAgICAgICAgICBpZiAodHlwZW9mIG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgc291bmQuX2xvb3AgPyBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCA4NjQwMCkgOiBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCBkdXJhdGlvbik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNvdW5kLl9sb29wID8gbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgODY0MDApIDogbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgZHVyYXRpb24pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IHRpbWVyIGlmIG5vbmUgaXMgcHJlc2VudC5cbiAgICAgICAgICBpZiAodGltZW91dCAhPT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgfSwgMCk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIGlmIChIb3dsZXIuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBIb3dsZXIuY3R4LnN0YXRlICE9PSAnaW50ZXJydXB0ZWQnKSB7XG4gICAgICAgICAgcGxheVdlYkF1ZGlvKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gV2FpdCBmb3IgdGhlIGF1ZGlvIGNvbnRleHQgdG8gcmVzdW1lIGJlZm9yZSBwbGF5aW5nLlxuICAgICAgICAgIHNlbGYub25jZSgncmVzdW1lJywgcGxheVdlYkF1ZGlvKTtcblxuICAgICAgICAgIC8vIENhbmNlbCB0aGUgZW5kIHRpbWVyLlxuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gSFRNTDUgQXVkaW8gcGxheWJhY2suXG4gICAgICAgIHZhciBwbGF5SHRtbDUgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICBub2RlLm11dGVkID0gc291bmQuX211dGVkIHx8IHNlbGYuX211dGVkIHx8IEhvd2xlci5fbXV0ZWQgfHwgbm9kZS5tdXRlZDtcbiAgICAgICAgICBub2RlLnZvbHVtZSA9IHNvdW5kLl92b2x1bWUgKiBIb3dsZXIudm9sdW1lKCk7XG4gICAgICAgICAgbm9kZS5wbGF5YmFja1JhdGUgPSBzb3VuZC5fcmF0ZTtcblxuICAgICAgICAgIC8vIFNvbWUgYnJvd3NlcnMgd2lsbCB0aHJvdyBhbiBlcnJvciBpZiB0aGlzIGlzIGNhbGxlZCB3aXRob3V0IHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciBwbGF5ID0gbm9kZS5wbGF5KCk7XG5cbiAgICAgICAgICAgIC8vIFN1cHBvcnQgb2xkZXIgYnJvd3NlcnMgdGhhdCBkb24ndCBzdXBwb3J0IHByb21pc2VzLCBhbmQgdGh1cyBkb24ndCBoYXZlIHRoaXMgaXNzdWUuXG4gICAgICAgICAgICBpZiAocGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHBsYXkgaW5zdGFuY2VvZiBQcm9taXNlIHx8IHR5cGVvZiBwbGF5LnRoZW4gPT09ICdmdW5jdGlvbicpKSB7XG4gICAgICAgICAgICAgIC8vIEltcGxlbWVudHMgYSBsb2NrIHRvIHByZXZlbnQgRE9NRXhjZXB0aW9uOiBUaGUgcGxheSgpIHJlcXVlc3Qgd2FzIGludGVycnVwdGVkIGJ5IGEgY2FsbCB0byBwYXVzZSgpLlxuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG5cbiAgICAgICAgICAgICAgLy8gU2V0IHBhcmFtIHZhbHVlcyBpbW1lZGlhdGVseS5cbiAgICAgICAgICAgICAgc2V0UGFyYW1zKCk7XG5cbiAgICAgICAgICAgICAgLy8gUmVsZWFzZXMgdGhlIGxvY2sgYW5kIGV4ZWN1dGVzIHF1ZXVlZCBhY3Rpb25zLlxuICAgICAgICAgICAgICBwbGF5XG4gICAgICAgICAgICAgICAgLnRoZW4oZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgbm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgICAgLmNhdGNoKGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAgICAgJ29uIG1vYmlsZSBkZXZpY2VzIGFuZCBDaHJvbWUgd2hlcmUgcGxheWJhY2sgd2FzIG5vdCB3aXRoaW4gYSB1c2VyIGludGVyYWN0aW9uLicpO1xuXG4gICAgICAgICAgICAgICAgICAvLyBSZXNldCB0aGUgZW5kZWQgYW5kIHBhdXNlZCB2YWx1ZXMuXG4gICAgICAgICAgICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFNldHRpbmcgcmF0ZSBiZWZvcmUgcGxheWluZyB3b24ndCB3b3JrIGluIElFLCBzbyB3ZSBzZXQgaXQgYWdhaW4gaGVyZS5cbiAgICAgICAgICAgIG5vZGUucGxheWJhY2tSYXRlID0gc291bmQuX3JhdGU7XG5cbiAgICAgICAgICAgIC8vIElmIHRoZSBub2RlIGlzIHN0aWxsIHBhdXNlZCwgdGhlbiB3ZSBjYW4gYXNzdW1lIHRoZXJlIHdhcyBhIHBsYXliYWNrIGlzc3VlLlxuICAgICAgICAgICAgaWYgKG5vZGUucGF1c2VkKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAnb24gbW9iaWxlIGRldmljZXMgYW5kIENocm9tZSB3aGVyZSBwbGF5YmFjayB3YXMgbm90IHdpdGhpbiBhIHVzZXIgaW50ZXJhY3Rpb24uJyk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gU2V0dXAgdGhlIGVuZCB0aW1lciBvbiBzcHJpdGVzIG9yIGxpc3RlbiBmb3IgdGhlIGVuZGVkIGV2ZW50LlxuICAgICAgICAgICAgaWYgKHNwcml0ZSAhPT0gJ19fZGVmYXVsdCcgfHwgc291bmQuX2xvb3ApIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgLy8gRmlyZSBlbmRlZCBvbiB0aGlzIGF1ZGlvIG5vZGUuXG4gICAgICAgICAgICAgICAgc2VsZi5fZW5kZWQoc291bmQpO1xuXG4gICAgICAgICAgICAgICAgLy8gQ2xlYXIgdGhpcyBsaXN0ZW5lci5cbiAgICAgICAgICAgICAgICBub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0sIGZhbHNlKTtcbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdLCBmYWxzZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsIGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIElmIHRoaXMgaXMgc3RyZWFtaW5nIGF1ZGlvLCBtYWtlIHN1cmUgdGhlIHNyYyBpcyBzZXQgYW5kIGxvYWQgYWdhaW4uXG4gICAgICAgIGlmIChub2RlLnNyYyA9PT0gJ2RhdGE6YXVkaW8vd2F2O2Jhc2U2NCxVa2xHUmlnQUFBQlhRVlpGWm0xMElCSUFBQUFCQUFFQVJLd0FBSWhZQVFBQ0FCQUFBQUJrWVhSaEFnQUFBQUVBJykge1xuICAgICAgICAgIG5vZGUuc3JjID0gc2VsZi5fc3JjO1xuICAgICAgICAgIG5vZGUubG9hZCgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUGxheSBpbW1lZGlhdGVseSBpZiByZWFkeSwgb3Igd2FpdCBmb3IgdGhlICdjYW5wbGF5dGhyb3VnaCdlIHZlbnQuXG4gICAgICAgIHZhciBsb2FkZWROb1JlYWR5U3RhdGUgPSAod2luZG93ICYmIHdpbmRvdy5lamVjdGEpIHx8ICghbm9kZS5yZWFkeVN0YXRlICYmIEhvd2xlci5fbmF2aWdhdG9yLmlzQ29jb29uSlMpO1xuICAgICAgICBpZiAobm9kZS5yZWFkeVN0YXRlID49IDMgfHwgbG9hZGVkTm9SZWFkeVN0YXRlKSB7XG4gICAgICAgICAgcGxheUh0bWw1KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuICAgICAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAgICAgdmFyIGxpc3RlbmVyID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgICAgICAgXG4gICAgICAgICAgICAvLyBCZWdpbiBwbGF5YmFjay5cbiAgICAgICAgICAgIHBsYXlIdG1sNSgpO1xuXG4gICAgICAgICAgICAvLyBDbGVhciB0aGlzIGxpc3RlbmVyLlxuICAgICAgICAgICAgbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuICAgICAgICAgIH07XG4gICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIHRoZSBlbmQgdGltZXIuXG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzb3VuZC5faWQ7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFBhdXNlIHBsYXliYWNrIGFuZCBzYXZlIGN1cnJlbnQgcG9zaXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQgKGVtcHR5IHRvIHBhdXNlIGFsbCBpbiBncm91cCkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBwYXVzZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQgb3IgYSBwbGF5KCkgcHJvbWlzZSBpcyBwZW5kaW5nLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gcGF1c2Ugd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BhdXNlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgcGF1c2VkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kICYmICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWxmLnNlZWsoaWRzW2ldKTtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VuZCBoYXMgYmVlbiBjcmVhdGVkLlxuICAgICAgICAgICAgICBpZiAoIXNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uubm90ZU9mZigwKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCgwKTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikgfHwgc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBhdXNlKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRmlyZSB0aGUgcGF1c2UgZXZlbnQsIHVubGVzcyBgdHJ1ZWAgaXMgcGFzc2VkIGFzIHRoZSAybmQgYXJndW1lbnQuXG4gICAgICAgIGlmICghYXJndW1lbnRzWzFdKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgncGF1c2UnLCBzb3VuZCA/IHNvdW5kLl9pZCA6IG51bGwpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdG9wIHBsYXliYWNrIGFuZCByZXNldCB0byBzdGFydC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRCAoZW1wdHkgdG8gc3RvcCBhbGwgaW4gZ3JvdXApLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGludGVybmFsIEludGVybmFsIFVzZTogdHJ1ZSBwcmV2ZW50cyBldmVudCBmaXJpbmcuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBzdG9wOiBmdW5jdGlvbihpZCwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBzdG9wIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdzdG9wJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5zdG9wKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBzdG9wcGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdW5kJ3MgQXVkaW9CdWZmZXJTb3VyY2VOb2RlIGhhcyBiZWVuIGNyZWF0ZWQuXG4gICAgICAgICAgICAgIGlmIChzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLm5vdGVPZmYoMCk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wKDApO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIGlmICghaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pIHx8IHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wYXVzZSgpO1xuXG4gICAgICAgICAgICAgIC8vIElmIHRoaXMgaXMgYSBsaXZlIHN0cmVhbSwgc3RvcCBkb3dubG9hZCBvbmNlIHRoZSBhdWRpbyBpcyBzdG9wcGVkLlxuICAgICAgICAgICAgICBpZiAoc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgICAgc2VsZi5fY2xlYXJTb3VuZChzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzdG9wJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIE11dGUvdW5tdXRlIGEgc2luZ2xlIHNvdW5kIG9yIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IG11dGVkIFNldCB0byB0cnVlIHRvIG11dGUgYW5kIGZhbHNlIHRvIHVubXV0ZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgIFRoZSBzb3VuZCBJRCB0byB1cGRhdGUgKG9taXQgdG8gbXV0ZS91bm11dGUgYWxsKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG11dGU6IGZ1bmN0aW9uKG11dGVkLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIG11dGUgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnbXV0ZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYubXV0ZShtdXRlZCwgaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIGFwcGx5aW5nIG11dGUvdW5tdXRlIHRvIGFsbCBzb3VuZHMsIHVwZGF0ZSB0aGUgZ3JvdXAncyB2YWx1ZS5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIGlmICh0eXBlb2YgbXV0ZWQgPT09ICdib29sZWFuJykge1xuICAgICAgICAgIHNlbGYuX211dGVkID0gbXV0ZWQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX211dGVkO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIG11dGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICBzb3VuZC5fbXV0ZWQgPSBtdXRlZDtcblxuICAgICAgICAgIC8vIENhbmNlbCBhY3RpdmUgZmFkZSBhbmQgc2V0IHRoZSB2b2x1bWUgdG8gdGhlIGVuZCB2YWx1ZS5cbiAgICAgICAgICBpZiAoc291bmQuX2ludGVydmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShzb3VuZC5faWQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzb3VuZC5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IEhvd2xlci5fbXV0ZWQgPyB0cnVlIDogbXV0ZWQ7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnbXV0ZScsIHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHZvbHVtZSBvZiB0aGlzIHNvdW5kIG9yIG9mIHRoZSBIb3dsIGdyb3VwLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICB2b2x1bWUoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZvbHVtZSB2YWx1ZS5cbiAgICAgKiAgIHZvbHVtZShpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHZvbHVtZS5cbiAgICAgKiAgIHZvbHVtZSh2b2wpIC0+IFNldHMgdGhlIHZvbHVtZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHZvbHVtZSh2b2wsIGlkKSAtPiBTZXRzIHRoZSB2b2x1bWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHZvbCwgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBSZXR1cm4gdGhlIHZhbHVlIG9mIHRoZSBncm91cHMnIHZvbHVtZS5cbiAgICAgICAgcmV0dXJuIHNlbGYuX3ZvbHVtZTtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEgfHwgYXJncy5sZW5ndGggPT09IDIgJiYgdHlwZW9mIGFyZ3NbMV0gPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyB2b2x1bWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2b2wgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID49IDIpIHtcbiAgICAgICAgdm9sID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIG9yIHJldHVybiB0aGUgY3VycmVudCB2b2x1bWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugdm9sdW1lIHdoZW4gY2FwYWJsZS5cbiAgICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3ZvbHVtZScsXG4gICAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLnZvbHVtZS5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCB2b2x1bWUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIG9uZSBvciBhbGwgdm9sdW1lcy5cbiAgICAgICAgaWQgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxpZC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgICAgaWYgKCFhcmdzWzJdKSB7XG4gICAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkW2ldKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnZvbHVtZSA9IHZvbCAqIEhvd2xlci52b2x1bWUoKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgndm9sdW1lJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gaWQgPyBzZWxmLl9zb3VuZEJ5SWQoaWQpIDogc2VsZi5fc291bmRzWzBdO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fdm9sdW1lIDogMDtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEZhZGUgYSBjdXJyZW50bHkgcGxheWluZyBzb3VuZCBiZXR3ZWVuIHR3byB2b2x1bWVzIChpZiBubyBpZCBpcyBwYXNzZWQsIGFsbCBzb3VuZHMgd2lsbCBmYWRlKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGZyb20gVGhlIHZhbHVlIHRvIGZhZGUgZnJvbSAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSB0byAgIFRoZSB2b2x1bWUgdG8gZmFkZSB0byAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBsZW4gIFRpbWUgaW4gbWlsbGlzZWNvbmRzIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgIFRoZSBzb3VuZCBpZCAob21pdCB0byBmYWRlIGFsbCBzb3VuZHMpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgZmFkZTogZnVuY3Rpb24oZnJvbSwgdG8sIGxlbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBmYWRlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdmYWRlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5mYWRlKGZyb20sIHRvLCBsZW4sIGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgdGhlIHRvL2Zyb20vbGVuIHZhbHVlcyBhcmUgbnVtYmVycy5cbiAgICAgIGZyb20gPSBNYXRoLm1pbihNYXRoLm1heCgwLCBwYXJzZUZsb2F0KGZyb20pKSwgMSk7XG4gICAgICB0byA9IE1hdGgubWluKE1hdGgubWF4KDAsIHBhcnNlRmxvYXQodG8pKSwgMSk7XG4gICAgICBsZW4gPSBwYXJzZUZsb2F0KGxlbik7XG5cbiAgICAgIC8vIFNldCB0aGUgdm9sdW1lIHRvIHRoZSBzdGFydCBwb3NpdGlvbi5cbiAgICAgIHNlbGYudm9sdW1lKGZyb20sIGlkKTtcblxuICAgICAgLy8gRmFkZSB0aGUgdm9sdW1lIG9mIG9uZSBvciBhbGwgc291bmRzLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gQ3JlYXRlIGEgbGluZWFyIGZhZGUgb3IgZmFsbCBiYWNrIHRvIHRpbWVvdXRzIHdpdGggSFRNTDUgQXVkaW8uXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIC8vIFN0b3AgdGhlIHByZXZpb3VzIGZhZGUgaWYgbm8gc3ByaXRlIGlzIGJlaW5nIHVzZWQgKG90aGVyd2lzZSwgdm9sdW1lIGhhbmRsZXMgdGhpcykuXG4gICAgICAgICAgaWYgKCFpZCkge1xuICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvLCBsZXQgdGhlIG5hdGl2ZSBtZXRob2RzIGRvIHRoZSBhY3R1YWwgZmFkZS5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgdmFyIGN1cnJlbnRUaW1lID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgICAgIHZhciBlbmQgPSBjdXJyZW50VGltZSArIChsZW4gLyAxMDAwKTtcbiAgICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSBmcm9tO1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShmcm9tLCBjdXJyZW50VGltZSk7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRvLCBlbmQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX3N0YXJ0RmFkZUludGVydmFsKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZHNbaV0sIHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdGFydHMgdGhlIGludGVybmFsIGludGVydmFsIHRvIGZhZGUgYSBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IHNvdW5kIFJlZmVyZW5jZSB0byBzb3VuZCB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gZnJvbSBUaGUgdmFsdWUgdG8gZmFkZSBmcm9tICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHRvICAgVGhlIHZvbHVtZSB0byBmYWRlIHRvICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGxlbiAgVGltZSBpbiBtaWxsaXNlY29uZHMgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgVGhlIHNvdW5kIGlkIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaXNHcm91cCAgIElmIHRydWUsIHNldCB0aGUgdm9sdW1lIG9uIHRoZSBncm91cC5cbiAgICAgKi9cbiAgICBfc3RhcnRGYWRlSW50ZXJ2YWw6IGZ1bmN0aW9uKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZCwgaXNHcm91cCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHZvbCA9IGZyb207XG4gICAgICB2YXIgZGlmZiA9IHRvIC0gZnJvbTtcbiAgICAgIHZhciBzdGVwcyA9IE1hdGguYWJzKGRpZmYgLyAwLjAxKTtcbiAgICAgIHZhciBzdGVwTGVuID0gTWF0aC5tYXgoNCwgKHN0ZXBzID4gMCkgPyBsZW4gLyBzdGVwcyA6IGxlbik7XG4gICAgICB2YXIgbGFzdFRpY2sgPSBEYXRlLm5vdygpO1xuXG4gICAgICAvLyBTdG9yZSB0aGUgdmFsdWUgYmVpbmcgZmFkZWQgdG8uXG4gICAgICBzb3VuZC5fZmFkZVRvID0gdG87XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIHZhbHVlIG9uIGVhY2ggaW50ZXJ2YWwgdGljay5cbiAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IHNldEludGVydmFsKGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSBiYXNlZCBvbiB0aGUgdGltZSBzaW5jZSB0aGUgbGFzdCB0aWNrLlxuICAgICAgICB2YXIgdGljayA9IChEYXRlLm5vdygpIC0gbGFzdFRpY2spIC8gbGVuO1xuICAgICAgICBsYXN0VGljayA9IERhdGUubm93KCk7XG4gICAgICAgIHZvbCArPSBkaWZmICogdGljaztcblxuICAgICAgICAvLyBSb3VuZCB0byB3aXRoaW4gMiBkZWNpbWFsIHBvaW50cy5cbiAgICAgICAgdm9sID0gTWF0aC5yb3VuZCh2b2wgKiAxMDApIC8gMTAwO1xuXG4gICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgdm9sdW1lIGlzIGluIHRoZSByaWdodCBib3VuZHMuXG4gICAgICAgIGlmIChkaWZmIDwgMCkge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWF4KHRvLCB2b2wpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWluKHRvLCB2b2wpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hhbmdlIHRoZSB2b2x1bWUuXG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi52b2x1bWUodm9sLCBzb3VuZC5faWQsIHRydWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCdzIHZvbHVtZS5cbiAgICAgICAgaWYgKGlzR3JvdXApIHtcbiAgICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHRoZSBmYWRlIGlzIGNvbXBsZXRlLCBzdG9wIGl0IGFuZCBmaXJlIGV2ZW50LlxuICAgICAgICBpZiAoKHRvIDwgZnJvbSAmJiB2b2wgPD0gdG8pIHx8ICh0byA+IGZyb20gJiYgdm9sID49IHRvKSkge1xuICAgICAgICAgIGNsZWFySW50ZXJ2YWwoc291bmQuX2ludGVydmFsKTtcbiAgICAgICAgICBzb3VuZC5faW50ZXJ2YWwgPSBudWxsO1xuICAgICAgICAgIHNvdW5kLl9mYWRlVG8gPSBudWxsO1xuICAgICAgICAgIHNlbGYudm9sdW1lKHRvLCBzb3VuZC5faWQpO1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9LCBzdGVwTGVuKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSW50ZXJuYWwgbWV0aG9kIHRoYXQgc3RvcHMgdGhlIGN1cnJlbnRseSBwbGF5aW5nIGZhZGUgd2hlblxuICAgICAqIGEgbmV3IGZhZGUgc3RhcnRzLCB2b2x1bWUgaXMgY2hhbmdlZCBvciB0aGUgc291bmQgaXMgc3RvcHBlZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9zdG9wRmFkZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5faW50ZXJ2YWwpIHtcbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXMoSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIH1cblxuICAgICAgICBjbGVhckludGVydmFsKHNvdW5kLl9pbnRlcnZhbCk7XG4gICAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IG51bGw7XG4gICAgICAgIHNlbGYudm9sdW1lKHNvdW5kLl9mYWRlVG8sIGlkKTtcbiAgICAgICAgc291bmQuX2ZhZGVUbyA9IG51bGw7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBpZCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBsb29wIHBhcmFtZXRlciBvbiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBsb29wKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChsb29wKSAtPiBTZXRzIHRoZSBsb29wIHZhbHVlIGZvciBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIGxvb3AobG9vcCwgaWQpIC0+IFNldHMgdGhlIGxvb3AgdmFsdWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvQm9vbGVhbn0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgbG9vcCB2YWx1ZS5cbiAgICAgKi9cbiAgICBsb29wOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIGxvb3AsIGlkLCBzb3VuZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgZm9yIGxvb3AgYW5kIGlkLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFJldHVybiB0aGUgZ3JvdSdzIGxvb3AgdmFsdWUuXG4gICAgICAgIHJldHVybiBzZWxmLl9sb29wO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICBpZiAodHlwZW9mIGFyZ3NbMF0gPT09ICdib29sZWFuJykge1xuICAgICAgICAgIGxvb3AgPSBhcmdzWzBdO1xuICAgICAgICAgIHNlbGYuX2xvb3AgPSBsb29wO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFJldHVybiB0aGlzIHNvdW5kJ3MgbG9vcCB2YWx1ZS5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9sb29wIDogZmFsc2U7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgbG9vcCA9IGFyZ3NbMF07XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBsb29wZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIHNvdW5kLl9sb29wID0gbG9vcDtcbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcCA9IGxvb3A7XG4gICAgICAgICAgICBpZiAobG9vcCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3A7XG5cbiAgICAgICAgICAgICAgLy8gSWYgcGxheWluZywgcmVzdGFydCBwbGF5YmFjayB0byBlbnN1cmUgbG9vcGluZyB1cGRhdGVzLlxuICAgICAgICAgICAgICBpZiAoc2VsZi5wbGF5aW5nKGlkc1tpXSkpIHtcbiAgICAgICAgICAgICAgICBzZWxmLnBhdXNlKGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgICAgc2VsZi5wbGF5KGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHBsYXliYWNrIHJhdGUgb2YgYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgcmF0ZSgpIC0+IFJldHVybnMgdGhlIGZpcnN0IHNvdW5kIG5vZGUncyBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICogICByYXRlKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKiAgIHJhdGUocmF0ZSkgLT4gU2V0cyB0aGUgcGxheWJhY2sgcmF0ZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHJhdGUocmF0ZSwgaWQpIC0+IFNldHMgdGhlIHBsYXliYWNrIHJhdGUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKi9cbiAgICByYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHJhdGUsIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gV2Ugd2lsbCBzaW1wbHkgcmV0dXJuIHRoZSBjdXJyZW50IHJhdGUgb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHJhdGUgdmFsdWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgcGxheWJhY2sgcmF0ZSBvciByZXR1cm4gdGhlIGN1cnJlbnQgdmFsdWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHJhdGUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHBsYXliYWNrIHJhdGUgd2hlbiBjYXBhYmxlLlxuICAgICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3JhdGUnLFxuICAgICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5yYXRlLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwIHJhdGUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fcmF0ZSA9IHJhdGU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgb25lIG9yIGFsbCB2b2x1bWVzLlxuICAgICAgICBpZCA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPGlkLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZFtpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAgIC8vIEtlZXAgdHJhY2sgb2Ygb3VyIHBvc2l0aW9uIHdoZW4gdGhlIHJhdGUgY2hhbmdlZCBhbmQgdXBkYXRlIHRoZSBwbGF5YmFja1xuICAgICAgICAgICAgLy8gc3RhcnQgcG9zaXRpb24gc28gd2UgY2FuIHByb3Blcmx5IGFkanVzdCB0aGUgc2VlayBwb3NpdGlvbiBmb3IgdGltZSBlbGFwc2VkLlxuICAgICAgICAgICAgaWYgKHNlbGYucGxheWluZyhpZFtpXSkpIHtcbiAgICAgICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IHNlbGYuX3dlYkF1ZGlvID8gSG93bGVyLmN0eC5jdXJyZW50VGltZSA6IHNvdW5kLl9wbGF5U3RhcnQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzb3VuZC5fcmF0ZSA9IHJhdGU7XG5cbiAgICAgICAgICAgIC8vIENoYW5nZSB0aGUgcGxheWJhY2sgcmF0ZS5cbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnBsYXliYWNrUmF0ZS5zZXRWYWx1ZUF0VGltZShyYXRlLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGxheWJhY2tSYXRlID0gcmF0ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gUmVzZXQgdGhlIHRpbWVycy5cbiAgICAgICAgICAgIHZhciBzZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgIHZhciBkdXJhdGlvbiA9ICgoc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzFdKSAvIDEwMDApIC0gc2VlaztcbiAgICAgICAgICAgIHZhciB0aW1lb3V0ID0gKGR1cmF0aW9uICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG5cbiAgICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IGVuZCB0aW1lciBpZiBzb3VuZCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAoc2VsZi5fZW5kVGltZXJzW2lkW2ldXSB8fCAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkW2ldKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW2lkW2ldXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdyYXRlJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3JhdGUgOiBzZWxmLl9yYXRlO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgc2VlayBwb3NpdGlvbiBvZiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBzZWVrKCkgLT4gUmV0dXJucyB0aGUgZmlyc3Qgc291bmQgbm9kZSdzIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKiAgIHNlZWsoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqICAgc2VlayhzZWVrKSAtPiBTZXRzIHRoZSBzZWVrIHBvc2l0aW9uIG9mIHRoZSBmaXJzdCBzb3VuZCBub2RlLlxuICAgICAqICAgc2VlayhzZWVrLCBpZCkgLT4gU2V0cyB0aGUgc2VlayBwb3NpdGlvbiBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqL1xuICAgIHNlZWs6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgc2VlaywgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBXZSB3aWxsIHNpbXBseSByZXR1cm4gdGhlIGN1cnJlbnQgcG9zaXRpb24gb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoKSB7XG4gICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyBzZWVrIHBvc2l0aW9uLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCkge1xuICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZXJlIGlzIG5vIElELCBiYWlsIG91dC5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHJldHVybiAwO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHNlZWsgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHR5cGVvZiBzZWVrID09PSAnbnVtYmVyJyAmJiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSkge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3NlZWsnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnNlZWsuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHNlZWsgPT09ICdudW1iZXInICYmIHNlZWsgPj0gMCkge1xuICAgICAgICAgIC8vIFBhdXNlIHRoZSBzb3VuZCBhbmQgdXBkYXRlIHBvc2l0aW9uIGZvciByZXN0YXJ0aW5nIHBsYXliYWNrLlxuICAgICAgICAgIHZhciBwbGF5aW5nID0gc2VsZi5wbGF5aW5nKGlkKTtcbiAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCwgdHJ1ZSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gTW92ZSB0aGUgcG9zaXRpb24gb2YgdGhlIHRyYWNrIGFuZCBjYW5jZWwgdGltZXIuXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWVrO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWQpO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSBzZWVrIHBvc2l0aW9uIGZvciBIVE1MNSBBdWRpby5cbiAgICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBTZWVrIGFuZCBlbWl0IHdoZW4gcmVhZHkuXG4gICAgICAgICAgdmFyIHNlZWtBbmRFbWl0ID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAvLyBSZXN0YXJ0IHRoZSBwbGF5YmFjayBpZiB0aGUgc291bmQgd2FzIHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgICBzZWxmLnBsYXkoaWQsIHRydWUpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzZWVrJywgaWQpO1xuICAgICAgICAgIH07XG5cbiAgICAgICAgICAvLyBXYWl0IGZvciB0aGUgcGxheSBsb2NrIHRvIGJlIHVuc2V0IGJlZm9yZSBlbWl0dGluZyAoSFRNTDUgQXVkaW8pLlxuICAgICAgICAgIGlmIChwbGF5aW5nICYmICFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIGVtaXRTZWVrID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIGlmICghc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICAgICAgICBzZWVrQW5kRW1pdCgpO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoZW1pdFNlZWssIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgc2V0VGltZW91dChlbWl0U2VlaywgMCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNlZWtBbmRFbWl0KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIHJlYWxUaW1lID0gc2VsZi5wbGF5aW5nKGlkKSA/IEhvd2xlci5jdHguY3VycmVudFRpbWUgLSBzb3VuZC5fcGxheVN0YXJ0IDogMDtcbiAgICAgICAgICAgIHZhciByYXRlU2VlayA9IHNvdW5kLl9yYXRlU2VlayA/IHNvdW5kLl9yYXRlU2VlayAtIHNvdW5kLl9zZWVrIDogMDtcbiAgICAgICAgICAgIHJldHVybiBzb3VuZC5fc2VlayArIChyYXRlU2VlayArIHJlYWxUaW1lICogTWF0aC5hYnMoc291bmQuX3JhdGUpKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgYSBzcGVjaWZpYyBzb3VuZCBpcyBjdXJyZW50bHkgcGxheWluZyBvciBub3QgKGlmIGlkIGlzIHByb3ZpZGVkKSwgb3IgY2hlY2sgaWYgYXQgbGVhc3Qgb25lIG9mIHRoZSBzb3VuZHMgaW4gdGhlIGdyb3VwIGlzIHBsYXlpbmcgb3Igbm90LlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gIGlkIFRoZSBzb3VuZCBpZCB0byBjaGVjay4gSWYgbm9uZSBpcyBwYXNzZWQsIHRoZSB3aG9sZSBzb3VuZCBncm91cCBpcyBjaGVja2VkLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59IFRydWUgaWYgcGxheWluZyBhbmQgZmFsc2UgaWYgbm90LlxuICAgICAqL1xuICAgIHBsYXlpbmc6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIENoZWNrIHRoZSBwYXNzZWQgc291bmQgSUQgKGlmIGFueSkuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAnbnVtYmVyJykge1xuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICByZXR1cm4gc291bmQgPyAhc291bmQuX3BhdXNlZCA6IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICAvLyBPdGhlcndpc2UsIGxvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBjaGVjayBpZiBhbnkgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5fc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCB0aGUgZHVyYXRpb24gb2YgdGhpcyBzb3VuZC4gUGFzc2luZyBhIHNvdW5kIGlkIHdpbGwgcmV0dXJuIHRoZSBzcHJpdGUgZHVyYXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgaWQgdG8gY2hlY2suIElmIG5vbmUgaXMgcGFzc2VkLCByZXR1cm4gZnVsbCBzb3VyY2UgZHVyYXRpb24uXG4gICAgICogQHJldHVybiB7TnVtYmVyfSBBdWRpbyBkdXJhdGlvbiBpbiBzZWNvbmRzLlxuICAgICAqL1xuICAgIGR1cmF0aW9uOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGR1cmF0aW9uID0gc2VsZi5fZHVyYXRpb247XG5cbiAgICAgIC8vIElmIHdlIHBhc3MgYW4gSUQsIGdldCB0aGUgc291bmQgYW5kIHJldHVybiB0aGUgc3ByaXRlIGxlbmd0aC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgZHVyYXRpb24gPSBzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMV0gLyAxMDAwO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gZHVyYXRpb247XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybnMgdGhlIGN1cnJlbnQgbG9hZGVkIHN0YXRlIG9mIHRoaXMgSG93bC5cbiAgICAgKiBAcmV0dXJuIHtTdHJpbmd9ICd1bmxvYWRlZCcsICdsb2FkaW5nJywgJ2xvYWRlZCdcbiAgICAgKi9cbiAgICBzdGF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICByZXR1cm4gdGhpcy5fc3RhdGU7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFVubG9hZCBhbmQgZGVzdHJveSB0aGUgY3VycmVudCBIb3dsIG9iamVjdC5cbiAgICAgKiBUaGlzIHdpbGwgaW1tZWRpYXRlbHkgc3RvcCBhbGwgc291bmQgaW5zdGFuY2VzIGF0dGFjaGVkIHRvIHRoaXMgZ3JvdXAuXG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU3RvcCBwbGF5aW5nIGFueSBhY3RpdmUgc291bmRzLlxuICAgICAgdmFyIHNvdW5kcyA9IHNlbGYuX3NvdW5kcztcbiAgICAgIGZvciAodmFyIGk9MDsgaTxzb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gU3RvcCB0aGUgc291bmQgaWYgaXQgaXMgY3VycmVudGx5IHBsYXlpbmcuXG4gICAgICAgIGlmICghc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICBzZWxmLnN0b3Aoc291bmRzW2ldLl9pZCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSZW1vdmUgdGhlIHNvdXJjZSBvciBkaXNjb25uZWN0LlxuICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gU2V0IHRoZSBzb3VyY2UgdG8gMC1zZWNvbmQgc2lsZW5jZSB0byBzdG9wIGFueSBkb3dubG9hZGluZyAoZXhjZXB0IGluIElFKS5cbiAgICAgICAgICBzZWxmLl9jbGVhclNvdW5kKHNvdW5kc1tpXS5fbm9kZSk7XG5cbiAgICAgICAgICAvLyBSZW1vdmUgYW55IGV2ZW50IGxpc3RlbmVycy5cbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzb3VuZHNbaV0uX2Vycm9yRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc291bmRzW2ldLl9sb2FkRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzb3VuZHNbaV0uX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgICAvLyBSZWxlYXNlIHRoZSBBdWRpbyBvYmplY3QgYmFjayB0byB0aGUgcG9vbC5cbiAgICAgICAgICBIb3dsZXIuX3JlbGVhc2VIdG1sNUF1ZGlvKHNvdW5kc1tpXS5fbm9kZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBFbXB0eSBvdXQgYWxsIG9mIHRoZSBub2Rlcy5cbiAgICAgICAgZGVsZXRlIHNvdW5kc1tpXS5fbm9kZTtcblxuICAgICAgICAvLyBNYWtlIHN1cmUgYWxsIHRpbWVycyBhcmUgY2xlYXJlZCBvdXQuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmRzW2ldLl9pZCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbW92ZSB0aGUgcmVmZXJlbmNlcyBpbiB0aGUgZ2xvYmFsIEhvd2xlciBvYmplY3QuXG4gICAgICB2YXIgaW5kZXggPSBIb3dsZXIuX2hvd2xzLmluZGV4T2Yoc2VsZik7XG4gICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICBIb3dsZXIuX2hvd2xzLnNwbGljZShpbmRleCwgMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIERlbGV0ZSB0aGlzIHNvdW5kIGZyb20gdGhlIGNhY2hlIChpZiBubyBvdGhlciBIb3dsIGlzIHVzaW5nIGl0KS5cbiAgICAgIHZhciByZW1DYWNoZSA9IHRydWU7XG4gICAgICBmb3IgKGk9MDsgaTxIb3dsZXIuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChIb3dsZXIuX2hvd2xzW2ldLl9zcmMgPT09IHNlbGYuX3NyYyB8fCBzZWxmLl9zcmMuaW5kZXhPZihIb3dsZXIuX2hvd2xzW2ldLl9zcmMpID49IDApIHtcbiAgICAgICAgICByZW1DYWNoZSA9IGZhbHNlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChjYWNoZSAmJiByZW1DYWNoZSkge1xuICAgICAgICBkZWxldGUgY2FjaGVbc2VsZi5fc3JjXTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgZ2xvYmFsIGVycm9ycy5cbiAgICAgIEhvd2xlci5ub0F1ZGlvID0gZmFsc2U7XG5cbiAgICAgIC8vIENsZWFyIG91dCBgc2VsZmAuXG4gICAgICBzZWxmLl9zdGF0ZSA9ICd1bmxvYWRlZCc7XG4gICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgIHNlbGYgPSBudWxsO1xuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50LlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byBjYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgbGlzdGVuIHRvIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgb25jZSAgKElOVEVSTkFMKSBNYXJrcyBldmVudCB0byBmaXJlIG9ubHkgb25jZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9uOiBmdW5jdGlvbihldmVudCwgZm4sIGlkLCBvbmNlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcblxuICAgICAgaWYgKHR5cGVvZiBmbiA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICBldmVudHMucHVzaChvbmNlID8ge2lkOiBpZCwgZm46IGZuLCBvbmNlOiBvbmNlfSA6IHtpZDogaWQsIGZuOiBmbn0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmVtb3ZlIGEgY3VzdG9tIGV2ZW50LiBDYWxsIHdpdGhvdXQgcGFyYW1ldGVycyB0byByZW1vdmUgYWxsIGV2ZW50cy5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gcmVtb3ZlLiBMZWF2ZSBlbXB0eSB0byByZW1vdmUgYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgcmVtb3ZlIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9mZjogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG4gICAgICB2YXIgaSA9IDA7XG5cbiAgICAgIC8vIEFsbG93IHBhc3NpbmcganVzdCBhbiBldmVudCBhbmQgSUQuXG4gICAgICBpZiAodHlwZW9mIGZuID09PSAnbnVtYmVyJykge1xuICAgICAgICBpZCA9IGZuO1xuICAgICAgICBmbiA9IG51bGw7XG4gICAgICB9XG5cbiAgICAgIGlmIChmbiB8fCBpZCkge1xuICAgICAgICAvLyBMb29wIHRocm91Z2ggZXZlbnQgc3RvcmUgYW5kIHJlbW92ZSB0aGUgcGFzc2VkIGZ1bmN0aW9uLlxuICAgICAgICBmb3IgKGk9MDsgaTxldmVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICB2YXIgaXNJZCA9IChpZCA9PT0gZXZlbnRzW2ldLmlkKTtcbiAgICAgICAgICBpZiAoZm4gPT09IGV2ZW50c1tpXS5mbiAmJiBpc0lkIHx8ICFmbiAmJiBpc0lkKSB7XG4gICAgICAgICAgICBldmVudHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2ZW50KSB7XG4gICAgICAgIC8vIENsZWFyIG91dCBhbGwgZXZlbnRzIG9mIHRoaXMgdHlwZS5cbiAgICAgICAgc2VsZlsnX29uJyArIGV2ZW50XSA9IFtdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ2xlYXIgb3V0IGFsbCBldmVudHMgb2YgZXZlcnkgdHlwZS5cbiAgICAgICAgdmFyIGtleXMgPSBPYmplY3Qua2V5cyhzZWxmKTtcbiAgICAgICAgZm9yIChpPTA7IGk8a2V5cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICgoa2V5c1tpXS5pbmRleE9mKCdfb24nKSA9PT0gMCkgJiYgQXJyYXkuaXNBcnJheShzZWxmW2tleXNbaV1dKSkge1xuICAgICAgICAgICAgc2VsZltrZXlzW2ldXSA9IFtdO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50IGFuZCByZW1vdmUgaXQgb25jZSBmaXJlZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gY2FsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IGxpc3RlbiB0byBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvbmNlOiBmdW5jdGlvbihldmVudCwgZm4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYub24oZXZlbnQsIGZuLCBpZCwgMSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBFbWl0IGFsbCBldmVudHMgb2YgYSBzcGVjaWZpYyB0eXBlIGFuZCBwYXNzIHRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9IGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgICBTb3VuZCBJRC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IG1zZyAgIE1lc3NhZ2UgdG8gZ28gd2l0aCBldmVudC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbWl0OiBmdW5jdGlvbihldmVudCwgaWQsIG1zZykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBldmVudCBzdG9yZSBhbmQgZmlyZSBhbGwgZnVuY3Rpb25zLlxuICAgICAgZm9yICh2YXIgaT1ldmVudHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICAvLyBPbmx5IGZpcmUgdGhlIGxpc3RlbmVyIGlmIHRoZSBjb3JyZWN0IElEIGlzIHVzZWQuXG4gICAgICAgIGlmICghZXZlbnRzW2ldLmlkIHx8IGV2ZW50c1tpXS5pZCA9PT0gaWQgfHwgZXZlbnQgPT09ICdsb2FkJykge1xuICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oZm4pIHtcbiAgICAgICAgICAgIGZuLmNhbGwodGhpcywgaWQsIG1zZyk7XG4gICAgICAgICAgfS5iaW5kKHNlbGYsIGV2ZW50c1tpXS5mbiksIDApO1xuXG4gICAgICAgICAgLy8gSWYgdGhpcyBldmVudCB3YXMgc2V0dXAgd2l0aCBgb25jZWAsIHJlbW92ZSBpdC5cbiAgICAgICAgICBpZiAoZXZlbnRzW2ldLm9uY2UpIHtcbiAgICAgICAgICAgIHNlbGYub2ZmKGV2ZW50LCBldmVudHNbaV0uZm4sIGV2ZW50c1tpXS5pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFBhc3MgdGhlIGV2ZW50IHR5cGUgaW50byBsb2FkIHF1ZXVlIHNvIHRoYXQgaXQgY2FuIGNvbnRpbnVlIHN0ZXBwaW5nLlxuICAgICAgc2VsZi5fbG9hZFF1ZXVlKGV2ZW50KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFF1ZXVlIG9mIGFjdGlvbnMgaW5pdGlhdGVkIGJlZm9yZSB0aGUgc291bmQgaGFzIGxvYWRlZC5cbiAgICAgKiBUaGVzZSB3aWxsIGJlIGNhbGxlZCBpbiBzZXF1ZW5jZSwgd2l0aCB0aGUgbmV4dCBvbmx5IGZpcmluZ1xuICAgICAqIGFmdGVyIHRoZSBwcmV2aW91cyBoYXMgZmluaXNoZWQgZXhlY3V0aW5nIChldmVuIGlmIGFzeW5jIGxpa2UgcGxheSkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfbG9hZFF1ZXVlOiBmdW5jdGlvbihldmVudCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoc2VsZi5fcXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICB2YXIgdGFzayA9IHNlbGYuX3F1ZXVlWzBdO1xuXG4gICAgICAgIC8vIFJlbW92ZSB0aGlzIHRhc2sgaWYgYSBtYXRjaGluZyBldmVudCB3YXMgcGFzc2VkLlxuICAgICAgICBpZiAodGFzay5ldmVudCA9PT0gZXZlbnQpIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5zaGlmdCgpO1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUnVuIHRoZSB0YXNrIGlmIG5vIGV2ZW50IHR5cGUgaXMgcGFzc2VkLlxuICAgICAgICBpZiAoIWV2ZW50KSB7XG4gICAgICAgICAgdGFzay5hY3Rpb24oKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRmlyZWQgd2hlbiBwbGF5YmFjayBlbmRzIGF0IHRoZSBlbmQgb2YgdGhlIGR1cmF0aW9uLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbmRlZDogZnVuY3Rpb24oc291bmQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzcHJpdGUgPSBzb3VuZC5fc3ByaXRlO1xuXG4gICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgSUUgYW5kIHRoZXJlIHdhcyBuZXR3b3JrIGxhdGVuY3kgd2UgbWF5IGJlIGNsaXBwaW5nXG4gICAgICAvLyBhdWRpbyBiZWZvcmUgaXQgY29tcGxldGVzIHBsYXlpbmcuIExldHMgY2hlY2sgdGhlIG5vZGUgdG8gbWFrZSBzdXJlIGl0XG4gICAgICAvLyBiZWxpZXZlcyBpdCBoYXMgY29tcGxldGVkLCBiZWZvcmUgZW5kaW5nIHRoZSBwbGF5YmFjay5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9ub2RlLnBhdXNlZCAmJiAhc291bmQuX25vZGUuZW5kZWQgJiYgc291bmQuX25vZGUuY3VycmVudFRpbWUgPCBzb3VuZC5fc3RvcCkge1xuICAgICAgICBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCAxMDApO1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gU2hvdWxkIHRoaXMgc291bmQgbG9vcD9cbiAgICAgIHZhciBsb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuXG4gICAgICAvLyBGaXJlIHRoZSBlbmRlZCBldmVudC5cbiAgICAgIHNlbGYuX2VtaXQoJ2VuZCcsIHNvdW5kLl9pZCk7XG5cbiAgICAgIC8vIFJlc3RhcnQgdGhlIHBsYXliYWNrIGZvciBIVE1MNSBBdWRpbyBsb29wLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBsb29wKSB7XG4gICAgICAgIHNlbGYuc3RvcChzb3VuZC5faWQsIHRydWUpLnBsYXkoc291bmQuX2lkKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVzdGFydCB0aGlzIHRpbWVyIGlmIG9uIGEgV2ViIEF1ZGlvIGxvb3AuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgbG9vcCkge1xuICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgdmFyIHRpbWVvdXQgPSAoKHNvdW5kLl9zdG9wIC0gc291bmQuX3N0YXJ0KSAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgfVxuXG4gICAgICAvLyBNYXJrIHRoZSBub2RlIGFzIHBhdXNlZC5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuXG4gICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG5cbiAgICAgICAgLy8gQXR0ZW1wdCB0byBhdXRvLXN1c3BlbmQgQXVkaW9Db250ZXh0IGlmIG5vIHNvdW5kcyBhcmUgc3RpbGwgcGxheWluZy5cbiAgICAgICAgSG93bGVyLl9hdXRvU3VzcGVuZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBXaGVuIHVzaW5nIGEgc3ByaXRlLCBlbmQgdGhlIHRyYWNrLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzZWxmLnN0b3Aoc291bmQuX2lkLCB0cnVlKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENsZWFyIHRoZSBlbmQgdGltZXIgZm9yIGEgc291bmQgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfY2xlYXJUaW1lcjogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHNlbGYuX2VuZFRpbWVyc1tpZF0pIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIHRpbWVvdXQgb3IgcmVtb3ZlIHRoZSBlbmRlZCBsaXN0ZW5lci5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLl9lbmRUaW1lcnNbaWRdICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX2VuZFRpbWVyc1tpZF0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tpZF0sIGZhbHNlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBkZWxldGUgc2VsZi5fZW5kVGltZXJzW2lkXTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiB0aGUgc291bmQgaWRlbnRpZmllZCBieSB0aGlzIElELCBvciByZXR1cm4gbnVsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFNvdW5kIElEXG4gICAgICogQHJldHVybiB7T2JqZWN0fSAgICBTb3VuZCBvYmplY3Qgb3IgbnVsbC5cbiAgICAgKi9cbiAgICBfc291bmRCeUlkOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgZmluZCB0aGUgb25lIHdpdGggdGhpcyBJRC5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKGlkID09PSBzZWxmLl9zb3VuZHNbaV0uX2lkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX3NvdW5kc1tpXTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIGFuIGluYWN0aXZlIHNvdW5kIGZyb20gdGhlIHBvb2wgb3IgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH0gU291bmQgcGxheWJhY2sgb2JqZWN0LlxuICAgICAqL1xuICAgIF9pbmFjdGl2ZVNvdW5kOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgc2VsZi5fZHJhaW4oKTtcblxuICAgICAgLy8gRmluZCB0aGUgZmlyc3QgaW5hY3RpdmUgbm9kZSB0byByZWN5Y2xlLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9zb3VuZHNbaV0ucmVzZXQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpbmFjdGl2ZSBub2RlIHdhcyBmb3VuZCwgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgIHJldHVybiBuZXcgU291bmQoc2VsZik7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIERyYWluIGV4Y2VzcyBpbmFjdGl2ZSBzb3VuZHMgZnJvbSB0aGUgcG9vbC5cbiAgICAgKi9cbiAgICBfZHJhaW46IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGxpbWl0ID0gc2VsZi5fcG9vbDtcbiAgICAgIHZhciBjbnQgPSAwO1xuICAgICAgdmFyIGkgPSAwO1xuXG4gICAgICAvLyBJZiB0aGVyZSBhcmUgbGVzcyBzb3VuZHMgdGhhbiB0aGUgbWF4IHBvb2wgc2l6ZSwgd2UgYXJlIGRvbmUuXG4gICAgICBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCA8IGxpbWl0KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ291bnQgdGhlIG51bWJlciBvZiBpbmFjdGl2ZSBzb3VuZHMuXG4gICAgICBmb3IgKGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICBjbnQrKztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBSZW1vdmUgZXhjZXNzIGluYWN0aXZlIHNvdW5kcywgZ29pbmcgaW4gcmV2ZXJzZSBvcmRlci5cbiAgICAgIGZvciAoaT1zZWxmLl9zb3VuZHMubGVuZ3RoIC0gMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIGlmIChjbnQgPD0gbGltaXQpIHtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIC8vIERpc2Nvbm5lY3QgdGhlIGF1ZGlvIHNvdXJjZSB3aGVuIHVzaW5nIFdlYiBBdWRpby5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc2VsZi5fc291bmRzW2ldLl9ub2RlKSB7XG4gICAgICAgICAgICBzZWxmLl9zb3VuZHNbaV0uX25vZGUuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBSZW1vdmUgc291bmRzIHVudGlsIHdlIGhhdmUgdGhlIHBvb2wgc2l6ZS5cbiAgICAgICAgICBzZWxmLl9zb3VuZHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNudC0tO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCBhbGwgSUQncyBmcm9tIHRoZSBzb3VuZHMgcG9vbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIE9ubHkgcmV0dXJuIG9uZSBJRCBpZiBvbmUgaXMgcGFzc2VkLlxuICAgICAqIEByZXR1cm4ge0FycmF5fSAgICBBcnJheSBvZiBJRHMuXG4gICAgICovXG4gICAgX2dldFNvdW5kSWRzOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICB2YXIgaWRzID0gW107XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZHMucHVzaChzZWxmLl9zb3VuZHNbaV0uX2lkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBpZHM7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gW2lkXTtcbiAgICAgIH1cbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTG9hZCB0aGUgc291bmQgYmFjayBpbnRvIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9yZWZyZXNoQnVmZmVyOiBmdW5jdGlvbihzb3VuZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgYnVmZmVyIHNvdXJjZSBmb3IgcGxheWJhY2suXG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UgPSBIb3dsZXIuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmJ1ZmZlciA9IGNhY2hlW3NlbGYuX3NyY107XG5cbiAgICAgIC8vIENvbm5lY3QgdG8gdGhlIGNvcnJlY3Qgbm9kZS5cbiAgICAgIGlmIChzb3VuZC5fcGFubmVyKSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5jb25uZWN0KHNvdW5kLl9wYW5uZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmNvbm5lY3Qoc291bmQuX25vZGUpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZXR1cCBsb29waW5nIGFuZCBwbGF5YmFjayByYXRlLlxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3AgPSBzb3VuZC5fbG9vcDtcbiAgICAgIGlmIChzb3VuZC5fbG9vcCkge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3AgfHwgMDtcbiAgICAgIH1cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5wbGF5YmFja1JhdGUuc2V0VmFsdWVBdFRpbWUoc291bmQuX3JhdGUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUHJldmVudCBtZW1vcnkgbGVha3MgYnkgY2xlYW5pbmcgdXAgdGhlIGJ1ZmZlciBzb3VyY2UgYWZ0ZXIgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBub2RlIFNvdW5kJ3MgYXVkaW8gbm9kZSBjb250YWluaW5nIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2NsZWFuQnVmZmVyOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgaXNJT1MgPSBIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci52ZW5kb3IuaW5kZXhPZignQXBwbGUnKSA+PSAwO1xuXG4gICAgICBpZiAoIW5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICBpZiAoSG93bGVyLl9zY3JhdGNoQnVmZmVyICYmIG5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIG5vZGUuYnVmZmVyU291cmNlLm9uZW5kZWQgPSBudWxsO1xuICAgICAgICBub2RlLmJ1ZmZlclNvdXJjZS5kaXNjb25uZWN0KDApO1xuICAgICAgICBpZiAoaXNJT1MpIHtcbiAgICAgICAgICB0cnkgeyBub2RlLmJ1ZmZlclNvdXJjZS5idWZmZXIgPSBIb3dsZXIuX3NjcmF0Y2hCdWZmZXI7IH0gY2F0Y2goZSkge31cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgbm9kZS5idWZmZXJTb3VyY2UgPSBudWxsO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU2V0IHRoZSBzb3VyY2UgdG8gYSAwLXNlY29uZCBzaWxlbmNlIHRvIHN0b3AgYW55IGRvd25sb2FkaW5nIChleGNlcHQgaW4gSUUpLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbm9kZSBBdWRpbyBub2RlIHRvIGNsZWFyLlxuICAgICAqL1xuICAgIF9jbGVhclNvdW5kOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgY2hlY2tJRSA9IC9NU0lFIHxUcmlkZW50XFwvLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnVzZXJBZ2VudCk7XG4gICAgICBpZiAoIWNoZWNrSUUpIHtcbiAgICAgICAgbm9kZS5zcmMgPSAnZGF0YTphdWRpby93YXY7YmFzZTY0LFVrbEdSaWdBQUFCWFFWWkZabTEwSUJJQUFBQUJBQUVBUkt3QUFJaFlBUUFDQUJBQUFBQmtZWFJoQWdBQUFBRUEnO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIFNldHVwIHRoZSBzb3VuZCBvYmplY3QsIHdoaWNoIGVhY2ggbm9kZSBhdHRhY2hlZCB0byBhIEhvd2wgZ3JvdXAgaXMgY29udGFpbmVkIGluLlxuICAgKiBAcGFyYW0ge09iamVjdH0gaG93bCBUaGUgSG93bCBwYXJlbnQgZ3JvdXAuXG4gICAqL1xuICB2YXIgU291bmQgPSBmdW5jdGlvbihob3dsKSB7XG4gICAgdGhpcy5fcGFyZW50ID0gaG93bDtcbiAgICB0aGlzLmluaXQoKTtcbiAgfTtcbiAgU291bmQucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgYSBuZXcgU291bmQgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdGhlIGRlZmF1bHQgcGFyYW1ldGVycy5cbiAgICAgIHNlbGYuX211dGVkID0gcGFyZW50Ll9tdXRlZDtcbiAgICAgIHNlbGYuX2xvb3AgPSBwYXJlbnQuX2xvb3A7XG4gICAgICBzZWxmLl92b2x1bWUgPSBwYXJlbnQuX3ZvbHVtZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBwYXJlbnQuX3JhdGU7XG4gICAgICBzZWxmLl9zZWVrID0gMDtcbiAgICAgIHNlbGYuX3BhdXNlZCA9IHRydWU7XG4gICAgICBzZWxmLl9lbmRlZCA9IHRydWU7XG4gICAgICBzZWxmLl9zcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgLy8gR2VuZXJhdGUgYSB1bmlxdWUgSUQgZm9yIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9pZCA9ICsrSG93bGVyLl9jb3VudGVyO1xuXG4gICAgICAvLyBBZGQgaXRzZWxmIHRvIHRoZSBwYXJlbnQncyBwb29sLlxuICAgICAgcGFyZW50Ll9zb3VuZHMucHVzaChzZWxmKTtcblxuICAgICAgLy8gQ3JlYXRlIHRoZSBuZXcgbm9kZS5cbiAgICAgIHNlbGYuY3JlYXRlKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDcmVhdGUgYW5kIHNldHVwIGEgbmV3IHNvdW5kIG9iamVjdCwgd2hldGhlciBIVE1MNSBBdWRpbyBvciBXZWIgQXVkaW8uXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgY3JlYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG4gICAgICB2YXIgdm9sdW1lID0gKEhvd2xlci5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQgfHwgc2VsZi5fcGFyZW50Ll9tdXRlZCkgPyAwIDogc2VsZi5fdm9sdW1lO1xuXG4gICAgICBpZiAocGFyZW50Ll93ZWJBdWRpbykge1xuICAgICAgICAvLyBDcmVhdGUgdGhlIGdhaW4gbm9kZSBmb3IgY29udHJvbGxpbmcgdm9sdW1lICh0aGUgc291cmNlIHdpbGwgY29ubmVjdCB0byB0aGlzKS5cbiAgICAgICAgc2VsZi5fbm9kZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVHYWluID09PSAndW5kZWZpbmVkJykgPyBIb3dsZXIuY3R4LmNyZWF0ZUdhaW5Ob2RlKCkgOiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc2VsZi5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNlbGYuX25vZGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fbm9kZS5jb25uZWN0KEhvd2xlci5tYXN0ZXJHYWluKTtcbiAgICAgIH0gZWxzZSBpZiAoIUhvd2xlci5ub0F1ZGlvKSB7XG4gICAgICAgIC8vIEdldCBhbiB1bmxvY2tlZCBBdWRpbyBvYmplY3QgZnJvbSB0aGUgcG9vbC5cbiAgICAgICAgc2VsZi5fbm9kZSA9IEhvd2xlci5fb2J0YWluSHRtbDVBdWRpbygpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgZXJyb3JzIChodHRwOi8vZGV2LnczLm9yZy9odG1sNS9zcGVjLWF1dGhvci12aWV3L3NwZWMuaHRtbCNtZWRpYWVycm9yKS5cbiAgICAgICAgc2VsZi5fZXJyb3JGbiA9IHNlbGYuX2Vycm9yTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIHNlbGYuX2Vycm9yRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yICdjYW5wbGF5dGhyb3VnaCcgZXZlbnQgdG8gbGV0IHVzIGtub3cgdGhlIHNvdW5kIGlzIHJlYWR5LlxuICAgICAgICBzZWxmLl9sb2FkRm4gPSBzZWxmLl9sb2FkTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzZWxmLl9sb2FkRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yIHRoZSAnZW5kZWQnIGV2ZW50IG9uIHRoZSBzb3VuZCB0byBhY2NvdW50IGZvciBlZGdlLWNhc2Ugd2hlcmVcbiAgICAgICAgLy8gYSBmaW5pdGUgc291bmQgaGFzIGEgZHVyYXRpb24gb2YgSW5maW5pdHkuXG4gICAgICAgIHNlbGYuX2VuZEZuID0gc2VsZi5fZW5kTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gU2V0dXAgdGhlIG5ldyBhdWRpbyBub2RlLlxuICAgICAgICBzZWxmLl9ub2RlLnNyYyA9IHBhcmVudC5fc3JjO1xuICAgICAgICBzZWxmLl9ub2RlLnByZWxvYWQgPSBwYXJlbnQuX3ByZWxvYWQgPT09IHRydWUgPyAnYXV0bycgOiBwYXJlbnQuX3ByZWxvYWQ7XG4gICAgICAgIHNlbGYuX25vZGUudm9sdW1lID0gdm9sdW1lICogSG93bGVyLnZvbHVtZSgpO1xuXG4gICAgICAgIC8vIEJlZ2luIGxvYWRpbmcgdGhlIHNvdXJjZS5cbiAgICAgICAgc2VsZi5fbm9kZS5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXNldCB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kIHRvIHRoZSBvcmlnaW5hbCBzdGF0ZSAoZm9yIHJlY3ljbGUpLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIHJlc2V0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJlc2V0IGFsbCBvZiB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fbXV0ZWQgPSBwYXJlbnQuX211dGVkO1xuICAgICAgc2VsZi5fbG9vcCA9IHBhcmVudC5fbG9vcDtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IHBhcmVudC5fdm9sdW1lO1xuICAgICAgc2VsZi5fcmF0ZSA9IHBhcmVudC5fcmF0ZTtcbiAgICAgIHNlbGYuX3NlZWsgPSAwO1xuICAgICAgc2VsZi5fcmF0ZVNlZWsgPSAwO1xuICAgICAgc2VsZi5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX2VuZGVkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAvLyBHZW5lcmF0ZSBhIG5ldyBJRCBzbyB0aGF0IGl0IGlzbid0IGNvbmZ1c2VkIHdpdGggdGhlIHByZXZpb3VzIHNvdW5kLlxuICAgICAgc2VsZi5faWQgPSArK0hvd2xlci5fY291bnRlcjtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGVycm9yIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9lcnJvckxpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gRmlyZSBhbiBlcnJvciBldmVudCBhbmQgcGFzcyBiYWNrIHRoZSBjb2RlLlxuICAgICAgc2VsZi5fcGFyZW50Ll9lbWl0KCdsb2FkZXJyb3InLCBzZWxmLl9pZCwgc2VsZi5fbm9kZS5lcnJvciA/IHNlbGYuX25vZGUuZXJyb3IuY29kZSA6IDApO1xuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc2VsZi5fZXJyb3JGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBjYW5wbGF5dGhyb3VnaCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfbG9hZExpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJvdW5kIHVwIHRoZSBkdXJhdGlvbiB0byBhY2NvdW50IGZvciB0aGUgbG93ZXIgcHJlY2lzaW9uIGluIEhUTUw1IEF1ZGlvLlxuICAgICAgcGFyZW50Ll9kdXJhdGlvbiA9IE1hdGguY2VpbChzZWxmLl9ub2RlLmR1cmF0aW9uICogMTApIC8gMTA7XG5cbiAgICAgIC8vIFNldHVwIGEgc3ByaXRlIGlmIG5vbmUgaXMgZGVmaW5lZC5cbiAgICAgIGlmIChPYmplY3Qua2V5cyhwYXJlbnQuX3Nwcml0ZSkubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHBhcmVudC5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHBhcmVudC5fZHVyYXRpb24gKiAxMDAwXX07XG4gICAgICB9XG5cbiAgICAgIGlmIChwYXJlbnQuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgICBwYXJlbnQuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICAgIHBhcmVudC5fZW1pdCgnbG9hZCcpO1xuICAgICAgICBwYXJlbnQuX2xvYWRRdWV1ZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNlbGYuX2xvYWRGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBlbmRlZCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfZW5kTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gT25seSBoYW5kbGUgdGhlIGBlbmRlZGBgIGV2ZW50IGlmIHRoZSBkdXJhdGlvbiBpcyBJbmZpbml0eS5cbiAgICAgIGlmIChwYXJlbnQuX2R1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHBhcmVudCBkdXJhdGlvbiB0byBtYXRjaCB0aGUgcmVhbCBhdWRpbyBkdXJhdGlvbi5cbiAgICAgICAgLy8gUm91bmQgdXAgdGhlIGR1cmF0aW9uIHRvIGFjY291bnQgZm9yIHRoZSBsb3dlciBwcmVjaXNpb24gaW4gSFRNTDUgQXVkaW8uXG4gICAgICAgIHBhcmVudC5fZHVyYXRpb24gPSBNYXRoLmNlaWwoc2VsZi5fbm9kZS5kdXJhdGlvbiAqIDEwKSAvIDEwO1xuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgc3ByaXRlIHRoYXQgY29ycmVzcG9uZHMgdG8gdGhlIHJlYWwgZHVyYXRpb24uXG4gICAgICAgIGlmIChwYXJlbnQuX3Nwcml0ZS5fX2RlZmF1bHRbMV0gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgcGFyZW50Ll9zcHJpdGUuX19kZWZhdWx0WzFdID0gcGFyZW50Ll9kdXJhdGlvbiAqIDEwMDA7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSdW4gdGhlIHJlZ3VsYXIgZW5kZWQgbWV0aG9kLlxuICAgICAgICBwYXJlbnQuX2VuZGVkKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIgc2luY2UgdGhlIGR1cmF0aW9uIGlzIG5vdyBjb3JyZWN0LlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG4gICAgfVxuICB9O1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICB2YXIgY2FjaGUgPSB7fTtcblxuICAvKipcbiAgICogQnVmZmVyIGEgc291bmQgZnJvbSBVUkwsIERhdGEgVVJJIG9yIGNhY2hlIGFuZCBkZWNvZGUgdG8gYXVkaW8gc291cmNlIChXZWIgQXVkaW8gQVBJKS5cbiAgICogQHBhcmFtICB7SG93bH0gc2VsZlxuICAgKi9cbiAgdmFyIGxvYWRCdWZmZXIgPSBmdW5jdGlvbihzZWxmKSB7XG4gICAgdmFyIHVybCA9IHNlbGYuX3NyYztcblxuICAgIC8vIENoZWNrIGlmIHRoZSBidWZmZXIgaGFzIGFscmVhZHkgYmVlbiBjYWNoZWQgYW5kIHVzZSBpdCBpbnN0ZWFkLlxuICAgIGlmIChjYWNoZVt1cmxdKSB7XG4gICAgICAvLyBTZXQgdGhlIGR1cmF0aW9uIGZyb20gdGhlIGNhY2hlLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSBjYWNoZVt1cmxdLmR1cmF0aW9uO1xuXG4gICAgICAvLyBMb2FkIHRoZSBzb3VuZCBpbnRvIHRoaXMgSG93bC5cbiAgICAgIGxvYWRTb3VuZChzZWxmKTtcblxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICgvXmRhdGE6W147XSs7YmFzZTY0LC8udGVzdCh1cmwpKSB7XG4gICAgICAvLyBEZWNvZGUgdGhlIGJhc2U2NCBkYXRhIFVSSSB3aXRob3V0IFhIUiwgc2luY2Ugc29tZSBicm93c2VycyBkb24ndCBzdXBwb3J0IGl0LlxuICAgICAgdmFyIGRhdGEgPSBhdG9iKHVybC5zcGxpdCgnLCcpWzFdKTtcbiAgICAgIHZhciBkYXRhVmlldyA9IG5ldyBVaW50OEFycmF5KGRhdGEubGVuZ3RoKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxkYXRhLmxlbmd0aDsgKytpKSB7XG4gICAgICAgIGRhdGFWaWV3W2ldID0gZGF0YS5jaGFyQ29kZUF0KGkpO1xuICAgICAgfVxuXG4gICAgICBkZWNvZGVBdWRpb0RhdGEoZGF0YVZpZXcuYnVmZmVyLCBzZWxmKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTG9hZCB0aGUgYnVmZmVyIGZyb20gdGhlIFVSTC5cbiAgICAgIHZhciB4aHIgPSBuZXcgWE1MSHR0cFJlcXVlc3QoKTtcbiAgICAgIHhoci5vcGVuKHNlbGYuX3hoci5tZXRob2QsIHVybCwgdHJ1ZSk7XG4gICAgICB4aHIud2l0aENyZWRlbnRpYWxzID0gc2VsZi5feGhyLndpdGhDcmVkZW50aWFscztcbiAgICAgIHhoci5yZXNwb25zZVR5cGUgPSAnYXJyYXlidWZmZXInO1xuXG4gICAgICAvLyBBcHBseSBhbnkgY3VzdG9tIGhlYWRlcnMgdG8gdGhlIHJlcXVlc3QuXG4gICAgICBpZiAoc2VsZi5feGhyLmhlYWRlcnMpIHtcbiAgICAgICAgT2JqZWN0LmtleXMoc2VsZi5feGhyLmhlYWRlcnMpLmZvckVhY2goZnVuY3Rpb24oa2V5KSB7XG4gICAgICAgICAgeGhyLnNldFJlcXVlc3RIZWFkZXIoa2V5LCBzZWxmLl94aHIuaGVhZGVyc1trZXldKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHhoci5vbmxvYWQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGdldCBhIHN1Y2Nlc3NmdWwgcmVzcG9uc2UgYmFjay5cbiAgICAgICAgdmFyIGNvZGUgPSAoeGhyLnN0YXR1cyArICcnKVswXTtcbiAgICAgICAgaWYgKGNvZGUgIT09ICcwJyAmJiBjb2RlICE9PSAnMicgJiYgY29kZSAhPT0gJzMnKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0ZhaWxlZCBsb2FkaW5nIGF1ZGlvIGZpbGUgd2l0aCBzdGF0dXM6ICcgKyB4aHIuc3RhdHVzICsgJy4nKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBkZWNvZGVBdWRpb0RhdGEoeGhyLnJlc3BvbnNlLCBzZWxmKTtcbiAgICAgIH07XG4gICAgICB4aHIub25lcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBJZiB0aGVyZSBpcyBhbiBlcnJvciwgc3dpdGNoIHRvIEhUTUw1IEF1ZGlvLlxuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLl9odG1sNSA9IHRydWU7XG4gICAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgICAgICBkZWxldGUgY2FjaGVbdXJsXTtcbiAgICAgICAgICBzZWxmLmxvYWQoKTtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNhZmVYaHJTZW5kKHhocik7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZW5kIHRoZSBYSFIgcmVxdWVzdCB3cmFwcGVkIGluIGEgdHJ5L2NhdGNoLlxuICAgKiBAcGFyYW0gIHtPYmplY3R9IHhociBYSFIgdG8gc2VuZC5cbiAgICovXG4gIHZhciBzYWZlWGhyU2VuZCA9IGZ1bmN0aW9uKHhocikge1xuICAgIHRyeSB7XG4gICAgICB4aHIuc2VuZCgpO1xuICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgIHhoci5vbmVycm9yKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBEZWNvZGUgYXVkaW8gZGF0YSBmcm9tIGFuIGFycmF5IGJ1ZmZlci5cbiAgICogQHBhcmFtICB7QXJyYXlCdWZmZXJ9IGFycmF5YnVmZmVyIFRoZSBhdWRpbyBkYXRhLlxuICAgKiBAcGFyYW0gIHtIb3dsfSAgICAgICAgc2VsZlxuICAgKi9cbiAgdmFyIGRlY29kZUF1ZGlvRGF0YSA9IGZ1bmN0aW9uKGFycmF5YnVmZmVyLCBzZWxmKSB7XG4gICAgLy8gRmlyZSBhIGxvYWQgZXJyb3IgaWYgc29tZXRoaW5nIGJyb2tlLlxuICAgIHZhciBlcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0RlY29kaW5nIGF1ZGlvIGRhdGEgZmFpbGVkLicpO1xuICAgIH07XG5cbiAgICAvLyBMb2FkIHRoZSBzb3VuZCBvbiBzdWNjZXNzLlxuICAgIHZhciBzdWNjZXNzID0gZnVuY3Rpb24oYnVmZmVyKSB7XG4gICAgICBpZiAoYnVmZmVyICYmIHNlbGYuX3NvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNhY2hlW3NlbGYuX3NyY10gPSBidWZmZXI7XG4gICAgICAgIGxvYWRTb3VuZChzZWxmLCBidWZmZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZXJyb3IoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgLy8gRGVjb2RlIHRoZSBidWZmZXIgaW50byBhbiBhdWRpbyBzb3VyY2UuXG4gICAgaWYgKHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YS5sZW5ndGggPT09IDEpIHtcbiAgICAgIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhKGFycmF5YnVmZmVyKS50aGVuKHN1Y2Nlc3MpLmNhdGNoKGVycm9yKTtcbiAgICB9IGVsc2Uge1xuICAgICAgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyYXlidWZmZXIsIHN1Y2Nlc3MsIGVycm9yKTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogU291bmQgaXMgbm93IGxvYWRlZCwgc28gZmluaXNoIHNldHRpbmcgZXZlcnl0aGluZyB1cCBhbmQgZmlyZSB0aGUgbG9hZGVkIGV2ZW50LlxuICAgKiBAcGFyYW0gIHtIb3dsfSBzZWxmXG4gICAqIEBwYXJhbSAge09iamVjdH0gYnVmZmVyIFRoZSBkZWNvZGVkIGJ1ZmZlciBzb3VuZCBzb3VyY2UuXG4gICAqL1xuICB2YXIgbG9hZFNvdW5kID0gZnVuY3Rpb24oc2VsZiwgYnVmZmVyKSB7XG4gICAgLy8gU2V0IHRoZSBkdXJhdGlvbi5cbiAgICBpZiAoYnVmZmVyICYmICFzZWxmLl9kdXJhdGlvbikge1xuICAgICAgc2VsZi5fZHVyYXRpb24gPSBidWZmZXIuZHVyYXRpb247XG4gICAgfVxuXG4gICAgLy8gU2V0dXAgYSBzcHJpdGUgaWYgbm9uZSBpcyBkZWZpbmVkLlxuICAgIGlmIChPYmplY3Qua2V5cyhzZWxmLl9zcHJpdGUpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgc2VsZi5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHNlbGYuX2R1cmF0aW9uICogMTAwMF19O1xuICAgIH1cblxuICAgIC8vIEZpcmUgdGhlIGxvYWRlZCBldmVudC5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZCcpO1xuICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZXR1cCB0aGUgYXVkaW8gY29udGV4dCB3aGVuIGF2YWlsYWJsZSwgb3Igc3dpdGNoIHRvIEhUTUw1IEF1ZGlvIG1vZGUuXG4gICAqL1xuICB2YXIgc2V0dXBBdWRpb0NvbnRleHQgPSBmdW5jdGlvbigpIHtcbiAgICAvLyBJZiB3ZSBoYXZlIGFscmVhZHkgZGV0ZWN0ZWQgdGhhdCBXZWIgQXVkaW8gaXNuJ3Qgc3VwcG9ydGVkLCBkb24ndCBydW4gdGhpcyBzdGVwIGFnYWluLlxuICAgIGlmICghSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvIGFuZCBzZXR1cCB0aGUgQXVkaW9Db250ZXh0IGlmIHdlIGFyZS5cbiAgICB0cnkge1xuICAgICAgaWYgKHR5cGVvZiBBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgQXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiB3ZWJraXRBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgd2Via2l0QXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0gY2F0Y2goZSkge1xuICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgYXVkaW8gY29udGV4dCBjcmVhdGlvbiBzdGlsbCBmYWlsZWQsIHNldCB1c2luZyB3ZWIgYXVkaW8gdG8gZmFsc2UuXG4gICAgaWYgKCFIb3dsZXIuY3R4KSB7XG4gICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGEgd2VidmlldyBpcyBiZWluZyB1c2VkIG9uIGlPUzggb3IgZWFybGllciAocmF0aGVyIHRoYW4gdGhlIGJyb3dzZXIpLlxuICAgIC8vIElmIGl0IGlzLCBkaXNhYmxlIFdlYiBBdWRpbyBhcyBpdCBjYXVzZXMgY3Jhc2hpbmcuXG4gICAgdmFyIGlPUyA9ICgvaVAoaG9uZXxvZHxhZCkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IucGxhdGZvcm0pKTtcbiAgICB2YXIgYXBwVmVyc2lvbiA9IEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLmFwcFZlcnNpb24ubWF0Y2goL09TIChcXGQrKV8oXFxkKylfPyhcXGQrKT8vKTtcbiAgICB2YXIgdmVyc2lvbiA9IGFwcFZlcnNpb24gPyBwYXJzZUludChhcHBWZXJzaW9uWzFdLCAxMCkgOiBudWxsO1xuICAgIGlmIChpT1MgJiYgdmVyc2lvbiAmJiB2ZXJzaW9uIDwgOSkge1xuICAgICAgdmFyIHNhZmFyaSA9IC9zYWZhcmkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudXNlckFnZW50LnRvTG93ZXJDYXNlKCkpO1xuICAgICAgaWYgKEhvd2xlci5fbmF2aWdhdG9yICYmICFzYWZhcmkpIHtcbiAgICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgYW5kIGV4cG9zZSB0aGUgbWFzdGVyIEdhaW5Ob2RlIHdoZW4gdXNpbmcgV2ViIEF1ZGlvICh1c2VmdWwgZm9yIHBsdWdpbnMgb3IgYWR2YW5jZWQgdXNhZ2UpLlxuICAgIGlmIChIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4gPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlR2FpbiA9PT0gJ3VuZGVmaW5lZCcpID8gSG93bGVyLmN0eC5jcmVhdGVHYWluTm9kZSgpIDogSG93bGVyLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBIb3dsZXIubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKEhvd2xlci5fbXV0ZWQgPyAwIDogSG93bGVyLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4uY29ubmVjdChIb3dsZXIuY3R4LmRlc3RpbmF0aW9uKTtcbiAgICB9XG5cbiAgICAvLyBSZS1ydW4gdGhlIHNldHVwIG9uIEhvd2xlci5cbiAgICBIb3dsZXIuX3NldHVwKCk7XG4gIH07XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIEFNRCAoQXN5bmNocm9ub3VzIE1vZHVsZSBEZWZpbml0aW9uKSBsaWJyYXJpZXMgc3VjaCBhcyByZXF1aXJlLmpzLlxuICBpZiAodHlwZW9mIGRlZmluZSA9PT0gJ2Z1bmN0aW9uJyAmJiBkZWZpbmUuYW1kKSB7XG4gICAgZGVmaW5lKFtdLCBmdW5jdGlvbigpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIEhvd2xlcjogSG93bGVyLFxuICAgICAgICBIb3dsOiBIb3dsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIENvbW1vbkpTIGxpYnJhcmllcyBzdWNoIGFzIGJyb3dzZXJpZnkuXG4gIGlmICh0eXBlb2YgZXhwb3J0cyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICBleHBvcnRzLkhvd2xlciA9IEhvd2xlcjtcbiAgICBleHBvcnRzLkhvd2wgPSBIb3dsO1xuICB9XG5cbiAgLy8gQWRkIHRvIGdsb2JhbCBpbiBOb2RlLmpzIChmb3IgdGVzdGluZywgZXRjKS5cbiAgaWYgKHR5cGVvZiBnbG9iYWwgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgZ2xvYmFsLkhvd2xlckdsb2JhbCA9IEhvd2xlckdsb2JhbDtcbiAgICBnbG9iYWwuSG93bGVyID0gSG93bGVyO1xuICAgIGdsb2JhbC5Ib3dsID0gSG93bDtcbiAgICBnbG9iYWwuU291bmQgPSBTb3VuZDtcbiAgfSBlbHNlIGlmICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJykgeyAgLy8gRGVmaW5lIGdsb2JhbGx5IGluIGNhc2UgQU1EIGlzIG5vdCBhdmFpbGFibGUgb3IgdW51c2VkLlxuICAgIHdpbmRvdy5Ib3dsZXJHbG9iYWwgPSBIb3dsZXJHbG9iYWw7XG4gICAgd2luZG93Lkhvd2xlciA9IEhvd2xlcjtcbiAgICB3aW5kb3cuSG93bCA9IEhvd2w7XG4gICAgd2luZG93LlNvdW5kID0gU291bmQ7XG4gIH1cbn0pKCk7XG5cblxuLyohXG4gKiAgU3BhdGlhbCBQbHVnaW4gLSBBZGRzIHN1cHBvcnQgZm9yIHN0ZXJlbyBhbmQgM0QgYXVkaW8gd2hlcmUgV2ViIEF1ZGlvIGlzIHN1cHBvcnRlZC5cbiAqICBcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8vIFNldHVwIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5fcG9zID0gWzAsIDAsIDBdO1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLl9vcmllbnRhdGlvbiA9IFswLCAwLCAtMSwgMCwgMSwgMF07XG5cbiAgLyoqIEdsb2JhbCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBIZWxwZXIgbWV0aG9kIHRvIHVwZGF0ZSB0aGUgc3RlcmVvIHBhbm5pbmcgcG9zaXRpb24gb2YgYWxsIGN1cnJlbnQgSG93bHMuXG4gICAqIEZ1dHVyZSBIb3dscyB3aWxsIG5vdCB1c2UgdGhpcyB2YWx1ZSB1bmxlc3MgZXhwbGljaXRseSBzZXQuXG4gICAqIEBwYXJhbSAge051bWJlcn0gcGFuIEEgdmFsdWUgb2YgLTEuMCBpcyBhbGwgdGhlIHdheSBsZWZ0IGFuZCAxLjAgaXMgYWxsIHRoZSB3YXkgcmlnaHQuXG4gICAqIEByZXR1cm4ge0hvd2xlci9OdW1iZXJ9ICAgICBTZWxmIG9yIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnN0ZXJlbyA9IGZ1bmN0aW9uKHBhbikge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCB1cGRhdGUgdGhlaXIgc3RlcmVvIHBhbm5pbmcuXG4gICAgZm9yICh2YXIgaT1zZWxmLl9ob3dscy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICBzZWxmLl9ob3dsc1tpXS5zdGVyZW8ocGFuKTtcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyIGluIDNEIGNhcnRlc2lhbiBzcGFjZS4gU291bmRzIHVzaW5nXG4gICAqIDNEIHBvc2l0aW9uIHdpbGwgYmUgcmVsYXRpdmUgdG8gdGhlIGxpc3RlbmVyJ3MgcG9zaXRpb24uXG4gICAqIEBwYXJhbSAge051bWJlcn0geCBUaGUgeC1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiBUaGUgei1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEByZXR1cm4ge0hvd2xlci9BcnJheX0gICBTZWxmIG9yIGN1cnJlbnQgbGlzdGVuZXIgcG9zaXRpb24uXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnBvcyA9IGZ1bmN0aW9uKHgsIHksIHopIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IHNlbGYuX3Bvc1sxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gc2VsZi5fcG9zWzJdIDogejtcblxuICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHNlbGYuX3BvcyA9IFt4LCB5LCB6XTtcblxuICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWC5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblkuc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25aLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRQb3NpdGlvbihzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIHNlbGYuX3BvcztcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBsaXN0ZW5lciBpcyBwb2ludGluZyBpbiB0aGUgM0QgY2FydGVzaWFuIHNwYWNlLlxuICAgKiBBIGZyb250IGFuZCB1cCB2ZWN0b3IgbXVzdCBiZSBwcm92aWRlZC4gVGhlIGZyb250IGlzIHRoZSBkaXJlY3Rpb24gdGhlXG4gICAqIGZhY2Ugb2YgdGhlIGxpc3RlbmVyIGlzIHBvaW50aW5nLCBhbmQgdXAgaXMgdGhlIGRpcmVjdGlvbiB0aGUgdG9wIG9mIHRoZVxuICAgKiBsaXN0ZW5lciBpcyBwb2ludGluZy4gVGh1cywgdGhlc2UgdmFsdWVzIGFyZSBleHBlY3RlZCB0byBiZSBhdCByaWdodCBhbmdsZXNcbiAgICogZnJvbSBlYWNoIG90aGVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggICBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHhVcCBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5VXAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0gelVwIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvQXJyYXl9ICAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgb3JpZW50YXRpb24gdmVjdG9ycy5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB2YXIgb3IgPSBzZWxmLl9vcmllbnRhdGlvbjtcbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBvclsxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gb3JbMl0gOiB6O1xuICAgIHhVcCA9ICh0eXBlb2YgeFVwICE9PSAnbnVtYmVyJykgPyBvclszXSA6IHhVcDtcbiAgICB5VXAgPSAodHlwZW9mIHlVcCAhPT0gJ251bWJlcicpID8gb3JbNF0gOiB5VXA7XG4gICAgelVwID0gKHR5cGVvZiB6VXAgIT09ICdudW1iZXInKSA/IG9yWzVdIDogelVwO1xuXG4gICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBbeCwgeSwgeiwgeFVwLCB5VXAsIHpVcF07XG5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRYLnNldFRhcmdldEF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWS5zZXRUYXJnZXRBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFouc2V0VGFyZ2V0QXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWC5zZXRUYXJnZXRBdFRpbWUoeFVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFkuc2V0VGFyZ2V0QXRUaW1lKHlVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBaLnNldFRhcmdldEF0VGltZSh6VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRPcmllbnRhdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIG9yO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKiBHcm91cCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBBZGQgbmV3IHByb3BlcnRpZXMgdG8gdGhlIGNvcmUgaW5pdC5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBDb3JlIGluaXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUuaW5pdCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24obykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBvLm9yaWVudGF0aW9uIHx8IFsxLCAwLCAwXTtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IG8uc3RlcmVvIHx8IG51bGw7XG4gICAgICBzZWxmLl9wb3MgPSBvLnBvcyB8fCBudWxsO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHtcbiAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZUlubmVyQW5nbGUgOiAzNjAsXG4gICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckFuZ2xlIDogMzYwLFxuICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IDAsXG4gICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5kaXN0YW5jZU1vZGVsIDogJ2ludmVyc2UnLFxuICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5tYXhEaXN0YW5jZSA6IDEwMDAwLFxuICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5pbmdNb2RlbCA6ICdIUlRGJyxcbiAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiAxLFxuICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IDFcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGV2ZW50IGxpc3RlbmVycy5cbiAgICAgIHNlbGYuX29uc3RlcmVvID0gby5vbnN0ZXJlbyA/IFt7Zm46IG8ub25zdGVyZW99XSA6IFtdO1xuICAgICAgc2VsZi5fb25wb3MgPSBvLm9ucG9zID8gW3tmbjogby5vbnBvc31dIDogW107XG4gICAgICBzZWxmLl9vbm9yaWVudGF0aW9uID0gby5vbm9yaWVudGF0aW9uID8gW3tmbjogby5vbm9yaWVudGF0aW9ufV0gOiBbXTtcblxuICAgICAgLy8gQ29tcGxldGUgaW5pdGlsaXphdGlvbiB3aXRoIGhvd2xlci5qcyBjb3JlJ3MgaW5pdCBmdW5jdGlvbi5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzLCBvKTtcbiAgICB9O1xuICB9KShIb3dsLnByb3RvdHlwZS5pbml0KTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgc3RlcmVvIHBhbm5pbmcgb2YgdGhlIGF1ZGlvIHNvdXJjZSBmb3IgdGhpcyBzb3VuZCBvciBhbGwgaW4gdGhlIGdyb3VwLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHBhbiAgQSB2YWx1ZSBvZiAtMS4wIGlzIGFsbCB0aGUgd2F5IGxlZnQgYW5kIDEuMCBpcyBhbGwgdGhlIHdheSByaWdodC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5zdGVyZW8gPSBmdW5jdGlvbihwYW4sIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugc3RlcmVvIHBhbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAnc3RlcmVvJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0ZXJlbyhwYW4sIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGZvciBQYW5uZXJTdGVyZW9Ob2RlIHN1cHBvcnQgYW5kIGZhbGxiYWNrIHRvIFBhbm5lck5vZGUgaWYgaXQgZG9lc24ndCBleGlzdC5cbiAgICB2YXIgcGFubmVyVHlwZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVTdGVyZW9QYW5uZXIgPT09ICd1bmRlZmluZWQnKSA/ICdzcGF0aWFsJyA6ICdzdGVyZW8nO1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiBwYW4gPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhbjtcbiAgICAgICAgc2VsZi5fcG9zID0gW3BhbiwgMCwgMF07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fc3RlcmVvO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3RyZW8gcGFubmluZyBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgcGFuID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9zdGVyZW8gPSBwYW47XG4gICAgICAgICAgc291bmQuX3BvcyA9IFtwYW4sIDAsIDBdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBJZiB3ZSBhcmUgZmFsbGluZyBiYWNrLCBtYWtlIHN1cmUgdGhlIHBhbm5pbmdNb2RlbCBpcyBlcXVhbHBvd2VyLlxuICAgICAgICAgICAgc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsID0gJ2VxdWFscG93ZXInO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgIXNvdW5kLl9wYW5uZXIucGFuKSB7XG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCBwYW5uZXJUeXBlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHBhbm5lclR5cGUgPT09ICdzcGF0aWFsJykge1xuICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHBhbiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihwYW4sIDAsIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBhbi5zZXRWYWx1ZUF0VGltZShwYW4sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3N0ZXJlbycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9zdGVyZW87XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgM0Qgc3BhdGlhbCBwb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlIGZvciB0aGlzIHNvdW5kIG9yIGdyb3VwIHJlbGF0aXZlIHRvIHRoZSBnbG9iYWwgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBwb3NpdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucG9zID0gZnVuY3Rpb24oeCwgeSwgeiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBwb3NpdGlvbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAncG9zJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnBvcyh4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gMCA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gLTAuNSA6IHo7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzcGF0aWFsIHBvc2l0aW9uIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHNwYXRpYWwgcG9zaXRpb24gaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9wb3MgPSBbeCwgeSwgel07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fcG9zO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBwb3NpdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fcG9zID0gW3gsIHksIHpdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgc291bmQuX3Bhbm5lci5wYW4pIHtcbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3BvcycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9wb3M7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBhdWRpbyBzb3VyY2UgaXMgcG9pbnRpbmcgaW4gdGhlIDNEIGNhcnRlc2lhbiBjb29yZGluYXRlXG4gICAqIHNwYWNlLiBEZXBlbmRpbmcgb24gaG93IGRpcmVjdGlvbiB0aGUgc291bmQgaXMsIGJhc2VkIG9uIHRoZSBgY29uZWAgYXR0cmlidXRlcyxcbiAgICogYSBzb3VuZCBwb2ludGluZyBhd2F5IGZyb20gdGhlIGxpc3RlbmVyIGNhbiBiZSBxdWlldCBvciBzaWxlbnQuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBvcmllbnRhdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIG9yaWVudGF0aW9uIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdvcmllbnRhdGlvbicsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5vcmllbnRhdGlvbih4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gc2VsZi5fb3JpZW50YXRpb25bMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IHNlbGYuX29yaWVudGF0aW9uWzJdIDogejtcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHNwYXRpYWwgb3JpZW50YXRpb24gaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3BhdGlhbCBvcmllbnRhdGlvbiBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gW3gsIHksIHpdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX29yaWVudGF0aW9uO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBvcmllbnRhdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fb3JpZW50YXRpb24gPSBbeCwgeSwgel07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lcikge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgd2UgaGF2ZSBhIHBvc2l0aW9uIHRvIHNldHVwIHRoZSBub2RlIHdpdGguXG4gICAgICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wb3MgPSBzZWxmLl9wb3MgfHwgWzAsIDAsIC0wLjVdO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldE9yaWVudGF0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ29yaWVudGF0aW9uJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX29yaWVudGF0aW9uO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHBhbm5lciBub2RlJ3MgYXR0cmlidXRlcyBmb3IgYSBzb3VuZCBvciBncm91cCBvZiBzb3VuZHMuXG4gICAqIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGwgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgKiAgIHBhbm5lckF0dHIoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKG8pIC0+IFNldCdzIHRoZSB2YWx1ZXMgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAqICAgcGFubmVyQXR0cihvLCBpZCkgLT4gU2V0J3MgdGhlIHZhbHVlcyBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAqXG4gICAqICAgQXR0cmlidXRlczpcbiAgICogICAgIGNvbmVJbm5lckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgaW5zaWRlIG9mIHdoaWNoIHRoZXJlIHdpbGwgYmUgbm8gdm9sdW1lIHJlZHVjdGlvbi5cbiAgICogICAgIGNvbmVPdXRlckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgb3V0c2lkZSBvZiB3aGljaCB0aGUgdm9sdW1lIHdpbGwgYmUgcmVkdWNlZCB0byBhIGNvbnN0YW50IHZhbHVlIG9mIGBjb25lT3V0ZXJHYWluYC5cbiAgICogICAgIGNvbmVPdXRlckdhaW4gLSAoMCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyB0aGUgZ2FpbiBvdXRzaWRlIG9mIHRoZVxuICAgKiAgICAgICAgICAgICAgICAgICAgIGBjb25lT3V0ZXJBbmdsZWAuIEl0IGlzIGEgbGluZWFyIHZhbHVlIGluIHRoZSByYW5nZSBgWzAsIDFdYC5cbiAgICogICAgIGRpc3RhbmNlTW9kZWwgLSAoJ2ludmVyc2UnIGJ5IGRlZmF1bHQpIERldGVybWluZXMgYWxnb3JpdGhtIHVzZWQgdG8gcmVkdWNlIHZvbHVtZSBhcyBhdWRpbyBtb3ZlcyBhd2F5IGZyb21cbiAgICogICAgICAgICAgICAgICAgICAgICBsaXN0ZW5lci4gQ2FuIGJlIGBsaW5lYXJgLCBgaW52ZXJzZWAgb3IgYGV4cG9uZW50aWFsLlxuICAgKiAgICAgbWF4RGlzdGFuY2UgLSAoMTAwMDAgYnkgZGVmYXVsdCkgVGhlIG1heGltdW0gZGlzdGFuY2UgYmV0d2VlbiBzb3VyY2UgYW5kIGxpc3RlbmVyLCBhZnRlciB3aGljaCB0aGUgdm9sdW1lXG4gICAqICAgICAgICAgICAgICAgICAgIHdpbGwgbm90IGJlIHJlZHVjZWQgYW55IGZ1cnRoZXIuXG4gICAqICAgICByZWZEaXN0YW5jZSAtICgxIGJ5IGRlZmF1bHQpIEEgcmVmZXJlbmNlIGRpc3RhbmNlIGZvciByZWR1Y2luZyB2b2x1bWUgYXMgc291cmNlIG1vdmVzIGZ1cnRoZXIgZnJvbSB0aGUgbGlzdGVuZXIuXG4gICAqICAgICAgICAgICAgICAgICAgIFRoaXMgaXMgc2ltcGx5IGEgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBoYXMgYSBkaWZmZXJlbnQgZWZmZWN0IGRlcGVuZGluZyBvbiB3aGljaCBtb2RlbFxuICAgKiAgICAgICAgICAgICAgICAgICBpcyB1c2VkIGFuZCB0aGUgc2NhbGUgb2YgeW91ciBjb29yZGluYXRlcy4gR2VuZXJhbGx5LCB2b2x1bWUgd2lsbCBiZSBlcXVhbCB0byAxIGF0IHRoaXMgZGlzdGFuY2UuXG4gICAqICAgICByb2xsb2ZmRmFjdG9yIC0gKDEgYnkgZGVmYXVsdCkgSG93IHF1aWNrbHkgdGhlIHZvbHVtZSByZWR1Y2VzIGFzIHNvdXJjZSBtb3ZlcyBmcm9tIGxpc3RlbmVyLiBUaGlzIGlzIHNpbXBseSBhXG4gICAqICAgICAgICAgICAgICAgICAgICAgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBjYW4gYmUgaW4gdGhlIHJhbmdlIG9mIGBbMCwgMV1gIHdpdGggYGxpbmVhcmAgYW5kIGBbMCwgXHUyMjFFXWBcbiAgICogICAgICAgICAgICAgICAgICAgICB3aXRoIGBpbnZlcnNlYCBhbmQgYGV4cG9uZW50aWFsYC5cbiAgICogICAgIHBhbm5pbmdNb2RlbCAtICgnSFJURicgYnkgZGVmYXVsdCkgRGV0ZXJtaW5lcyB3aGljaCBzcGF0aWFsaXphdGlvbiBhbGdvcml0aG0gaXMgdXNlZCB0byBwb3NpdGlvbiBhdWRpby5cbiAgICogICAgICAgICAgICAgICAgICAgICBDYW4gYmUgYEhSVEZgIG9yIGBlcXVhbHBvd2VyYC5cbiAgICpcbiAgICogQHJldHVybiB7SG93bC9PYmplY3R9IFJldHVybnMgc2VsZiBvciBjdXJyZW50IHBhbm5lciBhdHRyaWJ1dGVzLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucGFubmVyQXR0ciA9IGZ1bmN0aW9uKCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcbiAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICB2YXIgbywgaWQsIHNvdW5kO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgcmV0dXJuIHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgaWYgKHR5cGVvZiBhcmdzWzBdID09PSAnb2JqZWN0Jykge1xuICAgICAgICBvID0gYXJnc1swXTtcblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3UncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBpZiAoIW8ucGFubmVyQXR0cikge1xuICAgICAgICAgICAgby5wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgICBjb25lSW5uZXJBbmdsZTogby5jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICAgICAgY29uZU91dGVyQW5nbGU6IG8uY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IG8uY29uZU91dGVyR2FpbixcbiAgICAgICAgICAgICAgZGlzdGFuY2VNb2RlbDogby5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgICBtYXhEaXN0YW5jZTogby5tYXhEaXN0YW5jZSxcbiAgICAgICAgICAgICAgcmVmRGlzdGFuY2U6IG8ucmVmRGlzdGFuY2UsXG4gICAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IG8ucm9sbG9mZkZhY3RvcixcbiAgICAgICAgICAgICAgcGFubmluZ01vZGVsOiBvLnBhbm5pbmdNb2RlbFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlIDogc2VsZi5fY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyQW5nbGUgOiBzZWxmLl9jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiA6IHNlbGYuX2NvbmVPdXRlckdhaW4sXG4gICAgICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgOiBzZWxmLl9kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLnBhbm5lckF0dHIubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLm1heERpc3RhbmNlIDogc2VsZi5fbWF4RGlzdGFuY2UsXG4gICAgICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucGFubmVyQXR0ci5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucmVmRGlzdGFuY2UgOiBzZWxmLl9yZWZEaXN0YW5jZSxcbiAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciA6IHNlbGYuX3JvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5lckF0dHIucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgOiBzZWxmLl9wYW5uaW5nTW9kZWxcbiAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBSZXR1cm4gdGhpcyBzb3VuZCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fcGFubmVyQXR0ciA6IHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgbyA9IGFyZ3NbMF07XG4gICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgdGhlIHZhbHVlcyBvZiB0aGUgc3BlY2lmaWVkIHNvdW5kcy5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAvLyBNZXJnZSB0aGUgbmV3IHZhbHVlcyBpbnRvIHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHBhID0gc291bmQuX3Bhbm5lckF0dHI7XG4gICAgICAgIHBhID0ge1xuICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVJbm5lckFuZ2xlIDogcGEuY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyQW5nbGUgOiBwYS5jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IHBhLmNvbmVPdXRlckdhaW4sXG4gICAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8uZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLmRpc3RhbmNlTW9kZWwgOiBwYS5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLm1heERpc3RhbmNlIDogcGEubWF4RGlzdGFuY2UsXG4gICAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiBwYS5yZWZEaXN0YW5jZSxcbiAgICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IHBhLnJvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uaW5nTW9kZWwgOiBwYS5wYW5uaW5nTW9kZWxcbiAgICAgICAgfTtcblxuICAgICAgICAvLyBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUgaWYgb25lIGRvZXNuJ3QgYWxyZWFkeSBleGlzdC5cbiAgICAgICAgdmFyIHBhbm5lciA9IHNvdW5kLl9wYW5uZXI7XG4gICAgICAgIGlmICghcGFubmVyKSB7XG4gICAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGhhdmUgYSBwb3NpdGlvbiB0byBzZXR1cCB0aGUgbm9kZSB3aXRoLlxuICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgc291bmQuX3BvcyA9IHNlbGYuX3BvcyB8fCBbMCwgMCwgLTAuNV07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlLlxuICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgIHBhbm5lciA9IHNvdW5kLl9wYW5uZXJcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgcGFubmVyIHZhbHVlcyBvciBjcmVhdGUgYSBuZXcgcGFubmVyIGlmIG5vbmUgZXhpc3RzLlxuICAgICAgICBwYW5uZXIuY29uZUlubmVyQW5nbGUgPSBwYS5jb25lSW5uZXJBbmdsZTtcbiAgICAgICAgcGFubmVyLmNvbmVPdXRlckFuZ2xlID0gcGEuY29uZU91dGVyQW5nbGU7XG4gICAgICAgIHBhbm5lci5jb25lT3V0ZXJHYWluID0gcGEuY29uZU91dGVyR2FpbjtcbiAgICAgICAgcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBwYS5kaXN0YW5jZU1vZGVsO1xuICAgICAgICBwYW5uZXIubWF4RGlzdGFuY2UgPSBwYS5tYXhEaXN0YW5jZTtcbiAgICAgICAgcGFubmVyLnJlZkRpc3RhbmNlID0gcGEucmVmRGlzdGFuY2U7XG4gICAgICAgIHBhbm5lci5yb2xsb2ZmRmFjdG9yID0gcGEucm9sbG9mZkZhY3RvcjtcbiAgICAgICAgcGFubmVyLnBhbm5pbmdNb2RlbCA9IHBhLnBhbm5pbmdNb2RlbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEFkZCBuZXcgcHJvcGVydGllcyB0byB0aGUgY29yZSBTb3VuZCBpbml0LlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIENvcmUgU291bmQgaW5pdCBtZXRob2QuXG4gICAqIEByZXR1cm4ge1NvdW5kfVxuICAgKi9cbiAgU291bmQucHJvdG90eXBlLmluaXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gcGFyZW50Ll9vcmllbnRhdGlvbjtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhcmVudC5fc3RlcmVvO1xuICAgICAgc2VsZi5fcG9zID0gcGFyZW50Ll9wb3M7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0gcGFyZW50Ll9wYW5uZXJBdHRyO1xuXG4gICAgICAvLyBDb21wbGV0ZSBpbml0aWxpemF0aW9uIHdpdGggaG93bGVyLmpzIGNvcmUgU291bmQncyBpbml0IGZ1bmN0aW9uLlxuICAgICAgX3N1cGVyLmNhbGwodGhpcyk7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9XG4gICAgfTtcbiAgfSkoU291bmQucHJvdG90eXBlLmluaXQpO1xuXG4gIC8qKlxuICAgKiBPdmVycmlkZSB0aGUgU291bmQucmVzZXQgbWV0aG9kIHRvIGNsZWFuIHVwIHByb3BlcnRpZXMgZnJvbSB0aGUgc3BhdGlhbCBwbHVnaW4uXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgU291bmQgcmVzZXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICovXG4gIFNvdW5kLnByb3RvdHlwZS5yZXNldCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSZXNldCBhbGwgc3BhdGlhbCBwbHVnaW4gcHJvcGVydGllcyBvbiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBwYXJlbnQuX29yaWVudGF0aW9uO1xuICAgICAgc2VsZi5fc3RlcmVvID0gcGFyZW50Ll9zdGVyZW87XG4gICAgICBzZWxmLl9wb3MgPSBwYXJlbnQuX3BvcztcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSBwYXJlbnQuX3Bhbm5lckF0dHI7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bhbm5lcikge1xuICAgICAgICAvLyBEaXNjb25uZWN0IHRoZSBwYW5uZXIuXG4gICAgICAgIHNlbGYuX3Bhbm5lci5kaXNjb25uZWN0KDApO1xuICAgICAgICBzZWxmLl9wYW5uZXIgPSB1bmRlZmluZWQ7XG4gICAgICAgIHBhcmVudC5fcmVmcmVzaEJ1ZmZlcihzZWxmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ29tcGxldGUgcmVzZXR0aW5nIG9mIHRoZSBzb3VuZC5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzKTtcbiAgICB9O1xuICB9KShTb3VuZC5wcm90b3R5cGUucmVzZXQpO1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlIGFuZCBzYXZlIGl0IG9uIHRoZSBzb3VuZC5cbiAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFNwZWNpZmljIHNvdW5kIHRvIHNldHVwIHBhbm5pbmcgb24uXG4gICAqIEBwYXJhbSB7U3RyaW5nfSB0eXBlIFR5cGUgb2YgcGFubmVyIHRvIGNyZWF0ZTogJ3N0ZXJlbycgb3IgJ3NwYXRpYWwnLlxuICAgKi9cbiAgdmFyIHNldHVwUGFubmVyID0gZnVuY3Rpb24oc291bmQsIHR5cGUpIHtcbiAgICB0eXBlID0gdHlwZSB8fCAnc3BhdGlhbCc7XG5cbiAgICAvLyBDcmVhdGUgdGhlIG5ldyBwYW5uZXIgbm9kZS5cbiAgICBpZiAodHlwZSA9PT0gJ3NwYXRpYWwnKSB7XG4gICAgICBzb3VuZC5fcGFubmVyID0gSG93bGVyLmN0eC5jcmVhdGVQYW5uZXIoKTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZUlubmVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyR2FpbiA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW47XG4gICAgICBzb3VuZC5fcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBzb3VuZC5fcGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsO1xuICAgICAgc291bmQuX3Bhbm5lci5tYXhEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLm1heERpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yZWZEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLnJlZkRpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yb2xsb2ZmRmFjdG9yID0gc291bmQuX3Bhbm5lckF0dHIucm9sbG9mZkZhY3RvcjtcbiAgICAgIHNvdW5kLl9wYW5uZXIucGFubmluZ01vZGVsID0gc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsO1xuXG4gICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihzb3VuZC5fcG9zWzBdLCBzb3VuZC5fcG9zWzFdLCBzb3VuZC5fcG9zWzJdKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblguc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0T3JpZW50YXRpb24oc291bmQuX29yaWVudGF0aW9uWzBdLCBzb3VuZC5fb3JpZW50YXRpb25bMV0sIHNvdW5kLl9vcmllbnRhdGlvblsyXSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLl9wYW5uZXIgPSBIb3dsZXIuY3R4LmNyZWF0ZVN0ZXJlb1Bhbm5lcigpO1xuICAgICAgc291bmQuX3Bhbm5lci5wYW4uc2V0VmFsdWVBdFRpbWUoc291bmQuX3N0ZXJlbywgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgfVxuXG4gICAgc291bmQuX3Bhbm5lci5jb25uZWN0KHNvdW5kLl9ub2RlKTtcblxuICAgIC8vIFVwZGF0ZSB0aGUgY29ubmVjdGlvbnMuXG4gICAgaWYgKCFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICBzb3VuZC5fcGFyZW50LnBhdXNlKHNvdW5kLl9pZCwgdHJ1ZSkucGxheShzb3VuZC5faWQsIHRydWUpO1xuICAgIH1cbiAgfTtcbn0pKCk7XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHtcbiAgQXBwTW9kZSxcbiAgQ2FtZXJhTW9kZSxcbiAgRURJVF9QQVJUX09SREVSLFxuICBHUklEX0gsXG4gIEdSSURfVyxcbiAgR3JpZFBvcyxcbiAgUEFSVF9OQU1FUyxcbiAgUGFydFR5cGUsXG4gIFNhdmVEYXRhLFxuICBTdGFnZURhdGEsXG4gIFVuZG9TbmFwc2hvdCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQge1xuICBCVUlMVF9JTl9TVEFHRVMsXG4gIGNyZWF0ZUJsYW5rUm9vbUdyaWQsXG4gIGV4cG9ydEdyaWRUb1Nva29iYW5UZXh0LFxuICBwYXJzZVNva29iYW5UZXh0LFxuICB2YWxpZGF0ZVN0YWdlR3JpZCxcbn0gZnJvbSAnLi9zdGFnZXMnO1xuaW1wb3J0IHtcbiAgREVGQVVMVF9TQVZFLFxuICBsb2FkU2F2ZURhdGEsXG4gIHBlcnNpc3RTYXZlRGF0YSxcbiAgcmVnaXN0ZXJBdXRvU2F2ZSxcbiAgc2V0VG91Y2hHYW1lcGFkR2FtZXBsYXksXG59IGZyb20gJy4vcGxhdGZvcm0nO1xuaW1wb3J0IHsgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBXYXJlaG91c2VXb3JsZCB9IGZyb20gJy4vd29ybGQnO1xuaW1wb3J0IHsgVUlNYW5hZ2VyIH0gZnJvbSAnLi91aSc7XG5cbmNsYXNzIFJvYm90V2FyZWhvdXNlR2FtZSB7XG4gIHByaXZhdGUgcmVhZG9ubHkgd29ybGQ6IFdhcmVob3VzZVdvcmxkO1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvID0gbmV3IEF1ZGlvTWFuYWdlcigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHVpOiBVSU1hbmFnZXI7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGltZXIgPSBuZXcgVEhSRUUuVGltZXIoKTtcblxuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgbW9kZTogQXBwTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgY2FtZXJhTW9kZTogQ2FtZXJhTW9kZSA9ICd0b3Bkb3duJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICAvLyBBY3RpdmUgZ2FtZXBsYXkgc3RhZ2Ugc3RhdGVcbiAgcHJpdmF0ZSBjdXJyZW50U3RhZ2U6IFN0YWdlRGF0YSA9IEJVSUxUX0lOX1NUQUdFU1swXTtcbiAgcHJpdmF0ZSBpc1Rlc3RQbGF5ID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhdGljR3JpZDogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSB0YXJnZXRTZXQ6IFNldDxudW1iZXI+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIHBsYXllcjogR3JpZFBvcyA9IHsgeDogMTQsIHk6IDE0IH07XG4gIHByaXZhdGUgcGxheWVyRGlyID0gMDsgLy8gWWF3IHJhZGlhbnMgKDAgPSArWiBzb3V0aCwgUEkgPSAtWiBub3J0aCwgUEkvMiA9ICtYIGVhc3QsIC1QSS8yID0gLVggd2VzdClcbiAgcHJpdmF0ZSBib3hlczogR3JpZFBvc1tdID0gW107XG4gIHByaXZhdGUgbW92ZXMgPSAwO1xuICBwcml2YXRlIHVuZG9TdGFjazogVW5kb1NuYXBzaG90W10gPSBbXTtcbiAgcHJpdmF0ZSBjbGVhck1vZGFsRGVsYXkgPSAtMTtcbiAgcHJpdmF0ZSBjbGVhckF1dG9BZHZhbmNlVGltZXIgPSAtMTtcbiAgcHJpdmF0ZSBwZW5kaW5nTmV4dFN0YWdlOiBTdGFnZURhdGEgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwZW5kaW5nTmV3bHlVbmxvY2tlZE5leHQgPSBmYWxzZTtcblxuICAvLyBFZGl0IG1vZGUgc3RhdGVcbiAgcHJpdmF0ZSBlZGl0R3JpZDogbnVtYmVyW10gPSBjcmVhdGVCbGFua1Jvb21HcmlkKCk7XG4gIHByaXZhdGUgZWRpdGluZ1N0YWdlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGVkaXRpbmdTdGFnZUlzQnVpbHRJbiA9IGZhbHNlO1xuICBwcml2YXRlIGVkaXRpbmdTdGFnZU5hbWUgPSAnJztcbiAgcHJpdmF0ZSBzZWxlY3RlZFBhcnQ6IFBhcnRUeXBlID0gUGFydFR5cGUuV2FsbDtcbiAgcHJpdmF0ZSBlZGl0Q3Vyc29yOiBHcmlkUG9zID0geyB4OiBNYXRoLmZsb29yKEdSSURfVyAvIDIpLCB5OiBNYXRoLmZsb29yKEdSSURfSCAvIDIpIH07XG4gIHByaXZhdGUgbGFzdFBhaW50ZWRJZHggPSAtMTtcblxuICAvLyBNb3VzZSAvIFBvaW50ZXIgY2FtZXJhIGRyYWcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnTW9kZTogJ25vbmUnIHwgJ2VkaXQtcGFpbnQnIHwgJ2VkaXQtcGFuJyB8ICdlZGl0LXJpZ2h0LXBlbmRpbmcnIHwgJ2VkaXQtb3JiaXQnIHwgJ3BsYXktb3JiaXQnID0gJ25vbmUnO1xuICBwcml2YXRlIGRyYWdTdGFydFBvcyA9IHsgeDogMCwgeTogMCB9O1xuICBwcml2YXRlIGRyYWdMYXN0UG9zID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgZHJhZ1N0YXJ0Q2VsbDogR3JpZFBvcyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNwYWNlRG93biA9IGZhbHNlO1xuICBwcml2YXRlIHN3aXBlU3RhcnQ6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIEdhbWVwYWQgcG9sbGluZyBzdGF0ZVxuICBwcml2YXRlIGdwUHJldkJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuICBwcml2YXRlIGdwTW92ZUNvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBncFVpQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIGdwRWRpdE1vdmVDb29sZG93biA9IDA7XG4gIHByaXZhdGUgZ3BFZGl0TW92ZUhlbGQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBncEVkaXRSaWdodFN0aWNrTW9kZTogJ3BhbicgfCAnb3JiaXQnID0gJ3Bhbic7XG4gIHByaXZhdGUgZ3BBY3RpdmUgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIGNvbnN0IHRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QnKSBhcyBIVE1MRWxlbWVudDtcblxuICAgIHRoaXMud29ybGQgPSBuZXcgV2FyZWhvdXNlV29ybGQoY2FudmFzKTtcbiAgICB0aGlzLnVpID0gbmV3IFVJTWFuYWdlcih1aVJvb3QsIHRvYXN0RWwsIHtcbiAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZUZyb21UaXRsZSgpLFxuICAgICAgb25PcGVuU3RhZ2VTZWxlY3Q6ICgpID0+IHRoaXMub3BlblN0YWdlU2VsZWN0KCksXG4gICAgICBvbk9wZW5FZGl0TW9kZTogKHN0YWdlKSA9PiB0aGlzLmVudGVyRWRpdE1vZGUoc3RhZ2UpLFxuICAgICAgb25VbmRvOiAoKSA9PiB0aGlzLnVuZG8oKSxcbiAgICAgIG9uUmVzdGFydDogKCkgPT4gdGhpcy5yZXN0YXJ0U3RhZ2UoKSxcbiAgICAgIG9uVG9nZ2xlQ2FtZXJhOiAoKSA9PiB0aGlzLnRvZ2dsZUNhbWVyYSgpLFxuICAgICAgb25SZXNldENhbWVyYTogKCkgPT4gdGhpcy5yZXNldENhbWVyYSgpLFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB0aGlzLnRvZ2dsZU11dGUoKSxcbiAgICAgIG9uT3Blbk1lbnU6ICgpID0+IHRoaXMub3Blbk1lbnUoKSxcbiAgICAgIG9uQ2xvc2VNZW51OiAoKSA9PiB0aGlzLmNsb3NlTWVudSgpLFxuICAgICAgb25SZXR1cm5Ub1RpdGxlOiAoKSA9PiB0aGlzLnJldHVyblRvVGl0bGUoKSxcbiAgICAgIG9uU2VsZWN0U3RhZ2U6IChzdGFnZSkgPT4gdGhpcy5zdGFydFN0YWdlKHN0YWdlLCBmYWxzZSksXG4gICAgICBvblJlcXVlc3REZWxldGVTdGFnZTogKHN0YWdlKSA9PiB0aGlzLnJlcXVlc3REZWxldGVTdGFnZShzdGFnZSksXG4gICAgICBvbkNvbmZpcm1EZWxldGVTdGFnZTogKGlkKSA9PiB0aGlzLmNvbmZpcm1EZWxldGVTdGFnZShpZCksXG4gICAgICBvbk5leHRTdGFnZTogKCkgPT4gdGhpcy5nb1RvTmV4dFN0YWdlKCksXG4gICAgICBvblNlbGVjdFBhcnQ6IChwYXJ0KSA9PiB0aGlzLnNlbGVjdEVkaXRQYXJ0KHBhcnQpLFxuICAgICAgb25UZXN0UGxheTogKCkgPT4gdGhpcy5zdGFydFRlc3RQbGF5KCksXG4gICAgICBvblJldHVyblRvRWRpdDogKCkgPT4gdGhpcy5yZXR1cm5Ub0VkaXRNb2RlKCksXG4gICAgICBvbk9wZW5TYXZlTW9kYWw6ICgpID0+IHRoaXMub3BlblNhdmVNb2RhbCgpLFxuICAgICAgb25TYXZlU3RhZ2U6IChuYW1lLCBvdmVyd3JpdGUpID0+IHRoaXMuc2F2ZUVkaXRlZFN0YWdlKG5hbWUsIG92ZXJ3cml0ZSksXG4gICAgICBvbk5ld0JsYW5rUm9vbTogKCkgPT4gdGhpcy5yZXNldEVkaXRUb0JsYW5rKCksXG4gICAgICBvbk9wZW5FZGl0U3RhZ2VTZWxlY3Q6ICgpID0+IHRoaXMub3BlbkVkaXRTdGFnZVNlbGVjdCgpLFxuICAgICAgb25TZWxlY3RTdGFnZVRvRWRpdDogKHN0YWdlKSA9PiB0aGlzLmxvYWRTdGFnZUludG9FZGl0b3Ioc3RhZ2UpLFxuICAgICAgb25PcGVuVGV4dEltcG9ydE1vZGFsOiAoKSA9PiB0aGlzLm9wZW5UZXh0SW1wb3J0TW9kYWwoKSxcbiAgICAgIG9uSW1wb3J0VGV4dFN0YWdlOiAocmF3VGV4dCkgPT4gdGhpcy5pbXBvcnRUZXh0SW50b0VkaXRvcihyYXdUZXh0KSxcbiAgICAgIG9uR2V0Q3VycmVudEV4cG9ydFRleHQ6ICgpID0+IGV4cG9ydEdyaWRUb1Nva29iYW5UZXh0KHRoaXMuZWRpdEdyaWQpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kSW5wdXRFdmVudHMoY2FudmFzKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5ib290KCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5hdWRpby5pbml0KGZhbHNlKTtcbiAgICBjb25zdCBbbG9hZGVkU2F2ZV0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBsb2FkU2F2ZURhdGEoKSxcbiAgICAgIHRoaXMud29ybGQubG9hZE1vZGVscygpLFxuICAgIF0pO1xuXG4gICAgdGhpcy5zYXZlID0gbG9hZGVkU2F2ZTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKHRoaXMuc2F2ZS5tdXRlZCk7XG4gICAgdGhpcy51aS51cGRhdGVNdXRlQnV0dG9uKHRoaXMuc2F2ZS5tdXRlZCk7XG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiB0aGlzLnNhdmUpO1xuXG4gICAgLy8gTG9hZCBmaXJzdCBhdmFpbGFibGUgc3RhZ2UgaW4gdGhlIGJhY2tncm91bmQgZm9yIHRoZSBsaXZlIDNEIHRpdGxlIHNob3djYXNlXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5jdXJyZW50U3RhZ2UgPSB0aGlzLmdldEZhbGxiYWNrU2hvd2Nhc2VTdGFnZSgpO1xuICAgICAgdGhpcy5sb2FkU3RhZ2VJbnRvV29ybGQodGhpcy5jdXJyZW50U3RhZ2UsIHRydWUpO1xuICAgICAgdGhpcy53b3JsZC5zZXRDYW1lcmFTdGF0ZSgndG9wZG93bicsIGZhbHNlLCB0cnVlLCB0cnVlKTtcbiAgICAgIHRoaXMudWkuc2hvd1RpdGxlKCk7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIH1cblxuICAgIC8vIFN0YXJ0IHJlbmRlciBsb29wXG4gICAgY29uc3QgdGljayA9ICh0aW1lOiBudW1iZXIpID0+IHtcbiAgICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICAgIHRoaXMudGltZXIudXBkYXRlKHRpbWUpO1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbih0aGlzLnRpbWVyLmdldERlbHRhKCksIDAuMDUpO1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgdGhpcy53b3JsZC5yZW5kZXIoKTtcbiAgICB9O1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gICAgdGhpcy53b3JsZC51cGRhdGUoZHQpO1xuXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2NsZWFyJykge1xuICAgICAgaWYgKHRoaXMuY2xlYXJNb2RhbERlbGF5ID4gMCkge1xuICAgICAgICB0aGlzLmNsZWFyTW9kYWxEZWxheSAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMuY2xlYXJNb2RhbERlbGF5IDw9IDApIHtcbiAgICAgICAgICB0aGlzLmNsZWFyTW9kYWxEZWxheSA9IC0xO1xuICAgICAgICAgIGNvbnN0IGF1dG9TZWMgPSAhdGhpcy5pc1Rlc3RQbGF5ICYmIHRoaXMucGVuZGluZ05leHRTdGFnZSA/IDIuMCA6IHVuZGVmaW5lZDtcbiAgICAgICAgICB0aGlzLnVpLm9wZW5TdGFnZUNsZWFyTW9kYWwoXG4gICAgICAgICAgICB0aGlzLmN1cnJlbnRTdGFnZS5uYW1lLFxuICAgICAgICAgICAgdGhpcy5tb3ZlcyxcbiAgICAgICAgICAgIHRoaXMuaXNUZXN0UGxheSxcbiAgICAgICAgICAgIHRoaXMucGVuZGluZ05leHRTdGFnZSA/IHRoaXMucGVuZGluZ05leHRTdGFnZS5uYW1lIDogbnVsbCxcbiAgICAgICAgICAgIHRoaXMucGVuZGluZ05ld2x5VW5sb2NrZWROZXh0LFxuICAgICAgICAgICAgYXV0b1NlY1xuICAgICAgICAgICk7XG4gICAgICAgICAgaWYgKGF1dG9TZWMgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgdGhpcy5jbGVhckF1dG9BZHZhbmNlVGltZXIgPSBhdXRvU2VjO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAodGhpcy5ncEFjdGl2ZSkgdGhpcy51aS5pbml0R2FtZXBhZEZvY3VzKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5jbGVhckF1dG9BZHZhbmNlVGltZXIgPiAwKSB7XG4gICAgICAgIGlmICh0aGlzLnVpLmdldE1vZGFsS2luZCgpICE9PSAnY2xlYXInKSB7XG4gICAgICAgICAgdGhpcy5jbGVhckF1dG9BZHZhbmNlVGltZXIgPSAtMTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmNsZWFyQXV0b0FkdmFuY2VUaW1lciAtPSBkdDtcbiAgICAgICAgICBpZiAodGhpcy5jbGVhckF1dG9BZHZhbmNlVGltZXIgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5jbGVhckF1dG9BZHZhbmNlVGltZXIgPSAtMTtcbiAgICAgICAgICAgIHRoaXMudWkuY2xvc2VNb2RhbCgpO1xuICAgICAgICAgICAgdGhpcy5nb1RvTmV4dFN0YWdlKCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMudWkudXBkYXRlQ2xlYXJBdXRvQWR2YW5jZUNvdW50ZG93bih0aGlzLmNsZWFyQXV0b0FkdmFuY2VUaW1lcik7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjYW5jZWxDbGVhclRpbWVycygpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyTW9kYWxEZWxheSA9IC0xO1xuICAgIHRoaXMuY2xlYXJBdXRvQWR2YW5jZVRpbWVyID0gLTE7XG4gICAgdGhpcy5wZW5kaW5nTmV4dFN0YWdlID0gbnVsbDtcbiAgICB0aGlzLnBlbmRpbmdOZXdseVVubG9ja2VkTmV4dCA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY3RpdmVCdWlsdEluU3RhZ2VzKCk6IFN0YWdlRGF0YVtdIHtcbiAgICBjb25zdCBkZWxldGVkID0gbmV3IFNldCh0aGlzLnNhdmUuZGVsZXRlZEJ1aWx0SW5JZHMpO1xuICAgIHJldHVybiBCVUlMVF9JTl9TVEFHRVMuZmlsdGVyKChzKSA9PiAhZGVsZXRlZC5oYXMocy5pZCkpLm1hcCgocykgPT4ge1xuICAgICAgY29uc3Qgb3ZlcnJpZGUgPSB0aGlzLnNhdmUuZWRpdGVkQnVpbHRJblN0YWdlc1tzLmlkXTtcbiAgICAgIGlmIChvdmVycmlkZSkge1xuICAgICAgICByZXR1cm4geyAuLi5zLCBuYW1lOiBvdmVycmlkZS5uYW1lLCBncmlkOiBbLi4ub3ZlcnJpZGUuZ3JpZF0gfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBzO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBbGxQbGF5YWJsZVN0YWdlcygpOiBTdGFnZURhdGFbXSB7XG4gICAgcmV0dXJuIFsuLi50aGlzLmdldEFjdGl2ZUJ1aWx0SW5TdGFnZXMoKSwgLi4udGhpcy5zYXZlLmN1c3RvbVN0YWdlc107XG4gIH1cblxuICBwcml2YXRlIGlzU3RhZ2VVbmxvY2tlZChzdGFnZTogU3RhZ2VEYXRhKTogYm9vbGVhbiB7XG4gICAgaWYgKCFzdGFnZS5pc0J1aWx0SW4pIHJldHVybiB0cnVlO1xuICAgIGNvbnN0IGFjdGl2ZUJ1aWx0SW4gPSB0aGlzLmdldEFjdGl2ZUJ1aWx0SW5TdGFnZXMoKTtcbiAgICBjb25zdCBpZHggPSBhY3RpdmVCdWlsdEluLmZpbmRJbmRleCgocykgPT4gcy5pZCA9PT0gc3RhZ2UuaWQpO1xuICAgIGlmIChpZHggPCAwKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIGlkeCA8IHRoaXMuc2F2ZS51bmxvY2tlZEJ1aWx0SW5Db3VudDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0TmV4dFN0YWdlKHN0YWdlOiBTdGFnZURhdGEpOiBTdGFnZURhdGEgfCBudWxsIHtcbiAgICBjb25zdCBhY3RpdmVCdWlsdEluID0gdGhpcy5nZXRBY3RpdmVCdWlsdEluU3RhZ2VzKCk7XG4gICAgY29uc3QgYnVpbHRJbklkeCA9IGFjdGl2ZUJ1aWx0SW4uZmluZEluZGV4KChzKSA9PiBzLmlkID09PSBzdGFnZS5pZCk7XG4gICAgaWYgKGJ1aWx0SW5JZHggPj0gMCkge1xuICAgICAgaWYgKGJ1aWx0SW5JZHggKyAxIDwgYWN0aXZlQnVpbHRJbi5sZW5ndGgpIHtcbiAgICAgICAgcmV0dXJuIGFjdGl2ZUJ1aWx0SW5bYnVpbHRJbklkeCArIDFdO1xuICAgICAgfVxuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICAgIGNvbnN0IGN1c3RvbUlkeCA9IHRoaXMuc2F2ZS5jdXN0b21TdGFnZXMuZmluZEluZGV4KChzKSA9PiBzLmlkID09PSBzdGFnZS5pZCk7XG4gICAgaWYgKGN1c3RvbUlkeCA+PSAwICYmIGN1c3RvbUlkeCArIDEgPCB0aGlzLnNhdmUuY3VzdG9tU3RhZ2VzLmxlbmd0aCkge1xuICAgICAgcmV0dXJuIHRoaXMuc2F2ZS5jdXN0b21TdGFnZXNbY3VzdG9tSWR4ICsgMV07XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRGYWxsYmFja1Nob3djYXNlU3RhZ2UoKTogU3RhZ2VEYXRhIHtcbiAgICBjb25zdCBhY3RpdmVCdWlsdEluID0gdGhpcy5nZXRBY3RpdmVCdWlsdEluU3RhZ2VzKCk7XG4gICAgaWYgKGFjdGl2ZUJ1aWx0SW4ubGVuZ3RoID4gMCkgcmV0dXJuIGFjdGl2ZUJ1aWx0SW5bMF07XG4gICAgaWYgKHRoaXMuc2F2ZS5jdXN0b21TdGFnZXMubGVuZ3RoID4gMCkgcmV0dXJuIHRoaXMuc2F2ZS5jdXN0b21TdGFnZXNbMF07XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiAnZW1wdHlfcm9vbScsXG4gICAgICBuYW1lOiAnXHUzMDRCXHUzMDg5XHUzMDZFXHU1MDA5XHU1RUFCJyxcbiAgICAgIGlzQnVpbHRJbjogZmFsc2UsXG4gICAgICBncmlkOiBjcmVhdGVCbGFua1Jvb21HcmlkKCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRHYW1lRnJvbVRpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgY29uc3QgYWN0aXZlQnVpbHRJbiA9IHRoaXMuZ2V0QWN0aXZlQnVpbHRJblN0YWdlcygpO1xuICAgIGlmIChhY3RpdmVCdWlsdEluLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGlkeCA9IE1hdGgubWluKHRoaXMuc2F2ZS51bmxvY2tlZEJ1aWx0SW5Db3VudCAtIDEsIGFjdGl2ZUJ1aWx0SW4ubGVuZ3RoIC0gMSk7XG4gICAgICB0aGlzLnN0YXJ0U3RhZ2UoYWN0aXZlQnVpbHRJbltNYXRoLm1heCgwLCBpZHgpXSwgZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zYXZlLmN1c3RvbVN0YWdlcy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnN0YXJ0U3RhZ2UodGhpcy5zYXZlLmN1c3RvbVN0YWdlc1swXSwgZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmVudGVyRWRpdE1vZGUoKTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdCgnXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMDRDXHUzMDQyXHUzMDhBXHUzMDdFXHUzMDVCXHUzMDkzXHUzMDAyXHUzMEE4XHUzMEM3XHUzMEEzXHUzMEMzXHUzMEM4XHUzMDY3XHU0RjVDXHU2MjEwXHUzMDdFXHUzMDVGXHUzMDZGXHUzMEM2XHUzMEFEXHUzMEI5XHUzMEM4XHU4QUFEXHU4RkJDXHUzMDU3XHUzMDY2XHUzMDRGXHUzMDYwXHUzMDU1XHUzMDQ0XHVGRjAxJywgMjYwMCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0U3RhZ2Uoc3RhZ2U6IFN0YWdlRGF0YSwgaXNUZXN0UGxheTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghaXNUZXN0UGxheSAmJiAhdGhpcy5pc1N0YWdlVW5sb2NrZWQoc3RhZ2UpKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VuZG8nKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdcdTUyNERcdTMwNkVcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwOTJcdTMwQUZcdTMwRUFcdTMwQTJcdTMwNTlcdTMwOEJcdTMwNjhcdTg5RTNcdTY1M0VcdTMwNTVcdTMwOENcdTMwN0VcdTMwNTlcdUZGMDEnLCAxODAwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5jYW5jZWxDbGVhclRpbWVycygpO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5jdXJyZW50U3RhZ2UgPSB7IC4uLnN0YWdlLCBncmlkOiBbLi4uc3RhZ2UuZ3JpZF0gfTtcbiAgICB0aGlzLmlzVGVzdFBsYXkgPSBpc1Rlc3RQbGF5O1xuICAgIHRoaXMubW9kZSA9ICdwbGF5aW5nJztcbiAgICB0aGlzLndvcmxkLnN0b3BDZWxlYnJhdGlvbigpO1xuICAgIHRoaXMubG9hZFN0YWdlSW50b1dvcmxkKHRoaXMuY3VycmVudFN0YWdlLCB0cnVlKTtcbiAgICB0aGlzLndvcmxkLnJlc2V0UGxheUNhbWVyYShmYWxzZSk7XG4gICAgdGhpcy53b3JsZC5zZXRDYW1lcmFTdGF0ZSh0aGlzLmNhbWVyYU1vZGUsIGZhbHNlLCBmYWxzZSwgdHJ1ZSk7XG4gICAgdGhpcy51aS5jbG9zZU1vZGFsKCk7XG4gICAgdGhpcy51aS5zaG93R2FtZUh1ZChpc1Rlc3RQbGF5KTtcbiAgICB0aGlzLnVwZGF0ZUh1ZFN0YXRzKCk7XG4gICAgc2V0VG91Y2hHYW1lcGFkR2FtZXBsYXkodHJ1ZSk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFN0YWdlSW50b1dvcmxkKHN0YWdlOiBTdGFnZURhdGEsIGluc3RhbnQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRpY0dyaWQgPSBuZXcgQXJyYXk8bnVtYmVyPihHUklEX1cgKiBHUklEX0gpLmZpbGwoUGFydFR5cGUuRmxvb3IpO1xuICAgIHRoaXMudGFyZ2V0U2V0ID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgdGhpcy5ib3hlcyA9IFtdO1xuICAgIHRoaXMucGxheWVyID0geyB4OiBNYXRoLmZsb29yKEdSSURfVyAvIDIpLCB5OiBNYXRoLmZsb29yKEdSSURfSCAvIDIpIH07XG4gICAgdGhpcy5wbGF5ZXJEaXIgPSAwO1xuICAgIHRoaXMubW92ZXMgPSAwO1xuICAgIHRoaXMudW5kb1N0YWNrID0gW107XG5cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IEdSSURfSDsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IEdSSURfVzsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IHkgKiBHUklEX1cgKyB4O1xuICAgICAgICBjb25zdCBwID0gc3RhZ2UuZ3JpZFtpZHhdO1xuICAgICAgICBpZiAocCA9PT0gUGFydFR5cGUuV2FsbCkge1xuICAgICAgICAgIHRoaXMuc3RhdGljR3JpZFtpZHhdID0gUGFydFR5cGUuV2FsbDtcbiAgICAgICAgfSBlbHNlIGlmIChwID09PSBQYXJ0VHlwZS5UYXJnZXQpIHtcbiAgICAgICAgICB0aGlzLnN0YXRpY0dyaWRbaWR4XSA9IFBhcnRUeXBlLlRhcmdldDtcbiAgICAgICAgICB0aGlzLnRhcmdldFNldC5hZGQoaWR4KTtcbiAgICAgICAgfSBlbHNlIGlmIChwID09PSBQYXJ0VHlwZS5Cb3gpIHtcbiAgICAgICAgICB0aGlzLmJveGVzLnB1c2goeyB4LCB5IH0pO1xuICAgICAgICB9IGVsc2UgaWYgKHAgPT09IFBhcnRUeXBlLlBsYXllcikge1xuICAgICAgICAgIHRoaXMucGxheWVyID0geyB4LCB5IH07XG4gICAgICAgIH0gZWxzZSBpZiAocCA9PT0gUGFydFR5cGUuQm94T25UYXJnZXQpIHtcbiAgICAgICAgICB0aGlzLnN0YXRpY0dyaWRbaWR4XSA9IFBhcnRUeXBlLlRhcmdldDtcbiAgICAgICAgICB0aGlzLnRhcmdldFNldC5hZGQoaWR4KTtcbiAgICAgICAgICB0aGlzLmJveGVzLnB1c2goeyB4LCB5IH0pO1xuICAgICAgICB9IGVsc2UgaWYgKHAgPT09IFBhcnRUeXBlLlBsYXllck9uVGFyZ2V0KSB7XG4gICAgICAgICAgdGhpcy5zdGF0aWNHcmlkW2lkeF0gPSBQYXJ0VHlwZS5UYXJnZXQ7XG4gICAgICAgICAgdGhpcy50YXJnZXRTZXQuYWRkKGlkeCk7XG4gICAgICAgICAgdGhpcy5wbGF5ZXIgPSB7IHgsIHkgfTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMud29ybGQuc3luY1N0YXRpY1N0YWdlKHRoaXMuc3RhdGljR3JpZCwgZmFsc2UpO1xuICAgIHRoaXMud29ybGQuc3luY0R5bmFtaWNFbnRpdGllcyh0aGlzLnBsYXllciwgdGhpcy5wbGF5ZXJEaXIsIHRoaXMuYm94ZXMsIHRoaXMudGFyZ2V0U2V0LCBpbnN0YW50KTtcbiAgfVxuXG4gIHByaXZhdGUgY291bnRCb3hlc09uVGFyZ2V0KCk6IG51bWJlciB7XG4gICAgbGV0IG4gPSAwO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJveGVzKSB7XG4gICAgICBpZiAodGhpcy50YXJnZXRTZXQuaGFzKGIueSAqIEdSSURfVyArIGIueCkpIG4rKztcbiAgICB9XG4gICAgcmV0dXJuIG47XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZFN0YXRzKCk6IHZvaWQge1xuICAgIHRoaXMudWkudXBkYXRlR2FtZUh1ZChcbiAgICAgIHRoaXMuY3VycmVudFN0YWdlLm5hbWUsXG4gICAgICB0aGlzLm1vdmVzLFxuICAgICAgdGhpcy5jb3VudEJveGVzT25UYXJnZXQoKSxcbiAgICAgIHRoaXMuYm94ZXMubGVuZ3RoLFxuICAgICAgdGhpcy5jYW1lcmFNb2RlXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBtb3ZlKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5tb2RlICE9PSAncGxheWluZycgfHwgdGhpcy51aS5pc01vZGFsT3BlbigpKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgLy8gVXBkYXRlIGZhY2luZyBkaXJlY3Rpb24gZXZlbiBpZiBibG9ja2VkXG4gICAgaWYgKGR4ID09PSAxKSB0aGlzLnBsYXllckRpciA9IE1hdGguUEkgLyAyO1xuICAgIGVsc2UgaWYgKGR4ID09PSAtMSkgdGhpcy5wbGF5ZXJEaXIgPSAtTWF0aC5QSSAvIDI7XG4gICAgZWxzZSBpZiAoZHkgPT09IDEpIHRoaXMucGxheWVyRGlyID0gMDtcbiAgICBlbHNlIGlmIChkeSA9PT0gLTEpIHRoaXMucGxheWVyRGlyID0gTWF0aC5QSTtcblxuICAgIGNvbnN0IG54ID0gdGhpcy5wbGF5ZXIueCArIGR4O1xuICAgIGNvbnN0IG55ID0gdGhpcy5wbGF5ZXIueSArIGR5O1xuICAgIGlmIChueCA8IDAgfHwgbnggPj0gR1JJRF9XIHx8IG55IDwgMCB8fCBueSA+PSBHUklEX0gpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5zdGF0aWNHcmlkW255ICogR1JJRF9XICsgbnhdID09PSBQYXJ0VHlwZS5XYWxsKSB7XG4gICAgICB0aGlzLndvcmxkLnN5bmNEeW5hbWljRW50aXRpZXModGhpcy5wbGF5ZXIsIHRoaXMucGxheWVyRGlyLCB0aGlzLmJveGVzLCB0aGlzLnRhcmdldFNldCwgZmFsc2UpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGJveElkeCA9IHRoaXMuYm94ZXMuZmluZEluZGV4KChiKSA9PiBiLnggPT09IG54ICYmIGIueSA9PT0gbnkpO1xuICAgIGxldCBwdXNoZWQgPSBmYWxzZTtcbiAgICBsZXQgc25hcHBlZFRvVGFyZ2V0ID0gZmFsc2U7XG5cbiAgICBpZiAoYm94SWR4ID49IDApIHtcbiAgICAgIC8vIFJvYm90IGNhbiBvbmx5IHB1c2ggMSBib3ggaW50byBhbiBlbXB0eS90YXJnZXQgdGlsZVxuICAgICAgY29uc3QgYnggPSBueCArIGR4O1xuICAgICAgY29uc3QgYnkgPSBueSArIGR5O1xuICAgICAgaWYgKGJ4IDwgMCB8fCBieCA+PSBHUklEX1cgfHwgYnkgPCAwIHx8IGJ5ID49IEdSSURfSCkge1xuICAgICAgICB0aGlzLndvcmxkLnN5bmNEeW5hbWljRW50aXRpZXModGhpcy5wbGF5ZXIsIHRoaXMucGxheWVyRGlyLCB0aGlzLmJveGVzLCB0aGlzLnRhcmdldFNldCwgZmFsc2UpO1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zdGF0aWNHcmlkW2J5ICogR1JJRF9XICsgYnhdID09PSBQYXJ0VHlwZS5XYWxsKSB7XG4gICAgICAgIHRoaXMud29ybGQuc3luY0R5bmFtaWNFbnRpdGllcyh0aGlzLnBsYXllciwgdGhpcy5wbGF5ZXJEaXIsIHRoaXMuYm94ZXMsIHRoaXMudGFyZ2V0U2V0LCBmYWxzZSk7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmJveGVzLnNvbWUoKGIpID0+IGIueCA9PT0gYnggJiYgYi55ID09PSBieSkpIHtcbiAgICAgICAgdGhpcy53b3JsZC5zeW5jRHluYW1pY0VudGl0aWVzKHRoaXMucGxheWVyLCB0aGlzLnBsYXllckRpciwgdGhpcy5ib3hlcywgdGhpcy50YXJnZXRTZXQsIGZhbHNlKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuXG4gICAgICAvLyBTYXZlIHVuZG8gc25hcHNob3QgYmVmb3JlIG11dGF0aW5nXG4gICAgICB0aGlzLnB1c2hVbmRvU25hcHNob3QoKTtcbiAgICAgIHRoaXMuYm94ZXNbYm94SWR4XSA9IHsgeDogYngsIHk6IGJ5IH07XG4gICAgICBwdXNoZWQgPSB0cnVlO1xuICAgICAgc25hcHBlZFRvVGFyZ2V0ID0gdGhpcy50YXJnZXRTZXQuaGFzKGJ5ICogR1JJRF9XICsgYngpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnB1c2hVbmRvU25hcHNob3QoKTtcbiAgICB9XG5cbiAgICB0aGlzLnBsYXllciA9IHsgeDogbngsIHk6IG55IH07XG4gICAgdGhpcy5tb3ZlcysrO1xuXG4gICAgaWYgKHB1c2hlZCkge1xuICAgICAgdGhpcy53b3JsZC50cmlnZ2VyUHVzaEFuaW0oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheShzbmFwcGVkVG9UYXJnZXQgPyAndGFyZ2V0JyA6ICdwdXNoJyk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKHNuYXBwZWRUb1RhcmdldCA/IDIyIDogMTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ21vdmUnKTtcbiAgICB9XG5cbiAgICB0aGlzLndvcmxkLnN5bmNEeW5hbWljRW50aXRpZXModGhpcy5wbGF5ZXIsIHRoaXMucGxheWVyRGlyLCB0aGlzLmJveGVzLCB0aGlzLnRhcmdldFNldCwgZmFsc2UpO1xuICAgIHRoaXMudXBkYXRlSHVkU3RhdHMoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuXG4gICAgLy8gQ2hlY2sgY2xlYXIgY29uZGl0aW9uXG4gICAgaWYgKHRoaXMuYm94ZXMubGVuZ3RoID4gMCAmJiB0aGlzLmNvdW50Qm94ZXNPblRhcmdldCgpID09PSB0aGlzLmJveGVzLmxlbmd0aCkge1xuICAgICAgdGhpcy5oYW5kbGVTdGFnZUNsZWFyKCk7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBwdXNoVW5kb1NuYXBzaG90KCk6IHZvaWQge1xuICAgIHRoaXMudW5kb1N0YWNrLnB1c2goe1xuICAgICAgcGxheWVyOiB7IC4uLnRoaXMucGxheWVyIH0sXG4gICAgICBwbGF5ZXJEaXI6IHRoaXMucGxheWVyRGlyLFxuICAgICAgYm94ZXM6IHRoaXMuYm94ZXMubWFwKChiKSA9PiAoeyAuLi5iIH0pKSxcbiAgICAgIG1vdmVzOiB0aGlzLm1vdmVzLFxuICAgIH0pO1xuICAgIGlmICh0aGlzLnVuZG9TdGFjay5sZW5ndGggPiA1MDApIHtcbiAgICAgIHRoaXMudW5kb1N0YWNrLnNoaWZ0KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVuZG8oKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMubW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudWkuaXNNb2RhbE9wZW4oKSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLnVuZG9TdGFjay5wb3AoKTtcbiAgICBpZiAoIXNuYXApIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLnBsYXllciA9IHNuYXAucGxheWVyO1xuICAgIHRoaXMucGxheWVyRGlyID0gc25hcC5wbGF5ZXJEaXI7XG4gICAgdGhpcy5ib3hlcyA9IHNuYXAuYm94ZXM7XG4gICAgdGhpcy5tb3ZlcyA9IHNuYXAubW92ZXM7XG4gICAgdGhpcy5hdWRpby5wbGF5KCd1bmRvJyk7XG4gICAgdGhpcy53b3JsZC5zeW5jRHluYW1pY0VudGl0aWVzKHRoaXMucGxheWVyLCB0aGlzLnBsYXllckRpciwgdGhpcy5ib3hlcywgdGhpcy50YXJnZXRTZXQsIGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZFN0YXRzKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByZXN0YXJ0U3RhZ2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubW9kZSAhPT0gJ3BsYXlpbmcnICYmIHRoaXMubW9kZSAhPT0gJ2NsZWFyJykgcmV0dXJuO1xuICAgIHRoaXMuY2FuY2VsQ2xlYXJUaW1lcnMoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5tb2RlID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMud29ybGQuc3RvcENlbGVicmF0aW9uKCk7XG4gICAgdGhpcy5sb2FkU3RhZ2VJbnRvV29ybGQodGhpcy5jdXJyZW50U3RhZ2UsIHRydWUpO1xuICAgIHRoaXMudWkuY2xvc2VNb2RhbCgpO1xuICAgIHRoaXMudXBkYXRlSHVkU3RhdHMoKTtcbiAgICBzZXRUb3VjaEdhbWVwYWRHYW1lcGxheSh0cnVlKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUNhbWVyYSgpOiBDYW1lcmFNb2RlIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5jYW1lcmFNb2RlID0gdGhpcy5jYW1lcmFNb2RlID09PSAndG9wZG93bicgPyAndGhpcmRwZXJzb24nIDogJ3RvcGRvd24nO1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGUgPT09ICdjbGVhcicpIHtcbiAgICAgIHRoaXMud29ybGQucmVzZXRQbGF5Q2FtZXJhKGZhbHNlKTtcbiAgICAgIHRoaXMud29ybGQuc2V0Q2FtZXJhU3RhdGUodGhpcy5jYW1lcmFNb2RlLCBmYWxzZSwgZmFsc2UsIGZhbHNlKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkU3RhdHMoKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICB0aGlzLmNhbWVyYU1vZGUgPT09ICd0b3Bkb3duJyA/ICdcdTMwQUJcdTMwRTFcdTMwRTlcdUZGMUFcdTg5OEJcdTRFMEJcdTMwOERcdTMwNTdcdTg5OTZcdTcwQjknIDogJ1x1MzBBQlx1MzBFMVx1MzBFOVx1RkYxQVx1NEUwOVx1NEVCQVx1NzlGMFx1ODk5Nlx1NzBCOScsXG4gICAgICAgIDE0MDBcbiAgICAgICk7XG4gICAgfVxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuY2FtZXJhTW9kZTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldENhbWVyYSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2VkaXQnKSB7XG4gICAgICB0aGlzLndvcmxkLnJlc2V0RWRpdENhbWVyYShmYWxzZSk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdCgnXHUzMEE4XHUzMEM3XHUzMEEzXHUzMEMzXHUzMEM4XHU4OTk2XHU3MEI5XHUzMDkyXHUzMEVBXHUzMEJCXHUzMEMzXHUzMEM4XHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGJywgMTMwMCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGUgPT09ICdjbGVhcicpIHtcbiAgICAgIHRoaXMud29ybGQucmVzZXRQbGF5Q2FtZXJhKGZhbHNlKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdcdTMwRDdcdTMwRUNcdTMwQTRcdTg5OTZcdTcwQjlcdTMwOTJcdTMwRUFcdTMwQkJcdTMwQzNcdTMwQzhcdTMwNTdcdTMwN0VcdTMwNTdcdTMwNUYnLCAxMzAwKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlTXV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuc2F2ZS5tdXRlZCA9IG11dGVkO1xuICAgIHRoaXMudWkudXBkYXRlTXV0ZUJ1dHRvbihtdXRlZCk7XG4gICAgcGVyc2lzdFNhdmVEYXRhKHRoaXMuc2F2ZSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVN0YWdlQ2xlYXIoKTogdm9pZCB7XG4gICAgdGhpcy5jYW5jZWxDbGVhclRpbWVycygpO1xuICAgIHRoaXMubW9kZSA9ICdjbGVhcic7XG4gICAgc2V0VG91Y2hHYW1lcGFkR2FtZXBsYXkoZmFsc2UpO1xuICAgIHRoaXMud29ybGQudHJpZ2dlckNlbGVicmF0aW9uKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGVhcicpO1xuXG4gICAgY29uc3QgYWN0aXZlQnVpbHRJbiA9IHRoaXMuZ2V0QWN0aXZlQnVpbHRJblN0YWdlcygpO1xuICAgIGxldCBuZXdseVVubG9ja2VkTmV4dCA9IGZhbHNlO1xuXG4gICAgaWYgKCF0aGlzLmlzVGVzdFBsYXkpIHtcbiAgICAgIGlmICghdGhpcy5zYXZlLmNsZWFyZWRTdGFnZUlkcy5pbmNsdWRlcyh0aGlzLmN1cnJlbnRTdGFnZS5pZCkpIHtcbiAgICAgICAgdGhpcy5zYXZlLmNsZWFyZWRTdGFnZUlkcy5wdXNoKHRoaXMuY3VycmVudFN0YWdlLmlkKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGJ1aWx0SW5JZHggPSBhY3RpdmVCdWlsdEluLmZpbmRJbmRleCgocykgPT4gcy5pZCA9PT0gdGhpcy5jdXJyZW50U3RhZ2UuaWQpO1xuICAgICAgaWYgKGJ1aWx0SW5JZHggPj0gMCAmJiBidWlsdEluSWR4ICsgMiA+IHRoaXMuc2F2ZS51bmxvY2tlZEJ1aWx0SW5Db3VudCkge1xuICAgICAgICBpZiAoYnVpbHRJbklkeCArIDEgPCBhY3RpdmVCdWlsdEluLmxlbmd0aCkge1xuICAgICAgICAgIG5ld2x5VW5sb2NrZWROZXh0ID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnNhdmUudW5sb2NrZWRCdWlsdEluQ291bnQgPSBNYXRoLm1pbihhY3RpdmVCdWlsdEluLmxlbmd0aCwgYnVpbHRJbklkeCArIDIpO1xuICAgICAgfVxuICAgICAgcGVyc2lzdFNhdmVEYXRhKHRoaXMuc2F2ZSk7XG4gICAgfVxuXG4gICAgY29uc3QgbmV4dFN0YWdlID0gdGhpcy5pc1Rlc3RQbGF5ID8gbnVsbCA6IHRoaXMuZ2V0TmV4dFN0YWdlKHRoaXMuY3VycmVudFN0YWdlKTtcbiAgICB0aGlzLnBlbmRpbmdOZXh0U3RhZ2UgPSBuZXh0U3RhZ2U7XG4gICAgdGhpcy5wZW5kaW5nTmV3bHlVbmxvY2tlZE5leHQgPSBuZXdseVVubG9ja2VkTmV4dDtcblxuICAgIGlmIChuZXdseVVubG9ja2VkTmV4dCAmJiBuZXh0U3RhZ2UpIHtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBcdUQ4M0RcdUREMTMgXHUzMDBDJHtuZXh0U3RhZ2UubmFtZX1cdTMwMERcdTMwNENcdTg5RTNcdTY1M0VcdTMwNTVcdTMwOENcdTMwN0VcdTMwNTdcdTMwNUZcdUZGMDFgLCAyNjAwKTtcbiAgICB9XG5cbiAgICAvLyBCcmllZiBjZWxlYnJhdGlvbiBtb21lbnQgYmVmb3JlIHNob3dpbmcgbW9kYWwgKGRyaXZlbiBkZXRlcm1pbmlzdGljYWxseSBpbiBzdGVwKGR0KSlcbiAgICB0aGlzLmNsZWFyTW9kYWxEZWxheSA9IDAuODU7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ29Ub05leHRTdGFnZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbmNlbENsZWFyVGltZXJzKCk7XG4gICAgY29uc3QgbmV4dFN0YWdlID0gdGhpcy5nZXROZXh0U3RhZ2UodGhpcy5jdXJyZW50U3RhZ2UpO1xuICAgIGlmIChuZXh0U3RhZ2UpIHtcbiAgICAgIHRoaXMuc3RhcnRTdGFnZShuZXh0U3RhZ2UsIGZhbHNlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5vcGVuU3RhZ2VTZWxlY3QoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9wZW5NZW51KCk6IHZvaWQge1xuICAgIHRoaXMuY2FuY2VsQ2xlYXJUaW1lcnMoKTtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgIHNldFRvdWNoR2FtZXBhZEdhbWVwbGF5KGZhbHNlKTtcbiAgICB0aGlzLnVpLm9wZW5JbkdhbWVNZW51KHRoaXMubW9kZSA9PT0gJ2VkaXQnKTtcbiAgICBpZiAodGhpcy5ncEFjdGl2ZSkgdGhpcy51aS5pbml0R2FtZXBhZEZvY3VzKCk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlTWVudSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgY29uc3QgcHJldktpbmQgPSB0aGlzLnVpLmdldE1vZGFsS2luZCgpO1xuICAgIGlmIChwcmV2S2luZCA9PT0gJ2NvbmZpcm0tZGVsZXRlJykge1xuICAgICAgdGhpcy5vcGVuU3RhZ2VTZWxlY3QoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHByZXZLaW5kID09PSAnY2xlYXInKSB7XG4gICAgICB0aGlzLmNhbmNlbENsZWFyVGltZXJzKCk7XG4gICAgfVxuICAgIHRoaXMudWkuY2xvc2VNb2RhbCgpO1xuICAgIGlmIChcbiAgICAgIHByZXZLaW5kID09PSAnc3RhZ2VzJyAmJlxuICAgICAgKHRoaXMubW9kZSA9PT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kZSA9PT0gJ2NsZWFyJykgJiZcbiAgICAgICF0aGlzLmlzVGVzdFBsYXkgJiZcbiAgICAgIHRoaXMuZ2V0QWxsUGxheWFibGVTdGFnZXMoKS5sZW5ndGggPT09IDBcbiAgICApIHtcbiAgICAgIHRoaXMuZW50ZXJFZGl0TW9kZSgpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA0Q1x1MzA0Mlx1MzA4QVx1MzA3RVx1MzA1Qlx1MzA5M1x1MzAwMlx1NjVCMFx1MzA1N1x1MzA0Rlx1NEY1Q1x1NjIxMFx1MzA1OVx1MzA4Qlx1MzA0Qlx1MzBDNlx1MzBBRFx1MzBCOVx1MzBDOFx1OEFBRFx1OEZCQ1x1MzA1N1x1MzA2Nlx1MzA0Rlx1MzA2MFx1MzA1NVx1MzA0NCcsIDI0MDApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5tb2RlID09PSAncGxheWluZycpIHtcbiAgICAgIHNldFRvdWNoR2FtZXBhZEdhbWVwbGF5KHRydWUpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5tb2RlID09PSAndGl0bGUnICYmIHRoaXMuZ3BBY3RpdmUpIHtcbiAgICAgIHRoaXMudWkuaW5pdEdhbWVwYWRGb2N1cygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmV0dXJuVG9UaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbmNlbENsZWFyVGltZXJzKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgIHRoaXMubW9kZSA9ICd0aXRsZSc7XG4gICAgdGhpcy5pc1Rlc3RQbGF5ID0gZmFsc2U7XG4gICAgdGhpcy53b3JsZC5zdG9wQ2VsZWJyYXRpb24oKTtcbiAgICBzZXRUb3VjaEdhbWVwYWRHYW1lcGxheShmYWxzZSk7XG4gICAgdGhpcy5jdXJyZW50U3RhZ2UgPSB0aGlzLmdldEZhbGxiYWNrU2hvd2Nhc2VTdGFnZSgpO1xuICAgIHRoaXMubG9hZFN0YWdlSW50b1dvcmxkKHRoaXMuY3VycmVudFN0YWdlLCB0cnVlKTtcbiAgICB0aGlzLndvcmxkLnNldENhbWVyYVN0YXRlKCd0b3Bkb3duJywgZmFsc2UsIHRydWUsIGZhbHNlKTtcbiAgICB0aGlzLnVpLnNob3dUaXRsZSgpO1xuICAgIGlmICh0aGlzLmdwQWN0aXZlKSB0aGlzLnVpLmluaXRHYW1lcGFkRm9jdXMoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIG9wZW5TdGFnZVNlbGVjdCgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbmNlbENsZWFyVGltZXJzKCk7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICBzZXRUb3VjaEdhbWVwYWRHYW1lcGxheShmYWxzZSk7XG4gICAgdGhpcy51aS5vcGVuU3RhZ2VTZWxlY3RNb2RhbChcbiAgICAgIHRoaXMuZ2V0QWN0aXZlQnVpbHRJblN0YWdlcygpLFxuICAgICAgdGhpcy5zYXZlLmN1c3RvbVN0YWdlcyxcbiAgICAgIHRoaXMuc2F2ZS51bmxvY2tlZEJ1aWx0SW5Db3VudCxcbiAgICAgIG5ldyBTZXQodGhpcy5zYXZlLmNsZWFyZWRTdGFnZUlkcylcbiAgICApO1xuICAgIGlmICh0aGlzLmdwQWN0aXZlKSB0aGlzLnVpLmluaXRHYW1lcGFkRm9jdXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVxdWVzdERlbGV0ZVN0YWdlKHN0YWdlOiBTdGFnZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy51aS5vcGVuQ29uZmlybURlbGV0ZU1vZGFsKHN0YWdlKTtcbiAgICBpZiAodGhpcy5ncEFjdGl2ZSkgdGhpcy51aS5pbml0R2FtZXBhZEZvY3VzKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbmZpcm1EZWxldGVTdGFnZShzdGFnZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgY29uc3QgaXNCdWlsdEluID0gQlVJTFRfSU5fU1RBR0VTLnNvbWUoKHMpID0+IHMuaWQgPT09IHN0YWdlSWQpO1xuICAgIGlmIChpc0J1aWx0SW4pIHtcbiAgICAgIGNvbnN0IGFjdGl2ZUJlZm9yZSA9IHRoaXMuZ2V0QWN0aXZlQnVpbHRJblN0YWdlcygpO1xuICAgICAgY29uc3QgZGVsZXRlZElkeCA9IGFjdGl2ZUJlZm9yZS5maW5kSW5kZXgoKHMpID0+IHMuaWQgPT09IHN0YWdlSWQpO1xuICAgICAgaWYgKCF0aGlzLnNhdmUuZGVsZXRlZEJ1aWx0SW5JZHMuaW5jbHVkZXMoc3RhZ2VJZCkpIHtcbiAgICAgICAgdGhpcy5zYXZlLmRlbGV0ZWRCdWlsdEluSWRzLnB1c2goc3RhZ2VJZCk7XG4gICAgICB9XG4gICAgICBkZWxldGUgdGhpcy5zYXZlLmVkaXRlZEJ1aWx0SW5TdGFnZXNbc3RhZ2VJZF07XG4gICAgICBpZiAoZGVsZXRlZElkeCA+PSAwICYmIGRlbGV0ZWRJZHggPCB0aGlzLnNhdmUudW5sb2NrZWRCdWlsdEluQ291bnQpIHtcbiAgICAgICAgdGhpcy5zYXZlLnVubG9ja2VkQnVpbHRJbkNvdW50ID0gTWF0aC5tYXgoMSwgdGhpcy5zYXZlLnVubG9ja2VkQnVpbHRJbkNvdW50IC0gMSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2F2ZS5jdXN0b21TdGFnZXMgPSB0aGlzLnNhdmUuY3VzdG9tU3RhZ2VzLmZpbHRlcigocykgPT4gcy5pZCAhPT0gc3RhZ2VJZCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmVkaXRpbmdTdGFnZUlkID09PSBzdGFnZUlkKSB7XG4gICAgICB0aGlzLmVkaXRpbmdTdGFnZUlkID0gbnVsbDtcbiAgICAgIHRoaXMuZWRpdGluZ1N0YWdlSXNCdWlsdEluID0gZmFsc2U7XG4gICAgICB0aGlzLmVkaXRpbmdTdGFnZU5hbWUgPSAnJztcbiAgICAgIHRoaXMudWkudXBkYXRlRWRpdFN0YWdlTGFiZWwobnVsbCk7XG4gICAgfVxuICAgIHRoaXMuc2F2ZS5jbGVhcmVkU3RhZ2VJZHMgPSB0aGlzLnNhdmUuY2xlYXJlZFN0YWdlSWRzLmZpbHRlcigoaWQpID0+IGlkICE9PSBzdGFnZUlkKTtcbiAgICBwZXJzaXN0U2F2ZURhdGEodGhpcy5zYXZlKTtcblxuICAgIC8vIEhhbmRsZSBkZWxldGluZyB0aGUgY3VycmVudGx5IGFjdGl2ZSBvciBzaG93Y2FzZSBzdGFnZSBjbGVhbmx5XG4gICAgaWYgKHRoaXMuY3VycmVudFN0YWdlLmlkID09PSBzdGFnZUlkKSB7XG4gICAgICBjb25zdCByZW1haW5pbmcgPSB0aGlzLmdldEFsbFBsYXlhYmxlU3RhZ2VzKCk7XG4gICAgICBpZiAocmVtYWluaW5nLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5jdXJyZW50U3RhZ2UgPSB7IC4uLnJlbWFpbmluZ1swXSwgZ3JpZDogWy4uLnJlbWFpbmluZ1swXS5ncmlkXSB9O1xuICAgICAgICB0aGlzLmxvYWRTdGFnZUludG9Xb3JsZCh0aGlzLmN1cnJlbnRTdGFnZSwgdHJ1ZSk7XG4gICAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGUgPT09ICdjbGVhcicpIHtcbiAgICAgICAgICB0aGlzLm1vZGUgPSAncGxheWluZyc7XG4gICAgICAgICAgdGhpcy53b3JsZC5zdG9wQ2VsZWJyYXRpb24oKTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZUh1ZFN0YXRzKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY3VycmVudFN0YWdlID0gdGhpcy5nZXRGYWxsYmFja1Nob3djYXNlU3RhZ2UoKTtcbiAgICAgICAgdGhpcy5sb2FkU3RhZ2VJbnRvV29ybGQodGhpcy5jdXJyZW50U3RhZ2UsIHRydWUpO1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAncGxheWluZycgfHwgdGhpcy5tb2RlID09PSAnY2xlYXInKSB7XG4gICAgICAgICAgdGhpcy51cGRhdGVIdWRTdGF0cygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51aS5zaG93VG9hc3QoJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA5Mlx1NTI0QVx1OTY2NFx1MzA1N1x1MzA3RVx1MzA1N1x1MzA1RicpO1xuICAgIHRoaXMub3BlblN0YWdlU2VsZWN0KCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IEVESVQgTU9ERSA9PT09PT09PT09PT09PT09PT09PVxuXG4gIHB1YmxpYyBlbnRlckVkaXRNb2RlKHN0YWdlVG9FZGl0PzogU3RhZ2VEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5jYW5jZWxDbGVhclRpbWVycygpO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5tb2RlID0gJ2VkaXQnO1xuICAgIHRoaXMuaXNUZXN0UGxheSA9IGZhbHNlO1xuICAgIHRoaXMud29ybGQuc3RvcENlbGVicmF0aW9uKCk7XG4gICAgc2V0VG91Y2hHYW1lcGFkR2FtZXBsYXkoZmFsc2UpO1xuXG4gICAgaWYgKHN0YWdlVG9FZGl0KSB7XG4gICAgICB0aGlzLmVkaXRHcmlkID0gWy4uLnN0YWdlVG9FZGl0LmdyaWRdO1xuICAgICAgdGhpcy5lZGl0aW5nU3RhZ2VJZCA9IHN0YWdlVG9FZGl0LmlkO1xuICAgICAgdGhpcy5lZGl0aW5nU3RhZ2VJc0J1aWx0SW4gPSBzdGFnZVRvRWRpdC5pc0J1aWx0SW47XG4gICAgICB0aGlzLmVkaXRpbmdTdGFnZU5hbWUgPSBzdGFnZVRvRWRpdC5uYW1lO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMuZWRpdGluZ1N0YWdlSWQgJiYgdGhpcy5lZGl0R3JpZC5sZW5ndGggIT09IEdSSURfVyAqIEdSSURfSCkge1xuICAgICAgdGhpcy5lZGl0R3JpZCA9IGNyZWF0ZUJsYW5rUm9vbUdyaWQoKTtcbiAgICB9XG5cbiAgICB0aGlzLnVpLmNsb3NlTW9kYWwoKTtcbiAgICB0aGlzLnVpLnNob3dFZGl0SHVkKCk7XG4gICAgdGhpcy51aS51cGRhdGVFZGl0U3RhZ2VMYWJlbCh0aGlzLmVkaXRpbmdTdGFnZUlkID8gdGhpcy5lZGl0aW5nU3RhZ2VOYW1lIDogbnVsbCk7XG4gICAgdGhpcy51aS51cGRhdGVFZGl0UGFsZXR0ZSh0aGlzLnNlbGVjdGVkUGFydCk7XG4gICAgdGhpcy5yZWZyZXNoRWRpdFdvcmxkKCk7XG4gICAgdGhpcy53b3JsZC5yZXNldEVkaXRDYW1lcmEoZmFsc2UpO1xuICAgIHRoaXMud29ybGQuc2V0Q2FtZXJhU3RhdGUoJ3RvcGRvd24nLCB0cnVlLCBmYWxzZSwgdHJ1ZSk7XG4gICAgdGhpcy53b3JsZC5zZXRFZGl0Q3Vyc29yKHRoaXMuZWRpdEN1cnNvcik7XG4gICAgdGhpcy51aS51cGRhdGVFZGl0Q3Vyc29yKHRoaXMuZWRpdEN1cnNvcik7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuRWRpdFN0YWdlU2VsZWN0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgc2V0VG91Y2hHYW1lcGFkR2FtZXBsYXkoZmFsc2UpO1xuICAgIHRoaXMudWkub3BlbkVkaXRTdGFnZVNlbGVjdE1vZGFsKFxuICAgICAgdGhpcy5nZXRBY3RpdmVCdWlsdEluU3RhZ2VzKCksXG4gICAgICB0aGlzLnNhdmUuY3VzdG9tU3RhZ2VzLFxuICAgICAgdGhpcy5lZGl0aW5nU3RhZ2VJZFxuICAgICk7XG4gICAgaWYgKHRoaXMuZ3BBY3RpdmUpIHRoaXMudWkuaW5pdEdhbWVwYWRGb2N1cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkU3RhZ2VJbnRvRWRpdG9yKHN0YWdlOiBTdGFnZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5lZGl0R3JpZCA9IFsuLi5zdGFnZS5ncmlkXTtcbiAgICB0aGlzLmVkaXRpbmdTdGFnZUlkID0gc3RhZ2UuaWQ7XG4gICAgdGhpcy5lZGl0aW5nU3RhZ2VJc0J1aWx0SW4gPSBzdGFnZS5pc0J1aWx0SW47XG4gICAgdGhpcy5lZGl0aW5nU3RhZ2VOYW1lID0gc3RhZ2UubmFtZTtcbiAgICB0aGlzLnVpLnVwZGF0ZUVkaXRTdGFnZUxhYmVsKHRoaXMuZWRpdGluZ1N0YWdlTmFtZSk7XG4gICAgdGhpcy5yZWZyZXNoRWRpdFdvcmxkKCk7XG4gICAgdGhpcy53b3JsZC5yZXNldEVkaXRDYW1lcmEoZmFsc2UpO1xuICAgIHRoaXMud29ybGQuc2V0Q2FtZXJhU3RhdGUoJ3RvcGRvd24nLCB0cnVlLCBmYWxzZSwgdHJ1ZSk7XG4gICAgdGhpcy53b3JsZC5zZXRFZGl0Q3Vyc29yKHRoaXMuZWRpdEN1cnNvcik7XG4gICAgdGhpcy51aS51cGRhdGVFZGl0Q3Vyc29yKHRoaXMuZWRpdEN1cnNvcik7XG4gICAgdGhpcy51aS5zaG93VG9hc3QoYFx1MzAwQyR7c3RhZ2UubmFtZX1cdTMwMERcdTMwOTJcdTMwQThcdTMwQzdcdTMwQTNcdTMwQzNcdTMwQzhcdTMwNkJcdThBQURcdTMwN0ZcdThGQkNcdTMwN0ZcdTMwN0VcdTMwNTdcdTMwNUZgKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXR1cm5Ub0VkaXRNb2RlKCk6IHZvaWQge1xuICAgIHRoaXMuY2FuY2VsQ2xlYXJUaW1lcnMoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5tb2RlID0gJ2VkaXQnO1xuICAgIHRoaXMuaXNUZXN0UGxheSA9IGZhbHNlO1xuICAgIHRoaXMud29ybGQuc3RvcENlbGVicmF0aW9uKCk7XG4gICAgc2V0VG91Y2hHYW1lcGFkR2FtZXBsYXkoZmFsc2UpO1xuICAgIHRoaXMudWkuY2xvc2VNb2RhbCgpO1xuICAgIHRoaXMudWkuc2hvd0VkaXRIdWQoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZUVkaXRTdGFnZUxhYmVsKHRoaXMuZWRpdGluZ1N0YWdlSWQgPyB0aGlzLmVkaXRpbmdTdGFnZU5hbWUgOiBudWxsKTtcbiAgICB0aGlzLnVpLnVwZGF0ZUVkaXRQYWxldHRlKHRoaXMuc2VsZWN0ZWRQYXJ0KTtcbiAgICB0aGlzLnJlZnJlc2hFZGl0V29ybGQoKTtcbiAgICB0aGlzLndvcmxkLnNldENhbWVyYVN0YXRlKCd0b3Bkb3duJywgdHJ1ZSwgZmFsc2UsIHRydWUpO1xuICAgIHRoaXMud29ybGQuc2V0RWRpdEN1cnNvcih0aGlzLmVkaXRDdXJzb3IpO1xuICAgIHRoaXMudWkudXBkYXRlRWRpdEN1cnNvcih0aGlzLmVkaXRDdXJzb3IpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0RWRpdFRvQmxhbmsoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgIHRoaXMuZWRpdEdyaWQgPSBjcmVhdGVCbGFua1Jvb21HcmlkKCk7XG4gICAgdGhpcy5lZGl0aW5nU3RhZ2VJZCA9IG51bGw7XG4gICAgdGhpcy5lZGl0aW5nU3RhZ2VJc0J1aWx0SW4gPSBmYWxzZTtcbiAgICB0aGlzLmVkaXRpbmdTdGFnZU5hbWUgPSAnJztcbiAgICB0aGlzLnVpLnVwZGF0ZUVkaXRTdGFnZUxhYmVsKG51bGwpO1xuICAgIHRoaXMucmVmcmVzaEVkaXRXb3JsZCgpO1xuICAgIHRoaXMud29ybGQucmVzZXRFZGl0Q2FtZXJhKGZhbHNlKTtcbiAgICB0aGlzLndvcmxkLnNldENhbWVyYVN0YXRlKCd0b3Bkb3duJywgdHJ1ZSwgZmFsc2UsIHRydWUpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KCcyNVx1MDBENzIwIFx1MzA2RVx1NjVCMFx1ODk4Rlx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA5Mlx1NEY1Q1x1NjIxMFx1MzA1N1x1MzA3RVx1MzA1N1x1MzA1RicpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5UZXh0SW1wb3J0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgIHRoaXMudWkub3BlblRleHRJbXBvcnRNb2RhbCgpO1xuICAgIGlmICh0aGlzLmdwQWN0aXZlKSB0aGlzLnVpLmluaXRHYW1lcGFkRm9jdXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW1wb3J0VGV4dEludG9FZGl0b3IocmF3VGV4dDogc3RyaW5nKTogeyBvazogYm9vbGVhbjsgcmVhc29uPzogc3RyaW5nIH0ge1xuICAgIGNvbnN0IHJlcyA9IHBhcnNlU29rb2JhblRleHQocmF3VGV4dCk7XG4gICAgaWYgKCFyZXMub2sgfHwgIXJlcy5ncmlkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VuZG8nKTtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiByZXMucmVhc29uIH07XG4gICAgfVxuICAgIHRoaXMuZWRpdEdyaWQgPSByZXMuZ3JpZDtcbiAgICB0aGlzLmVkaXRpbmdTdGFnZUlkID0gbnVsbDtcbiAgICB0aGlzLmVkaXRpbmdTdGFnZUlzQnVpbHRJbiA9IGZhbHNlO1xuICAgIHRoaXMuZWRpdGluZ1N0YWdlTmFtZSA9ICcnO1xuICAgIHRoaXMudWkudXBkYXRlRWRpdFN0YWdlTGFiZWwobnVsbCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCd0YXJnZXQnKTtcbiAgICB0aGlzLnJlZnJlc2hFZGl0V29ybGQoKTtcbiAgICB0aGlzLndvcmxkLnJlc2V0RWRpdENhbWVyYShmYWxzZSk7XG4gICAgdGhpcy53b3JsZC5zZXRDYW1lcmFTdGF0ZSgndG9wZG93bicsIHRydWUsIGZhbHNlLCB0cnVlKTtcbiAgICBjb25zdCBub3RlID0gcmVzLnRydW5jYXRlZCA/ICdcdUZGMDgyNVx1MDBENzIwXHUzMDkyXHU4RDg1XHUzMDQ4XHUzMDhCXHU5MEU4XHU1MjA2XHUzMDZGXHU1MjA3XHUzMDhBXHU4QTcwXHUzMDgxXHUzMDdFXHUzMDU3XHUzMDVGXHVGRjA5JyA6ICcnO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgYFx1MzBDNlx1MzBBRFx1MzBCOVx1MzBDOFx1MzA0Qlx1MzA4OVx1OEFBRFx1MzA3Rlx1OEZCQ1x1MzA3Rlx1MzA3RVx1MzA1N1x1MzA1Rlx1RkYwOCR7cmVzLndpZHRofVx1MDBENyR7cmVzLmhlaWdodH1cdUZGMDkke25vdGV9YCxcbiAgICAgIDI2MDBcbiAgICApO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgcmV0dXJuIHsgb2s6IHRydWUgfTtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0RWRpdFBhcnQocGFydDogUGFydFR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkUGFydCA9IHBhcnQ7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgIHRoaXMudWkudXBkYXRlRWRpdFBhbGV0dGUocGFydCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaEVkaXRXb3JsZCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGF0aWNFZGl0ID0gbmV3IEFycmF5PG51bWJlcj4oR1JJRF9XICogR1JJRF9IKS5maWxsKFBhcnRUeXBlLkZsb29yKTtcbiAgICBjb25zdCBlZGl0VGFyZ2V0cyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICAgIGNvbnN0IGVkaXRCb3hlczogR3JpZFBvc1tdID0gW107XG4gICAgbGV0IGVkaXRQbGF5ZXI6IEdyaWRQb3MgfCBudWxsID0gbnVsbDtcblxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgR1JJRF9IOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9XOyB4KyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0geSAqIEdSSURfVyArIHg7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLmVkaXRHcmlkW2lkeF07XG4gICAgICAgIGlmIChwID09PSBQYXJ0VHlwZS5XYWxsKSBzdGF0aWNFZGl0W2lkeF0gPSBQYXJ0VHlwZS5XYWxsO1xuICAgICAgICBlbHNlIGlmIChwID09PSBQYXJ0VHlwZS5UYXJnZXQpIHtcbiAgICAgICAgICBzdGF0aWNFZGl0W2lkeF0gPSBQYXJ0VHlwZS5UYXJnZXQ7XG4gICAgICAgICAgZWRpdFRhcmdldHMuYWRkKGlkeCk7XG4gICAgICAgIH0gZWxzZSBpZiAocCA9PT0gUGFydFR5cGUuQm94KSB7XG4gICAgICAgICAgZWRpdEJveGVzLnB1c2goeyB4LCB5IH0pO1xuICAgICAgICB9IGVsc2UgaWYgKHAgPT09IFBhcnRUeXBlLlBsYXllcikge1xuICAgICAgICAgIGVkaXRQbGF5ZXIgPSB7IHgsIHkgfTtcbiAgICAgICAgfSBlbHNlIGlmIChwID09PSBQYXJ0VHlwZS5Cb3hPblRhcmdldCkge1xuICAgICAgICAgIHN0YXRpY0VkaXRbaWR4XSA9IFBhcnRUeXBlLlRhcmdldDtcbiAgICAgICAgICBlZGl0VGFyZ2V0cy5hZGQoaWR4KTtcbiAgICAgICAgICBlZGl0Qm94ZXMucHVzaCh7IHgsIHkgfSk7XG4gICAgICAgIH0gZWxzZSBpZiAocCA9PT0gUGFydFR5cGUuUGxheWVyT25UYXJnZXQpIHtcbiAgICAgICAgICBzdGF0aWNFZGl0W2lkeF0gPSBQYXJ0VHlwZS5UYXJnZXQ7XG4gICAgICAgICAgZWRpdFRhcmdldHMuYWRkKGlkeCk7XG4gICAgICAgICAgZWRpdFBsYXllciA9IHsgeCwgeSB9O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy53b3JsZC5zeW5jU3RhdGljU3RhZ2Uoc3RhdGljRWRpdCwgdHJ1ZSk7XG4gICAgdGhpcy53b3JsZC5zeW5jRHluYW1pY0VudGl0aWVzKGVkaXRQbGF5ZXIsIDAsIGVkaXRCb3hlcywgZWRpdFRhcmdldHMsIHRydWUpO1xuICAgIGNvbnN0IHZhbCA9IHZhbGlkYXRlU3RhZ2VHcmlkKHRoaXMuZWRpdEdyaWQpO1xuICAgIHRoaXMudWkudXBkYXRlRWRpdFN0YXRzKHZhbC5yb2JvdENvdW50LCB2YWwuYm94Q291bnQsIHZhbC50YXJnZXRDb3VudCk7XG4gIH1cblxuICBwcml2YXRlIHBhaW50RWRpdENlbGwoY2VsbDogR3JpZFBvcyk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IGNlbGwueSAqIEdSSURfVyArIGNlbGwueDtcbiAgICBpZiAoaWR4ID09PSB0aGlzLmxhc3RQYWludGVkSWR4ICYmIHRoaXMuZWRpdEdyaWRbaWR4XSA9PT0gdGhpcy5zZWxlY3RlZFBhcnQpIHJldHVybjtcbiAgICB0aGlzLmxhc3RQYWludGVkSWR4ID0gaWR4O1xuXG4gICAgLy8gRW5zdXJlIG9ubHkgMSBwbGF5ZXIgcm9ib3QgZXhpc3RzIG9uIHRoZSBib2FyZFxuICAgIGlmICh0aGlzLnNlbGVjdGVkUGFydCA9PT0gUGFydFR5cGUuUGxheWVyKSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZWRpdEdyaWQubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHRoaXMuZWRpdEdyaWRbaV0gPT09IFBhcnRUeXBlLlBsYXllcikge1xuICAgICAgICAgIHRoaXMuZWRpdEdyaWRbaV0gPSBQYXJ0VHlwZS5GbG9vcjtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmVkaXRHcmlkW2ldID09PSBQYXJ0VHlwZS5QbGF5ZXJPblRhcmdldCkge1xuICAgICAgICAgIHRoaXMuZWRpdEdyaWRbaV0gPSBQYXJ0VHlwZS5UYXJnZXQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5lZGl0R3JpZFtpZHhdICE9PSB0aGlzLnNlbGVjdGVkUGFydCkge1xuICAgICAgdGhpcy5lZGl0R3JpZFtpZHhdID0gdGhpcy5zZWxlY3RlZFBhcnQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BsYWNlJyk7XG4gICAgICB0aGlzLnJlZnJlc2hFZGl0V29ybGQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGV5ZWRyb3BFZGl0Q2VsbChjZWxsOiBHcmlkUG9zKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gY2VsbC55ICogR1JJRF9XICsgY2VsbC54O1xuICAgIGNvbnN0IHJhd1BpY2tlZCA9IHRoaXMuZWRpdEdyaWRbaWR4XSBhcyBQYXJ0VHlwZTtcbiAgICBjb25zdCBwaWNrZWQgPVxuICAgICAgcmF3UGlja2VkID09PSBQYXJ0VHlwZS5QbGF5ZXJPblRhcmdldFxuICAgICAgICA/IFBhcnRUeXBlLlBsYXllclxuICAgICAgICA6IHJhd1BpY2tlZDtcbiAgICB0aGlzLnNlbGVjdGVkUGFydCA9IHBpY2tlZDtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2V5ZWRyb3BwZXInKTtcbiAgICB0aGlzLnVpLnVwZGF0ZUVkaXRQYWxldHRlKHBpY2tlZCk7XG4gICAgdGhpcy51aS5zaG93VG9hc3QoYFx1MzBCOVx1MzBERFx1MzBBNFx1MzBDOFx1RkYxQSR7UEFSVF9OQU1FU1twaWNrZWRdfSBcdTMwOTJcdTkwNzhcdTYyOUVgLCAxNDAwKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFRlc3RQbGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IGNoZWNrID0gdmFsaWRhdGVTdGFnZUdyaWQodGhpcy5lZGl0R3JpZCk7XG4gICAgaWYgKCFjaGVjay5vaykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1bmRvJyk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChjaGVjay5yZWFzb24gfHwgJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1OEEyRFx1NUI5QVx1MzA5Mlx1NzhCQVx1OEE4RFx1MzA1N1x1MzA2Nlx1MzA0Rlx1MzA2MFx1MzA1NVx1MzA0NCcsIDI0MDApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCB0ZXN0U3RhZ2U6IFN0YWdlRGF0YSA9IHtcbiAgICAgIGlkOiB0aGlzLmVkaXRpbmdTdGFnZUlkIHx8ICdlZGl0X3Rlc3Rfc3RhZ2UnLFxuICAgICAgbmFtZTogdGhpcy5lZGl0aW5nU3RhZ2VOYW1lIHx8ICdcdTMwQzZcdTMwQjlcdTMwQzhcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjgnLFxuICAgICAgaXNCdWlsdEluOiB0aGlzLmVkaXRpbmdTdGFnZUlzQnVpbHRJbixcbiAgICAgIGdyaWQ6IFsuLi50aGlzLmVkaXRHcmlkXSxcbiAgICB9O1xuICAgIHRoaXMuc3RhcnRTdGFnZSh0ZXN0U3RhZ2UsIHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuU2F2ZU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGNoZWNrID0gdmFsaWRhdGVTdGFnZUdyaWQodGhpcy5lZGl0R3JpZCk7XG4gICAgaWYgKCFjaGVjay5vaykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1bmRvJyk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChjaGVjay5yZWFzb24gfHwgJ1x1NEZERFx1NUI1OFx1NTI0RFx1MzA2Qlx1MzBEMVx1MzBGQ1x1MzBDNFx1MzA5Mlx1NzhCQVx1OEE4RFx1MzA1N1x1MzA2Nlx1MzA0Rlx1MzA2MFx1MzA1NVx1MzA0NCcsIDI0MDApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBkZWZhdWx0TmFtZSA9XG4gICAgICB0aGlzLmVkaXRpbmdTdGFnZU5hbWUgfHwgYFx1MzBERVx1MzBBNFx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOCAke3RoaXMuc2F2ZS5jdXN0b21TdGFnZXMubGVuZ3RoICsgMX1gO1xuICAgIHRoaXMudWkub3BlblNhdmVTdGFnZU1vZGFsKGRlZmF1bHROYW1lLCB0aGlzLmVkaXRpbmdTdGFnZUlkICE9PSBudWxsLCB0aGlzLmVkaXRpbmdTdGFnZU5hbWUpO1xuICAgIGlmICh0aGlzLmdwQWN0aXZlKSB0aGlzLnVpLmluaXRHYW1lcGFkRm9jdXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2F2ZUVkaXRlZFN0YWdlKG5hbWU6IHN0cmluZywgb3ZlcndyaXRlRXhpc3Rpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RhcmdldCcpO1xuICAgIGlmIChvdmVyd3JpdGVFeGlzdGluZyAmJiB0aGlzLmVkaXRpbmdTdGFnZUlkKSB7XG4gICAgICBpZiAodGhpcy5lZGl0aW5nU3RhZ2VJc0J1aWx0SW4pIHtcbiAgICAgICAgdGhpcy5zYXZlLmVkaXRlZEJ1aWx0SW5TdGFnZXNbdGhpcy5lZGl0aW5nU3RhZ2VJZF0gPSB7XG4gICAgICAgICAgbmFtZSxcbiAgICAgICAgICBncmlkOiBbLi4udGhpcy5lZGl0R3JpZF0sXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMuZWRpdGluZ1N0YWdlTmFtZSA9IG5hbWU7XG4gICAgICAgIHRoaXMudWkudXBkYXRlRWRpdFN0YWdlTGFiZWwobmFtZSk7XG4gICAgICAgIGlmICh0aGlzLmN1cnJlbnRTdGFnZS5pZCA9PT0gdGhpcy5lZGl0aW5nU3RhZ2VJZCkge1xuICAgICAgICAgIHRoaXMuY3VycmVudFN0YWdlID0geyAuLi50aGlzLmN1cnJlbnRTdGFnZSwgbmFtZSwgZ3JpZDogWy4uLnRoaXMuZWRpdEdyaWRdIH07XG4gICAgICAgIH1cbiAgICAgICAgcGVyc2lzdFNhdmVEYXRhKHRoaXMuc2F2ZSk7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBcdTMwMEMke25hbWV9XHUzMDBEXHUzMDkyXHU0RTBBXHU2NkY4XHUzMDREXHU0RkREXHU1QjU4XHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGXHVGRjAxYCk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgY29uc3QgaWR4ID0gdGhpcy5zYXZlLmN1c3RvbVN0YWdlcy5maW5kSW5kZXgoKHMpID0+IHMuaWQgPT09IHRoaXMuZWRpdGluZ1N0YWdlSWQpO1xuICAgICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICAgIHRoaXMuc2F2ZS5jdXN0b21TdGFnZXNbaWR4XSA9IHtcbiAgICAgICAgICAuLi50aGlzLnNhdmUuY3VzdG9tU3RhZ2VzW2lkeF0sXG4gICAgICAgICAgbmFtZSxcbiAgICAgICAgICBncmlkOiBbLi4udGhpcy5lZGl0R3JpZF0sXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMuZWRpdGluZ1N0YWdlTmFtZSA9IG5hbWU7XG4gICAgICAgIHRoaXMudWkudXBkYXRlRWRpdFN0YWdlTGFiZWwobmFtZSk7XG4gICAgICAgIGlmICh0aGlzLmN1cnJlbnRTdGFnZS5pZCA9PT0gdGhpcy5lZGl0aW5nU3RhZ2VJZCkge1xuICAgICAgICAgIHRoaXMuY3VycmVudFN0YWdlID0geyAuLi50aGlzLmN1cnJlbnRTdGFnZSwgbmFtZSwgZ3JpZDogWy4uLnRoaXMuZWRpdEdyaWRdIH07XG4gICAgICAgIH1cbiAgICAgICAgcGVyc2lzdFNhdmVEYXRhKHRoaXMuc2F2ZSk7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBcdTMwMEMke25hbWV9XHUzMDBEXHUzMDkyXHU0RTBBXHU2NkY4XHUzMDREXHU0RkREXHU1QjU4XHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGXHVGRjAxYCk7XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBuZXdTdGFnZTogU3RhZ2VEYXRhID0ge1xuICAgICAgaWQ6IGBjdXN0b21fJHtEYXRlLm5vdygpfV8ke01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDEwMDApfWAsXG4gICAgICBuYW1lLFxuICAgICAgaXNCdWlsdEluOiBmYWxzZSxcbiAgICAgIGdyaWQ6IFsuLi50aGlzLmVkaXRHcmlkXSxcbiAgICB9O1xuICAgIHRoaXMuc2F2ZS5jdXN0b21TdGFnZXMucHVzaChuZXdTdGFnZSk7XG4gICAgdGhpcy5lZGl0aW5nU3RhZ2VJZCA9IG5ld1N0YWdlLmlkO1xuICAgIHRoaXMuZWRpdGluZ1N0YWdlSXNCdWlsdEluID0gZmFsc2U7XG4gICAgdGhpcy5lZGl0aW5nU3RhZ2VOYW1lID0gbmFtZTtcbiAgICB0aGlzLnVpLnVwZGF0ZUVkaXRTdGFnZUxhYmVsKG5hbWUpO1xuICAgIHBlcnNpc3RTYXZlRGF0YSh0aGlzLnNhdmUpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KGBcdTMwMEMke25hbWV9XHUzMDBEXHUzMDkyXHU0RkREXHU1QjU4XHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGXHVGRjAxXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHU5MDc4XHU2MjlFXHUzMDRCXHUzMDg5XHU5MDRBXHUzMDc5XHUzMDdFXHUzMDU5YCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3ljbGVFZGl0UGFydChkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gRURJVF9QQVJUX09SREVSLmluZGV4T2YodGhpcy5zZWxlY3RlZFBhcnQpO1xuICAgIGNvbnN0IGJhc2UgPSBpZHggPj0gMCA/IGlkeCA6IDA7XG4gICAgY29uc3QgbmV4dCA9IEVESVRfUEFSVF9PUkRFUlsoYmFzZSArIGRlbHRhICsgRURJVF9QQVJUX09SREVSLmxlbmd0aCkgJSBFRElUX1BBUlRfT1JERVIubGVuZ3RoXTtcbiAgICB0aGlzLnNlbGVjdEVkaXRQYXJ0KG5leHQpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KGBcdTMwRDFcdTMwRkNcdTMwQzRcdUZGMUEke1BBUlRfTkFNRVNbbmV4dF19YCwgMTAwMCk7XG4gIH1cblxuICBwcml2YXRlIHRyYW5zZm9ybURpckJ5Q2FtZXJhWWF3KGl4OiBudW1iZXIsIGl5OiBudW1iZXIpOiB7IGR4OiBudW1iZXI7IGR5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgeWF3ID0gdGhpcy53b3JsZC5nZXRBY3RpdmVDYW1lcmFZYXcoKTtcbiAgICBjb25zdCBrID0gTWF0aC5yb3VuZCh5YXcgLyAoTWF0aC5QSSAvIDIpKTtcbiAgICBjb25zdCBjID0gTWF0aC5yb3VuZChNYXRoLmNvcyhrICogKE1hdGguUEkgLyAyKSkpO1xuICAgIGNvbnN0IHMgPSBNYXRoLnJvdW5kKE1hdGguc2luKGsgKiAoTWF0aC5QSSAvIDIpKSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGR4OiBpeCAqIGMgKyBpeSAqIHMsXG4gICAgICBkeTogLWl4ICogcyArIGl5ICogYyxcbiAgICB9O1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gSU5QVVQgJiBHQU1FUEFEID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRFdmVudHMoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgdGhpcy5zcGFjZURvd24gPSB0cnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBEb24ndCBoaWphY2sgdHlwaW5nIGluc2lkZSBzdGFnZSBuYW1lIGlucHV0IG9yIHRleHQgaW1wb3J0IHRleHRhcmVhXG4gICAgICBpZiAoXG4gICAgICAgIGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgJiZcbiAgICAgICAgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQudGFnTmFtZSA9PT0gJ0lOUFVUJyB8fFxuICAgICAgICAgIGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQudGFnTmFtZSA9PT0gJ1RFWFRBUkVBJylcbiAgICAgICkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnVpLmlzTW9kYWxPcGVuKCkpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyB8fCAoKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykgJiYgdGhpcy51aS5nZXRNb2RhbEtpbmQoKSA9PT0gJ21lbnUnKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNsb3NlTWVudSgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBraW5kID0gdGhpcy51aS5nZXRNb2RhbEtpbmQoKTtcbiAgICAgICAgaWYgKGtpbmQgPT09ICdzdGFnZXMnIHx8IGtpbmQgPT09ICdlZGl0LXN0YWdlcycgfHwga2luZCA9PT0gJ21lbnUnIHx8IGtpbmQgPT09ICdjbGVhcicgfHwga2luZCA9PT0gJ2NvbmZpcm0tZGVsZXRlJykge1xuICAgICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy51aS5tb3ZlR2FtZXBhZEZvY3VzKDAsIC0xKTtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgIHRoaXMudWkubW92ZUdhbWVwYWRGb2N1cygwLCAxKTtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgIHRoaXMudWkubW92ZUdhbWVwYWRGb2N1cygtMSwgMCk7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy51aS5tb3ZlR2FtZXBhZEZvY3VzKDEsIDApO1xuICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy51aS5hY3RpdmF0ZUdhbWVwYWRGb2N1cygpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydEdhbWVGcm9tVGl0bGUoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScgfHwgZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5vcGVuTWVudSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdlZGl0JyAmJiAhdGhpcy51aS5pc01vZGFsT3BlbigpKSB7XG4gICAgICAgIGlmIChlLmtleSA+PSAnMScgJiYgZS5rZXkgPD0gU3RyaW5nKEVESVRfUEFSVF9PUkRFUi5sZW5ndGgpKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RFZGl0UGFydChFRElUX1BBUlRfT1JERVJbTnVtYmVyKGUua2V5KSAtIDFdKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzAnKSB7XG4gICAgICAgICAgdGhpcy5yZXNldENhbWVyYSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMubW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudWkuaXNNb2RhbE9wZW4oKSkgcmV0dXJuO1xuXG4gICAgICBzd2l0Y2ggKGUua2V5KSB7XG4gICAgICAgIGNhc2UgJ0Fycm93VXAnOlxuICAgICAgICBjYXNlICd3JzpcbiAgICAgICAgY2FzZSAnVyc6IHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgY29uc3QgZCA9IHRoaXMudHJhbnNmb3JtRGlyQnlDYW1lcmFZYXcoMCwgLTEpO1xuICAgICAgICAgIHRoaXMubW92ZShkLmR4LCBkLmR5KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdBcnJvd0Rvd24nOlxuICAgICAgICBjYXNlICdzJzpcbiAgICAgICAgY2FzZSAnUyc6IHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgY29uc3QgZCA9IHRoaXMudHJhbnNmb3JtRGlyQnlDYW1lcmFZYXcoMCwgMSk7XG4gICAgICAgICAgdGhpcy5tb3ZlKGQuZHgsIGQuZHkpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ0Fycm93TGVmdCc6XG4gICAgICAgIGNhc2UgJ2EnOlxuICAgICAgICBjYXNlICdBJzoge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCBkID0gdGhpcy50cmFuc2Zvcm1EaXJCeUNhbWVyYVlhdygtMSwgMCk7XG4gICAgICAgICAgdGhpcy5tb3ZlKGQuZHgsIGQuZHkpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ0Fycm93UmlnaHQnOlxuICAgICAgICBjYXNlICdkJzpcbiAgICAgICAgY2FzZSAnRCc6IHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgY29uc3QgZCA9IHRoaXMudHJhbnNmb3JtRGlyQnlDYW1lcmFZYXcoMSwgMCk7XG4gICAgICAgICAgdGhpcy5tb3ZlKGQuZHgsIGQuZHkpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ3onOlxuICAgICAgICBjYXNlICdaJzpcbiAgICAgICAgY2FzZSAnQmFja3NwYWNlJzpcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy51bmRvKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3InOlxuICAgICAgICBjYXNlICdSJzpcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5yZXN0YXJ0U3RhZ2UoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnbCc6XG4gICAgICAgIGNhc2UgJ0wnOlxuICAgICAgICBjYXNlICdjJzpcbiAgICAgICAgY2FzZSAnQyc6XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMudG9nZ2xlQ2FtZXJhKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJzAnOlxuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnJlc2V0Q2FtZXJhKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCAoZSkgPT4ge1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICB0aGlzLnNwYWNlRG93biA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2JsdXInLCAoKSA9PiB7XG4gICAgICB0aGlzLnNwYWNlRG93biA9IGZhbHNlO1xuICAgICAgdGhpcy5kcmFnTW9kZSA9ICdub25lJztcbiAgICAgIHRoaXMubGFzdFBhaW50ZWRJZHggPSAtMTtcbiAgICB9KTtcblxuICAgIC8vIFN1cHByZXNzIGNvbnRleHQgbWVudSBvbiBjYW52YXMgZm9yIHJpZ2h0LWNsaWNrIGV5ZWRyb3BwZXIgJiBjYW1lcmEgb3JiaXRcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignY29udGV4dG1lbnUnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuXG4gICAgLy8gTW91c2Ugd2hlZWwgem9vbSBkaXJlY3RseSBvbiBjYW52YXMgKGlnbm9yZXMgVUkgcGFuZWxzICYgbW9kYWxzIGF1dG9tYXRpY2FsbHkpXG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAnd2hlZWwnLFxuICAgICAgKGUpID0+IHtcbiAgICAgICAgaWYgKHRoaXMudWkuaXNNb2RhbE9wZW4oKSkgcmV0dXJuO1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAnZWRpdCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgY29uc3QgZmFjdG9yID0gTWF0aC5leHAoZS5kZWx0YVkgKiAwLjAwMTIpO1xuICAgICAgICAgIHRoaXMud29ybGQuem9vbUVkaXRDYW1lcmEoZmFjdG9yKTtcbiAgICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMubW9kZSA9PT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kZSA9PT0gJ2NsZWFyJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCBmYWN0b3IgPSBNYXRoLmV4cChlLmRlbHRhWSAqIDAuMDAxMik7XG4gICAgICAgICAgdGhpcy53b3JsZC56b29tUGxheUNhbWVyYShmYWN0b3IpO1xuICAgICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICB7IHBhc3NpdmU6IGZhbHNlIH1cbiAgICApO1xuXG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudWkuY2xlYXJHYW1lcGFkRm9jdXMoKTtcbiAgICAgIHRoaXMuZ3BBY3RpdmUgPSBmYWxzZTtcblxuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ2VkaXQnICYmICF0aGlzLnVpLmlzTW9kYWxPcGVuKCkpIHtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnRQb3MgPSB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZIH07XG4gICAgICAgIHRoaXMuZHJhZ0xhc3RQb3MgPSB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZIH07XG5cbiAgICAgICAgaWYgKGUuYnV0dG9uID09PSAxIHx8IChlLmJ1dHRvbiA9PT0gMCAmJiB0aGlzLnNwYWNlRG93bikgfHwgKGUuYnV0dG9uID09PSAyICYmIGUuc2hpZnRLZXkpKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZHJhZ01vZGUgPSAnZWRpdC1wYW4nO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLndvcmxkLnNjcmVlblRvR3JpZENlbGwoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgICBpZiAoZS5idXR0b24gPT09IDIpIHtcbiAgICAgICAgICAvLyBXYWl0IGZvciBkcmFnIHRocmVzaG9sZDogcXVpY2sgcmlnaHQtY2xpY2sgPSBleWVkcm9wcGVyLCByaWdodC1kcmFnID0gb3JiaXQvdGlsdFxuICAgICAgICAgIHRoaXMuZHJhZ01vZGUgPSAnZWRpdC1yaWdodC1wZW5kaW5nJztcbiAgICAgICAgICB0aGlzLmRyYWdTdGFydENlbGwgPSBjZWxsO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChlLmJ1dHRvbiA9PT0gMCAmJiBjZWxsKSB7XG4gICAgICAgICAgdGhpcy5kcmFnTW9kZSA9ICdlZGl0LXBhaW50JztcbiAgICAgICAgICB0aGlzLmxhc3RQYWludGVkSWR4ID0gLTE7XG4gICAgICAgICAgdGhpcy5lZGl0Q3Vyc29yID0geyAuLi5jZWxsIH07XG4gICAgICAgICAgdGhpcy53b3JsZC5zZXRFZGl0Q3Vyc29yKHRoaXMuZWRpdEN1cnNvcik7XG4gICAgICAgICAgdGhpcy51aS51cGRhdGVFZGl0Q3Vyc29yKHRoaXMuZWRpdEN1cnNvcik7XG4gICAgICAgICAgdGhpcy5wYWludEVkaXRDZWxsKGNlbGwpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKCh0aGlzLm1vZGUgPT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGUgPT09ICdjbGVhcicpICYmICF0aGlzLnVpLmlzTW9kYWxPcGVuKCkpIHtcbiAgICAgICAgaWYgKGUucG9pbnRlclR5cGUgPT09ICd0b3VjaCcpIHtcbiAgICAgICAgICBpZiAodGhpcy5tb2RlID09PSAncGxheWluZycpIHtcbiAgICAgICAgICAgIHRoaXMuc3dpcGVTdGFydCA9IHsgeDogZS5jbGllbnRYLCB5OiBlLmNsaWVudFkgfTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAoZS5idXR0b24gPT09IDAgfHwgZS5idXR0b24gPT09IDEgfHwgZS5idXR0b24gPT09IDIpIHtcbiAgICAgICAgICBpZiAoZS5idXR0b24gPT09IDEpIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmRyYWdNb2RlID0gJ3BsYXktb3JiaXQnO1xuICAgICAgICAgIHRoaXMuZHJhZ1N0YXJ0UG9zID0geyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9O1xuICAgICAgICAgIHRoaXMuZHJhZ0xhc3RQb3MgPSB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZIH07XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIHRoaXMuZHJhZ0xhc3RQb3MueDtcbiAgICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5kcmFnTGFzdFBvcy55O1xuICAgICAgdGhpcy5kcmFnTGFzdFBvcyA9IHsgeDogZS5jbGllbnRYLCB5OiBlLmNsaWVudFkgfTtcblxuICAgICAgaWYgKHRoaXMuZHJhZ01vZGUgPT09ICdlZGl0LXBhbicpIHtcbiAgICAgICAgdGhpcy53b3JsZC5wYW5FZGl0Q2FtZXJhQnlQaXhlbHMoZHgsIGR5KTtcbiAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5kcmFnTW9kZSA9PT0gJ2VkaXQtcmlnaHQtcGVuZGluZycpIHtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoXG4gICAgICAgICAgZS5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRQb3MueCxcbiAgICAgICAgICBlLmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFBvcy55XG4gICAgICAgICk7XG4gICAgICAgIGlmIChkaXN0ID4gNikge1xuICAgICAgICAgIHRoaXMuZHJhZ01vZGUgPSAnZWRpdC1vcmJpdCc7XG4gICAgICAgICAgdGhpcy53b3JsZC5vcmJpdEVkaXRDYW1lcmEoXG4gICAgICAgICAgICAtKGUuY2xpZW50WCAtIHRoaXMuZHJhZ1N0YXJ0UG9zLngpICogMC4wMDc1LFxuICAgICAgICAgICAgKGUuY2xpZW50WSAtIHRoaXMuZHJhZ1N0YXJ0UG9zLnkpICogMC4wMDY1XG4gICAgICAgICAgKTtcbiAgICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuZHJhZ01vZGUgPT09ICdlZGl0LW9yYml0Jykge1xuICAgICAgICB0aGlzLndvcmxkLm9yYml0RWRpdENhbWVyYSgtZHggKiAwLjAwNzUsIGR5ICogMC4wMDY1KTtcbiAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5kcmFnTW9kZSA9PT0gJ3BsYXktb3JiaXQnKSB7XG4gICAgICAgIHRoaXMud29ybGQub3JiaXRQbGF5Q2FtZXJhKC1keCAqIDAuMDA3NSwgZHkgKiAwLjAwNjUpO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdlZGl0JyAmJiAhdGhpcy51aS5pc01vZGFsT3BlbigpKSB7XG4gICAgICAgIGlmICh0aGlzLmRyYWdNb2RlID09PSAnZWRpdC1wYWludCcgfHwgZS50YXJnZXQgPT09IGNhbnZhcykge1xuICAgICAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLndvcmxkLnNjcmVlblRvR3JpZENlbGwoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgICAgIGlmIChjZWxsKSB7XG4gICAgICAgICAgICB0aGlzLmVkaXRDdXJzb3IgPSB7IC4uLmNlbGwgfTtcbiAgICAgICAgICAgIHRoaXMud29ybGQuc2V0RWRpdEN1cnNvcih0aGlzLmVkaXRDdXJzb3IpO1xuICAgICAgICAgICAgdGhpcy51aS51cGRhdGVFZGl0Q3Vyc29yKHRoaXMuZWRpdEN1cnNvcik7XG4gICAgICAgICAgICBpZiAodGhpcy5kcmFnTW9kZSA9PT0gJ2VkaXQtcGFpbnQnKSB7XG4gICAgICAgICAgICAgIHRoaXMucGFpbnRFZGl0Q2VsbChjZWxsKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZFBvaW50ZXIgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnTW9kZSA9PT0gJ2VkaXQtcmlnaHQtcGVuZGluZycgJiYgdGhpcy5kcmFnU3RhcnRDZWxsKSB7XG4gICAgICAgIHRoaXMuZWRpdEN1cnNvciA9IHsgLi4udGhpcy5kcmFnU3RhcnRDZWxsIH07XG4gICAgICAgIHRoaXMud29ybGQuc2V0RWRpdEN1cnNvcih0aGlzLmVkaXRDdXJzb3IpO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZUVkaXRDdXJzb3IodGhpcy5lZGl0Q3Vyc29yKTtcbiAgICAgICAgdGhpcy5leWVkcm9wRWRpdENlbGwodGhpcy5kcmFnU3RhcnRDZWxsKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5kcmFnTW9kZSA9ICdub25lJztcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0Q2VsbCA9IG51bGw7XG4gICAgICB0aGlzLmxhc3RQYWludGVkSWR4ID0gLTE7XG5cbiAgICAgIGlmICh0aGlzLnN3aXBlU3RhcnQgJiYgdGhpcy5tb2RlID09PSAncGxheWluZycpIHtcbiAgICAgICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLnN3aXBlU3RhcnQueDtcbiAgICAgICAgY29uc3QgZHkgPSBlLmNsaWVudFkgLSB0aGlzLnN3aXBlU3RhcnQueTtcbiAgICAgICAgdGhpcy5zd2lwZVN0YXJ0ID0gbnVsbDtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICAgICAgaWYgKGRpc3QgPiAyOCkge1xuICAgICAgICAgIGNvbnN0IGRpciA9XG4gICAgICAgICAgICBNYXRoLmFicyhkeCkgPiBNYXRoLmFicyhkeSlcbiAgICAgICAgICAgICAgPyB0aGlzLnRyYW5zZm9ybURpckJ5Q2FtZXJhWWF3KGR4ID4gMCA/IDEgOiAtMSwgMClcbiAgICAgICAgICAgICAgOiB0aGlzLnRyYW5zZm9ybURpckJ5Q2FtZXJhWWF3KDAsIGR5ID4gMCA/IDEgOiAtMSk7XG4gICAgICAgICAgdGhpcy5tb3ZlKGRpci5keCwgZGlyLmR5KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH07XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kUG9pbnRlcik7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRyYWdNb2RlID0gJ25vbmUnO1xuICAgICAgdGhpcy5kcmFnU3RhcnRDZWxsID0gbnVsbDtcbiAgICAgIHRoaXMubGFzdFBhaW50ZWRJZHggPSAtMTtcbiAgICAgIHRoaXMuc3dpcGVTdGFydCA9IG51bGw7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICBjb25zdCBwYWQgPSBwYWRzLmZpbmQoKHApID0+IHAgJiYgcC5jb25uZWN0ZWQpO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICB0aGlzLmdwTW92ZUNvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5ncE1vdmVDb29sZG93biAtIGR0KTtcbiAgICB0aGlzLmdwVWlDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZ3BVaUNvb2xkb3duIC0gZHQpO1xuICAgIHRoaXMuZ3BFZGl0TW92ZUNvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5ncEVkaXRNb3ZlQ29vbGRvd24gLSBkdCk7XG5cbiAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKTogYm9vbGVhbiA9PiBCb29sZWFuKHBhZC5idXR0b25zW2lkeF0/LnByZXNzZWQpO1xuICAgIGNvbnN0IGJ0blZhbHVlID0gKGlkeDogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICAgIGNvbnN0IGIgPSBwYWQuYnV0dG9uc1tpZHhdO1xuICAgICAgaWYgKCFiKSByZXR1cm4gMDtcbiAgICAgIHJldHVybiB0eXBlb2YgYi52YWx1ZSA9PT0gJ251bWJlcicgPyBiLnZhbHVlIDogYi5wcmVzc2VkID8gMSA6IDA7XG4gICAgfTtcbiAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT4gcHJlc3NlZChpZHgpICYmICF0aGlzLmdwUHJldkJ1dHRvbnNbaWR4XTtcblxuICAgIGNvbnN0IGx4ID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICBjb25zdCBseSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgY29uc3QgcnggPSBwYWQuYXhlc1syXSA/PyAwO1xuICAgIGNvbnN0IHJ5ID0gcGFkLmF4ZXNbM10gPz8gMDtcblxuICAgIGNvbnN0IGFueUJ1dHRvbk5vdyA9IHBhZC5idXR0b25zLnNvbWUoKGIpID0+IGIucHJlc3NlZCk7XG4gICAgY29uc3QgYW55QXhpc05vdyA9XG4gICAgICBNYXRoLmFicyhseCkgPiAwLjM1IHx8XG4gICAgICBNYXRoLmFicyhseSkgPiAwLjM1IHx8XG4gICAgICBNYXRoLmFicyhyeCkgPiAwLjI1IHx8XG4gICAgICBNYXRoLmFicyhyeSkgPiAwLjI1O1xuICAgIGlmIChhbnlCdXR0b25Ob3cgfHwgYW55QXhpc05vdykge1xuICAgICAgaWYgKCF0aGlzLmdwQWN0aXZlKSB7XG4gICAgICAgIHRoaXMuZ3BBY3RpdmUgPSB0cnVlO1xuICAgICAgICBpZiAodGhpcy51aS5pc01vZGFsT3BlbigpIHx8IHRoaXMubW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIHRoaXMudWkuaW5pdEdhbWVwYWRGb2N1cygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVhZCBkaXNjcmV0ZSBkaXJlY3Rpb24gZnJvbSBELXBhZCAoMTItMTUpIG9yIExlZnQgU3RpY2tcbiAgICBsZXQgZGlyWCA9IDA7XG4gICAgbGV0IGRpclkgPSAwO1xuICAgIGlmIChwcmVzc2VkKDEyKSB8fCBseSA8IC0wLjUyKSBkaXJZID0gLTE7XG4gICAgZWxzZSBpZiAocHJlc3NlZCgxMykgfHwgbHkgPiAwLjUyKSBkaXJZID0gMTtcbiAgICBlbHNlIGlmIChwcmVzc2VkKDE0KSB8fCBseCA8IC0wLjUyKSBkaXJYID0gLTE7XG4gICAgZWxzZSBpZiAocHJlc3NlZCgxNSkgfHwgbHggPiAwLjUyKSBkaXJYID0gMTtcblxuICAgIC8vIDEuIFVJIC8gTWVudSAvIE1vZGFsIC8gVGl0bGUgTmF2aWdhdGlvblxuICAgIGlmICh0aGlzLnVpLmlzTW9kYWxPcGVuKCkgfHwgdGhpcy5tb2RlID09PSAndGl0bGUnKSB7XG4gICAgICBpZiAoKGRpclggIT09IDAgfHwgZGlyWSAhPT0gMCkgJiYgdGhpcy5ncFVpQ29vbGRvd24gPD0gMCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMudWkubW92ZUdhbWVwYWRGb2N1cyhkaXJYLCBkaXJZKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLmdwVWlDb29sZG93biA9IDAuMTc7XG4gICAgICB9XG5cbiAgICAgIC8vIFN0YWdlIHNlbGVjdCBwYWdpbmF0aW9uIHdpdGggTEIgKDQpIC8gUkIgKDUpXG4gICAgICBpZiAodGhpcy51aS5nZXRNb2RhbEtpbmQoKSA9PT0gJ3N0YWdlcycgfHwgdGhpcy51aS5nZXRNb2RhbEtpbmQoKSA9PT0gJ2VkaXQtc3RhZ2VzJykge1xuICAgICAgICBpZiAoanVzdFByZXNzZWQoNCkpIHRoaXMudWkucGFnZVN0YWdlU2VsZWN0KC0xKTtcbiAgICAgICAgZWxzZSBpZiAoanVzdFByZXNzZWQoNSkpIHRoaXMudWkucGFnZVN0YWdlU2VsZWN0KDEpO1xuICAgICAgfVxuXG4gICAgICAvLyBBIGJ1dHRvbiAoMCkgPT4gQWN0aXZhdGUgZm9jdXNlZCBidXR0b24vc3RhZ2UgY2FyZFxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDApKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy51aS5hY3RpdmF0ZUdhbWVwYWRGb2N1cygpO1xuICAgICAgfSBlbHNlIGlmIChqdXN0UHJlc3NlZCg5KSkge1xuICAgICAgICAvLyBTdGFydCBidXR0b24gKDkpOiBjb25maXJtIG9uIHRpdGxlLCBjbG9zZSBtZW51IGlmIGluIG1lbnUgbW9kYWxcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAndGl0bGUnICYmICF0aGlzLnVpLmlzTW9kYWxPcGVuKCkpIHtcbiAgICAgICAgICB0aGlzLnVpLmFjdGl2YXRlR2FtZXBhZEZvY3VzKCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy51aS5nZXRNb2RhbEtpbmQoKSA9PT0gJ21lbnUnKSB7XG4gICAgICAgICAgdGhpcy5jbG9zZU1lbnUoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnVpLmFjdGl2YXRlR2FtZXBhZEZvY3VzKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQiBidXR0b24gKDEpID0+IENhbmNlbCAvIENsb3NlIG1vZGFsXG4gICAgICBpZiAoanVzdFByZXNzZWQoMSkgJiYgdGhpcy51aS5pc01vZGFsT3BlbigpKSB7XG4gICAgICAgIGlmICh0aGlzLnVpLmdldE1vZGFsS2luZCgpID09PSAnY2xlYXInKSB7XG4gICAgICAgICAgaWYgKHRoaXMuaXNUZXN0UGxheSkgdGhpcy5yZXR1cm5Ub0VkaXRNb2RlKCk7XG4gICAgICAgICAgZWxzZSB0aGlzLm9wZW5TdGFnZVNlbGVjdCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuY2xvc2VNZW51KCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5ncFByZXZCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDIuIEVkaXRvciBNb2RlIChObyBtb2RhbCBvcGVuKVxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdlZGl0Jykge1xuICAgICAgLy8gRC1QYWQgLyBMZWZ0IFN0aWNrID0+IE1vdmUgMjV4MjAgZ3JpZCBjdXJzb3JcbiAgICAgIGlmIChkaXJYICE9PSAwIHx8IGRpclkgIT09IDApIHtcbiAgICAgICAgaWYgKHRoaXMuZ3BFZGl0TW92ZUNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgICBjb25zdCBkID0gdGhpcy50cmFuc2Zvcm1EaXJCeUNhbWVyYVlhdyhkaXJYLCBkaXJZKTtcbiAgICAgICAgICBjb25zdCBueCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEdSSURfVyAtIDEsIHRoaXMuZWRpdEN1cnNvci54ICsgZC5keCkpO1xuICAgICAgICAgIGNvbnN0IG55ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oR1JJRF9IIC0gMSwgdGhpcy5lZGl0Q3Vyc29yLnkgKyBkLmR5KSk7XG4gICAgICAgICAgaWYgKG54ICE9PSB0aGlzLmVkaXRDdXJzb3IueCB8fCBueSAhPT0gdGhpcy5lZGl0Q3Vyc29yLnkpIHtcbiAgICAgICAgICAgIHRoaXMuZWRpdEN1cnNvciA9IHsgeDogbngsIHk6IG55IH07XG4gICAgICAgICAgICB0aGlzLndvcmxkLnNldEVkaXRDdXJzb3IodGhpcy5lZGl0Q3Vyc29yKTtcbiAgICAgICAgICAgIHRoaXMudWkudXBkYXRlRWRpdEN1cnNvcih0aGlzLmVkaXRDdXJzb3IpO1xuICAgICAgICAgICAgaWYgKHByZXNzZWQoMCkpIHtcbiAgICAgICAgICAgICAgLy8gQ29udGludW91cyBwYWludCB3aGlsZSBob2xkaW5nIEFcbiAgICAgICAgICAgICAgdGhpcy5wYWludEVkaXRDZWxsKHRoaXMuZWRpdEN1cnNvcik7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLmdwRWRpdE1vdmVDb29sZG93biA9IHRoaXMuZ3BFZGl0TW92ZUhlbGQgPyAwLjA3NSA6IDAuMTk7XG4gICAgICAgICAgdGhpcy5ncEVkaXRNb3ZlSGVsZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZ3BFZGl0TW92ZUhlbGQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5ncEVkaXRNb3ZlQ29vbGRvd24gPSAwO1xuICAgICAgfVxuXG4gICAgICAvLyBBIGJ1dHRvbiAoMCkgPT4gUGxhY2UgYmxvY2sgYXQgY3Vyc29yXG4gICAgICBpZiAoanVzdFByZXNzZWQoMCkpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmxhc3RQYWludGVkSWR4ID0gLTE7XG4gICAgICAgIHRoaXMucGFpbnRFZGl0Q2VsbCh0aGlzLmVkaXRDdXJzb3IpO1xuICAgICAgfVxuXG4gICAgICAvLyBCIGJ1dHRvbiAoMSkgPT4gRXllZHJvcHBlciBhdCBjdXJzb3JcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgxKSkge1xuICAgICAgICB0aGlzLmV5ZWRyb3BFZGl0Q2VsbCh0aGlzLmVkaXRDdXJzb3IpO1xuICAgICAgfVxuXG4gICAgICAvLyBMQiAoNCkgLyBSQiAoNSkgPT4gQ3ljbGUgYmxvY2sgcGFsZXR0ZVxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDQpKSB0aGlzLmN5Y2xlRWRpdFBhcnQoLTEpO1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDUpKSB0aGlzLmN5Y2xlRWRpdFBhcnQoMSk7XG5cbiAgICAgIC8vIFggYnV0dG9uICgyKSA9PiBUZXN0IFBsYXlcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgyKSkgdGhpcy5zdGFydFRlc3RQbGF5KCk7XG5cbiAgICAgIC8vIFkgYnV0dG9uICgzKSA9PiBTYXZlIFN0YWdlIE1vZGFsXG4gICAgICBpZiAoanVzdFByZXNzZWQoMykpIHRoaXMub3BlblNhdmVNb2RhbCgpO1xuXG4gICAgICAvLyBTZWxlY3QvQmFjayAoOCkgPT4gUmVzZXQgRWRpdG9yIENhbWVyYVxuICAgICAgaWYgKGp1c3RQcmVzc2VkKDgpKSB0aGlzLnJlc2V0Q2FtZXJhKCk7XG5cbiAgICAgIC8vIFN0YXJ0ICg5KSA9PiBPcGVuIEVkaXRvciBNZW51XG4gICAgICBpZiAoanVzdFByZXNzZWQoOSkpIHRoaXMub3Blbk1lbnUoKTtcblxuICAgICAgLy8gUjMgKDExKSA9PiBUb2dnbGUgUmlnaHQgU3RpY2sgYmV0d2VlbiBQYW4vU2xpZGUgYW5kIE9yYml0L1RpbHRcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgxMSkpIHtcbiAgICAgICAgdGhpcy5ncEVkaXRSaWdodFN0aWNrTW9kZSA9IHRoaXMuZ3BFZGl0UmlnaHRTdGlja01vZGUgPT09ICdwYW4nID8gJ29yYml0JyA6ICdwYW4nO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICAgIHRoaXMuZ3BFZGl0UmlnaHRTdGlja01vZGUgPT09ICdwYW4nXG4gICAgICAgICAgICA/ICdcdTUzRjNcdTMwQjlcdTMwQzZcdTMwQTNcdTMwQzNcdTMwQUZcdUZGMUFcdTg5OTZcdTcwQjlcdTMwQjlcdTMwRTlcdTMwQTRcdTMwQzknXG4gICAgICAgICAgICA6ICdcdTUzRjNcdTMwQjlcdTMwQzZcdTMwQTNcdTMwQzNcdTMwQUZcdUZGMUFcdTg5OTZcdTcwQjlcdTU2REVcdThFRTJcdTMwRkJcdTMwQzFcdTMwRUJcdTMwQzgnLFxuICAgICAgICAgIDE0MDBcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmlnaHQgU3RpY2sgPT4gUGFuL1NsaWRlIG9yIE9yYml0L1RpbHQgY2FtZXJhXG4gICAgICBsZXQgZWRpdENhbUNoYW5nZWQgPSBmYWxzZTtcbiAgICAgIGlmIChNYXRoLmFicyhyeCkgPiAwLjE4IHx8IE1hdGguYWJzKHJ5KSA+IDAuMTgpIHtcbiAgICAgICAgY29uc3Qgc3ggPSBNYXRoLmFicyhyeCkgPiAwLjE4ID8gcnggOiAwO1xuICAgICAgICBjb25zdCBzeSA9IE1hdGguYWJzKHJ5KSA+IDAuMTggPyByeSA6IDA7XG4gICAgICAgIGlmICh0aGlzLmdwRWRpdFJpZ2h0U3RpY2tNb2RlID09PSAncGFuJykge1xuICAgICAgICAgIHRoaXMud29ybGQucGFuRWRpdENhbWVyYUJ5U3RpY2soc3gsIHN5LCBkdCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy53b3JsZC5vcmJpdEVkaXRDYW1lcmEoLXN4ICogMi4wICogZHQsIHN5ICogMS40NSAqIGR0KTtcbiAgICAgICAgfVxuICAgICAgICBlZGl0Q2FtQ2hhbmdlZCA9IHRydWU7XG4gICAgICB9XG5cbiAgICAgIC8vIExUICg2KSAvIFJUICg3KSA9PiBab29tIE91dCAvIFpvb20gSW5cbiAgICAgIGNvbnN0IGx0ID0gYnRuVmFsdWUoNik7XG4gICAgICBjb25zdCBydCA9IGJ0blZhbHVlKDcpO1xuICAgICAgaWYgKGx0ID4gMC4xKSB7XG4gICAgICAgIHRoaXMud29ybGQuem9vbUVkaXRDYW1lcmEoTWF0aC5leHAobHQgKiAxLjM1ICogZHQpKTtcbiAgICAgICAgZWRpdENhbUNoYW5nZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKHJ0ID4gMC4xKSB7XG4gICAgICAgIHRoaXMud29ybGQuem9vbUVkaXRDYW1lcmEoTWF0aC5leHAoLXJ0ICogMS4zNSAqIGR0KSk7XG4gICAgICAgIGVkaXRDYW1DaGFuZ2VkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIGlmIChlZGl0Q2FtQ2hhbmdlZCkge1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmdwUHJldkJ1dHRvbnMgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMy4gR2FtZSBNb2RlIChQbGF5aW5nLCBubyBtb2RhbCBvcGVuKVxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgLy8gQSBidXR0b24gKDApIG9yIFN0YXJ0ICg5KSA9PiBPcGVuIE1lbnVcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgwKSB8fCBqdXN0UHJlc3NlZCg5KSkge1xuICAgICAgICB0aGlzLm9wZW5NZW51KCk7XG4gICAgICB9XG4gICAgICAvLyBCIGJ1dHRvbiAoMSkgPT4gMS1zdGVwIFVuZG9cbiAgICAgIGlmIChqdXN0UHJlc3NlZCgxKSkge1xuICAgICAgICB0aGlzLnVuZG8oKTtcbiAgICAgIH1cbiAgICAgIC8vIExCICg0KSA9PiBUb2dnbGUgQ2FtZXJhIE1vZGUgKFRvcC1Eb3duIDwtPiBUaGlyZC1QZXJzb24pXG4gICAgICBpZiAoanVzdFByZXNzZWQoNCkpIHtcbiAgICAgICAgdGhpcy50b2dnbGVDYW1lcmEoKTtcbiAgICAgIH1cbiAgICAgIC8vIFkgYnV0dG9uICgzKSA9PiBSZXN0YXJ0IFN0YWdlXG4gICAgICBpZiAoanVzdFByZXNzZWQoMykpIHtcbiAgICAgICAgdGhpcy5yZXN0YXJ0U3RhZ2UoKTtcbiAgICAgIH1cbiAgICAgIC8vIFggYnV0dG9uICgyKSA9PiBSZXR1cm4gdG8gRWRpdCBpbiB0ZXN0IHBsYXksIGVsc2UgcmVzZXQgY2FtZXJhXG4gICAgICBpZiAoanVzdFByZXNzZWQoMikpIHtcbiAgICAgICAgaWYgKHRoaXMuaXNUZXN0UGxheSkgdGhpcy5yZXR1cm5Ub0VkaXRNb2RlKCk7XG4gICAgICAgIGVsc2UgdGhpcy5yZXNldENhbWVyYSgpO1xuICAgICAgfVxuICAgICAgLy8gUkIgKDUpIC8gU2VsZWN0ICg4KSAvIFIzICgxMSkgPT4gUmVzZXQgUGxheSBDYW1lcmFcbiAgICAgIGlmIChqdXN0UHJlc3NlZCg1KSB8fCBqdXN0UHJlc3NlZCg4KSB8fCBqdXN0UHJlc3NlZCgxMSkpIHtcbiAgICAgICAgdGhpcy5yZXNldENhbWVyYSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBSaWdodCBTdGljayA9PiBPcmJpdCAvIFRpbHQgUGxheSBDYW1lcmFcbiAgICAgIGxldCBwbGF5Q2FtQ2hhbmdlZCA9IGZhbHNlO1xuICAgICAgaWYgKE1hdGguYWJzKHJ4KSA+IDAuMTggfHwgTWF0aC5hYnMocnkpID4gMC4xOCkge1xuICAgICAgICBjb25zdCBzeCA9IE1hdGguYWJzKHJ4KSA+IDAuMTggPyByeCA6IDA7XG4gICAgICAgIGNvbnN0IHN5ID0gTWF0aC5hYnMocnkpID4gMC4xOCA/IHJ5IDogMDtcbiAgICAgICAgdGhpcy53b3JsZC5vcmJpdFBsYXlDYW1lcmEoLXN4ICogMi4xICogZHQsIHN5ICogMS40NSAqIGR0KTtcbiAgICAgICAgcGxheUNhbUNoYW5nZWQgPSB0cnVlO1xuICAgICAgfVxuXG4gICAgICAvLyBMVCAoNikgLyBSVCAoNykgPT4gWm9vbSBPdXQgLyBab29tIEluXG4gICAgICBjb25zdCBsdCA9IGJ0blZhbHVlKDYpO1xuICAgICAgY29uc3QgcnQgPSBidG5WYWx1ZSg3KTtcbiAgICAgIGlmIChsdCA+IDAuMSkge1xuICAgICAgICB0aGlzLndvcmxkLnpvb21QbGF5Q2FtZXJhKE1hdGguZXhwKGx0ICogMS4zNSAqIGR0KSk7XG4gICAgICAgIHBsYXlDYW1DaGFuZ2VkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIGlmIChydCA+IDAuMSkge1xuICAgICAgICB0aGlzLndvcmxkLnpvb21QbGF5Q2FtZXJhKE1hdGguZXhwKC1ydCAqIDEuMzUgKiBkdCkpO1xuICAgICAgICBwbGF5Q2FtQ2hhbmdlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAocGxheUNhbUNoYW5nZWQpIHtcbiAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gTW92ZW1lbnQgdmlhIEQtcGFkICgxMi0xNSkgb3IgTGVmdCBTdGljayAoY2FtZXJhLXlhdyBhbGlnbmVkKVxuICAgICAgaWYgKChkaXJYICE9PSAwIHx8IGRpclkgIT09IDApICYmIHRoaXMuZ3BNb3ZlQ29vbGRvd24gPD0gMCkge1xuICAgICAgICBjb25zdCBkID0gdGhpcy50cmFuc2Zvcm1EaXJCeUNhbWVyYVlhdyhkaXJYLCBkaXJZKTtcbiAgICAgICAgdGhpcy5tb3ZlKGQuZHgsIGQuZHkpO1xuICAgICAgICB0aGlzLmdwTW92ZUNvb2xkb3duID0gMC4xOTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmdwUHJldkJ1dHRvbnMgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBXSU5ET1cuR0FNRSBIQU5ETEUgPT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgY29uc3QgY2FtID0gdGhpcy53b3JsZC5nZXRDYW1lcmFEZWJ1Z1N0YXRlKCk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46IHRoaXMubW9kZSA9PT0gJ3RpdGxlJyA/ICd0aXRsZScgOiAncGxheWluZycsXG4gICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICBjYW1lcmFNb2RlOiB0aGlzLmNhbWVyYU1vZGUsXG4gICAgICBzdGFnZUlkOiB0aGlzLmN1cnJlbnRTdGFnZS5pZCxcbiAgICAgIHN0YWdlTmFtZTogdGhpcy5jdXJyZW50U3RhZ2UubmFtZSxcbiAgICAgIHNjb3JlOiB0aGlzLmNvdW50Qm94ZXNPblRhcmdldCgpLFxuICAgICAgbW92ZXM6IHRoaXMubW92ZXMsXG4gICAgICBib3hlc09uVGFyZ2V0OiB0aGlzLmNvdW50Qm94ZXNPblRhcmdldCgpLFxuICAgICAgdG90YWxCb3hlczogdGhpcy5ib3hlcy5sZW5ndGgsXG4gICAgICBsaXZlczogMSxcbiAgICAgIHBsYXllcjogeyB4OiB0aGlzLnBsYXllci54LCB5OiB0aGlzLnBsYXllci55IH0sXG4gICAgICBjdXN0b21TdGFnZUNvdW50OiB0aGlzLnNhdmUuY3VzdG9tU3RhZ2VzLmxlbmd0aCxcbiAgICAgIHVubG9ja2VkQnVpbHRJbkNvdW50OiB0aGlzLnNhdmUudW5sb2NrZWRCdWlsdEluQ291bnQsXG4gICAgICBjbGVhcmVkU3RhZ2VJZHM6IFsuLi50aGlzLnNhdmUuY2xlYXJlZFN0YWdlSWRzXSxcbiAgICAgIGVkaXRDdXJzb3I6IHRoaXMubW9kZSA9PT0gJ2VkaXQnID8geyAuLi50aGlzLmVkaXRDdXJzb3IgfSA6IG51bGwsXG4gICAgICBlZGl0aW5nU3RhZ2VJZDogdGhpcy5lZGl0aW5nU3RhZ2VJZCxcbiAgICAgIGVkaXRpbmdTdGFnZU5hbWU6IHRoaXMuZWRpdGluZ1N0YWdlTmFtZSxcbiAgICAgIHNlbGVjdGVkUGFydDogdGhpcy5zZWxlY3RlZFBhcnQsXG4gICAgICBjYW1lcmFab29tOiBOdW1iZXIoY2FtLnpvb20udG9GaXhlZCgzKSksXG4gICAgICBjYW1lcmFZYXc6IE51bWJlcihjYW0ueWF3LnRvRml4ZWQoMykpLFxuICAgICAgY2FtZXJhUGl0Y2g6IE51bWJlcihjYW0ucGl0Y2gudG9GaXhlZCgzKSksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICAgIG1vZGU6ICd0aXRsZScsXG4gICAgICAgIGNhbWVyYU1vZGU6ICd0b3Bkb3duJyxcbiAgICAgICAgc3RhZ2VJZDogQlVJTFRfSU5fU1RBR0VTWzBdLmlkLFxuICAgICAgICBzdGFnZU5hbWU6IEJVSUxUX0lOX1NUQUdFU1swXS5uYW1lLFxuICAgICAgICBzY29yZTogMCxcbiAgICAgICAgbW92ZXM6IDAsXG4gICAgICAgIGJveGVzT25UYXJnZXQ6IDAsXG4gICAgICAgIHRvdGFsQm94ZXM6IDAsXG4gICAgICAgIGxpdmVzOiAxLFxuICAgICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCB9LFxuICAgICAgICBjdXN0b21TdGFnZUNvdW50OiAwLFxuICAgICAgICB1bmxvY2tlZEJ1aWx0SW5Db3VudDogMSxcbiAgICAgICAgY2xlYXJlZFN0YWdlSWRzOiBbXSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBtb3ZlOiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdGhpcy5tb3ZlKGR4LCBkeSksXG4gICAgICB1bmRvOiAoKSA9PiB0aGlzLnVuZG8oKSxcbiAgICAgIHJlc3RhcnQ6ICgpID0+IHRoaXMucmVzdGFydFN0YWdlKCksXG4gICAgICB0b2dnbGVDYW1lcmE6ICgpID0+IHRoaXMudG9nZ2xlQ2FtZXJhKCksXG4gICAgICBvcGVuRWRpdE1vZGU6ICgpID0+IHRoaXMuZW50ZXJFZGl0TW9kZSgpLFxuICAgICAgb3BlblN0YWdlU2VsZWN0OiAoKSA9PiB0aGlzLm9wZW5TdGFnZVNlbGVjdCgpLFxuICAgICAgb3BlbkVkaXRTdGFnZVNlbGVjdDogKCkgPT4gdGhpcy5vcGVuRWRpdFN0YWdlU2VsZWN0KCksXG4gICAgfTtcbiAgfVxufVxuXG5uZXcgUm9ib3RXYXJlaG91c2VHYW1lKCk7XG4iLCAiZXhwb3J0IGNvbnN0IEdSSURfVyA9IDI1O1xuZXhwb3J0IGNvbnN0IEdSSURfSCA9IDIwO1xuXG5leHBvcnQgZW51bSBQYXJ0VHlwZSB7XG4gIEZsb29yID0gMCxcbiAgV2FsbCA9IDEsXG4gIEJveCA9IDIsXG4gIFRhcmdldCA9IDMsXG4gIFBsYXllciA9IDQsXG4gIEJveE9uVGFyZ2V0ID0gNSxcbiAgUGxheWVyT25UYXJnZXQgPSA2LFxufVxuXG5leHBvcnQgY29uc3QgUEFSVF9OQU1FUzogUmVjb3JkPFBhcnRUeXBlLCBzdHJpbmc+ID0ge1xuICBbUGFydFR5cGUuRmxvb3JdOiAnXHU1RThBJyxcbiAgW1BhcnRUeXBlLldhbGxdOiAnXHU1OEMxJyxcbiAgW1BhcnRUeXBlLkJveF06ICdcdTgzNzdcdTcyNjknLFxuICBbUGFydFR5cGUuVGFyZ2V0XTogJ1x1ODM3N1x1NzI2OVx1N0Y2RVx1MzA0RFx1NTgzNCcsXG4gIFtQYXJ0VHlwZS5QbGF5ZXJdOiAnXHUzMEQ3XHUzMEVDXHUzMEE0XHUzMEU0XHUzMEZDXHUzMEVEXHUzMERDJyxcbiAgW1BhcnRUeXBlLkJveE9uVGFyZ2V0XTogJ1x1N0Y2RVx1MzA0RFx1NTgzNFx1MzA2RVx1NEUwQVx1MzA2RVx1ODM3N1x1NzI2OScsXG4gIFtQYXJ0VHlwZS5QbGF5ZXJPblRhcmdldF06ICdcdTdGNkVcdTMwNERcdTU4MzRcdTMwNkVcdTRFMEFcdTMwNkVcdTMwRURcdTMwREMnLFxufTtcblxuZXhwb3J0IGNvbnN0IEVESVRfUEFSVF9PUkRFUjogUGFydFR5cGVbXSA9IFtcbiAgUGFydFR5cGUuRmxvb3IsXG4gIFBhcnRUeXBlLldhbGwsXG4gIFBhcnRUeXBlLkJveCxcbiAgUGFydFR5cGUuVGFyZ2V0LFxuICBQYXJ0VHlwZS5QbGF5ZXIsXG4gIFBhcnRUeXBlLkJveE9uVGFyZ2V0LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBHcmlkUG9zIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhZ2VEYXRhIHtcbiAgaWQ6IHN0cmluZztcbiAgbmFtZTogc3RyaW5nO1xuICBpc0J1aWx0SW46IGJvb2xlYW47XG4gIC8qKiBGbGF0dGVuZWQgMjV4MjAgYXJyYXkgKGxlbmd0aCA1MDApIG9mIFBhcnRUeXBlIHZhbHVlcy4gKi9cbiAgZ3JpZDogbnVtYmVyW107XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2F2ZURhdGEge1xuICBzY2hlbWFWZXJzaW9uOiBudW1iZXI7XG4gIHVubG9ja2VkQnVpbHRJbkNvdW50OiBudW1iZXI7XG4gIGNsZWFyZWRTdGFnZUlkczogc3RyaW5nW107XG4gIGRlbGV0ZWRCdWlsdEluSWRzOiBzdHJpbmdbXTtcbiAgZWRpdGVkQnVpbHRJblN0YWdlczogUmVjb3JkPHN0cmluZywgeyBuYW1lOiBzdHJpbmc7IGdyaWQ6IG51bWJlcltdIH0+O1xuICBjdXN0b21TdGFnZXM6IFN0YWdlRGF0YVtdO1xuICBtdXRlZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IHR5cGUgQ2FtZXJhTW9kZSA9ICd0b3Bkb3duJyB8ICd0aGlyZHBlcnNvbic7XG5leHBvcnQgdHlwZSBBcHBNb2RlID0gJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdlZGl0JyB8ICdjbGVhcic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVW5kb1NuYXBzaG90IHtcbiAgcGxheWVyOiBHcmlkUG9zO1xuICBwbGF5ZXJEaXI6IG51bWJlcjtcbiAgYm94ZXM6IEdyaWRQb3NbXTtcbiAgbW92ZXM6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lSGFuZGxlIHtcbiAgc3RhdGU6IHtcbiAgICBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInO1xuICAgIG1vZGU6IEFwcE1vZGU7XG4gICAgY2FtZXJhTW9kZTogQ2FtZXJhTW9kZTtcbiAgICBzdGFnZUlkOiBzdHJpbmc7XG4gICAgc3RhZ2VOYW1lOiBzdHJpbmc7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBtb3ZlczogbnVtYmVyO1xuICAgIGJveGVzT25UYXJnZXQ6IG51bWJlcjtcbiAgICB0b3RhbEJveGVzOiBudW1iZXI7XG4gICAgbGl2ZXM6IG51bWJlcjtcbiAgICBwbGF5ZXI6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfTtcbiAgICBjdXN0b21TdGFnZUNvdW50OiBudW1iZXI7XG4gICAgdW5sb2NrZWRCdWlsdEluQ291bnQ/OiBudW1iZXI7XG4gICAgY2xlYXJlZFN0YWdlSWRzPzogc3RyaW5nW107XG4gICAgZWRpdEN1cnNvcj86IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGw7XG4gICAgZWRpdGluZ1N0YWdlSWQ/OiBzdHJpbmcgfCBudWxsO1xuICAgIGVkaXRpbmdTdGFnZU5hbWU/OiBzdHJpbmc7XG4gICAgc2VsZWN0ZWRQYXJ0PzogUGFydFR5cGU7XG4gICAgY2FtZXJhWm9vbT86IG51bWJlcjtcbiAgICBjYW1lcmFZYXc/OiBudW1iZXI7XG4gICAgY2FtZXJhUGl0Y2g/OiBudW1iZXI7XG4gIH07XG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkO1xuICBwYXVzZSgpOiB2b2lkO1xuICByZXN1bWUoKTogdm9pZDtcbiAgbW92ZShkeDogbnVtYmVyLCBkeTogbnVtYmVyKTogYm9vbGVhbjtcbiAgdW5kbygpOiBib29sZWFuO1xuICByZXN0YXJ0KCk6IHZvaWQ7XG4gIHRvZ2dsZUNhbWVyYSgpOiBDYW1lcmFNb2RlO1xuICBvcGVuRWRpdE1vZGUoKTogdm9pZDtcbiAgb3BlblN0YWdlU2VsZWN0KCk6IHZvaWQ7XG4gIG9wZW5FZGl0U3RhZ2VTZWxlY3QoKTogdm9pZDtcbn1cblxuZGVjbGFyZSBnbG9iYWwge1xuICBpbnRlcmZhY2UgV2luZG93IHtcbiAgICBnYW1lPzogR2FtZUhhbmRsZTtcbiAgICBwaWxsb3dmb3J0Pzoge1xuICAgICAgc3RvcmFnZT86IHtcbiAgICAgICAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICAgICAgICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgICAgICAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgICAgICAgY2xlYXIoKTogUHJvbWlzZTx2b2lkPjtcbiAgICAgICAga2V5cygpOiBQcm9taXNlPHN0cmluZ1tdPjtcbiAgICAgICAgb25BdXRvU2F2ZShcbiAgICAgICAgICBjYWxsYmFjazogKHJlYXNvbjogc3RyaW5nKSA9PiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPixcbiAgICAgICAgICBvcHRpb25zPzogeyBpbnRlcnZhbE1zPzogbnVtYmVyOyBrZXk/OiBzdHJpbmcgfVxuICAgICAgICApOiAoKSA9PiB2b2lkO1xuICAgICAgfTtcbiAgICAgIGdhbWVwYWQ/OiB7XG4gICAgICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IG51bGwpOiB2b2lkO1xuICAgICAgfTtcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHsgR1JJRF9ILCBHUklEX1csIFBhcnRUeXBlLCBTdGFnZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuLyoqXG4gKiBIZWxwZXIgdG8gcGxhY2UgYSBjb21wYWN0IEFTQ0lJIFNva29iYW4gcm9vbSBjZW50ZXJlZCBpbnNpZGUgdGhlIDI1eDIwIGdyaWQuXG4gKiBMZWdlbmQ6XG4gKiAgJyMnID0gV2FsbFxuICogICcuJyA9IEZsb29yXG4gKiAgJyQnID0gQm94XG4gKiAgJ28nID0gVGFyZ2V0XG4gKiAgJ0AnID0gUGxheWVyXG4gKiAgJyAnID0gRXh0ZXJpb3Igd2FsbCBwYWRkaW5nIChyZW5kZXJlZCBhcyBGbG9vciBvdXRzaWRlIG9yIFdhbGwgYm9yZGVyKVxuICovXG5mdW5jdGlvbiBidWlsZENlbnRlcmVkU3RhZ2UoaWQ6IHN0cmluZywgbmFtZTogc3RyaW5nLCBhc2NpaTogc3RyaW5nW10pOiBTdGFnZURhdGEge1xuICBjb25zdCBncmlkID0gbmV3IEFycmF5PG51bWJlcj4oR1JJRF9XICogR1JJRF9IKS5maWxsKFBhcnRUeXBlLkZsb29yKTtcblxuICAvLyBPdXRlciBwZXJpbWV0ZXIgd2FsbHMgb24gdGhlIDI1eDIwIGJvYXJkIHNvIHRoZSB3aG9sZSB3YXJlaG91c2Ugcm9vbSBpcyBlbmNsb3NlZFxuICBmb3IgKGxldCB4ID0gMDsgeCA8IEdSSURfVzsgeCsrKSB7XG4gICAgZ3JpZFswICogR1JJRF9XICsgeF0gPSBQYXJ0VHlwZS5XYWxsO1xuICAgIGdyaWRbKEdSSURfSCAtIDEpICogR1JJRF9XICsgeF0gPSBQYXJ0VHlwZS5XYWxsO1xuICB9XG4gIGZvciAobGV0IHkgPSAwOyB5IDwgR1JJRF9IOyB5KyspIHtcbiAgICBncmlkW3kgKiBHUklEX1cgKyAwXSA9IFBhcnRUeXBlLldhbGw7XG4gICAgZ3JpZFt5ICogR1JJRF9XICsgKEdSSURfVyAtIDEpXSA9IFBhcnRUeXBlLldhbGw7XG4gIH1cblxuICBjb25zdCBoID0gYXNjaWkubGVuZ3RoO1xuICBjb25zdCB3ID0gTWF0aC5tYXgoLi4uYXNjaWkubWFwKChyKSA9PiByLmxlbmd0aCkpO1xuICBjb25zdCBvZmZYID0gTWF0aC5mbG9vcigoR1JJRF9XIC0gdykgLyAyKTtcbiAgY29uc3Qgb2ZmWSA9IE1hdGguZmxvb3IoKEdSSURfSCAtIGgpIC8gMik7XG5cbiAgZm9yIChsZXQgciA9IDA7IHIgPCBoOyByKyspIHtcbiAgICBjb25zdCBsaW5lID0gYXNjaWlbcl07XG4gICAgZm9yIChsZXQgYyA9IDA7IGMgPCBsaW5lLmxlbmd0aDsgYysrKSB7XG4gICAgICBjb25zdCBjaCA9IGxpbmVbY107XG4gICAgICBjb25zdCBneCA9IG9mZlggKyBjO1xuICAgICAgY29uc3QgZ3kgPSBvZmZZICsgcjtcbiAgICAgIGlmIChneCA8IDAgfHwgZ3ggPj0gR1JJRF9XIHx8IGd5IDwgMCB8fCBneSA+PSBHUklEX0gpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgaWR4ID0gZ3kgKiBHUklEX1cgKyBneDtcbiAgICAgIHN3aXRjaCAoY2gpIHtcbiAgICAgICAgY2FzZSAnIyc6XG4gICAgICAgICAgZ3JpZFtpZHhdID0gUGFydFR5cGUuV2FsbDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnJCc6XG4gICAgICAgICAgZ3JpZFtpZHhdID0gUGFydFR5cGUuQm94O1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdvJzpcbiAgICAgICAgICBncmlkW2lkeF0gPSBQYXJ0VHlwZS5UYXJnZXQ7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ0AnOlxuICAgICAgICAgIGdyaWRbaWR4XSA9IFBhcnRUeXBlLlBsYXllcjtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBncmlkW2lkeF0gPSBQYXJ0VHlwZS5GbG9vcjtcbiAgICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4geyBpZCwgbmFtZSwgaXNCdWlsdEluOiB0cnVlLCBncmlkIH07XG59XG5cbmV4cG9ydCBjb25zdCBCVUlMVF9JTl9TVEFHRVM6IFN0YWdlRGF0YVtdID0gW1xuICAvLyBTdGFnZSAxOiBHZW50bGUgaW50cm8gXHUyMDE0IDIgYm94ZXMgc3RyYWlnaHQgcHVzaCArIHNpbXBsZSB0dXJuXG4gIGJ1aWxkQ2VudGVyZWRTdGFnZSgnYnVpbHRpbl8xJywgJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOCAxXHVGRjFBXHUzMDZGXHUzMDU4XHUzMDgxXHUzMDY2XHUzMDZFXHU1MDA5XHU1RUFCJywgW1xuICAgICcjIyMjIyMjIyMnLFxuICAgICcjLi4uLi4uLiMnLFxuICAgICcjLkAuJC4ubyMnLFxuICAgICcjLi4uLi4uLiMnLFxuICAgICcjLi4uJC4ubyMnLFxuICAgICcjLi4uLi4uLiMnLFxuICAgICcjIyMjIyMjIyMnLFxuICBdKSxcblxuICAvLyBTdGFnZSAyOiBDb3JuZXIgdHVybnMgJiByb29tIG1hbmV1dmVyaW5nICgzIGJveGVzKVxuICBidWlsZENlbnRlcmVkU3RhZ2UoJ2J1aWx0aW5fMicsICdcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjggMlx1RkYxQVx1MzA0Qlx1MzA2OVx1MzA2M1x1MzA1M1x1OTA0Qlx1MzA3MycsIFtcbiAgICAnIyMjIyMjIyMjIycsXG4gICAgJyMuLm8uLm8uLiMnLFxuICAgICcjLi4jIyMjLi4jJyxcbiAgICAnIy4kLi4uLiQuIycsXG4gICAgJyMuLi5ALi4uLiMnLFxuICAgICcjLi4uJC4uLi4jJyxcbiAgICAnIy4uLm8uLi4uIycsXG4gICAgJyMjIyMjIyMjIyMnLFxuICBdKSxcblxuICAvLyBTdGFnZSAzOiBUd28gY2hhbWJlcnMgd2l0aCBhIGRvb3J3YXkgKDMgYm94ZXMpXG4gIGJ1aWxkQ2VudGVyZWRTdGFnZSgnYnVpbHRpbl8zJywgJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOCAzXHVGRjFBXHUzMDc1XHUzMDVGXHUzMDY0XHUzMDZFXHU1QzBGXHU5MEU4XHU1QzRCJywgW1xuICAgICcjIyMjIyMjIyMjIycsXG4gICAgJyMuLi4uIy4uLi4jJyxcbiAgICAnIy5AJC4jLi5vLiMnLFxuICAgICcjLi4kLiMuLm8uIycsXG4gICAgJyMuLi4uIy4uLi4jJyxcbiAgICAnIy4uJC4uLi5vLiMnLFxuICAgICcjLi4uLiMuLi4uIycsXG4gICAgJyMjIyMjIyMjIyMjJyxcbiAgXSksXG5cbiAgLy8gU3RhZ2UgNDogQ2VudHJhbCBwaWxsYXIgcHVzaC1hcm91bmQgKDQgYm94ZXMpXG4gIGJ1aWxkQ2VudGVyZWRTdGFnZSgnYnVpbHRpbl80JywgJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOCA0XHVGRjFBXHUzMDUwXHUzMDhCXHUzMDYzXHUzMDY4XHU1NkRFXHUzMDYzXHUzMDY2JywgW1xuICAgICcjIyMjIyMjIyMjIycsXG4gICAgJyMuLi4uby4uLi4jJyxcbiAgICAnIy4uIy4jLiMuLiMnLFxuICAgICcjLm8uJEAkLm8uIycsXG4gICAgJyMuLi4kIyQuLi4jJyxcbiAgICAnIy4uLi5vLi4uLiMnLFxuICAgICcjLi4uLi4uLi4uIycsXG4gICAgJyMjIyMjIyMjIyMjJyxcbiAgXSksXG5cbiAgLy8gU3RhZ2UgNTogQ2xhc3NpYyBjb21wYWN0IHdhcmVob3VzZSBjaGFsbGVuZ2UgKDUgYm94ZXMpXG4gIGJ1aWxkQ2VudGVyZWRTdGFnZSgnYnVpbHRpbl81JywgJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOCA1XHVGRjFBXHUzMERFXHUzMEI5XHUzMEJGXHUzMEZDXHU1MDA5XHU1RUFCJywgW1xuICAgICcjIyMjIyMjIyMjIyMnLFxuICAgICcjLi4uLiMjLi4uLiMnLFxuICAgICcjLi5vLiMjLm8uLiMnLFxuICAgICcjLi4kLiMjLiQuLiMnLFxuICAgICcjLi4uLkAuLi4uLiMnLFxuICAgICcjLi4kLiMjLiQuLiMnLFxuICAgICcjLi5vLiQuLm8uLiMnLFxuICAgICcjLi4uLm8uLi4uLiMnLFxuICAgICcjIyMjIyMjIyMjIyMnLFxuICBdKSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVCbGFua1Jvb21HcmlkKCk6IG51bWJlcltdIHtcbiAgY29uc3QgZ3JpZCA9IG5ldyBBcnJheTxudW1iZXI+KEdSSURfVyAqIEdSSURfSCkuZmlsbChQYXJ0VHlwZS5GbG9vcik7XG4gIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9XOyB4KyspIHtcbiAgICBncmlkWzAgKiBHUklEX1cgKyB4XSA9IFBhcnRUeXBlLldhbGw7XG4gICAgZ3JpZFsoR1JJRF9IIC0gMSkgKiBHUklEX1cgKyB4XSA9IFBhcnRUeXBlLldhbGw7XG4gIH1cbiAgZm9yIChsZXQgeSA9IDA7IHkgPCBHUklEX0g7IHkrKykge1xuICAgIGdyaWRbeSAqIEdSSURfVyArIDBdID0gUGFydFR5cGUuV2FsbDtcbiAgICBncmlkW3kgKiBHUklEX1cgKyAoR1JJRF9XIC0gMSldID0gUGFydFR5cGUuV2FsbDtcbiAgfVxuICAvLyBQbGFjZSBhIGRlZmF1bHQgc3RhcnRlciByb2JvdCwgYm94LCBhbmQgdGFyZ2V0IGluIHRoZSBtaWRkbGUgc28gaXQncyBpbW1lZGlhdGVseSB0ZXN0YWJsZVxuICBjb25zdCBjeCA9IE1hdGguZmxvb3IoR1JJRF9XIC8gMik7XG4gIGNvbnN0IGN5ID0gTWF0aC5mbG9vcihHUklEX0ggLyAyKTtcbiAgZ3JpZFtjeSAqIEdSSURfVyArIChjeCAtIDIpXSA9IFBhcnRUeXBlLlBsYXllcjtcbiAgZ3JpZFtjeSAqIEdSSURfVyArIGN4XSA9IFBhcnRUeXBlLkJveDtcbiAgZ3JpZFtjeSAqIEdSSURfVyArIChjeCArIDIpXSA9IFBhcnRUeXBlLlRhcmdldDtcbiAgcmV0dXJuIGdyaWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhZ2VWYWxpZGF0aW9uIHtcbiAgb2s6IGJvb2xlYW47XG4gIHJlYXNvbj86IHN0cmluZztcbiAgcm9ib3RDb3VudDogbnVtYmVyO1xuICBib3hDb3VudDogbnVtYmVyO1xuICB0YXJnZXRDb3VudDogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdmFsaWRhdGVTdGFnZUdyaWQoZ3JpZDogbnVtYmVyW10pOiBTdGFnZVZhbGlkYXRpb24ge1xuICBsZXQgcm9ib3RDb3VudCA9IDA7XG4gIGxldCBib3hDb3VudCA9IDA7XG4gIGxldCB0YXJnZXRDb3VudCA9IDA7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgZ3JpZC5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IHAgPSBncmlkW2ldO1xuICAgIGlmIChwID09PSBQYXJ0VHlwZS5QbGF5ZXIpIHtcbiAgICAgIHJvYm90Q291bnQrKztcbiAgICB9IGVsc2UgaWYgKHAgPT09IFBhcnRUeXBlLkJveCkge1xuICAgICAgYm94Q291bnQrKztcbiAgICB9IGVsc2UgaWYgKHAgPT09IFBhcnRUeXBlLlRhcmdldCkge1xuICAgICAgdGFyZ2V0Q291bnQrKztcbiAgICB9IGVsc2UgaWYgKHAgPT09IFBhcnRUeXBlLkJveE9uVGFyZ2V0KSB7XG4gICAgICBib3hDb3VudCsrO1xuICAgICAgdGFyZ2V0Q291bnQrKztcbiAgICB9IGVsc2UgaWYgKHAgPT09IFBhcnRUeXBlLlBsYXllck9uVGFyZ2V0KSB7XG4gICAgICByb2JvdENvdW50Kys7XG4gICAgICB0YXJnZXRDb3VudCsrO1xuICAgIH1cbiAgfVxuICBpZiAocm9ib3RDb3VudCAhPT0gMSkge1xuICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnXHUzMEQ3XHUzMEVDXHUzMEE0XHUzMEU0XHUzMEZDXHUzMEVEXHUzMERDXHUzMDkyMVx1NEY1M1x1OTE0RFx1N0Y2RVx1MzA1N1x1MzA2Nlx1MzA0Rlx1MzA2MFx1MzA1NVx1MzA0NCcsIHJvYm90Q291bnQsIGJveENvdW50LCB0YXJnZXRDb3VudCB9O1xuICB9XG4gIGlmIChib3hDb3VudCA8IDEpIHtcbiAgICByZXR1cm4geyBvazogZmFsc2UsIHJlYXNvbjogJ1x1ODM3N1x1NzI2OVx1MzA5MjFcdTUwMEJcdTRFRTVcdTRFMEFcdTkxNERcdTdGNkVcdTMwNTdcdTMwNjZcdTMwNEZcdTMwNjBcdTMwNTVcdTMwNDQnLCByb2JvdENvdW50LCBib3hDb3VudCwgdGFyZ2V0Q291bnQgfTtcbiAgfVxuICBpZiAodGFyZ2V0Q291bnQgPCBib3hDb3VudCkge1xuICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiBgXHU4Mzc3XHU3MjY5XHU3RjZFXHUzMDREXHU1ODM0XHUzMDRDXHU4REIzXHUzMDhBXHUzMDdFXHUzMDVCXHUzMDkzXHVGRjA4XHU4Mzc3XHU3MjY5JHtib3hDb3VudH1cdTUwMEIgLyBcdTdGNkVcdTMwNERcdTU4MzQke3RhcmdldENvdW50fVx1NTAwQlx1RkYwOWAsIHJvYm90Q291bnQsIGJveENvdW50LCB0YXJnZXRDb3VudCB9O1xuICB9XG4gIHJldHVybiB7IG9rOiB0cnVlLCByb2JvdENvdW50LCBib3hDb3VudCwgdGFyZ2V0Q291bnQgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBUZXh0SW1wb3J0UmVzdWx0IHtcbiAgb2s6IGJvb2xlYW47XG4gIHJlYXNvbj86IHN0cmluZztcbiAgZ3JpZD86IG51bWJlcltdO1xuICB3aWR0aD86IG51bWJlcjtcbiAgaGVpZ2h0PzogbnVtYmVyO1xuICB0cnVuY2F0ZWQ/OiBib29sZWFuO1xuICByb2JvdENvdW50PzogbnVtYmVyO1xuICBib3hDb3VudD86IG51bWJlcjtcbiAgdGFyZ2V0Q291bnQ/OiBudW1iZXI7XG59XG5cbi8qKlxuICogUGFyc2VzIHN0YW5kYXJkIFNva29iYW4gQVNDSUkgdGV4dCBpbnRvIGEgMjV4MjAgZ3JpZCBjZW50ZXJlZCBvbiB0aGUgYm9hcmQuXG4gKiBTdXBwb3J0ZWQgc3ltYm9sczpcbiAqICAnIycgOiBXYWxsXG4gKiAgJyAnIC8gJy0nIC8gJ18nIDogRmxvb3JcbiAqICAnJCcgLyAnQicgOiBCb3hcbiAqICAnLicgLyAnRycgOiBUYXJnZXQgKEdvYWwpXG4gKiAgJ0AnIC8gJ1AnIDogUGxheWVyIFJvYm90XG4gKiAgJyYnIC8gJyonIDogQm94IG9uIFRhcmdldFxuICogICcrJyA6IFBsYXllciBvbiBUYXJnZXRcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlU29rb2JhblRleHQocmF3VGV4dDogc3RyaW5nKTogVGV4dEltcG9ydFJlc3VsdCB7XG4gIGNvbnN0IHJhd0xpbmVzID0gcmF3VGV4dFxuICAgIC5yZXBsYWNlKC9cXHJcXG4/L2csICdcXG4nKVxuICAgIC5yZXBsYWNlKC9cXHUzMDAwL2csICcgJylcbiAgICAuc3BsaXQoJ1xcbicpO1xuXG4gIC8vIFRyaW0gbGVhZGluZyBhbmQgdHJhaWxpbmcgZW1wdHkgbGluZXNcbiAgbGV0IGZpcnN0Tm9uRW1wdHkgPSAwO1xuICB3aGlsZSAoZmlyc3ROb25FbXB0eSA8IHJhd0xpbmVzLmxlbmd0aCAmJiByYXdMaW5lc1tmaXJzdE5vbkVtcHR5XS50cmltKCkubGVuZ3RoID09PSAwKSB7XG4gICAgZmlyc3ROb25FbXB0eSsrO1xuICB9XG4gIGxldCBsYXN0Tm9uRW1wdHkgPSByYXdMaW5lcy5sZW5ndGggLSAxO1xuICB3aGlsZSAobGFzdE5vbkVtcHR5ID49IGZpcnN0Tm9uRW1wdHkgJiYgcmF3TGluZXNbbGFzdE5vbkVtcHR5XS50cmltKCkubGVuZ3RoID09PSAwKSB7XG4gICAgbGFzdE5vbkVtcHR5LS07XG4gIH1cblxuICBpZiAoZmlyc3ROb25FbXB0eSA+IGxhc3ROb25FbXB0eSkge1xuICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnXHUzMERFXHUzMEMzXHUzMEQ3XHUzMDZFXHUzMEM2XHUzMEFEXHUzMEI5XHUzMEM4XHUzMDkyXHU1MTY1XHU1MjlCXHUzMDU3XHUzMDY2XHUzMDRGXHUzMDYwXHUzMDU1XHUzMDQ0JyB9O1xuICB9XG5cbiAgY29uc3QgdHJpbW1lZExpbmVzID0gcmF3TGluZXNcbiAgICAuc2xpY2UoZmlyc3ROb25FbXB0eSwgbGFzdE5vbkVtcHR5ICsgMSlcbiAgICAubWFwKChsKSA9PiBsLnJlcGxhY2UoL1xccyskLywgJycpKTtcblxuICBjb25zdCBub25FbXB0eUxlbmd0aHMgPSB0cmltbWVkTGluZXNcbiAgICAuZmlsdGVyKChsKSA9PiBsLmxlbmd0aCA+IDApXG4gICAgLm1hcCgobCkgPT4gbC5tYXRjaCgvXiAqLyk/LlswXS5sZW5ndGggPz8gMCk7XG4gIGNvbnN0IG1pbkluZGVudCA9IG5vbkVtcHR5TGVuZ3Rocy5sZW5ndGggPiAwID8gTWF0aC5taW4oLi4ubm9uRW1wdHlMZW5ndGhzKSA6IDA7XG4gIGNvbnN0IGxpbmVzID0gdHJpbW1lZExpbmVzLm1hcCgobCkgPT4gbC5zbGljZShtaW5JbmRlbnQpKTtcblxuICBjb25zdCByYXdIID0gbGluZXMubGVuZ3RoO1xuICBjb25zdCByYXdXID0gTWF0aC5tYXgoLi4ubGluZXMubWFwKChsKSA9PiBsLmxlbmd0aCkpO1xuICBpZiAocmF3VyA9PT0gMCB8fCByYXdIID09PSAwKSB7XG4gICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdcdTMwREVcdTMwQzNcdTMwRDdcdTMwNkVcdTMwQzZcdTMwQURcdTMwQjlcdTMwQzhcdTMwOTJcdTUxNjVcdTUyOUJcdTMwNTdcdTMwNjZcdTMwNEZcdTMwNjBcdTMwNTVcdTMwNDQnIH07XG4gIH1cblxuICBjb25zdCB0cnVuY2F0ZWQgPSByYXdXID4gR1JJRF9XIHx8IHJhd0ggPiBHUklEX0g7XG4gIGNvbnN0IGggPSBNYXRoLm1pbihyYXdILCBHUklEX0gpO1xuICBjb25zdCB3ID0gTWF0aC5taW4ocmF3VywgR1JJRF9XKTtcblxuICBjb25zdCBncmlkID0gbmV3IEFycmF5PG51bWJlcj4oR1JJRF9XICogR1JJRF9IKS5maWxsKFBhcnRUeXBlLkZsb29yKTtcblxuICAvLyBBZGQgb3V0ZXIgd2FyZWhvdXNlIHBlcmltZXRlciB3YWxscyBpZiB0aGUgaW1wb3J0ZWQgbWFwIGZpdHMgaW5zaWRlIHRoZSBpbnRlcmlvciAyM3gxOFxuICBpZiAodyA8PSBHUklEX1cgLSAyICYmIGggPD0gR1JJRF9IIC0gMikge1xuICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9XOyB4KyspIHtcbiAgICAgIGdyaWRbMCAqIEdSSURfVyArIHhdID0gUGFydFR5cGUuV2FsbDtcbiAgICAgIGdyaWRbKEdSSURfSCAtIDEpICogR1JJRF9XICsgeF0gPSBQYXJ0VHlwZS5XYWxsO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IEdSSURfSDsgeSsrKSB7XG4gICAgICBncmlkW3kgKiBHUklEX1cgKyAwXSA9IFBhcnRUeXBlLldhbGw7XG4gICAgICBncmlkW3kgKiBHUklEX1cgKyAoR1JJRF9XIC0gMSldID0gUGFydFR5cGUuV2FsbDtcbiAgICB9XG4gIH1cblxuICBjb25zdCBvZmZYID0gTWF0aC5mbG9vcigoR1JJRF9XIC0gdykgLyAyKTtcbiAgY29uc3Qgb2ZmWSA9IE1hdGguZmxvb3IoKEdSSURfSCAtIGgpIC8gMik7XG5cbiAgZm9yIChsZXQgciA9IDA7IHIgPCBoOyByKyspIHtcbiAgICBjb25zdCBsaW5lID0gbGluZXNbcl07XG4gICAgY29uc3QgbWF4QyA9IE1hdGgubWluKGxpbmUubGVuZ3RoLCB3KTtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IG1heEM7IGMrKykge1xuICAgICAgY29uc3QgY2ggPSBsaW5lW2NdO1xuICAgICAgY29uc3QgaWR4ID0gKG9mZlkgKyByKSAqIEdSSURfVyArIChvZmZYICsgYyk7XG4gICAgICBzd2l0Y2ggKGNoKSB7XG4gICAgICAgIGNhc2UgJyMnOlxuICAgICAgICBjYXNlICdcdUZGMDMnOlxuICAgICAgICAgIGdyaWRbaWR4XSA9IFBhcnRUeXBlLldhbGw7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJyQnOlxuICAgICAgICBjYXNlICdcdUZGMDQnOlxuICAgICAgICBjYXNlICdCJzpcbiAgICAgICAgY2FzZSAnYic6XG4gICAgICAgICAgZ3JpZFtpZHhdID0gUGFydFR5cGUuQm94O1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICcuJzpcbiAgICAgICAgY2FzZSAnXHVGRjBFJzpcbiAgICAgICAgY2FzZSAnRyc6XG4gICAgICAgIGNhc2UgJ2cnOlxuICAgICAgICAgIGdyaWRbaWR4XSA9IFBhcnRUeXBlLlRhcmdldDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnQCc6XG4gICAgICAgIGNhc2UgJ1x1RkYyMCc6XG4gICAgICAgIGNhc2UgJ1AnOlxuICAgICAgICBjYXNlICdwJzpcbiAgICAgICAgICBncmlkW2lkeF0gPSBQYXJ0VHlwZS5QbGF5ZXI7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJyYnOlxuICAgICAgICBjYXNlICdcdUZGMDYnOlxuICAgICAgICBjYXNlICcqJzpcbiAgICAgICAgY2FzZSAnXHVGRjBBJzpcbiAgICAgICAgICBncmlkW2lkeF0gPSBQYXJ0VHlwZS5Cb3hPblRhcmdldDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnKyc6XG4gICAgICAgIGNhc2UgJ1x1RkYwQic6XG4gICAgICAgICAgZ3JpZFtpZHhdID0gUGFydFR5cGUuUGxheWVyT25UYXJnZXQ7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJyAnOlxuICAgICAgICBjYXNlICctJzpcbiAgICAgICAgY2FzZSAnXyc6XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgZ3JpZFtpZHhdID0gUGFydFR5cGUuRmxvb3I7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgdmFsID0gdmFsaWRhdGVTdGFnZUdyaWQoZ3JpZCk7XG4gIHJldHVybiB7XG4gICAgb2s6IHRydWUsXG4gICAgZ3JpZCxcbiAgICB3aWR0aDogdyxcbiAgICBoZWlnaHQ6IGgsXG4gICAgdHJ1bmNhdGVkLFxuICAgIHJvYm90Q291bnQ6IHZhbC5yb2JvdENvdW50LFxuICAgIGJveENvdW50OiB2YWwuYm94Q291bnQsXG4gICAgdGFyZ2V0Q291bnQ6IHZhbC50YXJnZXRDb3VudCxcbiAgfTtcbn1cblxuLyoqXG4gKiBFeHBvcnRzIGEgMjV4MjAgc3RhZ2UgZ3JpZCB0byBzdGFuZGFyZCBTb2tvYmFuIEFTQ0lJIHRleHQsIGNyb3BwZWQgdGlnaHRseSB0byB0aGUgc3RhZ2UgY29udGVudHMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBleHBvcnRHcmlkVG9Tb2tvYmFuVGV4dChncmlkOiBudW1iZXJbXSk6IHN0cmluZyB7XG4gIC8vIENoZWNrIGlmIHBlcmltZXRlciBoYXMgYW55IG5vbi1XYWxsLCBub24tRmxvb3IgdGlsZXMgb3IgbWlzc2luZyB3YWxscyAobWVhbmluZyBjdXN0b20gZnVsbC1ib2FyZCBsYXlvdXQpXG4gIGxldCBoYXNQZXJpbWV0ZXJDb250ZW50ID0gZmFsc2U7XG4gIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9XOyB4KyspIHtcbiAgICBjb25zdCB0b3AgPSBncmlkW3hdO1xuICAgIGNvbnN0IGJvdCA9IGdyaWRbKEdSSURfSCAtIDEpICogR1JJRF9XICsgeF07XG4gICAgaWYgKCh0b3AgIT09IFBhcnRUeXBlLldhbGwgJiYgdG9wICE9PSBQYXJ0VHlwZS5GbG9vcikgfHwgKGJvdCAhPT0gUGFydFR5cGUuV2FsbCAmJiBib3QgIT09IFBhcnRUeXBlLkZsb29yKSkge1xuICAgICAgaGFzUGVyaW1ldGVyQ29udGVudCA9IHRydWU7XG4gICAgfVxuICB9XG4gIGZvciAobGV0IHkgPSAwOyB5IDwgR1JJRF9IOyB5KyspIHtcbiAgICBjb25zdCBsZWZ0ID0gZ3JpZFt5ICogR1JJRF9XXTtcbiAgICBjb25zdCByaWdodCA9IGdyaWRbeSAqIEdSSURfVyArIChHUklEX1cgLSAxKV07XG4gICAgaWYgKChsZWZ0ICE9PSBQYXJ0VHlwZS5XYWxsICYmIGxlZnQgIT09IFBhcnRUeXBlLkZsb29yKSB8fCAocmlnaHQgIT09IFBhcnRUeXBlLldhbGwgJiYgcmlnaHQgIT09IFBhcnRUeXBlLkZsb29yKSkge1xuICAgICAgaGFzUGVyaW1ldGVyQ29udGVudCA9IHRydWU7XG4gICAgfVxuICB9XG5cbiAgY29uc3QgeVN0YXJ0ID0gaGFzUGVyaW1ldGVyQ29udGVudCA/IDAgOiAxO1xuICBjb25zdCB5RW5kID0gaGFzUGVyaW1ldGVyQ29udGVudCA/IEdSSURfSCAtIDEgOiBHUklEX0ggLSAyO1xuICBjb25zdCB4U3RhcnQgPSBoYXNQZXJpbWV0ZXJDb250ZW50ID8gMCA6IDE7XG4gIGNvbnN0IHhFbmQgPSBoYXNQZXJpbWV0ZXJDb250ZW50ID8gR1JJRF9XIC0gMSA6IEdSSURfVyAtIDI7XG5cbiAgbGV0IG1pblggPSBHUklEX1cgLSAxO1xuICBsZXQgbWF4WCA9IDA7XG4gIGxldCBtaW5ZID0gR1JJRF9IIC0gMTtcbiAgbGV0IG1heFkgPSAwO1xuICBsZXQgZm91bmQgPSBmYWxzZTtcblxuICBmb3IgKGxldCB5ID0geVN0YXJ0OyB5IDw9IHlFbmQ7IHkrKykge1xuICAgIGZvciAobGV0IHggPSB4U3RhcnQ7IHggPD0geEVuZDsgeCsrKSB7XG4gICAgICBpZiAoZ3JpZFt5ICogR1JJRF9XICsgeF0gIT09IFBhcnRUeXBlLkZsb29yKSB7XG4gICAgICAgIGlmICh4IDwgbWluWCkgbWluWCA9IHg7XG4gICAgICAgIGlmICh4ID4gbWF4WCkgbWF4WCA9IHg7XG4gICAgICAgIGlmICh5IDwgbWluWSkgbWluWSA9IHk7XG4gICAgICAgIGlmICh5ID4gbWF4WSkgbWF4WSA9IHk7XG4gICAgICAgIGZvdW5kID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBpZiAoIWZvdW5kKSByZXR1cm4gJyc7XG5cbiAgY29uc3QgbGluZXM6IHN0cmluZ1tdID0gW107XG4gIGZvciAobGV0IHkgPSBtaW5ZOyB5IDw9IG1heFk7IHkrKykge1xuICAgIGxldCBsaW5lID0gJyc7XG4gICAgZm9yIChsZXQgeCA9IG1pblg7IHggPD0gbWF4WDsgeCsrKSB7XG4gICAgICBjb25zdCBwID0gZ3JpZFt5ICogR1JJRF9XICsgeF07XG4gICAgICBzd2l0Y2ggKHApIHtcbiAgICAgICAgY2FzZSBQYXJ0VHlwZS5XYWxsOlxuICAgICAgICAgIGxpbmUgKz0gJyMnO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlIFBhcnRUeXBlLkJveDpcbiAgICAgICAgICBsaW5lICs9ICckJztcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSBQYXJ0VHlwZS5UYXJnZXQ6XG4gICAgICAgICAgbGluZSArPSAnLic7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgUGFydFR5cGUuUGxheWVyOlxuICAgICAgICAgIGxpbmUgKz0gJ0AnO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlIFBhcnRUeXBlLkJveE9uVGFyZ2V0OlxuICAgICAgICAgIGxpbmUgKz0gJyYnO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlIFBhcnRUeXBlLlBsYXllck9uVGFyZ2V0OlxuICAgICAgICAgIGxpbmUgKz0gJysnO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGxpbmUgKz0gJyAnO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgICBsaW5lcy5wdXNoKGxpbmUucmVwbGFjZSgvXFxzKyQvLCAnJykpO1xuICB9XG4gIHJldHVybiBsaW5lcy5qb2luKCdcXG4nKTtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyB0aGUgdGlnaHQgYm91bmRpbmcgYm94IG9mIGludGVyZXN0aW5nIHRpbGVzIChleGNsdWRpbmcgdGhlIG91dGVyIDEtdGlsZSBwZXJpbWV0ZXIgd2FsbFxuICogaWYgZXZlcnl0aGluZyBlbHNlIGlzIGluc2lkZSksIHNvIFRvcC1Eb3duIGNhbWVyYSBjYW4gZnJhbWUgc21hbGwgc3RhcnRlciByb29tcyBuaWNlbHkgd2hpbGVcbiAqIGF1dG9tYXRpY2FsbHkgem9vbWluZyBvdXQgZm9yIGxhcmdlIDI1eDIwIGN1c3RvbSBzdGFnZXMhXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlU3RhZ2VGb2N1c0JvdW5kcyhncmlkOiBudW1iZXJbXSk6IHtcbiAgbWluWDogbnVtYmVyO1xuICBtYXhYOiBudW1iZXI7XG4gIG1pblk6IG51bWJlcjtcbiAgbWF4WTogbnVtYmVyO1xufSB7XG4gIGxldCBtaW5YID0gR1JJRF9XIC0gMTtcbiAgbGV0IG1heFggPSAwO1xuICBsZXQgbWluWSA9IEdSSURfSCAtIDE7XG4gIGxldCBtYXhZID0gMDtcbiAgbGV0IGZvdW5kSW50ZXJpb3IgPSBmYWxzZTtcblxuICBmb3IgKGxldCB5ID0gMTsgeSA8IEdSSURfSCAtIDE7IHkrKykge1xuICAgIGZvciAobGV0IHggPSAxOyB4IDwgR1JJRF9XIC0gMTsgeCsrKSB7XG4gICAgICBjb25zdCBwID0gZ3JpZFt5ICogR1JJRF9XICsgeF07XG4gICAgICBpZiAocCAhPT0gUGFydFR5cGUuRmxvb3IpIHtcbiAgICAgICAgaWYgKHggPCBtaW5YKSBtaW5YID0geDtcbiAgICAgICAgaWYgKHggPiBtYXhYKSBtYXhYID0geDtcbiAgICAgICAgaWYgKHkgPCBtaW5ZKSBtaW5ZID0geTtcbiAgICAgICAgaWYgKHkgPiBtYXhZKSBtYXhZID0geTtcbiAgICAgICAgZm91bmRJbnRlcmlvciA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgaWYgKCFmb3VuZEludGVyaW9yKSB7XG4gICAgcmV0dXJuIHsgbWluWDogMCwgbWF4WDogR1JJRF9XIC0gMSwgbWluWTogMCwgbWF4WTogR1JJRF9IIC0gMSB9O1xuICB9XG4gIHJldHVybiB7XG4gICAgbWluWDogTWF0aC5tYXgoMCwgbWluWCAtIDEpLFxuICAgIG1heFg6IE1hdGgubWluKEdSSURfVyAtIDEsIG1heFggKyAxKSxcbiAgICBtaW5ZOiBNYXRoLm1heCgwLCBtaW5ZIC0gMSksXG4gICAgbWF4WTogTWF0aC5taW4oR1JJRF9IIC0gMSwgbWF4WSArIDEpLFxuICB9O1xufVxuXG4vKipcbiAqIFJlbmRlcnMgYSBjcmlzcCBwYXN0ZWwgMkQgdGh1bWJuYWlsIG9mIGEgMjV4MjAgc3RhZ2Ugb250byBhIGNhbnZhcyBlbGVtZW50LlxuICovXG5leHBvcnQgZnVuY3Rpb24gZHJhd1N0YWdlVGh1bWJuYWlsKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIGdyaWQ6IG51bWJlcltdKTogdm9pZCB7XG4gIGNvbnN0IHNjYWxlID0gNjtcbiAgY2FudmFzLndpZHRoID0gR1JJRF9XICogc2NhbGU7XG4gIGNhbnZhcy5oZWlnaHQgPSBHUklEX0ggKiBzY2FsZTtcbiAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gIGlmICghY3R4KSByZXR1cm47XG5cbiAgZm9yIChsZXQgeSA9IDA7IHkgPCBHUklEX0g7IHkrKykge1xuICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9XOyB4KyspIHtcbiAgICAgIGNvbnN0IHAgPSBncmlkW3kgKiBHUklEX1cgKyB4XTtcbiAgICAgIGNvbnN0IHB4ID0geCAqIHNjYWxlO1xuICAgICAgY29uc3QgcHkgPSB5ICogc2NhbGU7XG5cbiAgICAgIC8vIFBhc3RlbCBjaGVja2VyYm9hcmQgZmxvb3IgYmFzZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICh4ICsgeSkgJSAyID09PSAwID8gJyNmNmZmZjknIDogJyNlYWY4ZjAnO1xuICAgICAgY3R4LmZpbGxSZWN0KHB4LCBweSwgc2NhbGUsIHNjYWxlKTtcblxuICAgICAgaWYgKHAgPT09IFBhcnRUeXBlLldhbGwpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICh4ICsgeSkgJSAzID09PSAwID8gJyNjM2I1ZjgnIDogKHggKyB5KSAlIDMgPT09IDEgPyAnI2IyY2RmYScgOiAnI2Y3YjljOCc7XG4gICAgICAgIGN0eC5maWxsUmVjdChweCwgcHksIHNjYWxlLCBzY2FsZSk7XG4gICAgICB9IGVsc2UgaWYgKHAgPT09IFBhcnRUeXBlLlRhcmdldCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM0YmUwYmUnO1xuICAgICAgICBjdHguZmlsbFJlY3QocHggKyAxLCBweSArIDEsIHNjYWxlIC0gMiwgc2NhbGUgLSAyKTtcbiAgICAgIH0gZWxzZSBpZiAocCA9PT0gUGFydFR5cGUuQm94KSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmYmU1NSc7XG4gICAgICAgIGN0eC5maWxsUmVjdChweCArIDAuNSwgcHkgKyAwLjUsIHNjYWxlIC0gMSwgc2NhbGUgLSAxKTtcbiAgICAgIH0gZWxzZSBpZiAocCA9PT0gUGFydFR5cGUuUGxheWVyKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzQ1YThmMCc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCArIHNjYWxlIC8gMiwgcHkgKyBzY2FsZSAvIDIsIHNjYWxlICogMC40OCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfSBlbHNlIGlmIChwID09PSBQYXJ0VHlwZS5Cb3hPblRhcmdldCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM0YmUwYmUnO1xuICAgICAgICBjdHguZmlsbFJlY3QocHgsIHB5LCBzY2FsZSwgc2NhbGUpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZjZiNzgnO1xuICAgICAgICBjdHguZmlsbFJlY3QocHggKyAxLCBweSArIDEsIHNjYWxlIC0gMiwgc2NhbGUgLSAyKTtcbiAgICAgIH0gZWxzZSBpZiAocCA9PT0gUGFydFR5cGUuUGxheWVyT25UYXJnZXQpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNGJlMGJlJztcbiAgICAgICAgY3R4LmZpbGxSZWN0KHB4ICsgMC41LCBweSArIDAuNSwgc2NhbGUgLSAxLCBzY2FsZSAtIDEpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM0NWE4ZjAnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHggKyBzY2FsZSAvIDIsIHB5ICsgc2NhbGUgLyAyLCBzY2FsZSAqIDAuNDQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHUklEX0gsIEdSSURfVywgUGFydFR5cGUsIFNhdmVEYXRhLCBTdGFnZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAncm9ib3Rfd2FyZWhvdXNlX3NhdmVfdjEnO1xuY29uc3QgTEVHQUNZX0dSSURfVyA9IDMyO1xuY29uc3QgTEVHQUNZX0dSSURfSCA9IDI4O1xuY29uc3QgbWVtb3J5RmFsbGJhY2sgPSBuZXcgTWFwPHN0cmluZywgc3RyaW5nPigpO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdW5sb2NrZWRCdWlsdEluQ291bnQ6IDEsXG4gIGNsZWFyZWRTdGFnZUlkczogW10sXG4gIGRlbGV0ZWRCdWlsdEluSWRzOiBbXSxcbiAgZWRpdGVkQnVpbHRJblN0YWdlczoge30sXG4gIGN1c3RvbVN0YWdlczogW10sXG4gIG11dGVkOiBmYWxzZSxcbn07XG5cbmZ1bmN0aW9uIHNhbml0aXplQ2VsbFZhbHVlKHY6IHVua25vd24pOiBudW1iZXIge1xuICBjb25zdCBuID0gTnVtYmVyKHYpO1xuICByZXR1cm4gTnVtYmVyLmlzSW50ZWdlcihuKSAmJiBuID49IDAgJiYgbiA8PSA2ID8gbiA6IFBhcnRUeXBlLkZsb29yO1xufVxuXG5mdW5jdGlvbiBtaWdyYXRlTGVnYWN5R3JpZChyYXdHcmlkOiB1bmtub3duW10pOiBudW1iZXJbXSB7XG4gIGNvbnN0IHNyYyA9IHJhd0dyaWQubWFwKHNhbml0aXplQ2VsbFZhbHVlKTtcbiAgY29uc3QgZHN0ID0gbmV3IEFycmF5PG51bWJlcj4oR1JJRF9XICogR1JJRF9IKS5maWxsKFBhcnRUeXBlLkZsb29yKTtcblxuICAvLyBDaGVjayBpbnRlcmlvciBjb250ZW50IGJvdW5kcyBvZiB0aGUgbGVnYWN5IDMyeDI4IGdyaWRcbiAgbGV0IG1pblggPSBMRUdBQ1lfR1JJRF9XIC0gMTtcbiAgbGV0IG1heFggPSAwO1xuICBsZXQgbWluWSA9IExFR0FDWV9HUklEX0ggLSAxO1xuICBsZXQgbWF4WSA9IDA7XG4gIGxldCBmb3VuZEludGVyaW9yID0gZmFsc2U7XG5cbiAgZm9yIChsZXQgeSA9IDE7IHkgPCBMRUdBQ1lfR1JJRF9IIC0gMTsgeSsrKSB7XG4gICAgZm9yIChsZXQgeCA9IDE7IHggPCBMRUdBQ1lfR1JJRF9XIC0gMTsgeCsrKSB7XG4gICAgICBpZiAoc3JjW3kgKiBMRUdBQ1lfR1JJRF9XICsgeF0gIT09IFBhcnRUeXBlLkZsb29yKSB7XG4gICAgICAgIGlmICh4IDwgbWluWCkgbWluWCA9IHg7XG4gICAgICAgIGlmICh4ID4gbWF4WCkgbWF4WCA9IHg7XG4gICAgICAgIGlmICh5IDwgbWluWSkgbWluWSA9IHk7XG4gICAgICAgIGlmICh5ID4gbWF4WSkgbWF4WSA9IHk7XG4gICAgICAgIGZvdW5kSW50ZXJpb3IgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFkZFBlcmltZXRlciA9ICgpID0+IHtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IEdSSURfVzsgeCsrKSB7XG4gICAgICBkc3RbeF0gPSBQYXJ0VHlwZS5XYWxsO1xuICAgICAgZHN0WyhHUklEX0ggLSAxKSAqIEdSSURfVyArIHhdID0gUGFydFR5cGUuV2FsbDtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCBHUklEX0g7IHkrKykge1xuICAgICAgZHN0W3kgKiBHUklEX1ddID0gUGFydFR5cGUuV2FsbDtcbiAgICAgIGRzdFt5ICogR1JJRF9XICsgKEdSSURfVyAtIDEpXSA9IFBhcnRUeXBlLldhbGw7XG4gICAgfVxuICB9O1xuXG4gIGlmICghZm91bmRJbnRlcmlvcikge1xuICAgIGFkZFBlcmltZXRlcigpO1xuICAgIHJldHVybiBkc3Q7XG4gIH1cblxuICBjb25zdCBjb250ZW50VyA9IG1heFggLSBtaW5YICsgMTtcbiAgY29uc3QgY29udGVudEggPSBtYXhZIC0gbWluWSArIDE7XG5cbiAgaWYgKGNvbnRlbnRXIDw9IEdSSURfVyAtIDIgJiYgY29udGVudEggPD0gR1JJRF9IIC0gMikge1xuICAgIGFkZFBlcmltZXRlcigpO1xuICAgIGNvbnN0IG9mZlggPSBNYXRoLmZsb29yKChHUklEX1cgLSBjb250ZW50VykgLyAyKTtcbiAgICBjb25zdCBvZmZZID0gTWF0aC5mbG9vcigoR1JJRF9IIC0gY29udGVudEgpIC8gMik7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBjb250ZW50SDsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IGNvbnRlbnRXOyBjKyspIHtcbiAgICAgICAgZHN0WyhvZmZZICsgcikgKiBHUklEX1cgKyAob2ZmWCArIGMpXSA9IHNyY1sobWluWSArIHIpICogTEVHQUNZX0dSSURfVyArIChtaW5YICsgYyldO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZHN0O1xuICB9XG5cbiAgLy8gTGFyZ2VyIGxlZ2FjeSBzdGFnZTogY2VudGVyLWNyb3Agc2FmZWx5IHRvIDI1eDIwIGFyb3VuZCB0aGUgY29udGVudCBjZW50ZXJcbiAgY29uc3Qgc3JjU3RhcnRYID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVHQUNZX0dSSURfVyAtIEdSSURfVywgTWF0aC5mbG9vcigobWluWCArIG1heFggKyAxIC0gR1JJRF9XKSAvIDIpKSk7XG4gIGNvbnN0IHNyY1N0YXJ0WSA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFR0FDWV9HUklEX0ggLSBHUklEX0gsIE1hdGguZmxvb3IoKG1pblkgKyBtYXhZICsgMSAtIEdSSURfSCkgLyAyKSkpO1xuICBmb3IgKGxldCB5ID0gMDsgeSA8IEdSSURfSDsgeSsrKSB7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCBHUklEX1c7IHgrKykge1xuICAgICAgZHN0W3kgKiBHUklEX1cgKyB4XSA9IHNyY1soc3JjU3RhcnRZICsgeSkgKiBMRUdBQ1lfR1JJRF9XICsgKHNyY1N0YXJ0WCArIHgpXTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGRzdDtcbn1cblxuZnVuY3Rpb24gc2FuaXRpemVPck1pZ3JhdGVHcmlkKHJhd0dyaWQ6IHVua25vd24pOiBudW1iZXJbXSB8IG51bGwge1xuICBpZiAoIUFycmF5LmlzQXJyYXkocmF3R3JpZCkpIHJldHVybiBudWxsO1xuICBpZiAocmF3R3JpZC5sZW5ndGggPT09IEdSSURfVyAqIEdSSURfSCkge1xuICAgIHJldHVybiByYXdHcmlkLm1hcChzYW5pdGl6ZUNlbGxWYWx1ZSk7XG4gIH1cbiAgaWYgKHJhd0dyaWQubGVuZ3RoID09PSBMRUdBQ1lfR1JJRF9XICogTEVHQUNZX0dSSURfSCkge1xuICAgIHJldHVybiBtaWdyYXRlTGVnYWN5R3JpZChyYXdHcmlkKTtcbiAgfVxuICByZXR1cm4gbnVsbDtcbn1cblxuZnVuY3Rpb24gc2FuaXRpemVTdGFnZShyYXc6IHVua25vd24sIGlkeDogbnVtYmVyKTogU3RhZ2VEYXRhIHwgbnVsbCB7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm4gbnVsbDtcbiAgY29uc3Qgb2JqID0gcmF3IGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICBjb25zdCBncmlkID0gc2FuaXRpemVPck1pZ3JhdGVHcmlkKG9iai5ncmlkKTtcbiAgaWYgKCFncmlkKSByZXR1cm4gbnVsbDtcbiAgcmV0dXJuIHtcbiAgICBpZDogdHlwZW9mIG9iai5pZCA9PT0gJ3N0cmluZycgJiYgb2JqLmlkID8gb2JqLmlkIDogYGN1c3RvbV8ke0RhdGUubm93KCl9XyR7aWR4fWAsXG4gICAgbmFtZTogdHlwZW9mIG9iai5uYW1lID09PSAnc3RyaW5nJyAmJiBvYmoubmFtZS50cmltKCkgPyBvYmoubmFtZS50cmltKCkuc2xpY2UoMCwgMjQpIDogYFx1MzBERVx1MzBBNFx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOCAke2lkeCArIDF9YCxcbiAgICBpc0J1aWx0SW46IGZhbHNlLFxuICAgIGdyaWQsXG4gIH07XG59XG5cbmZ1bmN0aW9uIGh5ZHJhdGVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cbiAgY29uc3Qgb2JqID0gcmF3IGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICBjb25zdCB1bmxvY2tlZCA9IE51bWJlci5pc0Zpbml0ZShvYmoudW5sb2NrZWRCdWlsdEluQ291bnQpXG4gICAgPyBNYXRoLm1heCgxLCBNYXRoLmZsb29yKE51bWJlcihvYmoudW5sb2NrZWRCdWlsdEluQ291bnQpKSlcbiAgICA6IERFRkFVTFRfU0FWRS51bmxvY2tlZEJ1aWx0SW5Db3VudDtcbiAgY29uc3QgY2xlYXJlZFN0YWdlSWRzID0gQXJyYXkuaXNBcnJheShvYmouY2xlYXJlZFN0YWdlSWRzKVxuICAgID8gb2JqLmNsZWFyZWRTdGFnZUlkcy5maWx0ZXIoKHMpOiBzIGlzIHN0cmluZyA9PiB0eXBlb2YgcyA9PT0gJ3N0cmluZycpXG4gICAgOiBbXTtcbiAgY29uc3QgZGVsZXRlZEJ1aWx0SW5JZHMgPSBBcnJheS5pc0FycmF5KG9iai5kZWxldGVkQnVpbHRJbklkcylcbiAgICA/IG9iai5kZWxldGVkQnVpbHRJbklkcy5maWx0ZXIoKHMpOiBzIGlzIHN0cmluZyA9PiB0eXBlb2YgcyA9PT0gJ3N0cmluZycpXG4gICAgOiBbXTtcbiAgY29uc3QgZWRpdGVkQnVpbHRJblN0YWdlczogUmVjb3JkPHN0cmluZywgeyBuYW1lOiBzdHJpbmc7IGdyaWQ6IG51bWJlcltdIH0+ID0ge307XG4gIGlmIChvYmouZWRpdGVkQnVpbHRJblN0YWdlcyAmJiB0eXBlb2Ygb2JqLmVkaXRlZEJ1aWx0SW5TdGFnZXMgPT09ICdvYmplY3QnKSB7XG4gICAgZm9yIChjb25zdCBbaWQsIHZhbF0gb2YgT2JqZWN0LmVudHJpZXMob2JqLmVkaXRlZEJ1aWx0SW5TdGFnZXMgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAoIXZhbCB8fCB0eXBlb2YgdmFsICE9PSAnb2JqZWN0JykgY29udGludWU7XG4gICAgICBjb25zdCBlbnRyeSA9IHZhbCBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgICAgIGNvbnN0IGdyaWQgPSBzYW5pdGl6ZU9yTWlncmF0ZUdyaWQoZW50cnkuZ3JpZCk7XG4gICAgICBpZiAoIWdyaWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgbmFtZSA9XG4gICAgICAgIHR5cGVvZiBlbnRyeS5uYW1lID09PSAnc3RyaW5nJyAmJiBlbnRyeS5uYW1lLnRyaW0oKVxuICAgICAgICAgID8gZW50cnkubmFtZS50cmltKCkuc2xpY2UoMCwgMjQpXG4gICAgICAgICAgOiBpZDtcbiAgICAgIGVkaXRlZEJ1aWx0SW5TdGFnZXNbaWRdID0geyBuYW1lLCBncmlkIH07XG4gICAgfVxuICB9XG4gIGNvbnN0IGN1c3RvbVN0YWdlczogU3RhZ2VEYXRhW10gPSBBcnJheS5pc0FycmF5KG9iai5jdXN0b21TdGFnZXMpXG4gICAgPyBvYmouY3VzdG9tU3RhZ2VzXG4gICAgICAgIC5tYXAoKHMsIGkpID0+IHNhbml0aXplU3RhZ2UocywgaSkpXG4gICAgICAgIC5maWx0ZXIoKHMpOiBzIGlzIFN0YWdlRGF0YSA9PiBzICE9PSBudWxsKVxuICAgIDogW107XG5cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHVubG9ja2VkQnVpbHRJbkNvdW50OiB1bmxvY2tlZCxcbiAgICBjbGVhcmVkU3RhZ2VJZHMsXG4gICAgZGVsZXRlZEJ1aWx0SW5JZHMsXG4gICAgZWRpdGVkQnVpbHRJblN0YWdlcyxcbiAgICBjdXN0b21TdGFnZXMsXG4gICAgbXV0ZWQ6IEJvb2xlYW4ob2JqLm11dGVkKSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTYXZlRGF0YSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHBmU3RvcmFnZSA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBpZiAocGZTdG9yYWdlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJhdyA9IGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICAgIHBmU3RvcmFnZS5nZXQ8dW5rbm93bj4oU0FWRV9LRVksIG51bGwpLFxuICAgICAgICBuZXcgUHJvbWlzZTxudWxsPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dCgoKSA9PiByZXNvbHZlKG51bGwpLCA5MDApKSxcbiAgICAgIF0pO1xuICAgICAgaWYgKHJhdykgcmV0dXJuIGh5ZHJhdGVTYXZlKHJhdyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gZGVmYXVsdFxuICAgIH1cbiAgfVxuXG4gIC8vIFN0YW5kYWxvbmUgZmFsbGJhY2sgKHNhZmUgaW4gc2FuZGJveGVkIGlmcmFtZXMpXG4gIHRyeSB7XG4gICAgY29uc3Qgc3RyID0gd2luZG93LmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShTQVZFX0tFWSk7XG4gICAgaWYgKHN0cikgcmV0dXJuIGh5ZHJhdGVTYXZlKEpTT04ucGFyc2Uoc3RyKSk7XG4gIH0gY2F0Y2gge1xuICAgIGNvbnN0IG1lbSA9IG1lbW9yeUZhbGxiYWNrLmdldChTQVZFX0tFWSk7XG4gICAgaWYgKG1lbSkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgcmV0dXJuIGh5ZHJhdGVTYXZlKEpTT04ucGFyc2UobWVtKSk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gaWdub3JlXG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RTYXZlRGF0YShkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBwZlN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgaWYgKHBmU3RvcmFnZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBwZlN0b3JhZ2Uuc2V0KFNBVkVfS0VZLCBkYXRhKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGZhbGxiYWNrIGJlbG93XG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KGRhdGEpO1xuICBtZW1vcnlGYWxsYmFjay5zZXQoU0FWRV9LRVksIHNlcmlhbGl6ZWQpO1xuICB0cnkge1xuICAgIHdpbmRvdy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oU0FWRV9LRVksIHNlcmlhbGl6ZWQpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBTYW5kYm94ZWQgaWZyYW1lIHdpdGhvdXQgbG9jYWxTdG9yYWdlOyBtZW1vcnlGYWxsYmFjayBob2xkcyBpdFxuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKGdldFNhdmVEYXRhOiAoKSA9PiBTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICBjb25zdCBwZlN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgaWYgKHBmU3RvcmFnZT8ub25BdXRvU2F2ZSkge1xuICAgIHJldHVybiBwZlN0b3JhZ2Uub25BdXRvU2F2ZShcbiAgICAgICgpID0+ICh7IFtTQVZFX0tFWV06IGdldFNhdmVEYXRhKCkgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICApO1xuICB9XG4gIHJldHVybiAoKSA9PiB7fTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoR2FtZXBhZEdhbWVwbGF5KGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICBpZiAoIWFjdGl2ZSkge1xuICAgIHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhudWxsKTtcbiAgICByZXR1cm47XG4gIH1cbiAgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKHtcbiAgICBkcGFkOiAnYXJyb3dzJyxcbiAgICBhOiB7IGxhYmVsOiAnXHUzMEUxXHUzMENCXHUzMEU1XHUzMEZDJywga2V5OiAnTScgfSxcbiAgICBiOiB7IGxhYmVsOiAnXHU2MjNCXHUzMDhCJywga2V5OiAnWicgfSxcbiAgICB4OiB7IGxhYmVsOiAnXHUzMEFCXHUzMEUxXHUzMEU5Jywga2V5OiAnTCcgfSxcbiAgICB5OiB7IGxhYmVsOiAnXHUzMDg0XHUzMDhBXHU3NkY0XHUzMDU3Jywga2V5OiAnUicgfSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IHsgSG93bCwgSG93bGVyIH0gZnJvbSAnaG93bGVyJztcblxuZXhwb3J0IHR5cGUgU2Z4TmFtZSA9XG4gIHwgJ21vdmUnXG4gIHwgJ3B1c2gnXG4gIHwgJ3RhcmdldCdcbiAgfCAndW5kbydcbiAgfCAnY2xpY2snXG4gIHwgJ3BsYWNlJ1xuICB8ICdleWVkcm9wcGVyJ1xuICB8ICdjbGVhcic7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb01hbmFnZXIge1xuICBwcml2YXRlIGJnbTogSG93bCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNmeDogUGFydGlhbDxSZWNvcmQ8U2Z4TmFtZSwgSG93bD4+ID0ge307XG4gIHByaXZhdGUgbXV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGluaXRpYWxpemVkID0gZmFsc2U7XG5cbiAgcHVibGljIGluaXQoaW5pdGlhbE11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaW5pdGlhbGl6ZWQpIHJldHVybjtcbiAgICB0aGlzLmluaXRpYWxpemVkID0gdHJ1ZTtcbiAgICB0aGlzLm11dGVkID0gaW5pdGlhbE11dGVkO1xuICAgIEhvd2xlci5tdXRlKHRoaXMubXV0ZWQpO1xuXG4gICAgdGhpcy5iZ20gPSBuZXcgSG93bCh7XG4gICAgICBzcmM6IFsnYXNzZXRzL2F1ZGlvL2JnbV9wb3Bfd2FyZWhvdXNlLm1wMyddLFxuICAgICAgbG9vcDogdHJ1ZSxcbiAgICAgIHZvbHVtZTogMC4zNixcbiAgICAgIHByZWxvYWQ6IHRydWUsXG4gICAgfSk7XG5cbiAgICBjb25zdCBzZnhNYXA6IFJlY29yZDxTZnhOYW1lLCBbc3RyaW5nLCBudW1iZXJdPiA9IHtcbiAgICAgIG1vdmU6IFsnYXNzZXRzL2F1ZGlvL3NmeF9tb3ZlLndhdicsIDAuNDJdLFxuICAgICAgcHVzaDogWydhc3NldHMvYXVkaW8vc2Z4X3B1c2gud2F2JywgMC41NV0sXG4gICAgICB0YXJnZXQ6IFsnYXNzZXRzL2F1ZGlvL3NmeF90YXJnZXQud2F2JywgMC42Ml0sXG4gICAgICB1bmRvOiBbJ2Fzc2V0cy9hdWRpby9zZnhfdW5kby53YXYnLCAwLjQ4XSxcbiAgICAgIGNsaWNrOiBbJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JywgMC40NV0sXG4gICAgICBwbGFjZTogWydhc3NldHMvYXVkaW8vc2Z4X3BsYWNlLndhdicsIDAuMzVdLFxuICAgICAgZXllZHJvcHBlcjogWydhc3NldHMvYXVkaW8vc2Z4X2V5ZWRyb3BwZXIud2F2JywgMC41XSxcbiAgICAgIGNsZWFyOiBbJ2Fzc2V0cy9hdWRpby9zZnhfY2xlYXIud2F2JywgMC42OF0sXG4gICAgfTtcblxuICAgIGZvciAoY29uc3QgW25hbWUsIFtzcmMsIHZvbHVtZV1dIG9mIE9iamVjdC5lbnRyaWVzKHNmeE1hcCkgYXMgW1NmeE5hbWUsIFtzdHJpbmcsIG51bWJlcl1dW10pIHtcbiAgICAgIHRoaXMuc2Z4W25hbWVdID0gbmV3IEhvd2woe1xuICAgICAgICBzcmM6IFtzcmNdLFxuICAgICAgICB2b2x1bWUsXG4gICAgICAgIHByZWxvYWQ6IHRydWUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudW5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICBpZiAoSG93bGVyLmN0eCAmJiBIb3dsZXIuY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgSG93bGVyLmN0eC5yZXN1bWUoKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfVxuICAgIGlmICh0aGlzLmJnbSAmJiAhdGhpcy5iZ20ucGxheWluZygpKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkobmFtZTogU2Z4TmFtZSk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICBpZiAodGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIGNvbnN0IHNvdW5kID0gdGhpcy5zZnhbbmFtZV07XG4gICAgaWYgKHNvdW5kKSB7XG4gICAgICBzb3VuZC5wbGF5KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVkID0gbXV0ZWQ7XG4gICAgSG93bGVyLm11dGUobXV0ZWQpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5zZXRNdXRlZCghdGhpcy5tdXRlZCk7XG4gICAgaWYgKCF0aGlzLm11dGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBsYXkoJ2NsaWNrJyk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgQ2FtZXJhTW9kZSwgR1JJRF9ILCBHUklEX1csIEdyaWRQb3MsIFBhcnRUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBjb21wdXRlU3RhZ2VGb2N1c0JvdW5kcyB9IGZyb20gJy4vc3RhZ2VzJztcblxuaW50ZXJmYWNlIEJveFZpc3VhbCB7XG4gIGdyb3VwOiBUSFJFRS5Hcm91cDtcbiAgY3VycmVudFBvczogVEhSRUUuVmVjdG9yMztcbiAgdGFyZ2V0UG9zOiBUSFJFRS5WZWN0b3IzO1xuICBvblRhcmdldDogYm9vbGVhbjtcbiAgYm91bmNlVDogbnVtYmVyO1xuICByaW5nTWVzaDogVEhSRUUuTWVzaDtcbn1cblxuaW50ZXJmYWNlIENvbmZldHRpUGllY2Uge1xuICBtZXNoOiBUSFJFRS5NZXNoO1xuICB2ZWw6IFRIUkVFLlZlY3RvcjM7XG4gIHJvdFZlbDogVEhSRUUuVmVjdG9yMztcbiAgbGlmZTogbnVtYmVyO1xufVxuXG5jb25zdCBXQUxMX1BBTEVUVEUgPSBbXG4gIG5ldyBUSFJFRS5Db2xvcignI2FkOWFmZicpLCAvLyByaWNoIHBhc3RlbCBsYXZlbmRlclxuICBuZXcgVEhSRUUuQ29sb3IoJyM3ZWM0ZmYnKSwgLy8gcmljaCBwYXN0ZWwgc2t5XG4gIG5ldyBUSFJFRS5Db2xvcignI2ZmOWRiNScpLCAvLyByaWNoIHBhc3RlbCBjb3JhbCBwaW5rXG5dO1xuXG5jb25zdCBGTE9PUl9MSUdIVCA9IG5ldyBUSFJFRS5Db2xvcignI2Y3ZmNmOScpO1xuY29uc3QgRkxPT1JfQUxUID0gbmV3IFRIUkVFLkNvbG9yKCcjZGZmM2U5Jyk7XG5cbmNvbnN0IENPTkZFVFRJX0NPTE9SUyA9IFsweGZmN2I5YywgMHhmZmM4NDUsIDB4MzVkNGE3LCAweDVhYjlmNSwgMHhiMDk0ZjcsIDB4ZmY5ZjY4XTtcblxuZXhwb3J0IGNsYXNzIFdhcmVob3VzZVdvcmxkIHtcbiAgcHVibGljIHJlYWRvbmx5IHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgcHVibGljIHJlYWRvbmx5IGNhbWVyYTogVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmE7XG4gIHB1YmxpYyByZWFkb25seSByZW5kZXJlcjogVEhSRUUuV2ViR0xSZW5kZXJlcjtcblxuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbG9hZGVyID0gbmV3IEdMVEZMb2FkZXIoKTtcbiAgcHJpdmF0ZSByZWFkb25seSByYXljYXN0ZXIgPSBuZXcgVEhSRUUuUmF5Y2FzdGVyKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ3JvdW5kUGxhbmUgPSBuZXcgVEhSRUUuUGxhbmUobmV3IFRIUkVFLlZlY3RvcjMoMCwgMSwgMCksIDApO1xuXG4gIC8vIExvYWRlZCBHTEIgdGVtcGxhdGVzXG4gIHByaXZhdGUgcm9ib3RUZW1wbGF0ZTogVEhSRUUuR3JvdXAgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjcmF0ZVRlbXBsYXRlOiBUSFJFRS5Hcm91cCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdhbGxUZW1wbGF0ZTogVEhSRUUuR3JvdXAgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0YXJnZXRUZW1wbGF0ZTogVEhSRUUuR3JvdXAgfCBudWxsID0gbnVsbDtcblxuICAvLyBEeW5hbWljIHNjZW5lIGdyb3Vwc1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YWdlR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBjb25mZXR0aUdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgZmxvb3JNZXNoOiBUSFJFRS5JbnN0YW5jZWRNZXNoIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd2FsbEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgdGFyZ2V0R3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBib3hHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuXG4gIHByaXZhdGUgcm9ib3RPYmo6IFRIUkVFLkdyb3VwIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcm9ib3RDdXJyZW50UG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoR1JJRF9XIC8gMiwgMCwgR1JJRF9IIC8gMik7XG4gIHByaXZhdGUgcm9ib3RUYXJnZXRQb3MgPSBuZXcgVEhSRUUuVmVjdG9yMyhHUklEX1cgLyAyLCAwLCBHUklEX0ggLyAyKTtcbiAgcHJpdmF0ZSByb2JvdEN1cnJlbnRZYXcgPSAwO1xuICBwcml2YXRlIHJvYm90VGFyZ2V0WWF3ID0gMDtcbiAgcHJpdmF0ZSByb2JvdFB1c2hBbmltID0gMDtcbiAgcHJpdmF0ZSByb2JvdENlbGVicmF0ZVRpbWUgPSAwO1xuICBwcml2YXRlIHJvYm90Q2VsZWJyYXRpbmcgPSBmYWxzZTtcblxuICBwcml2YXRlIGJveFZpc3VhbHM6IEJveFZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgdGFyZ2V0TWVzaGVzOiBUSFJFRS5PYmplY3QzRFtdID0gW107XG4gIHByaXZhdGUgY29uZmV0dGk6IENvbmZldHRpUGllY2VbXSA9IFtdO1xuXG4gIC8vIEVkaXQgbW9kZSBjdXJzb3IgaGlnaGxpZ2h0IChwYWQgKyAzRCB3aXJlZnJhbWUgYm94IGZvciBoaWdoIHZpc2liaWxpdHkgb3ZlciB3YWxscy9jcmF0ZXMpXG4gIHByaXZhdGUgcmVhZG9ubHkgZWRpdEN1cnNvcjogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgZWRpdEN1cnNvckNlbGw6IEdyaWRQb3MgfCBudWxsID0gbnVsbDtcblxuICAvLyBDYW1lcmEgc3RhdGVcbiAgcHJpdmF0ZSBjYW1lcmFNb2RlOiBDYW1lcmFNb2RlID0gJ3RvcGRvd24nO1xuICBwcml2YXRlIGlzRWRpdENhbWVyYSA9IGZhbHNlO1xuICBwcml2YXRlIGlzVGl0bGVDYW1lcmEgPSB0cnVlO1xuICBwcml2YXRlIHRpdGxlT3JiaXRBbmdsZSA9IDA7XG4gIHByaXZhdGUgZm9jdXNDZW50ZXIgPSBuZXcgVEhSRUUuVmVjdG9yMyhHUklEX1cgLyAyIC0gMC41LCAwLCBHUklEX0ggLyAyIC0gMC41KTtcbiAgcHJpdmF0ZSBmb2N1c1JhZGl1cyA9IDg7XG4gIHByaXZhdGUgY2FtUG9zQ3VycmVudCA9IG5ldyBUSFJFRS5WZWN0b3IzKEdSSURfVyAvIDIsIDE2LCBHUklEX0gpO1xuICBwcml2YXRlIGNhbUxvb2tDdXJyZW50ID0gbmV3IFRIUkVFLlZlY3RvcjMoR1JJRF9XIC8gMiwgMCwgR1JJRF9IIC8gMik7XG5cbiAgLy8gSW50ZXJhY3RpdmUgRWRpdCBjYW1lcmEgb2Zmc2V0cyAoem9vbSwgb3JiaXQvdGlsdCwgcGFuL3NsaWRlKVxuICBwcml2YXRlIGVkaXRQYW5UYXJnZXQgPSBuZXcgVEhSRUUuVmVjdG9yMyhHUklEX1cgLyAyIC0gMC41LCAwLCBHUklEX0ggLyAyICsgMS41KTtcbiAgcHJpdmF0ZSBlZGl0Wm9vbSA9IDEuMDtcbiAgcHJpdmF0ZSBlZGl0WWF3ID0gMDtcbiAgcHJpdmF0ZSBlZGl0UGl0Y2ggPSAxLjQ4OyAvLyB+ODUgZGVnLCBuZWFybHkgdG9wLWRvd24gYnkgZGVmYXVsdFxuXG4gIC8vIEludGVyYWN0aXZlIFBsYXkgY2FtZXJhIG9mZnNldHMgKHpvb20sIG9yYml0L3RpbHQpXG4gIHByaXZhdGUgcGxheVpvb20gPSAxLjA7XG4gIHByaXZhdGUgcGxheVlhdyA9IDA7XG4gIHByaXZhdGUgcGxheVBpdGNoT2Zmc2V0ID0gMDtcblxuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIG1vZGVsc1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5zY2VuZSA9IG5ldyBUSFJFRS5TY2VuZSgpO1xuICAgIHRoaXMuc2NlbmUuYmFja2dyb3VuZCA9IG5ldyBUSFJFRS5Db2xvcignI2Q4ZjFmZicpO1xuICAgIHRoaXMuc2NlbmUuZm9nID0gbmV3IFRIUkVFLkZvZygnI2Q4ZjFmZicsIDY4LCAxNTApO1xuXG4gICAgY29uc3QgdyA9IGNhbnZhcy5jbGllbnRXaWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwO1xuICAgIGNvbnN0IGggPSBjYW52YXMuY2xpZW50SGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjA7XG4gICAgdGhpcy5jYW1lcmEgPSBuZXcgVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmEoNDAsIHcgLyBoLCAwLjIsIDIwMCk7XG5cbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFRIUkVFLldlYkdMUmVuZGVyZXIoe1xuICAgICAgY2FudmFzLFxuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gICAgfSk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRQaXhlbFJhdGlvKE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xuICAgIHRoaXMucmVuZGVyZXIub3V0cHV0Q29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BQ0VTRmlsbWljVG9uZU1hcHBpbmc7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMC45NDtcbiAgICB0aGlzLnJlbmRlcmVyLnNoYWRvd01hcC5lbmFibGVkID0gdHJ1ZTtcbiAgICB0aGlzLnJlbmRlcmVyLnNoYWRvd01hcC50eXBlID0gVEhSRUUuUENGU2hhZG93TWFwO1xuXG4gICAgLy8gQnJpZ2h0IGNoZWVyZnVsIHBhc3RlbCBsaWdodGluZyB3aXRoIGNyaXNwIGNvbnRyYXN0XG4gICAgY29uc3QgaGVtaSA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhmZmZmZmYsIDB4ZmZkZmNjLCAxLjI1KTtcbiAgICBoZW1pLnBvc2l0aW9uLnNldCgwLCAzMCwgMCk7XG4gICAgdGhpcy5zY2VuZS5hZGQoaGVtaSk7XG5cbiAgICBjb25zdCBkaXIgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZjllZSwgMS43NSk7XG4gICAgZGlyLnBvc2l0aW9uLnNldChHUklEX1cgKiAwLjc1LCAzMCwgR1JJRF9IICogMC45NSk7XG4gICAgZGlyLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIGRpci5zaGFkb3cubWFwU2l6ZS5zZXQoMjA0OCwgMjA0OCk7XG4gICAgZGlyLnNoYWRvdy5jYW1lcmEubmVhciA9IDU7XG4gICAgZGlyLnNoYWRvdy5jYW1lcmEuZmFyID0gODU7XG4gICAgY29uc3QgcyA9IDE4O1xuICAgIGRpci5zaGFkb3cuY2FtZXJhLmxlZnQgPSAtcztcbiAgICBkaXIuc2hhZG93LmNhbWVyYS5yaWdodCA9IHM7XG4gICAgZGlyLnNoYWRvdy5jYW1lcmEudG9wID0gcztcbiAgICBkaXIuc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtcztcbiAgICBkaXIuc2hhZG93LmJpYXMgPSAtMC4wMDA1O1xuICAgIGRpci50YXJnZXQucG9zaXRpb24uc2V0KEdSSURfVyAvIDIsIDAsIEdSSURfSCAvIDIpO1xuICAgIHRoaXMuc2NlbmUuYWRkKGRpcik7XG4gICAgdGhpcy5zY2VuZS5hZGQoZGlyLnRhcmdldCk7XG5cbiAgICAvLyBTdWJ0bGUgcmltIGZpbGwgZnJvbSBiYWNrLWxlZnQgZm9yIGNyaXNwIHBhc3RlbCBzaWxob3VldHRlc1xuICAgIGNvbnN0IHJpbSA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4YzJlNmZmLCAwLjY1KTtcbiAgICByaW0ucG9zaXRpb24uc2V0KC0xNCwgMTgsIC0xMik7XG4gICAgdGhpcy5zY2VuZS5hZGQocmltKTtcblxuICAgIC8vIERlY29yYXRpdmUgb3V0ZXIgcGFzdGVsIHBsYXRmb3JtIHBsaW50aCBiZW5lYXRoIHRoZSAyNXgyMCBib2FyZFxuICAgIGNvbnN0IHBsaW50aEdlbyA9IG5ldyBUSFJFRS5Cb3hHZW9tZXRyeShHUklEX1cgKyAxLjIsIDAuOCwgR1JJRF9IICsgMS4yKTtcbiAgICBjb25zdCBwbGludGhNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZkMGRmLFxuICAgICAgcm91Z2huZXNzOiAwLjU1LFxuICAgICAgbWV0YWxuZXNzOiAwLjAyLFxuICAgIH0pO1xuICAgIGNvbnN0IHBsaW50aCA9IG5ldyBUSFJFRS5NZXNoKHBsaW50aEdlbywgcGxpbnRoTWF0KTtcbiAgICBwbGludGgucG9zaXRpb24uc2V0KEdSSURfVyAvIDIgLSAwLjUsIC0wLjQ1LCBHUklEX0ggLyAyIC0gMC41KTtcbiAgICBwbGludGgucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5zY2VuZS5hZGQocGxpbnRoKTtcblxuICAgIC8vIEJ1aWxkIDI1eDIwIHBhc3RlbCBjaGVja2VyYm9hcmQgZmxvb3JcbiAgICB0aGlzLmJ1aWxkRmxvb3JJbnN0YW5jZWRNZXNoKCk7XG5cbiAgICB0aGlzLnN0YWdlR3JvdXAuYWRkKHRoaXMud2FsbEdyb3VwKTtcbiAgICB0aGlzLnN0YWdlR3JvdXAuYWRkKHRoaXMudGFyZ2V0R3JvdXApO1xuICAgIHRoaXMuc3RhZ2VHcm91cC5hZGQodGhpcy5ib3hHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zdGFnZUdyb3VwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmNvbmZldHRpR3JvdXApO1xuXG4gICAgLy8gRWRpdCBtb2RlIGN1cnNvciBoaWdobGlnaHQgKGJhc2UgcGFkICsgcmFpc2VkIDNEIHdpcmVmcmFtZSBib3ggc28gaXQgc3RheXMgdmlzaWJsZSBvdmVyIHdhbGxzL2NyYXRlcylcbiAgICB0aGlzLmVkaXRDdXJzb3IgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICBjb25zdCBjdXJzb3JQYWRHZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC45OCwgMC4xNCwgMC45OCk7XG4gICAgY29uc3QgY3Vyc29yUGFkTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmNWM4YSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC40MixcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIGNvbnN0IGN1cnNvclBhZCA9IG5ldyBUSFJFRS5NZXNoKGN1cnNvclBhZEdlbywgY3Vyc29yUGFkTWF0KTtcbiAgICBjdXJzb3JQYWQucG9zaXRpb24ueSA9IDAuMDg7XG4gICAgdGhpcy5lZGl0Q3Vyc29yLmFkZChjdXJzb3JQYWQpO1xuXG4gICAgY29uc3QgY2FnZUdlbyA9IG5ldyBUSFJFRS5FZGdlc0dlb21ldHJ5KG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxLjA0LCAxLjA2LCAxLjA0KSk7XG4gICAgY29uc3QgY2FnZU1hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZjNkNzcsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuOTUsXG4gICAgfSk7XG4gICAgY29uc3QgY2FnZUxpbmVzID0gbmV3IFRIUkVFLkxpbmVTZWdtZW50cyhjYWdlR2VvLCBjYWdlTWF0KTtcbiAgICBjYWdlTGluZXMucG9zaXRpb24ueSA9IDAuNTQ7XG4gICAgdGhpcy5lZGl0Q3Vyc29yLmFkZChjYWdlTGluZXMpO1xuXG4gICAgdGhpcy5lZGl0Q3Vyc29yLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmVkaXRDdXJzb3IpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRGbG9vckluc3RhbmNlZE1lc2goKTogdm9pZCB7XG4gICAgY29uc3QgY291bnQgPSBHUklEX1cgKiBHUklEX0g7XG4gICAgY29uc3QgdGlsZUdlbyA9IG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgwLjk2LCAwLjEyLCAwLjk2KTtcbiAgICBjb25zdCB0aWxlTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmZmZmZixcbiAgICAgIHJvdWdobmVzczogMC41OCxcbiAgICAgIG1ldGFsbmVzczogMC4wMixcbiAgICB9KTtcbiAgICBjb25zdCBpbnN0ID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2godGlsZUdlbywgdGlsZU1hdCwgY291bnQpO1xuICAgIGluc3QucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG5cbiAgICBjb25zdCBkdW1teSA9IG5ldyBUSFJFRS5PYmplY3QzRCgpO1xuICAgIGxldCBpZHggPSAwO1xuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgR1JJRF9IOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9XOyB4KyspIHtcbiAgICAgICAgZHVtbXkucG9zaXRpb24uc2V0KHgsIC0wLjA2LCB5KTtcbiAgICAgICAgZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICAgIGluc3Quc2V0TWF0cml4QXQoaWR4LCBkdW1teS5tYXRyaXgpO1xuICAgICAgICBpbnN0LnNldENvbG9yQXQoaWR4LCAoeCArIHkpICUgMiA9PT0gMCA/IEZMT09SX0xJR0hUIDogRkxPT1JfQUxUKTtcbiAgICAgICAgaWR4Kys7XG4gICAgICB9XG4gICAgfVxuICAgIGluc3QuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIGlmIChpbnN0Lmluc3RhbmNlQ29sb3IpIGluc3QuaW5zdGFuY2VDb2xvci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgdGhpcy5mbG9vck1lc2ggPSBpbnN0O1xuICAgIHRoaXMuc2NlbmUuYWRkKGluc3QpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGxvYWRNb2RlbHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgbG9hZE9uZSA9ICh1cmw6IHN0cmluZyk6IFByb21pc2U8VEhSRUUuR3JvdXA+ID0+XG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgICAgIHRoaXMubG9hZGVyLmxvYWQoXG4gICAgICAgICAgdXJsLFxuICAgICAgICAgIChnbHRmKSA9PiB7XG4gICAgICAgICAgICBjb25zdCByb290ID0gZ2x0Zi5zY2VuZTtcbiAgICAgICAgICAgIHJvb3QudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgICAgICAgICBpZiAoKG9iaiBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBtID0gb2JqIGFzIFRIUkVFLk1lc2g7XG4gICAgICAgICAgICAgICAgbS5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBtLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIC8vIE5vcm1hbGl6ZSBib3R0b20gdG8geSA9IDBcbiAgICAgICAgICAgIGNvbnN0IGJveCA9IG5ldyBUSFJFRS5Cb3gzKCkuc2V0RnJvbU9iamVjdChyb290KTtcbiAgICAgICAgICAgIHJvb3QucG9zaXRpb24ueSAtPSBib3gubWluLnk7XG4gICAgICAgICAgICBjb25zdCB3cmFwcGVyID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgICAgICAgICB3cmFwcGVyLmFkZChyb290KTtcbiAgICAgICAgICAgIHJlc29sdmUod3JhcHBlcik7XG4gICAgICAgICAgfSxcbiAgICAgICAgICB1bmRlZmluZWQsXG4gICAgICAgICAgcmVqZWN0XG4gICAgICAgICk7XG4gICAgICB9KTtcblxuICAgIGNvbnN0IFtyb2JvdCwgY3JhdGUsIHdhbGwsIHRhcmdldF0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBsb2FkT25lKCdhc3NldHMvbW9kZWxzL3JvYm90LmdsYicpLFxuICAgICAgbG9hZE9uZSgnYXNzZXRzL21vZGVscy9jcmF0ZS5nbGInKSxcbiAgICAgIGxvYWRPbmUoJ2Fzc2V0cy9tb2RlbHMvd2FsbC5nbGInKSxcbiAgICAgIGxvYWRPbmUoJ2Fzc2V0cy9tb2RlbHMvdGFyZ2V0LmdsYicpLFxuICAgIF0pO1xuXG4gICAgdGhpcy5yb2JvdFRlbXBsYXRlID0gcm9ib3Q7XG4gICAgdGhpcy5jcmF0ZVRlbXBsYXRlID0gY3JhdGU7XG4gICAgdGhpcy53YWxsVGVtcGxhdGUgPSB3YWxsO1xuICAgIHRoaXMudGFyZ2V0VGVtcGxhdGUgPSB0YXJnZXQ7XG5cbiAgICAvLyBFbnJpY2ggY3JhdGUgJiB0YXJnZXQgbWF0ZXJpYWxzIHNvIHRoZXkgcG9wIGNsZWFybHkgYWdhaW5zdCB0aGUgc29mdCBtaW50L2NyZWFtIGZsb29yXG4gICAgdGhpcy5jcmF0ZVRlbXBsYXRlLnRyYXZlcnNlKChvKSA9PiB7XG4gICAgICBpZiAoKG8gYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgIGNvbnN0IG1hdCA9IChvIGFzIFRIUkVFLk1lc2gpLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgICBpZiAobWF0Lm5hbWUgPT09ICdDcmF0ZU1haW4nKSBtYXQuY29sb3Iuc2V0KCcjZmZjMTQ1Jyk7XG4gICAgICAgIGVsc2UgaWYgKG1hdC5uYW1lID09PSAnQ3JhdGVGcmFtZScpIG1hdC5jb2xvci5zZXQoJyNmZjkyNDgnKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLnRhcmdldFRlbXBsYXRlLnRyYXZlcnNlKChvKSA9PiB7XG4gICAgICBpZiAoKG8gYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgIGNvbnN0IG1hdCA9IChvIGFzIFRIUkVFLk1lc2gpLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgICBpZiAobWF0Lm5hbWUgPT09ICdUYXJnZXRQYWQnKSBtYXQuY29sb3Iuc2V0KCcjN2VmMGQyJyk7XG4gICAgICAgIGVsc2UgaWYgKG1hdC5uYW1lID09PSAnVGFyZ2V0R2xvdycpIHtcbiAgICAgICAgICBtYXQuY29sb3Iuc2V0KCcjMTRjOTlhJyk7XG4gICAgICAgICAgbWF0LmVtaXNzaXZlLnNldCgnIzE4ZTBhYycpO1xuICAgICAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDAuODU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubW9kZWxzUmVhZHkgPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIGlzUmVhZHkoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubW9kZWxzUmVhZHk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhcmVudCA9IHRoaXMuY2FudmFzLnBhcmVudEVsZW1lbnQ7XG4gICAgY29uc3QgdyA9IHBhcmVudCA/IHBhcmVudC5jbGllbnRXaWR0aCA6IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGggPSBwYXJlbnQgPyBwYXJlbnQuY2xpZW50SGVpZ2h0IDogd2luZG93LmlubmVySGVpZ2h0O1xuICAgIGlmICh3IDw9IDAgfHwgaCA8PSAwKSByZXR1cm47XG4gICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gdyAvIGg7XG4gICAgdGhpcy5jYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3LCBoLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyR3JvdXAoZ3JvdXA6IFRIUkVFLkdyb3VwKTogdm9pZCB7XG4gICAgd2hpbGUgKGdyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGNoaWxkID0gZ3JvdXAuY2hpbGRyZW5bMF07XG4gICAgICBncm91cC5yZW1vdmUoY2hpbGQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jU3RhdGljU3RhZ2UoZ3JpZDogbnVtYmVyW10sIGlzRWRpdDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJHcm91cCh0aGlzLndhbGxHcm91cCk7XG4gICAgdGhpcy5jbGVhckdyb3VwKHRoaXMudGFyZ2V0R3JvdXApO1xuICAgIHRoaXMudGFyZ2V0TWVzaGVzID0gW107XG5cbiAgICBjb25zdCBib3VuZHMgPSBpc0VkaXRcbiAgICAgID8geyBtaW5YOiAwLCBtYXhYOiBHUklEX1cgLSAxLCBtaW5ZOiAwLCBtYXhZOiBHUklEX0ggLSAxIH1cbiAgICAgIDogY29tcHV0ZVN0YWdlRm9jdXNCb3VuZHMoZ3JpZCk7XG5cbiAgICBjb25zdCBzcGFuWCA9IGJvdW5kcy5tYXhYIC0gYm91bmRzLm1pblggKyAxO1xuICAgIGNvbnN0IHNwYW5ZID0gYm91bmRzLm1heFkgLSBib3VuZHMubWluWSArIDE7XG4gICAgdGhpcy5mb2N1c0NlbnRlci5zZXQoXG4gICAgICAoYm91bmRzLm1pblggKyBib3VuZHMubWF4WCkgKiAwLjUsXG4gICAgICAwLFxuICAgICAgKGJvdW5kcy5taW5ZICsgYm91bmRzLm1heFkpICogMC41XG4gICAgKTtcbiAgICB0aGlzLmZvY3VzUmFkaXVzID0gTWF0aC5tYXgoc3BhblggKiAwLjY1LCBzcGFuWSAqIDAuODUsIDYuNSk7XG5cbiAgICAvLyBDb2xsZWN0IHdhbGwgcG9zaXRpb25zIGZvciBJbnN0YW5jZWRNZXNoIChtdWNoIGZhc3RlciBmb3IgMjV4MjAgcGVyaW1ldGVyICsgaW50ZXJpb3Igd2FsbHMhKVxuICAgIGNvbnN0IHdhbGxQb3NpdGlvbnM6IEdyaWRQb3NbXSA9IFtdO1xuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgR1JJRF9IOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgR1JJRF9XOyB4KyspIHtcbiAgICAgICAgY29uc3QgcCA9IGdyaWRbeSAqIEdSSURfVyArIHhdO1xuICAgICAgICBpZiAocCA9PT0gUGFydFR5cGUuV2FsbCkge1xuICAgICAgICAgIHdhbGxQb3NpdGlvbnMucHVzaCh7IHgsIHkgfSk7XG4gICAgICAgIH0gZWxzZSBpZiAocCA9PT0gUGFydFR5cGUuVGFyZ2V0KSB7XG4gICAgICAgICAgaWYgKHRoaXMudGFyZ2V0VGVtcGxhdGUpIHtcbiAgICAgICAgICAgIGNvbnN0IHRPYmogPSB0aGlzLnRhcmdldFRlbXBsYXRlLmNsb25lKHRydWUpO1xuICAgICAgICAgICAgdE9iai5wb3NpdGlvbi5zZXQoeCwgMC4wMDUsIHkpO1xuICAgICAgICAgICAgdGhpcy50YXJnZXRHcm91cC5hZGQodE9iaik7XG4gICAgICAgICAgICB0aGlzLnRhcmdldE1lc2hlcy5wdXNoKHRPYmopO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh3YWxsUG9zaXRpb25zLmxlbmd0aCA+IDAgJiYgdGhpcy53YWxsVGVtcGxhdGUpIHtcbiAgICAgIC8vIENyZWF0ZSBvbmUgSW5zdGFuY2VkTWVzaCBwZXIgc3ViLW1lc2ggaW5zaWRlIHdhbGwuZ2xiICgyIG1lc2hlczogV2FsbEJsb2NrICsgV2FsbFRvcENhcClcbiAgICAgIGNvbnN0IHN1Yk1lc2hlczogVEhSRUUuTWVzaFtdID0gW107XG4gICAgICB0aGlzLndhbGxUZW1wbGF0ZS50cmF2ZXJzZSgobykgPT4ge1xuICAgICAgICBpZiAoKG8gYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgICAgc3ViTWVzaGVzLnB1c2gobyBhcyBUSFJFRS5NZXNoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGR1bW15ID0gbmV3IFRIUkVFLk9iamVjdDNEKCk7XG4gICAgICBmb3IgKGxldCBtSWR4ID0gMDsgbUlkeCA8IHN1Yk1lc2hlcy5sZW5ndGg7IG1JZHgrKykge1xuICAgICAgICBjb25zdCBzcmMgPSBzdWJNZXNoZXNbbUlkeF07XG4gICAgICAgIGNvbnN0IG1hdCA9IChzcmMubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwpLmNsb25lKCk7XG4gICAgICAgIC8vIFVzZSB3aGl0ZSBiYXNlIG9uIGJvZHkgc28gaW5zdGFuY2VDb2xvciB0aW50cyBjbGVhbmx5IGludG8gcGFzdGVsIGxhdmVuZGVyL3NreS9jb3JhbFxuICAgICAgICBpZiAobUlkeCA9PT0gMCkge1xuICAgICAgICAgIG1hdC5jb2xvci5zZXRIZXgoMHhmZmZmZmYpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGluc3QgPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChzcmMuZ2VvbWV0cnksIG1hdCwgd2FsbFBvc2l0aW9ucy5sZW5ndGgpO1xuICAgICAgICBpbnN0LmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICBpbnN0LnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuXG4gICAgICAgIHNyYy51cGRhdGVXb3JsZE1hdHJpeCh0cnVlLCBmYWxzZSk7XG4gICAgICAgIGNvbnN0IGxvY2FsUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgICAgICAgY29uc3QgbG9jYWxRdWF0ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgICAgICAgY29uc3QgbG9jYWxTY2FsZSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gICAgICAgIHNyYy5tYXRyaXhXb3JsZC5kZWNvbXBvc2UobG9jYWxQb3MsIGxvY2FsUXVhdCwgbG9jYWxTY2FsZSk7XG5cbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB3YWxsUG9zaXRpb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgY29uc3Qgd3AgPSB3YWxsUG9zaXRpb25zW2ldO1xuICAgICAgICAgIGR1bW15LnBvc2l0aW9uLnNldCh3cC54ICsgbG9jYWxQb3MueCwgbG9jYWxQb3MueSwgd3AueSArIGxvY2FsUG9zLnopO1xuICAgICAgICAgIGR1bW15LnF1YXRlcm5pb24uY29weShsb2NhbFF1YXQpO1xuICAgICAgICAgIGR1bW15LnNjYWxlLmNvcHkobG9jYWxTY2FsZSk7XG4gICAgICAgICAgZHVtbXkudXBkYXRlTWF0cml4KCk7XG4gICAgICAgICAgaW5zdC5zZXRNYXRyaXhBdChpLCBkdW1teS5tYXRyaXgpO1xuICAgICAgICAgIGlmIChtSWR4ID09PSAwKSB7XG4gICAgICAgICAgICBjb25zdCBjb2wgPSBXQUxMX1BBTEVUVEVbKHdwLnggKyB3cC55KSAlIFdBTExfUEFMRVRURS5sZW5ndGhdO1xuICAgICAgICAgICAgaW5zdC5zZXRDb2xvckF0KGksIGNvbCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGluc3QuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgICBpZiAoaW5zdC5pbnN0YW5jZUNvbG9yKSBpbnN0Lmluc3RhbmNlQ29sb3IubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgICB0aGlzLndhbGxHcm91cC5hZGQoaW5zdCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN5bmNEeW5hbWljRW50aXRpZXMoXG4gICAgcGxheWVyOiBHcmlkUG9zIHwgbnVsbCxcbiAgICBwbGF5ZXJEaXI6IG51bWJlcixcbiAgICBib3hlczogR3JpZFBvc1tdLFxuICAgIHRhcmdldHM6IFNldDxudW1iZXI+LFxuICAgIGluc3RhbnQ6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgLy8gUGxheWVyIFJvYm90XG4gICAgaWYgKHBsYXllciAmJiB0aGlzLnJvYm90VGVtcGxhdGUpIHtcbiAgICAgIGlmICghdGhpcy5yb2JvdE9iaikge1xuICAgICAgICB0aGlzLnJvYm90T2JqID0gdGhpcy5yb2JvdFRlbXBsYXRlLmNsb25lKHRydWUpO1xuICAgICAgICB0aGlzLnN0YWdlR3JvdXAuYWRkKHRoaXMucm9ib3RPYmopO1xuICAgICAgfVxuICAgICAgdGhpcy5yb2JvdE9iai52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIHRoaXMucm9ib3RUYXJnZXRQb3Muc2V0KHBsYXllci54LCAwLCBwbGF5ZXIueSk7XG4gICAgICB0aGlzLnJvYm90VGFyZ2V0WWF3ID0gcGxheWVyRGlyO1xuICAgICAgaWYgKGluc3RhbnQpIHtcbiAgICAgICAgdGhpcy5yb2JvdEN1cnJlbnRQb3MuY29weSh0aGlzLnJvYm90VGFyZ2V0UG9zKTtcbiAgICAgICAgdGhpcy5yb2JvdEN1cnJlbnRZYXcgPSBwbGF5ZXJEaXI7XG4gICAgICAgIHRoaXMucm9ib3RPYmoucG9zaXRpb24uY29weSh0aGlzLnJvYm90Q3VycmVudFBvcyk7XG4gICAgICAgIHRoaXMucm9ib3RPYmoucm90YXRpb24uc2V0KDAsIHRoaXMucm9ib3RDdXJyZW50WWF3LCAwKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMucm9ib3RPYmopIHtcbiAgICAgIHRoaXMucm9ib3RPYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIEJveGVzOiByZWJ1aWxkIGlmIGNvdW50IGNoYW5nZWQgb3IgaW5zdGFudCByZXNldCwgZWxzZSB1cGRhdGUgdGFyZ2V0IHBvc2l0aW9ucyBzbW9vdGhseVxuICAgIGlmIChpbnN0YW50IHx8IHRoaXMuYm94VmlzdWFscy5sZW5ndGggIT09IGJveGVzLmxlbmd0aCkge1xuICAgICAgdGhpcy5jbGVhckdyb3VwKHRoaXMuYm94R3JvdXApO1xuICAgICAgdGhpcy5ib3hWaXN1YWxzID0gW107XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJveGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGIgPSBib3hlc1tpXTtcbiAgICAgICAgY29uc3QgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgICAgaWYgKHRoaXMuY3JhdGVUZW1wbGF0ZSkge1xuICAgICAgICAgIGNvbnN0IGNsb25lID0gdGhpcy5jcmF0ZVRlbXBsYXRlLmNsb25lKHRydWUpO1xuICAgICAgICAgIC8vIENsb25lIG1hdGVyaWFscyBwZXIgYm94IHNvIHdlIGNhbiB0aW50IGJveGVzIHRoYXQgc2l0IG9uIHRhcmdldHMhXG4gICAgICAgICAgY2xvbmUudHJhdmVyc2UoKG8pID0+IHtcbiAgICAgICAgICAgIGlmICgobyBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgICAgICAgY29uc3QgbWVzaCA9IG8gYXMgVEhSRUUuTWVzaDtcbiAgICAgICAgICAgICAgaWYgKEFycmF5LmlzQXJyYXkobWVzaC5tYXRlcmlhbCkpIHtcbiAgICAgICAgICAgICAgICBtZXNoLm1hdGVyaWFsID0gbWVzaC5tYXRlcmlhbC5tYXAoKG0pID0+IG0uY2xvbmUoKSk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgbWVzaC5tYXRlcmlhbCA9IG1lc2gubWF0ZXJpYWwuY2xvbmUoKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIGdyb3VwLmFkZChjbG9uZSk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU3VidGxlIGdsb3cgaGFsbyByaW5nIHNob3duIHdoZW4gYm94IGlzIG9uIHRhcmdldFxuICAgICAgICBjb25zdCByaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjQyLCAwLjUyLCAyNCk7XG4gICAgICAgIGNvbnN0IHJpbmdNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICAgIGNvbG9yOiAweGZmNmI3ZCxcbiAgICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICAgIG9wYWNpdHk6IDAuODUsXG4gICAgICAgIH0pO1xuICAgICAgICBjb25zdCByaW5nTWVzaCA9IG5ldyBUSFJFRS5NZXNoKHJpbmdHZW8sIHJpbmdNYXQpO1xuICAgICAgICByaW5nTWVzaC5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgICAgICByaW5nTWVzaC5wb3NpdGlvbi55ID0gMC4wODtcbiAgICAgICAgcmluZ01lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgICBncm91cC5hZGQocmluZ01lc2gpO1xuXG4gICAgICAgIGdyb3VwLnBvc2l0aW9uLnNldChiLngsIDAsIGIueSk7XG4gICAgICAgIHRoaXMuYm94R3JvdXAuYWRkKGdyb3VwKTtcbiAgICAgICAgY29uc3Qgb25UYXJnZXQgPSB0YXJnZXRzLmhhcyhiLnkgKiBHUklEX1cgKyBiLngpO1xuICAgICAgICBjb25zdCB2aXM6IEJveFZpc3VhbCA9IHtcbiAgICAgICAgICBncm91cCxcbiAgICAgICAgICBjdXJyZW50UG9zOiBuZXcgVEhSRUUuVmVjdG9yMyhiLngsIDAsIGIueSksXG4gICAgICAgICAgdGFyZ2V0UG9zOiBuZXcgVEhSRUUuVmVjdG9yMyhiLngsIDAsIGIueSksXG4gICAgICAgICAgb25UYXJnZXQsXG4gICAgICAgICAgYm91bmNlVDogMCxcbiAgICAgICAgICByaW5nTWVzaCxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5hcHBseUJveFRhcmdldFN0eWxlKHZpcywgb25UYXJnZXQpO1xuICAgICAgICB0aGlzLmJveFZpc3VhbHMucHVzaCh2aXMpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJveGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGIgPSBib3hlc1tpXTtcbiAgICAgICAgY29uc3QgdmlzID0gdGhpcy5ib3hWaXN1YWxzW2ldO1xuICAgICAgICBjb25zdCBtb3ZlZCA9IE1hdGguYWJzKHZpcy50YXJnZXRQb3MueCAtIGIueCkgPiAwLjAxIHx8IE1hdGguYWJzKHZpcy50YXJnZXRQb3MueiAtIGIueSkgPiAwLjAxO1xuICAgICAgICB2aXMudGFyZ2V0UG9zLnNldChiLngsIDAsIGIueSk7XG4gICAgICAgIGNvbnN0IG9uVGFyZ2V0ID0gdGFyZ2V0cy5oYXMoYi55ICogR1JJRF9XICsgYi54KTtcbiAgICAgICAgaWYgKG9uVGFyZ2V0ICE9PSB2aXMub25UYXJnZXQgfHwgbW92ZWQpIHtcbiAgICAgICAgICB2aXMuYm91bmNlVCA9IDEuMDtcbiAgICAgICAgfVxuICAgICAgICBpZiAob25UYXJnZXQgIT09IHZpcy5vblRhcmdldCkge1xuICAgICAgICAgIHZpcy5vblRhcmdldCA9IG9uVGFyZ2V0O1xuICAgICAgICAgIHRoaXMuYXBwbHlCb3hUYXJnZXRTdHlsZSh2aXMsIG9uVGFyZ2V0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlCb3hUYXJnZXRTdHlsZSh2aXM6IEJveFZpc3VhbCwgb25UYXJnZXQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB2aXMucmluZ01lc2gudmlzaWJsZSA9IG9uVGFyZ2V0O1xuICAgIHZpcy5ncm91cC50cmF2ZXJzZSgobykgPT4ge1xuICAgICAgaWYgKChvIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCAmJiBvICE9PSB2aXMucmluZ01lc2gpIHtcbiAgICAgICAgY29uc3QgbWVzaCA9IG8gYXMgVEhSRUUuTWVzaDtcbiAgICAgICAgY29uc3QgbWF0cyA9IEFycmF5LmlzQXJyYXkobWVzaC5tYXRlcmlhbCkgPyBtZXNoLm1hdGVyaWFsIDogW21lc2gubWF0ZXJpYWxdO1xuICAgICAgICBmb3IgKGNvbnN0IHJhd01hdCBvZiBtYXRzKSB7XG4gICAgICAgICAgY29uc3QgbWF0ID0gcmF3TWF0IGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgICAgIGlmICghbWF0IHx8ICFtYXQuY29sb3IpIGNvbnRpbnVlO1xuICAgICAgICAgIGlmIChvblRhcmdldCkge1xuICAgICAgICAgICAgaWYgKG1hdC5uYW1lID09PSAnQ3JhdGVNYWluJykge1xuICAgICAgICAgICAgICBtYXQuY29sb3Iuc2V0KCcjZmY2Yjc4Jyk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKG1hdC5uYW1lID09PSAnQ3JhdGVGcmFtZScpIHtcbiAgICAgICAgICAgICAgbWF0LmNvbG9yLnNldCgnI2U4NDg1YicpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChtYXQubmFtZSA9PT0gJ0NyYXRlQmFkZ2UnKSB7XG4gICAgICAgICAgICAgIG1hdC5jb2xvci5zZXQoJyNmZmYwZjInKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIG1hdC5jb2xvci5zZXQoJyNmZjZiNzgnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChtYXQuZW1pc3NpdmUpIHtcbiAgICAgICAgICAgICAgbWF0LmVtaXNzaXZlLnNldCgnI2ZmNGQ2MycpO1xuICAgICAgICAgICAgICBtYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwLjIyO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpZiAobWF0Lm5hbWUgPT09ICdDcmF0ZU1haW4nKSB7XG4gICAgICAgICAgICAgIG1hdC5jb2xvci5zZXQoJyNmZmMxNDUnKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAobWF0Lm5hbWUgPT09ICdDcmF0ZUZyYW1lJykge1xuICAgICAgICAgICAgICBtYXQuY29sb3Iuc2V0KCcjZmY5MjQ4Jyk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKG1hdC5uYW1lID09PSAnQ3JhdGVCYWRnZScpIHtcbiAgICAgICAgICAgICAgbWF0LmNvbG9yLnNldCgnI2ZmZjVlMCcpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgbWF0LmNvbG9yLnNldCgnI2ZmYzE0NScpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKG1hdC5lbWlzc2l2ZSkge1xuICAgICAgICAgICAgICBtYXQuZW1pc3NpdmUuc2V0SGV4KDB4MDAwMDAwKTtcbiAgICAgICAgICAgICAgbWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMC4wO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJQdXNoQW5pbSgpOiB2b2lkIHtcbiAgICB0aGlzLnJvYm90UHVzaEFuaW0gPSAxLjA7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNlbGVicmF0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMucm9ib3RDZWxlYnJhdGluZyA9IHRydWU7XG4gICAgdGhpcy5yb2JvdENlbGVicmF0ZVRpbWUgPSAwO1xuICAgIHRoaXMuc3Bhd25Db25mZXR0aUJ1cnN0KCk7XG4gIH1cblxuICBwdWJsaWMgc3RvcENlbGVicmF0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMucm9ib3RDZWxlYnJhdGluZyA9IGZhbHNlO1xuICAgIHRoaXMucm9ib3RDZWxlYnJhdGVUaW1lID0gMDtcbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5jb25mZXR0aUdyb3VwKTtcbiAgICB0aGlzLmNvbmZldHRpID0gW107XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ29uZmV0dGlCdXJzdCgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5jb25mZXR0aUdyb3VwKTtcbiAgICB0aGlzLmNvbmZldHRpID0gW107XG4gICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMC4yNCwgMC4xNCk7XG4gICAgY29uc3Qgb3JpZ2luID0gdGhpcy5yb2JvdEN1cnJlbnRQb3MuY2xvbmUoKS5hZGQobmV3IFRIUkVFLlZlY3RvcjMoMCwgMS4wLCAwKSk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDc1OyBpKyspIHtcbiAgICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiBDT05GRVRUSV9DT0xPUlNbaSAlIENPTkZFVFRJX0NPTE9SUy5sZW5ndGhdLFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBtYXQpO1xuICAgICAgbWVzaC5wb3NpdGlvbi5jb3B5KG9yaWdpbik7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gMi4wICsgTWF0aC5yYW5kb20oKSAqIDQuNTtcbiAgICAgIGNvbnN0IHZlbCA9IG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgICBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgNC41ICsgTWF0aC5yYW5kb20oKSAqIDQuNSxcbiAgICAgICAgTWF0aC5zaW4oYW5nbGUpICogc3BlZWRcbiAgICAgICk7XG4gICAgICBjb25zdCByb3RWZWwgPSBuZXcgVEhSRUUuVmVjdG9yMyhcbiAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTIsXG4gICAgICAgIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEyLFxuICAgICAgICAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMlxuICAgICAgKTtcbiAgICAgIHRoaXMuY29uZmV0dGlHcm91cC5hZGQobWVzaCk7XG4gICAgICB0aGlzLmNvbmZldHRpLnB1c2goeyBtZXNoLCB2ZWwsIHJvdFZlbCwgbGlmZTogMy41ICsgTWF0aC5yYW5kb20oKSAqIDEuNSB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0Q2FtZXJhU3RhdGUobW9kZTogQ2FtZXJhTW9kZSwgaXNFZGl0OiBib29sZWFuLCBpc1RpdGxlOiBib29sZWFuLCBzbmFwID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmNhbWVyYU1vZGUgPSBtb2RlO1xuICAgIHRoaXMuaXNFZGl0Q2FtZXJhID0gaXNFZGl0O1xuICAgIHRoaXMuaXNUaXRsZUNhbWVyYSA9IGlzVGl0bGU7XG4gICAgdGhpcy5lZGl0Q3Vyc29yLnZpc2libGUgPSBpc0VkaXQgJiYgdGhpcy5lZGl0Q3Vyc29yQ2VsbCAhPT0gbnVsbDtcbiAgICBpZiAoc25hcCkge1xuICAgICAgY29uc3QgeyBwb3MsIGxvb2sgfSA9IHRoaXMuY29tcHV0ZURlc2lyZWRDYW1lcmEoKTtcbiAgICAgIHRoaXMuY2FtUG9zQ3VycmVudC5jb3B5KHBvcyk7XG4gICAgICB0aGlzLmNhbUxvb2tDdXJyZW50LmNvcHkobG9vayk7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5jb3B5KHBvcyk7XG4gICAgICB0aGlzLmNhbWVyYS5sb29rQXQobG9vayk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2V0RWRpdENhbWVyYShzbmFwID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmVkaXRQYW5UYXJnZXQuc2V0KEdSSURfVyAvIDIgLSAwLjUsIDAsIEdSSURfSCAvIDIgKyAxLjUpO1xuICAgIHRoaXMuZWRpdFpvb20gPSAxLjA7XG4gICAgdGhpcy5lZGl0WWF3ID0gMDtcbiAgICB0aGlzLmVkaXRQaXRjaCA9IDEuNDg7XG4gICAgaWYgKHNuYXAgJiYgdGhpcy5pc0VkaXRDYW1lcmEpIHtcbiAgICAgIGNvbnN0IHsgcG9zLCBsb29rIH0gPSB0aGlzLmNvbXB1dGVEZXNpcmVkQ2FtZXJhKCk7XG4gICAgICB0aGlzLmNhbVBvc0N1cnJlbnQuY29weShwb3MpO1xuICAgICAgdGhpcy5jYW1Mb29rQ3VycmVudC5jb3B5KGxvb2spO1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uY29weShwb3MpO1xuICAgICAgdGhpcy5jYW1lcmEubG9va0F0KGxvb2spO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNldFBsYXlDYW1lcmEoc25hcCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5Wm9vbSA9IDEuMDtcbiAgICB0aGlzLnBsYXlZYXcgPSAwO1xuICAgIHRoaXMucGxheVBpdGNoT2Zmc2V0ID0gMDtcbiAgICBpZiAoc25hcCAmJiAhdGhpcy5pc0VkaXRDYW1lcmEgJiYgIXRoaXMuaXNUaXRsZUNhbWVyYSkge1xuICAgICAgY29uc3QgeyBwb3MsIGxvb2sgfSA9IHRoaXMuY29tcHV0ZURlc2lyZWRDYW1lcmEoKTtcbiAgICAgIHRoaXMuY2FtUG9zQ3VycmVudC5jb3B5KHBvcyk7XG4gICAgICB0aGlzLmNhbUxvb2tDdXJyZW50LmNvcHkobG9vayk7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5jb3B5KHBvcyk7XG4gICAgICB0aGlzLmNhbWVyYS5sb29rQXQobG9vayk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRFZGl0QmFzZUZpdERpc3RhbmNlKCk6IG51bWJlciB7XG4gICAgY29uc3QgYXNwZWN0ID0gTWF0aC5tYXgodGhpcy5jYW1lcmEuYXNwZWN0LCAwLjUpO1xuICAgIGNvbnN0IGZvdlJhZCA9IFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZCh0aGlzLmNhbWVyYS5mb3YpO1xuICAgIGNvbnN0IGhhbGZIID0gR1JJRF9IICogMC42NTtcbiAgICBjb25zdCBoYWxmVyA9IEdSSURfVyAqIDAuNTU7XG4gICAgY29uc3QgZGlzdFYgPSBoYWxmSCAvIE1hdGgudGFuKGZvdlJhZCAvIDIpO1xuICAgIGNvbnN0IGRpc3RIID0gaGFsZlcgLyAoTWF0aC50YW4oZm92UmFkIC8gMikgKiBhc3BlY3QpO1xuICAgIHJldHVybiBNYXRoLm1heChkaXN0ViwgZGlzdEgpICogMS4xMjtcbiAgfVxuXG4gIHB1YmxpYyB6b29tRWRpdENhbWVyYShmYWN0b3I6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWRpdFpvb20gPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAodGhpcy5lZGl0Wm9vbSAqIGZhY3RvciwgMC4yMiwgMS44NSk7XG4gIH1cblxuICBwdWJsaWMgb3JiaXRFZGl0Q2FtZXJhKGRZYXc6IG51bWJlciwgZFBpdGNoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVkaXRZYXcgKz0gZFlhdztcbiAgICB0aGlzLmVkaXRQaXRjaCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCh0aGlzLmVkaXRQaXRjaCArIGRQaXRjaCwgMC4zNSwgMS41NCk7XG4gIH1cblxuICBwdWJsaWMgcGFuRWRpdENhbWVyYUJ5UGl4ZWxzKGR4UHg6IG51bWJlciwgZHlQeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KHRoaXMuY2FudmFzLmNsaWVudEhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwLCAyMDApO1xuICAgIGNvbnN0IGRpc3QgPSB0aGlzLmdldEVkaXRCYXNlRml0RGlzdGFuY2UoKSAqIHRoaXMuZWRpdFpvb207XG4gICAgY29uc3QgZm92UmFkID0gVEhSRUUuTWF0aFV0aWxzLmRlZ1RvUmFkKHRoaXMuY2FtZXJhLmZvdik7XG4gICAgY29uc3Qgd29ybGRQZXJQeCA9ICgyICogZGlzdCAqIE1hdGgudGFuKGZvdlJhZCAvIDIpKSAvIGg7XG5cbiAgICBjb25zdCBjb3NZID0gTWF0aC5jb3ModGhpcy5lZGl0WWF3KTtcbiAgICBjb25zdCBzaW5ZID0gTWF0aC5zaW4odGhpcy5lZGl0WWF3KTtcbiAgICAvLyBSaWdodCB2ZWN0b3Igb24gWFo6IChjb3NZLCAtc2luWSksIEZvcndhcmQgdmVjdG9yIG9uIFhaOiAoLXNpblksIC1jb3NZKVxuICAgIGNvbnN0IG1vdmVSaWdodCA9IC1keFB4ICogd29ybGRQZXJQeDtcbiAgICBjb25zdCBtb3ZlRm9yd2FyZCA9IGR5UHggKiB3b3JsZFBlclB4O1xuXG4gICAgdGhpcy5lZGl0UGFuVGFyZ2V0LnggKz0gY29zWSAqIG1vdmVSaWdodCAtIHNpblkgKiBtb3ZlRm9yd2FyZDtcbiAgICB0aGlzLmVkaXRQYW5UYXJnZXQueiArPSAtc2luWSAqIG1vdmVSaWdodCAtIGNvc1kgKiBtb3ZlRm9yd2FyZDtcbiAgICB0aGlzLmVkaXRQYW5UYXJnZXQueCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCh0aGlzLmVkaXRQYW5UYXJnZXQueCwgLTIsIEdSSURfVyArIDEpO1xuICAgIHRoaXMuZWRpdFBhblRhcmdldC56ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHRoaXMuZWRpdFBhblRhcmdldC56LCAtMiwgR1JJRF9IICsgMik7XG4gIH1cblxuICBwdWJsaWMgcGFuRWRpdENhbWVyYUJ5U3RpY2soc3RpY2tYOiBudW1iZXIsIHN0aWNrWTogbnVtYmVyLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlZWQgPSAxOCAqIE1hdGgubWF4KDAuMzUsIHRoaXMuZWRpdFpvb20pO1xuICAgIGNvbnN0IGNvc1kgPSBNYXRoLmNvcyh0aGlzLmVkaXRZYXcpO1xuICAgIGNvbnN0IHNpblkgPSBNYXRoLnNpbih0aGlzLmVkaXRZYXcpO1xuICAgIC8vIHN0aWNrWCA+IDAgPT4gcGFuIHJpZ2h0OyBzdGlja1kgPCAwID0+IHBhbiBmb3J3YXJkICh1cCBvbiBzY3JlZW4pXG4gICAgY29uc3QgbW92ZVJpZ2h0ID0gc3RpY2tYICogc3BlZWQgKiBkdDtcbiAgICBjb25zdCBtb3ZlRm9yd2FyZCA9IC1zdGlja1kgKiBzcGVlZCAqIGR0O1xuXG4gICAgdGhpcy5lZGl0UGFuVGFyZ2V0LnggKz0gY29zWSAqIG1vdmVSaWdodCAtIHNpblkgKiBtb3ZlRm9yd2FyZDtcbiAgICB0aGlzLmVkaXRQYW5UYXJnZXQueiArPSAtc2luWSAqIG1vdmVSaWdodCAtIGNvc1kgKiBtb3ZlRm9yd2FyZDtcbiAgICB0aGlzLmVkaXRQYW5UYXJnZXQueCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCh0aGlzLmVkaXRQYW5UYXJnZXQueCwgLTIsIEdSSURfVyArIDEpO1xuICAgIHRoaXMuZWRpdFBhblRhcmdldC56ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHRoaXMuZWRpdFBhblRhcmdldC56LCAtMiwgR1JJRF9IICsgMik7XG4gIH1cblxuICBwdWJsaWMgem9vbVBsYXlDYW1lcmEoZmFjdG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlab29tID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHRoaXMucGxheVpvb20gKiBmYWN0b3IsIDAuNDUsIDIuMik7XG4gIH1cblxuICBwdWJsaWMgb3JiaXRQbGF5Q2FtZXJhKGRZYXc6IG51bWJlciwgZFBpdGNoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlZYXcgKz0gZFlhdztcbiAgICBjb25zdCBiYXNlUGl0Y2ggPSB0aGlzLmNhbWVyYU1vZGUgPT09ICd0aGlyZHBlcnNvbicgPyBNYXRoLmF0YW4yKDQuOCwgNS44KSA6IE1hdGguYXRhbjIoMSwgMC4zNCk7XG4gICAgY29uc3QgbWluT2Zmc2V0ID0gMC4yOCAtIGJhc2VQaXRjaDtcbiAgICBjb25zdCBtYXhPZmZzZXQgPSAxLjUyIC0gYmFzZVBpdGNoO1xuICAgIHRoaXMucGxheVBpdGNoT2Zmc2V0ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHRoaXMucGxheVBpdGNoT2Zmc2V0ICsgZFBpdGNoLCBtaW5PZmZzZXQsIG1heE9mZnNldCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0QWN0aXZlQ2FtZXJhWWF3KCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMuaXNFZGl0Q2FtZXJhKSByZXR1cm4gdGhpcy5lZGl0WWF3O1xuICAgIGlmICghdGhpcy5pc1RpdGxlQ2FtZXJhKSByZXR1cm4gdGhpcy5wbGF5WWF3O1xuICAgIHJldHVybiAwO1xuICB9XG5cbiAgcHVibGljIGdldENhbWVyYURlYnVnU3RhdGUoKTogeyB6b29tOiBudW1iZXI7IHlhdzogbnVtYmVyOyBwaXRjaDogbnVtYmVyIH0ge1xuICAgIGlmICh0aGlzLmlzRWRpdENhbWVyYSkge1xuICAgICAgcmV0dXJuIHsgem9vbTogdGhpcy5lZGl0Wm9vbSwgeWF3OiB0aGlzLmVkaXRZYXcsIHBpdGNoOiB0aGlzLmVkaXRQaXRjaCB9O1xuICAgIH1cbiAgICBjb25zdCBiYXNlUGl0Y2ggPSB0aGlzLmNhbWVyYU1vZGUgPT09ICd0aGlyZHBlcnNvbicgPyBNYXRoLmF0YW4yKDQuOCwgNS44KSA6IE1hdGguYXRhbjIoMSwgMC4zNCk7XG4gICAgcmV0dXJuIHsgem9vbTogdGhpcy5wbGF5Wm9vbSwgeWF3OiB0aGlzLnBsYXlZYXcsIHBpdGNoOiBiYXNlUGl0Y2ggKyB0aGlzLnBsYXlQaXRjaE9mZnNldCB9O1xuICB9XG5cbiAgcHVibGljIHNldEVkaXRDdXJzb3IoY2VsbDogR3JpZFBvcyB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmVkaXRDdXJzb3JDZWxsID0gY2VsbDtcbiAgICBpZiAoY2VsbCAmJiB0aGlzLmlzRWRpdENhbWVyYSkge1xuICAgICAgdGhpcy5lZGl0Q3Vyc29yLnZpc2libGUgPSB0cnVlO1xuICAgICAgdGhpcy5lZGl0Q3Vyc29yLnBvc2l0aW9uLnNldChjZWxsLngsIDAsIGNlbGwueSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWRpdEN1cnNvci52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNjcmVlblRvR3JpZENlbGwoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBHcmlkUG9zIHwgbnVsbCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmIChyZWN0LndpZHRoIDw9IDAgfHwgcmVjdC5oZWlnaHQgPD0gMCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgbmRjWCA9ICgoY2xpZW50WCAtIHJlY3QubGVmdCkgLyByZWN0LndpZHRoKSAqIDIgLSAxO1xuICAgIGNvbnN0IG5kY1kgPSAtKChjbGllbnRZIC0gcmVjdC50b3ApIC8gcmVjdC5oZWlnaHQpICogMiArIDE7XG4gICAgdGhpcy5yYXljYXN0ZXIuc2V0RnJvbUNhbWVyYShuZXcgVEhSRUUuVmVjdG9yMihuZGNYLCBuZGNZKSwgdGhpcy5jYW1lcmEpO1xuICAgIGNvbnN0IGhpdCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gICAgaWYgKCF0aGlzLnJheWNhc3Rlci5yYXkuaW50ZXJzZWN0UGxhbmUodGhpcy5ncm91bmRQbGFuZSwgaGl0KSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgZ3ggPSBNYXRoLnJvdW5kKGhpdC54KTtcbiAgICBjb25zdCBneSA9IE1hdGgucm91bmQoaGl0LnopO1xuICAgIGlmIChneCA8IDAgfHwgZ3ggPj0gR1JJRF9XIHx8IGd5IDwgMCB8fCBneSA+PSBHUklEX0gpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IHg6IGd4LCB5OiBneSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlRGVzaXJlZENhbWVyYSgpOiB7IHBvczogVEhSRUUuVmVjdG9yMzsgbG9vazogVEhSRUUuVmVjdG9yMyB9IHtcbiAgICBjb25zdCBhc3BlY3QgPSBNYXRoLm1heCh0aGlzLmNhbWVyYS5hc3BlY3QsIDAuNSk7XG5cbiAgICBpZiAodGhpcy5pc1RpdGxlQ2FtZXJhKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5mb2N1c1JhZGl1cyAqIDEuNDU7XG4gICAgICBjb25zdCBwb3MgPSBuZXcgVEhSRUUuVmVjdG9yMyhcbiAgICAgICAgdGhpcy5mb2N1c0NlbnRlci54ICsgTWF0aC5zaW4odGhpcy50aXRsZU9yYml0QW5nbGUpICogciAqIDAuNzIsXG4gICAgICAgIHIgKiAwLjkyLFxuICAgICAgICB0aGlzLmZvY3VzQ2VudGVyLnogKyBNYXRoLmNvcyh0aGlzLnRpdGxlT3JiaXRBbmdsZSkgKiByICogMC43MlxuICAgICAgKTtcbiAgICAgIHJldHVybiB7IHBvcywgbG9vazogdGhpcy5mb2N1c0NlbnRlci5jbG9uZSgpIH07XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaXNFZGl0Q2FtZXJhKSB7XG4gICAgICAvLyBJbnRlcmFjdGl2ZSBzcGhlcmljYWwgb3JiaXQgKyB6b29tICsgcGFuIG92ZXIgdGhlIDI1eDIwIGdyaWRcbiAgICAgIGNvbnN0IGRpc3QgPSB0aGlzLmdldEVkaXRCYXNlRml0RGlzdGFuY2UoKSAqIHRoaXMuZWRpdFpvb207XG4gICAgICBjb25zdCBob3JpeiA9IE1hdGguY29zKHRoaXMuZWRpdFBpdGNoKSAqIGRpc3Q7XG4gICAgICBjb25zdCB2ZXJ0ID0gTWF0aC5zaW4odGhpcy5lZGl0UGl0Y2gpICogZGlzdDtcbiAgICAgIGNvbnN0IGxvb2sgPSB0aGlzLmVkaXRQYW5UYXJnZXQuY2xvbmUoKTtcbiAgICAgIGNvbnN0IHBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgICBsb29rLnggKyBNYXRoLnNpbih0aGlzLmVkaXRZYXcpICogaG9yaXosXG4gICAgICAgIE1hdGgubWF4KDEuMiwgdmVydCksXG4gICAgICAgIGxvb2sueiArIE1hdGguY29zKHRoaXMuZWRpdFlhdykgKiBob3JpelxuICAgICAgKTtcbiAgICAgIHJldHVybiB7IHBvcywgbG9vayB9O1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNhbWVyYU1vZGUgPT09ICd0aGlyZHBlcnNvbicpIHtcbiAgICAgIC8vIFRoaXJkLXBlcnNvbiBjYW1lcmEgb3JiaXRpbmcgYXJvdW5kIHRoZSByb2JvdCB3aXRoIGludGVyYWN0aXZlIHpvb20gJiB0aWx0XG4gICAgICBjb25zdCBiYXNlRGlzdCA9IE1hdGguaHlwb3QoNC44LCA1LjgpO1xuICAgICAgY29uc3QgYmFzZVBpdGNoID0gTWF0aC5hdGFuMig0LjgsIDUuOCk7XG4gICAgICBjb25zdCBkaXN0ID0gYmFzZURpc3QgKiB0aGlzLnBsYXlab29tO1xuICAgICAgY29uc3QgcGl0Y2ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoYmFzZVBpdGNoICsgdGhpcy5wbGF5UGl0Y2hPZmZzZXQsIDAuMjgsIDEuNTIpO1xuICAgICAgY29uc3QgaG9yaXogPSBNYXRoLmNvcyhwaXRjaCkgKiBkaXN0O1xuICAgICAgY29uc3QgdmVydCA9IE1hdGguc2luKHBpdGNoKSAqIGRpc3Q7XG4gICAgICBjb25zdCBsb29rID0gbmV3IFRIUkVFLlZlY3RvcjMoXG4gICAgICAgIHRoaXMucm9ib3RDdXJyZW50UG9zLnggLSBNYXRoLnNpbih0aGlzLnBsYXlZYXcpICogMC42LFxuICAgICAgICAwLjY1LFxuICAgICAgICB0aGlzLnJvYm90Q3VycmVudFBvcy56IC0gTWF0aC5jb3ModGhpcy5wbGF5WWF3KSAqIDAuNlxuICAgICAgKTtcbiAgICAgIGNvbnN0IHBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgICB0aGlzLnJvYm90Q3VycmVudFBvcy54ICsgTWF0aC5zaW4odGhpcy5wbGF5WWF3KSAqIGhvcml6LFxuICAgICAgICBNYXRoLm1heCgxLjIsIHZlcnQpLFxuICAgICAgICB0aGlzLnJvYm90Q3VycmVudFBvcy56ICsgTWF0aC5jb3ModGhpcy5wbGF5WWF3KSAqIGhvcml6XG4gICAgICApO1xuICAgICAgcmV0dXJuIHsgcG9zLCBsb29rIH07XG4gICAgfVxuXG4gICAgLy8gRGVmYXVsdCBUb3AtRG93biBnYW1lIGNhbWVyYTogYXV0by1maXQgYWN0aXZlIHJvb20gd2l0aCBpbnRlcmFjdGl2ZSB6b29tICYgb3JiaXQvdGlsdFxuICAgIGNvbnN0IGZvdlJhZCA9IFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZCh0aGlzLmNhbWVyYS5mb3YpO1xuICAgIGNvbnN0IGRpc3RCYXNlID0gKHRoaXMuZm9jdXNSYWRpdXMgKiAwLjg4KSAvIE1hdGgudGFuKGZvdlJhZCAvIDIpO1xuICAgIGNvbnN0IGFzcGVjdFNjYWxlID0gYXNwZWN0IDwgMSA/IDEgLyBhc3BlY3QgOiAxO1xuICAgIGNvbnN0IGJhc2VIZWlnaHQgPSBNYXRoLm1heCg4LjgsIGRpc3RCYXNlICogTWF0aC5taW4oYXNwZWN0U2NhbGUsIDEuNDIpKTtcbiAgICBjb25zdCBiYXNlRGlzdCA9IE1hdGguaHlwb3QoYmFzZUhlaWdodCwgYmFzZUhlaWdodCAqIDAuMzQpO1xuICAgIGNvbnN0IGJhc2VQaXRjaCA9IE1hdGguYXRhbjIoMSwgMC4zNCk7XG4gICAgY29uc3QgZGlzdCA9IGJhc2VEaXN0ICogdGhpcy5wbGF5Wm9vbTtcbiAgICBjb25zdCBwaXRjaCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlUGl0Y2ggKyB0aGlzLnBsYXlQaXRjaE9mZnNldCwgMC4yOCwgMS41Mik7XG4gICAgY29uc3QgaG9yaXogPSBNYXRoLmNvcyhwaXRjaCkgKiBkaXN0O1xuICAgIGNvbnN0IHZlcnQgPSBNYXRoLnNpbihwaXRjaCkgKiBkaXN0O1xuICAgIGNvbnN0IHBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgdGhpcy5mb2N1c0NlbnRlci54ICsgTWF0aC5zaW4odGhpcy5wbGF5WWF3KSAqIGhvcml6LFxuICAgICAgTWF0aC5tYXgoMi4wLCB2ZXJ0KSxcbiAgICAgIHRoaXMuZm9jdXNDZW50ZXIueiArIE1hdGguY29zKHRoaXMucGxheVlhdykgKiBob3JpelxuICAgICk7XG4gICAgcmV0dXJuIHsgcG9zLCBsb29rOiB0aGlzLmZvY3VzQ2VudGVyLmNsb25lKCkgfTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcbiAgICBpZiAodGhpcy5pc1RpdGxlQ2FtZXJhKSB7XG4gICAgICB0aGlzLnRpdGxlT3JiaXRBbmdsZSArPSBkdCAqIDAuMjU7XG4gICAgfVxuICAgIGlmICh0aGlzLmVkaXRDdXJzb3IudmlzaWJsZSkge1xuICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNi41KSAqIDAuMDM1O1xuICAgICAgdGhpcy5lZGl0Q3Vyc29yLnNjYWxlLnNldChwdWxzZSwgMSwgcHVsc2UpO1xuICAgIH1cblxuICAgIC8vIFNtb290aCByb2JvdCBwb3NpdGlvbiAmIHJvdGF0aW9uXG4gICAgY29uc3QgbGVycFNwZWVkID0gTWF0aC5taW4oMSwgZHQgKiAxNik7XG4gICAgdGhpcy5yb2JvdEN1cnJlbnRQb3MubGVycCh0aGlzLnJvYm90VGFyZ2V0UG9zLCBsZXJwU3BlZWQpO1xuXG4gICAgLy8gU2hvcnRlc3QgYW5nbGUgaW50ZXJwb2xhdGlvblxuICAgIGxldCB5YXdEaWZmID0gdGhpcy5yb2JvdFRhcmdldFlhdyAtIHRoaXMucm9ib3RDdXJyZW50WWF3O1xuICAgIHdoaWxlICh5YXdEaWZmID4gTWF0aC5QSSkgeWF3RGlmZiAtPSBNYXRoLlBJICogMjtcbiAgICB3aGlsZSAoeWF3RGlmZiA8IC1NYXRoLlBJKSB5YXdEaWZmICs9IE1hdGguUEkgKiAyO1xuICAgIHRoaXMucm9ib3RDdXJyZW50WWF3ICs9IHlhd0RpZmYgKiBNYXRoLm1pbigxLCBkdCAqIDE4KTtcblxuICAgIGlmICh0aGlzLnJvYm90UHVzaEFuaW0gPiAwKSB7XG4gICAgICB0aGlzLnJvYm90UHVzaEFuaW0gPSBNYXRoLm1heCgwLCB0aGlzLnJvYm90UHVzaEFuaW0gLSBkdCAqIDUuNSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucm9ib3RPYmopIHtcbiAgICAgIGNvbnN0IGRpc3QgPSB0aGlzLnJvYm90Q3VycmVudFBvcy5kaXN0YW5jZVRvKHRoaXMucm9ib3RUYXJnZXRQb3MpO1xuICAgICAgY29uc3Qgd2Fsa0JvYiA9IGRpc3QgPiAwLjAyID8gTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMjIpKSAqIDAuMDkgOiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjIpICogMC4wMjtcblxuICAgICAgaWYgKHRoaXMucm9ib3RDZWxlYnJhdGluZykge1xuICAgICAgICB0aGlzLnJvYm90Q2VsZWJyYXRlVGltZSArPSBkdDtcbiAgICAgICAgY29uc3QganVtcCA9IE1hdGguYWJzKE1hdGguc2luKHRoaXMucm9ib3RDZWxlYnJhdGVUaW1lICogNy41KSkgKiAwLjU1O1xuICAgICAgICB0aGlzLnJvYm90T2JqLnBvc2l0aW9uLnNldChcbiAgICAgICAgICB0aGlzLnJvYm90Q3VycmVudFBvcy54LFxuICAgICAgICAgIGp1bXAsXG4gICAgICAgICAgdGhpcy5yb2JvdEN1cnJlbnRQb3MuelxuICAgICAgICApO1xuICAgICAgICB0aGlzLnJvYm90T2JqLnJvdGF0aW9uLnNldCgwLCB0aGlzLnJvYm90Q3VycmVudFlhdyArIHRoaXMucm9ib3RDZWxlYnJhdGVUaW1lICogOC41LCAwKTtcbiAgICAgICAgY29uc3QgcyA9IDEgKyBNYXRoLnNpbih0aGlzLnJvYm90Q2VsZWJyYXRlVGltZSAqIDE1KSAqIDAuMDY7XG4gICAgICAgIHRoaXMucm9ib3RPYmouc2NhbGUuc2V0KHMsIDEgLyBzLCBzKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucm9ib3RPYmoucG9zaXRpb24uc2V0KFxuICAgICAgICAgIHRoaXMucm9ib3RDdXJyZW50UG9zLngsXG4gICAgICAgICAgd2Fsa0JvYixcbiAgICAgICAgICB0aGlzLnJvYm90Q3VycmVudFBvcy56XG4gICAgICAgICk7XG4gICAgICAgIGNvbnN0IGxlYW4gPSBNYXRoLnNpbih0aGlzLnJvYm90UHVzaEFuaW0gKiBNYXRoLlBJKSAqIDAuMjQ7XG4gICAgICAgIHRoaXMucm9ib3RPYmoucm90YXRpb24uc2V0KGxlYW4sIHRoaXMucm9ib3RDdXJyZW50WWF3LCAwKTtcbiAgICAgICAgdGhpcy5yb2JvdE9iai5zY2FsZS5zZXQoMSwgMSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIGJveGVzICsgYm91bmNlIG9uIHRhcmdldCBzbmFwXG4gICAgZm9yIChjb25zdCB2aXMgb2YgdGhpcy5ib3hWaXN1YWxzKSB7XG4gICAgICB2aXMuY3VycmVudFBvcy5sZXJwKHZpcy50YXJnZXRQb3MsIGxlcnBTcGVlZCk7XG4gICAgICBpZiAodmlzLmJvdW5jZVQgPiAwKSB7XG4gICAgICAgIHZpcy5ib3VuY2VUID0gTWF0aC5tYXgoMCwgdmlzLmJvdW5jZVQgLSBkdCAqIDUuMCk7XG4gICAgICB9XG4gICAgICBjb25zdCBzcXVhc2ggPSBNYXRoLnNpbih2aXMuYm91bmNlVCAqIE1hdGguUEkpICogMC4xMjtcbiAgICAgIHZpcy5ncm91cC5wb3NpdGlvbi5zZXQodmlzLmN1cnJlbnRQb3MueCwgc3F1YXNoICogMC41LCB2aXMuY3VycmVudFBvcy56KTtcbiAgICAgIHZpcy5ncm91cC5zY2FsZS5zZXQoMSArIHNxdWFzaCAqIDAuNSwgMSAtIHNxdWFzaCAqIDAuMzUsIDEgKyBzcXVhc2ggKiAwLjUpO1xuICAgICAgaWYgKHZpcy5yaW5nTWVzaC52aXNpYmxlKSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC45NiArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDQuNSkgKiAwLjA4O1xuICAgICAgICB2aXMucmluZ01lc2guc2NhbGUuc2V0KHB1bHNlLCBwdWxzZSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHRhcmdldCBwdWxzZVxuICAgIGNvbnN0IHRhcmdldFB1bHNlID0gMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuOCkgKiAwLjA1O1xuICAgIGZvciAoY29uc3QgdG0gb2YgdGhpcy50YXJnZXRNZXNoZXMpIHtcbiAgICAgIHRtLnNjYWxlLnNldCh0YXJnZXRQdWxzZSwgMSwgdGFyZ2V0UHVsc2UpO1xuICAgIH1cblxuICAgIC8vIENvbmZldHRpIHBoeXNpY3NcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jb25mZXR0aS5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY29uZmV0dGlbaV07XG4gICAgICBjLmxpZmUgLT0gZHQ7XG4gICAgICBjLnZlbC55IC09IDkuMiAqIGR0O1xuICAgICAgYy52ZWwubXVsdGlwbHlTY2FsYXIoMSAtIE1hdGgubWluKDAuNCwgZHQgKiAwLjUpKTtcbiAgICAgIGMubWVzaC5wb3NpdGlvbi5hZGRTY2FsZWRWZWN0b3IoYy52ZWwsIGR0KTtcbiAgICAgIGMubWVzaC5yb3RhdGlvbi54ICs9IGMucm90VmVsLnggKiBkdDtcbiAgICAgIGMubWVzaC5yb3RhdGlvbi55ICs9IGMucm90VmVsLnkgKiBkdDtcbiAgICAgIGMubWVzaC5yb3RhdGlvbi56ICs9IGMucm90VmVsLnogKiBkdDtcbiAgICAgIGlmIChjLm1lc2gucG9zaXRpb24ueSA8IDAuMDUpIHtcbiAgICAgICAgYy5tZXNoLnBvc2l0aW9uLnkgPSAwLjA1O1xuICAgICAgICBjLnZlbC5zZXQoMCwgMCwgMCk7XG4gICAgICAgIGMucm90VmVsLnNldCgwLCAwLCAwKTtcbiAgICAgIH1cbiAgICAgIGlmIChjLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLmNvbmZldHRpR3JvdXAucmVtb3ZlKGMubWVzaCk7XG4gICAgICAgIHRoaXMuY29uZmV0dGkuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNtb290aCBjYW1lcmFcbiAgICBjb25zdCBkZXNpcmVkID0gdGhpcy5jb21wdXRlRGVzaXJlZENhbWVyYSgpO1xuICAgIGNvbnN0IGNhbUxlcnAgPSBNYXRoLm1pbigxLCBkdCAqIDcuNSk7XG4gICAgdGhpcy5jYW1Qb3NDdXJyZW50LmxlcnAoZGVzaXJlZC5wb3MsIGNhbUxlcnApO1xuICAgIHRoaXMuY2FtTG9va0N1cnJlbnQubGVycChkZXNpcmVkLmxvb2ssIGNhbUxlcnApO1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmNvcHkodGhpcy5jYW1Qb3NDdXJyZW50KTtcbiAgICB0aGlzLmNhbWVyYS5sb29rQXQodGhpcy5jYW1Mb29rQ3VycmVudCk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMucmVuZGVyZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ2FtZXJhTW9kZSwgRURJVF9QQVJUX09SREVSLCBHcmlkUG9zLCBQQVJUX05BTUVTLCBQYXJ0VHlwZSwgU3RhZ2VEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBkcmF3U3RhZ2VUaHVtYm5haWwgfSBmcm9tICcuL3N0YWdlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgb25PcGVuU3RhZ2VTZWxlY3Q6ICgpID0+IHZvaWQ7XG4gIG9uT3BlbkVkaXRNb2RlOiAoc3RhZ2VUb0VkaXQ/OiBTdGFnZURhdGEpID0+IHZvaWQ7XG4gIG9uVW5kbzogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZUNhbWVyYTogKCkgPT4gdm9pZDtcbiAgb25SZXNldENhbWVyYTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5NZW51OiAoKSA9PiB2b2lkO1xuICBvbkNsb3NlTWVudTogKCkgPT4gdm9pZDtcbiAgb25SZXR1cm5Ub1RpdGxlOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFN0YWdlOiAoc3RhZ2U6IFN0YWdlRGF0YSkgPT4gdm9pZDtcbiAgb25SZXF1ZXN0RGVsZXRlU3RhZ2U6IChzdGFnZTogU3RhZ2VEYXRhKSA9PiB2b2lkO1xuICBvbkNvbmZpcm1EZWxldGVTdGFnZTogKHN0YWdlSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25OZXh0U3RhZ2U6ICgpID0+IHZvaWQ7XG4gIC8vIEVkaXQgbW9kZSBjYWxsYmFja3NcbiAgb25TZWxlY3RQYXJ0OiAocGFydDogUGFydFR5cGUpID0+IHZvaWQ7XG4gIG9uVGVzdFBsYXk6ICgpID0+IHZvaWQ7XG4gIG9uUmV0dXJuVG9FZGl0OiAoKSA9PiB2b2lkO1xuICBvbk9wZW5TYXZlTW9kYWw6ICgpID0+IHZvaWQ7XG4gIG9uU2F2ZVN0YWdlOiAobmFtZTogc3RyaW5nLCBvdmVyd3JpdGVFeGlzdGluZzogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25OZXdCbGFua1Jvb206ICgpID0+IHZvaWQ7XG4gIG9uT3BlbkVkaXRTdGFnZVNlbGVjdDogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RTdGFnZVRvRWRpdDogKHN0YWdlOiBTdGFnZURhdGEpID0+IHZvaWQ7XG4gIG9uT3BlblRleHRJbXBvcnRNb2RhbDogKCkgPT4gdm9pZDtcbiAgb25JbXBvcnRUZXh0U3RhZ2U6IChyYXdUZXh0OiBzdHJpbmcpID0+IHsgb2s6IGJvb2xlYW47IHJlYXNvbj86IHN0cmluZyB9O1xuICBvbkdldEN1cnJlbnRFeHBvcnRUZXh0OiAoKSA9PiBzdHJpbmc7XG59XG5cbmV4cG9ydCB0eXBlIE1vZGFsS2luZCA9ICdub25lJyB8ICdtZW51JyB8ICdjbGVhcicgfCAnc3RhZ2VzJyB8ICdlZGl0LXN0YWdlcycgfCAnc2F2ZScgfCAnaW1wb3J0JyB8ICdjb25maXJtLWRlbGV0ZSc7XG5cbmNvbnN0IFNUQUdFU19QRVJfUEFHRSA9IDEwO1xuXG5leHBvcnQgY2xhc3MgVUlNYW5hZ2VyIHtcbiAgcHJpdmF0ZSByZWFkb25seSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0b2FzdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjYjogVUlDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdGFnZVNlbGVjdFBhZ2UgPSAwO1xuICBwcml2YXRlIGVkaXRTdGFnZVNlbGVjdFBhZ2UgPSAwO1xuICBwcml2YXRlIG1vZGFsS2luZDogTW9kYWxLaW5kID0gJ25vbmUnO1xuICBwcml2YXRlIGdwRm9jdXNlZEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFBlcnNpc3RlbnQgSFVEIHNlY3Rpb25zXG4gIHByaXZhdGUgdGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdhbWVIdWRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVkaXRIdWRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsTGF5ZXJFbCE6IEhUTUxFbGVtZW50O1xuXG4gIC8vIER5bmFtaWMgSFVEIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBzdGFnZVRpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb3Zlc1N0YXRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJveGVzU3RhdEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FtZXJhQnRuRWwhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuRWwhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU11dGVCdG5FbCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRlc3RCYW5uZXJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVkaXRTdGFnZVRpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlZGl0U3RhdHNFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVkaXRDdXJzb3JFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBhbGV0dGVCdXR0b25zOiBNYXA8UGFydFR5cGUsIEhUTUxCdXR0b25FbGVtZW50PiA9IG5ldyBNYXAoKTtcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgdG9hc3RFbDogSFRNTEVsZW1lbnQsIGNiOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy50b2FzdEVsID0gdG9hc3RFbDtcbiAgICB0aGlzLmNiID0gY2I7XG4gICAgdGhpcy5idWlsZEJhc2VEb20oKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRCYXNlRG9tKCk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSAnJztcblxuICAgIC8vIDEuIFRpdGxlIFNjcmVlblxuICAgIHRoaXMudGl0bGVFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudGl0bGVFbC5pZCA9ICd0aXRsZS1zY3JlZW4nO1xuICAgIHRoaXMudGl0bGVFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtaGVhZGVyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1iYWRnZVwiPjNEIFx1MzBEMVx1MzBCOVx1MzBDNlx1MzBFQlx1NTAwOVx1NUVBQlx1MzBEMVx1MzBCQVx1MzBFQjwvZGl2PlxuICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1sb2dvXCI+XHUzMEVEXHUzMERDXHUzMEMzXHUzMEM4XHU1MDA5XHU1RUFCXHUzMEQxXHUzMEJBXHUzMEVCPC9oMT5cbiAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIj5cdTgzNzdcdTcyNjlcdTMwOTJcdTYyQkNcdTMwNTdcdTMwNjZcdTYzMDdcdTVCOUFcdTMwNkVcdTU4MzRcdTYyNDBcdTMwNzhcdTkwNEJcdTMwN0NcdTMwNDZcdUZGMDFcdTgxRUFcdTRGNUNcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwODJcdTRGNUNcdTMwOENcdTMwOEJcdTMwODg8L3A+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jb3JhbCBidG4tbGdcIiBpZD1cImJ0bi10aXRsZS1zdGFydFwiPlx1MzBCMlx1MzBGQ1x1MzBFMFx1MzBCOVx1MzBCRlx1MzBGQ1x1MzBDODwvYnV0dG9uPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcm93LWJ0bnNcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tc2t5XCIgaWQ9XCJidG4tdGl0bGUtc3RhZ2VzXCI+XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHU5MDc4XHU2MjlFPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWxhdmVuZGVyXCIgaWQ9XCJidG4tdGl0bGUtZWRpdFwiPlx1MzBBOFx1MzBDN1x1MzBBM1x1MzBDM1x1MzBDOFx1MzBFMlx1MzBGQ1x1MzBDOTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWNyZWFtIGJ0bi1zbVwiIGlkPVwiYnRuLXRpdGxlLW11dGVcIiBzdHlsZT1cIndpZHRoOmF1dG87bWluLXdpZHRoOjE0MHB4O1wiPlx1OTdGM1x1NThGMFx1RkYxQVx1MzBBQVx1MzBGMzwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy50aXRsZUVsKTtcblxuICAgIHRoaXMudGl0bGVFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXRpdGxlLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblN0YXJ0R2FtZSgpKTtcbiAgICB0aGlzLnRpdGxlRWwucXVlcnlTZWxlY3RvcignI2J0bi10aXRsZS1zdGFnZXMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3BlblN0YWdlU2VsZWN0KCkpO1xuICAgIHRoaXMudGl0bGVFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXRpdGxlLWVkaXQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3BlbkVkaXRNb2RlKCkpO1xuICAgIHRoaXMudGl0bGVNdXRlQnRuRWwgPSB0aGlzLnRpdGxlRWwucXVlcnlTZWxlY3RvcignI2J0bi10aXRsZS1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50aXRsZU11dGVCdG5FbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCkpO1xuXG4gICAgLy8gMi4gR2FtZSBIVURcbiAgICB0aGlzLmdhbWVIdWRFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMuZ2FtZUh1ZEVsLmlkID0gJ2dhbWUtaHVkJztcbiAgICB0aGlzLmdhbWVIdWRFbC5jbGFzc05hbWUgPSAnaGlkZGVuJztcbiAgICB0aGlzLmdhbWVIdWRFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1zdGFnZS10aXRsZVwiIGlkPVwiaHVkLXN0YWdlLXRpdGxlXCI+XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4IDE8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtc3RhdFwiIGlkPVwiaHVkLW1vdmVzXCI+XHU2MjRCXHU2NTcwXHVGRjFBMDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1zdGF0XCIgaWQ9XCJodWQtYm94ZXNcIj5cdTgzNzdcdTcyNjlcdUZGMUEwIC8gMDwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtY29udHJvbHMtcm93XCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLXllbGxvdyBidG4tc21cIiBpZD1cImJ0bi1odWQtdW5kb1wiIHRpdGxlPVwiXHUzMDcyXHUzMDY4XHUzMDY0XHU2MjNCXHUzMDhCIChaIC8gQilcIj5cdTMwNzJcdTMwNjhcdTMwNjRcdTYyM0JcdTMwOEI8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tY3JlYW0gYnRuLXNtXCIgaWQ9XCJidG4taHVkLXJlc3RhcnRcIiB0aXRsZT1cIlx1MzA4NFx1MzA4QVx1NzZGNFx1MzA1NyAoUiAvIFkpXCI+XHUzMDg0XHUzMDhBXHU3NkY0XHUzMDU3PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLXNreSBidG4tc21cIiBpZD1cImJ0bi1odWQtY2FtXCIgdGl0bGU9XCJcdTMwQUJcdTMwRTFcdTMwRTlcdTUyMDdcdTY2RkYgKEwgLyBMQilcIj5cdTg5OEJcdTRFMEJcdTMwOERcdTMwNTc8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tY3JlYW0gYnRuLXNtXCIgaWQ9XCJidG4taHVkLW11dGVcIj5cdTk3RjNcdTU4RjBcdTMwQUFcdTMwRjM8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tbGF2ZW5kZXIgYnRuLXNtXCIgaWQ9XCJidG4taHVkLW1lbnVcIiB0aXRsZT1cIlx1MzBFMVx1MzBDQlx1MzBFNVx1MzBGQyAoTSAvIEEgLyBTdGFydClcIj5cdTMwRTFcdTMwQ0JcdTMwRTVcdTMwRkM8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0ZXN0LWJhbm5lciBoaWRkZW5cIiBpZD1cImh1ZC10ZXN0LWJhbm5lclwiPlxuICAgICAgICA8c3Bhbj5cdTMwQzZcdTMwQjlcdTMwQzhcdTMwRDdcdTMwRUNcdTMwQTRcdTRFMkQ8L3NwYW4+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jb3JhbCBidG4tc21cIiBpZD1cImJ0bi1yZXR1cm4tZWRpdFwiPlx1MzBBOFx1MzBDN1x1MzBBM1x1MzBDM1x1MzBDOFx1MzA2Qlx1NjIzQlx1MzA4QiAoWCk8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ib3R0b20taGludFwiPlx1NzlGQlx1NTJENVx1RkYxQVx1NzdFMlx1NTM3MC9XQVNEL1x1NURFNlx1MzBCOVx1MzBDNlx1MzBBM1x1MzBDM1x1MzBBRiBcdTMwRkIgXHU4OTk2XHU3MEI5XHVGRjFBXHUzMEM5XHUzMEU5XHUzMEMzXHUzMEIwL1x1NTNGM1x1MzBCOVx1MzBDNlx1MzBBM1x1MzBDM1x1MzBBRiBcdTMwRkIgXHU2MkUxXHU1OTI3XHVGRjFBXHUzMERCXHUzMEE0XHUzMEZDXHUzMEVCL0xUXHUzMEZCUlQgXHUzMEZCIFx1NjIzQlx1MzA4Qlx1RkYxQVovQiBcdTMwRkIgXHUzMEFCXHUzMEUxXHUzMEU5XHVGRjFBTC9MQiBcdTMwRkIgXHUzMEUxXHUzMENCXHUzMEU1XHUzMEZDXHVGRjFBTS9BPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5nYW1lSHVkRWwpO1xuXG4gICAgdGhpcy5zdGFnZVRpdGxlRWwgPSB0aGlzLmdhbWVIdWRFbC5xdWVyeVNlbGVjdG9yKCcjaHVkLXN0YWdlLXRpdGxlJykhO1xuICAgIHRoaXMubW92ZXNTdGF0RWwgPSB0aGlzLmdhbWVIdWRFbC5xdWVyeVNlbGVjdG9yKCcjaHVkLW1vdmVzJykhO1xuICAgIHRoaXMuYm94ZXNTdGF0RWwgPSB0aGlzLmdhbWVIdWRFbC5xdWVyeVNlbGVjdG9yKCcjaHVkLWJveGVzJykhO1xuICAgIHRoaXMuY2FtZXJhQnRuRWwgPSB0aGlzLmdhbWVIdWRFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLWh1ZC1jYW0nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG5FbCA9IHRoaXMuZ2FtZUh1ZEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4taHVkLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRlc3RCYW5uZXJFbCA9IHRoaXMuZ2FtZUh1ZEVsLnF1ZXJ5U2VsZWN0b3IoJyNodWQtdGVzdC1iYW5uZXInKSE7XG5cbiAgICB0aGlzLmdhbWVIdWRFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLWh1ZC11bmRvJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblVuZG8oKSk7XG4gICAgdGhpcy5nYW1lSHVkRWwucXVlcnlTZWxlY3RvcignI2J0bi1odWQtcmVzdGFydCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25SZXN0YXJ0KCkpO1xuICAgIHRoaXMuY2FtZXJhQnRuRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlQ2FtZXJhKCkpO1xuICAgIHRoaXMubXV0ZUJ0bkVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG4gICAgdGhpcy5nYW1lSHVkRWwucXVlcnlTZWxlY3RvcignI2J0bi1odWQtbWVudScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuTWVudSgpKTtcbiAgICB0aGlzLmdhbWVIdWRFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJldHVybi1lZGl0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJldHVyblRvRWRpdCgpKTtcblxuICAgIC8vIDMuIEVkaXQgTW9kZSBIVURcbiAgICB0aGlzLmVkaXRIdWRFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMuZWRpdEh1ZEVsLmlkID0gJ2VkaXQtaHVkJztcbiAgICB0aGlzLmVkaXRIdWRFbC5jbGFzc05hbWUgPSAnaGlkZGVuJztcbiAgICB0aGlzLmVkaXRIdWRFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1zdGFnZS10aXRsZVwiIGlkPVwiZWRpdC1zdGFnZS10aXRsZVwiPlx1N0RFOFx1OTZDNlx1NEUyRFx1RkYxQVx1NjVCMFx1ODk4Rlx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCODwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1zdGF0XCIgaWQ9XCJlZGl0LXN0YXRzXCI+XHU4Mzc3XHU3MjY5XHVGRjFBMCAvIFx1N0Y2RVx1MzA0RFx1NTgzNFx1RkYxQTA8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtc3RhdFwiIGlkPVwiZWRpdC1jdXJzb3JcIj5cdTRGNERcdTdGNkVcdUZGMUEtLTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtY29udHJvbHMtcm93XCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLXNreSBidG4tc21cIiBpZD1cImJ0bi1lZGl0LXN0YWdlc1wiIHRpdGxlPVwiXHU3REU4XHU5NkM2XHUzMDU5XHUzMDhCXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMDkyXHU5MDc4XHU2MjlFXCI+XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHU5MDc4XHU2MjlFPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLW1pbnQgYnRuLXNtXCIgaWQ9XCJidG4tZWRpdC10ZXN0XCIgdGl0bGU9XCJcdTMwQzZcdTMwQjlcdTMwQzhcdTMwRDdcdTMwRUNcdTMwQTQgKFgpXCI+XHUzMEM2XHUzMEI5XHUzMEM4PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWNvcmFsIGJ0bi1zbVwiIGlkPVwiYnRuLWVkaXQtc2F2ZVwiIHRpdGxlPVwiXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHU0RkREXHU1QjU4IChZKVwiPlx1NEZERFx1NUI1ODwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi15ZWxsb3cgYnRuLXNtXCIgaWQ9XCJidG4tZWRpdC1pbXBvcnRcIiB0aXRsZT1cIlx1MzBDNlx1MzBBRFx1MzBCOVx1MzBDOFx1MzA0Qlx1MzA4OVx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1OEFBRFx1OEZCQ1x1MzBGQlx1NjZGOFx1NTFGQVwiPlx1MzBDNlx1MzBBRFx1MzBCOVx1MzBDOFx1OEFBRFx1OEZCQzwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jcmVhbSBidG4tc21cIiBpZD1cImJ0bi1lZGl0LW5ld1wiIHRpdGxlPVwiXHU2NUIwXHU4OThGXHUzMDZFMjVcdTAwRDcyMFx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA5Mlx1NEY1Q1x1NjIxMFwiPlx1NjVCMFx1ODk4Rlx1NEY1Q1x1NjIxMDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jcmVhbSBidG4tc21cIiBpZD1cImJ0bi1lZGl0LWNhbS1yZXNldFwiIHRpdGxlPVwiXHU4OTk2XHU3MEI5XHUzMEVBXHUzMEJCXHUzMEMzXHUzMEM4IChTZWxlY3QpXCI+XHU4OTk2XHU3MEI5XHUzMEVBXHUzMEJCXHUzMEMzXHUzMEM4PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWxhdmVuZGVyIGJ0bi1zbVwiIGlkPVwiYnRuLWVkaXQtbWVudVwiIHRpdGxlPVwiXHUzMEUxXHUzMENCXHUzMEU1XHUzMEZDIChNIC8gU3RhcnQpXCI+XHUzMEUxXHUzMENCXHUzMEU1XHUzMEZDPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZWRpdC1ib3R0b20td3JhcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWJvdHRvbS1oaW50XCI+XHU5MTREXHU3RjZFXHVGRjFBXHU1REU2XHUzMEM5XHUzMEU5XHUzMEMzXHUzMEIwL0EgXHUzMEZCIFx1MzBCOVx1MzBERFx1MzBBNFx1MzBDOFx1RkYxQVx1NTNGM1x1MzBBRlx1MzBFQVx1MzBDM1x1MzBBRi9CIFx1MzBGQiBcdTMwRDFcdTMwRkNcdTMwQzRcdUZGMUExXHUzMDFDNi9MQlx1MzBGQlJCIFx1MzBGQiBcdTYyRTFcdTU5MjdcdUZGMUFcdTMwREJcdTMwQTRcdTMwRkNcdTMwRUIvTFRcdTMwRkJSVCBcdTMwRkIgXHU1NkRFXHU4RUUyXHVGRjFBXHU1M0YzXHUzMEM5XHUzMEU5XHUzMEMzXHUzMEIwIFx1MzBGQiBcdTc5RkJcdTUyRDVcdUZGMUFcdTRFMkRcdTMwQzlcdTMwRTlcdTMwQzNcdTMwQjAvXHU1M0YzXHUzMEI5XHUzMEM2XHUzMEEzXHUzMEMzXHUzMEFGKFIzXHU1MjA3XHU2NkZGKTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFsZXR0ZS1iYXJcIiBpZD1cImVkaXQtcGFsZXR0ZVwiPjwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5lZGl0SHVkRWwpO1xuXG4gICAgdGhpcy5lZGl0U3RhZ2VUaXRsZUVsID0gdGhpcy5lZGl0SHVkRWwucXVlcnlTZWxlY3RvcignI2VkaXQtc3RhZ2UtdGl0bGUnKSE7XG4gICAgdGhpcy5lZGl0U3RhdHNFbCA9IHRoaXMuZWRpdEh1ZEVsLnF1ZXJ5U2VsZWN0b3IoJyNlZGl0LXN0YXRzJykhO1xuICAgIHRoaXMuZWRpdEN1cnNvckVsID0gdGhpcy5lZGl0SHVkRWwucXVlcnlTZWxlY3RvcignI2VkaXQtY3Vyc29yJykhO1xuXG4gICAgdGhpcy5lZGl0SHVkRWwucXVlcnlTZWxlY3RvcignI2J0bi1lZGl0LXN0YWdlcycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuRWRpdFN0YWdlU2VsZWN0KCkpO1xuICAgIHRoaXMuZWRpdEh1ZEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tZWRpdC10ZXN0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRlc3RQbGF5KCkpO1xuICAgIHRoaXMuZWRpdEh1ZEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tZWRpdC1zYXZlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk9wZW5TYXZlTW9kYWwoKSk7XG4gICAgdGhpcy5lZGl0SHVkRWwucXVlcnlTZWxlY3RvcignI2J0bi1lZGl0LWltcG9ydCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuVGV4dEltcG9ydE1vZGFsKCkpO1xuICAgIHRoaXMuZWRpdEh1ZEVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tZWRpdC1jYW0tcmVzZXQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uUmVzZXRDYW1lcmEoKSk7XG4gICAgdGhpcy5lZGl0SHVkRWwucXVlcnlTZWxlY3RvcignI2J0bi1lZGl0LW5ldycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25OZXdCbGFua1Jvb20oKSk7XG4gICAgdGhpcy5lZGl0SHVkRWwucXVlcnlTZWxlY3RvcignI2J0bi1lZGl0LW1lbnUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3Blbk1lbnUoKSk7XG5cbiAgICBjb25zdCBwYWxldHRlRWwgPSB0aGlzLmVkaXRIdWRFbC5xdWVyeVNlbGVjdG9yKCcjZWRpdC1wYWxldHRlJykhO1xuICAgIGNvbnN0IHN3YXRjaENsYXNzQnlQYXJ0OiBSZWNvcmQ8UGFydFR5cGUsIHN0cmluZz4gPSB7XG4gICAgICBbUGFydFR5cGUuRmxvb3JdOiAnc3dhdGNoLWZsb29yJyxcbiAgICAgIFtQYXJ0VHlwZS5XYWxsXTogJ3N3YXRjaC13YWxsJyxcbiAgICAgIFtQYXJ0VHlwZS5Cb3hdOiAnc3dhdGNoLWJveCcsXG4gICAgICBbUGFydFR5cGUuVGFyZ2V0XTogJ3N3YXRjaC10YXJnZXQnLFxuICAgICAgW1BhcnRUeXBlLlBsYXllcl06ICdzd2F0Y2gtcm9ib3QnLFxuICAgICAgW1BhcnRUeXBlLkJveE9uVGFyZ2V0XTogJ3N3YXRjaC1ib3gtb24tdGFyZ2V0JyxcbiAgICAgIFtQYXJ0VHlwZS5QbGF5ZXJPblRhcmdldF06ICdzd2F0Y2gtcm9ib3QnLFxuICAgIH07XG4gICAgZm9yIChjb25zdCBwYXJ0IG9mIEVESVRfUEFSVF9PUkRFUikge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3BhbGV0dGUtaXRlbSc7XG4gICAgICBidG4uZGF0YXNldC5wYXJ0ID0gU3RyaW5nKHBhcnQpO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cInN3YXRjaCAke3N3YXRjaENsYXNzQnlQYXJ0W3BhcnRdfVwiPjwvc3Bhbj48c3Bhbj4ke1BBUlRfTkFNRVNbcGFydF19PC9zcGFuPmA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2VsZWN0UGFydChwYXJ0KSk7XG4gICAgICBwYWxldHRlRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHRoaXMucGFsZXR0ZUJ1dHRvbnMuc2V0KHBhcnQsIGJ0bik7XG4gICAgfVxuXG4gICAgLy8gNC4gTW9kYWwgTGF5ZXJcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMubW9kYWxMYXllckVsLmlkID0gJ21vZGFsLWxheWVyJztcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5tb2RhbExheWVyRWwpO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5nYW1lSHVkRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lZGl0SHVkRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVIdWQoaXNUZXN0UGxheTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdhbWVIdWRFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVkaXRIdWRFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRlc3RCYW5uZXJFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUZXN0UGxheSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0VkaXRIdWQoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2FtZUh1ZEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWRpdEh1ZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUdhbWVIdWQoc3RhZ2VOYW1lOiBzdHJpbmcsIG1vdmVzOiBudW1iZXIsIG9uVGFyZ2V0OiBudW1iZXIsIHRvdGFsQm94ZXM6IG51bWJlciwgY2FtTW9kZTogQ2FtZXJhTW9kZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VUaXRsZUVsLnRleHRDb250ZW50ID0gc3RhZ2VOYW1lO1xuICAgIHRoaXMubW92ZXNTdGF0RWwudGV4dENvbnRlbnQgPSBgXHU2MjRCXHU2NTcwXHVGRjFBJHttb3Zlc31gO1xuICAgIHRoaXMuYm94ZXNTdGF0RWwudGV4dENvbnRlbnQgPSBgXHU4Mzc3XHU3MjY5XHVGRjFBJHtvblRhcmdldH0gLyAke3RvdGFsQm94ZXN9YDtcbiAgICB0aGlzLmJveGVzU3RhdEVsLmNsYXNzTGlzdC50b2dnbGUoJ2dvYWwtb2snLCB0b3RhbEJveGVzID4gMCAmJiBvblRhcmdldCA9PT0gdG90YWxCb3hlcyk7XG4gICAgdGhpcy5jYW1lcmFCdG5FbC50ZXh0Q29udGVudCA9IGNhbU1vZGUgPT09ICd0b3Bkb3duJyA/ICdcdTg5OEJcdTRFMEJcdTMwOERcdTMwNTcnIDogJ1x1NEUwOVx1NEVCQVx1NzlGMCc7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlTXV0ZUJ1dHRvbihtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bkVsLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHU5N0YzXHU1OEYwXHUzMEFBXHUzMEQ1JyA6ICdcdTk3RjNcdTU4RjBcdTMwQUFcdTMwRjMnO1xuICAgIHRoaXMudGl0bGVNdXRlQnRuRWwudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdTk3RjNcdTU4RjBcdUZGMUFcdTMwQUFcdTMwRDUnIDogJ1x1OTdGM1x1NThGMFx1RkYxQVx1MzBBQVx1MzBGMyc7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlRWRpdFBhbGV0dGUoc2VsZWN0ZWQ6IFBhcnRUeXBlKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBbcGFydCwgYnRuXSBvZiB0aGlzLnBhbGV0dGVCdXR0b25zLmVudHJpZXMoKSkge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHBhcnQgPT09IHNlbGVjdGVkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlRWRpdFN0YWdlTGFiZWwoc3RhZ2VOYW1lOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5lZGl0U3RhZ2VUaXRsZUVsLnRleHRDb250ZW50ID0gc3RhZ2VOYW1lID8gYFx1N0RFOFx1OTZDNlx1NEUyRFx1RkYxQSR7c3RhZ2VOYW1lfWAgOiAnXHU3REU4XHU5NkM2XHU0RTJEXHVGRjFBXHU2NUIwXHU4OThGXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4JztcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVFZGl0U3RhdHMocm9ib3RDb3VudDogbnVtYmVyLCBib3hDb3VudDogbnVtYmVyLCB0YXJnZXRDb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lZGl0U3RhdHNFbC50ZXh0Q29udGVudCA9IGBcdTMwRURcdTMwRENcdUZGMUEke3JvYm90Q291bnR9IC8gXHU4Mzc3XHU3MjY5XHVGRjFBJHtib3hDb3VudH0gLyBcdTdGNkVcdTMwNERcdTU4MzRcdUZGMUEke3RhcmdldENvdW50fWA7XG4gICAgdGhpcy5lZGl0U3RhdHNFbC5jbGFzc0xpc3QudG9nZ2xlKCdnb2FsLW9rJywgcm9ib3RDb3VudCA9PT0gMSAmJiBib3hDb3VudCA+PSAxICYmIHRhcmdldENvdW50ID49IGJveENvdW50KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVFZGl0Q3Vyc29yKGNlbGw6IEdyaWRQb3MgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5lZGl0Q3Vyc29yRWwudGV4dENvbnRlbnQgPSBjZWxsID8gYFx1NEY0RFx1N0Y2RVx1RkYxQSR7Y2VsbC54ICsgMX0sICR7Y2VsbC55ICsgMX1gIDogJ1x1NEY0RFx1N0Y2RVx1RkYxQS0tJztcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobXNnOiBzdHJpbmcsIGR1cmF0aW9uTXMgPSAyMDAwKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEVsLnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QuYWRkKCdzaG93Jyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJHYW1lcGFkRm9jdXMoKTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLm1vZGFsS2luZCA9ICdub25lJztcbiAgfVxuXG4gIHB1YmxpYyBpc01vZGFsT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tb2RhbExheWVyRWwuY2hpbGRyZW4ubGVuZ3RoID4gMDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRNb2RhbEtpbmQoKTogTW9kYWxLaW5kIHtcbiAgICByZXR1cm4gdGhpcy5tb2RhbEtpbmQ7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBHQU1FUEFEIFVJIEZPQ1VTIE5BVklHQVRJT04gPT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIGdldEFjdGl2ZUZvY3VzQ29udGFpbmVyKCk6IEhUTUxFbGVtZW50IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuaXNNb2RhbE9wZW4oKSkgcmV0dXJuIHRoaXMubW9kYWxMYXllckVsO1xuICAgIGlmICghdGhpcy50aXRsZUVsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybiB0aGlzLnRpdGxlRWw7XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGdldEZvY3VzYWJsZUVsZW1lbnRzKCk6IEhUTUxFbGVtZW50W10ge1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuZ2V0QWN0aXZlRm9jdXNDb250YWluZXIoKTtcbiAgICBpZiAoIWNvbnRhaW5lcikgcmV0dXJuIFtdO1xuICAgIGNvbnN0IG5vZGVzID0gQXJyYXkuZnJvbShcbiAgICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PihcbiAgICAgICAgJ2J1dHRvbjpub3QoOmRpc2FibGVkKSwgLnN0YWdlLWNhcmQnXG4gICAgICApXG4gICAgKTtcbiAgICByZXR1cm4gbm9kZXMuZmlsdGVyKChlbCkgPT4ge1xuICAgICAgaWYgKGVsLm9mZnNldFBhcmVudCA9PT0gbnVsbCkgcmV0dXJuIGZhbHNlO1xuICAgICAgY29uc3QgciA9IGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgcmV0dXJuIHIud2lkdGggPiAwICYmIHIuaGVpZ2h0ID4gMDtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0R2FtZXBhZEZvY3VzRWwoZWw6IEhUTUxFbGVtZW50IHwgbnVsbCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmdwRm9jdXNlZEVsICYmIHRoaXMuZ3BGb2N1c2VkRWwgIT09IGVsKSB7XG4gICAgICB0aGlzLmdwRm9jdXNlZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2dwLWZvY3VzJyk7XG4gICAgfVxuICAgIHRoaXMuZ3BGb2N1c2VkRWwgPSBlbDtcbiAgICBpZiAoZWwpIHtcbiAgICAgIGVsLmNsYXNzTGlzdC5hZGQoJ2dwLWZvY3VzJyk7XG4gICAgICBlbC5zY3JvbGxJbnRvVmlldyh7IGJsb2NrOiAnbmVhcmVzdCcsIGlubGluZTogJ25lYXJlc3QnIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjbGVhckdhbWVwYWRGb2N1cygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5ncEZvY3VzZWRFbCkge1xuICAgICAgdGhpcy5ncEZvY3VzZWRFbC5jbGFzc0xpc3QucmVtb3ZlKCdncC1mb2N1cycpO1xuICAgICAgdGhpcy5ncEZvY3VzZWRFbCA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGluaXRHYW1lcGFkRm9jdXMoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IHRoaXMuZ2V0Rm9jdXNhYmxlRWxlbWVudHMoKTtcbiAgICBpZiAobGlzdC5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuY2xlYXJHYW1lcGFkRm9jdXMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuZ3BGb2N1c2VkRWwgJiYgbGlzdC5pbmNsdWRlcyh0aGlzLmdwRm9jdXNlZEVsKSkge1xuICAgICAgdGhpcy5zZXRHYW1lcGFkRm9jdXNFbCh0aGlzLmdwRm9jdXNlZEVsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5zZXRHYW1lcGFkRm9jdXNFbChsaXN0WzBdKTtcbiAgfVxuXG4gIHB1YmxpYyBtb3ZlR2FtZXBhZEZvY3VzKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5nZXRGb2N1c2FibGVFbGVtZW50cygpO1xuICAgIGlmIChsaXN0Lmxlbmd0aCA9PT0gMCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgaWYgKCF0aGlzLmdwRm9jdXNlZEVsIHx8ICFsaXN0LmluY2x1ZGVzKHRoaXMuZ3BGb2N1c2VkRWwpKSB7XG4gICAgICB0aGlzLnNldEdhbWVwYWRGb2N1c0VsKGxpc3RbMF0pO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgY29uc3QgY3VyID0gdGhpcy5ncEZvY3VzZWRFbDtcbiAgICBjb25zdCBjdXJSZWN0ID0gY3VyLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGN4ID0gY3VyUmVjdC5sZWZ0ICsgY3VyUmVjdC53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGN1clJlY3QudG9wICsgY3VyUmVjdC5oZWlnaHQgKiAwLjU7XG5cbiAgICBsZXQgYmVzdDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdFNjb3JlID0gSW5maW5pdHk7XG5cbiAgICBmb3IgKGNvbnN0IGVsIG9mIGxpc3QpIHtcbiAgICAgIGlmIChlbCA9PT0gY3VyKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHIgPSBlbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHR4ID0gci5sZWZ0ICsgci53aWR0aCAqIDAuNTtcbiAgICAgIGNvbnN0IHR5ID0gci50b3AgKyByLmhlaWdodCAqIDAuNTtcbiAgICAgIGNvbnN0IHZ4ID0gdHggLSBjeDtcbiAgICAgIGNvbnN0IHZ5ID0gdHkgLSBjeTtcblxuICAgICAgaWYgKGR4ID4gMCAmJiB2eCA8PSA0KSBjb250aW51ZTtcbiAgICAgIGlmIChkeCA8IDAgJiYgdnggPj0gLTQpIGNvbnRpbnVlO1xuICAgICAgaWYgKGR5ID4gMCAmJiB2eSA8PSA0KSBjb250aW51ZTtcbiAgICAgIGlmIChkeSA8IDAgJiYgdnkgPj0gLTQpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBwcmltYXJ5ID0gZHggIT09IDAgPyBNYXRoLmFicyh2eCkgOiBNYXRoLmFicyh2eSk7XG4gICAgICBjb25zdCBzZWNvbmRhcnkgPSBkeCAhPT0gMCA/IE1hdGguYWJzKHZ5KSA6IE1hdGguYWJzKHZ4KTtcbiAgICAgIGNvbnN0IHNjb3JlID0gcHJpbWFyeSArIHNlY29uZGFyeSAqIDIuNjtcbiAgICAgIGlmIChzY29yZSA8IGJlc3RTY29yZSkge1xuICAgICAgICBiZXN0U2NvcmUgPSBzY29yZTtcbiAgICAgICAgYmVzdCA9IGVsO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghYmVzdCkge1xuICAgICAgY29uc3QgaWR4ID0gbGlzdC5pbmRleE9mKGN1cik7XG4gICAgICBjb25zdCBzdGVwID0gZHggIT09IDAgPyBkeCA6IGR5O1xuICAgICAgYmVzdCA9IGxpc3RbKGlkeCArIHN0ZXAgKyBsaXN0Lmxlbmd0aCkgJSBsaXN0Lmxlbmd0aF07XG4gICAgfVxuXG4gICAgdGhpcy5zZXRHYW1lcGFkRm9jdXNFbChiZXN0KTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBhY3RpdmF0ZUdhbWVwYWRGb2N1cygpOiBib29sZWFuIHtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5nZXRGb2N1c2FibGVFbGVtZW50cygpO1xuICAgIGlmIChsaXN0Lmxlbmd0aCA9PT0gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghdGhpcy5ncEZvY3VzZWRFbCB8fCAhbGlzdC5pbmNsdWRlcyh0aGlzLmdwRm9jdXNlZEVsKSkge1xuICAgICAgdGhpcy5zZXRHYW1lcGFkRm9jdXNFbChsaXN0WzBdKTtcbiAgICB9XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5ncEZvY3VzZWRFbDtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0YXJnZXQuY2xhc3NMaXN0LmNvbnRhaW5zKCdsb2NrZWQnKSkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ1x1NTI0RFx1MzA2RVx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA5Mlx1MzBBRlx1MzBFQVx1MzBBMlx1MzA1OVx1MzA4Qlx1MzA2OFx1ODlFM1x1NjUzRVx1MzA1NVx1MzA4Q1x1MzA3RVx1MzA1OVx1RkYwMScsIDE2MDApO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHRhcmdldC5jbGljaygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHBhZ2VTdGFnZVNlbGVjdChkZWx0YTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMubW9kYWxLaW5kICE9PSAnc3RhZ2VzJyAmJiB0aGlzLm1vZGFsS2luZCAhPT0gJ2VkaXQtc3RhZ2VzJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGJ0biA9IHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3I8SFRNTEJ1dHRvbkVsZW1lbnQ+KFxuICAgICAgZGVsdGEgPCAwID8gJyNwZy1wcmV2JyA6ICcjcGctbmV4dCdcbiAgICApO1xuICAgIGlmIChidG4gJiYgIWJ0bi5kaXNhYmxlZCkge1xuICAgICAgYnRuLmNsaWNrKCk7XG4gICAgICB0aGlzLmluaXRHYW1lcGFkRm9jdXMoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgb3BlbkluR2FtZU1lbnUoaW5FZGl0TW9kZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJHYW1lcGFkRm9jdXMoKTtcbiAgICB0aGlzLm1vZGFsS2luZCA9ICdtZW51JztcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7aW5FZGl0TW9kZSA/ICdcdTMwQThcdTMwQzdcdTMwQTNcdTMwQzNcdTMwQzhcdTMwRTFcdTMwQ0JcdTMwRTVcdTMwRkMnIDogJ1x1MzBFMVx1MzBDQlx1MzBFNVx1MzBGQyd9PC9oMj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYnRuLXN0YWNrXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tbWludFwiIGlkPVwibS1yZXN1bWVcIj4ke2luRWRpdE1vZGUgPyAnXHUzMEE4XHUzMEM3XHUzMEEzXHUzMEMzXHUzMEM4XHUzMDZCXHU2MjNCXHUzMDhCJyA6ICdcdTMwQjJcdTMwRkNcdTMwRTBcdTMwNkJcdTYyM0JcdTMwOEInfTwvYnV0dG9uPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgaW5FZGl0TW9kZVxuICAgICAgICAgICAgICAgID8gYFxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLXNreVwiIGlkPVwibS1lZGl0LXN0YWdlc1wiPlx1N0RFOFx1OTZDNlx1MzA1OVx1MzA4Qlx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA5Mlx1OTA3OFx1NjI5RTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWNvcmFsXCIgaWQ9XCJtLWVkaXQtdGVzdFwiPlx1MzBDNlx1MzBCOVx1MzBDOFx1MzBEN1x1MzBFQ1x1MzBBNDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLXllbGxvd1wiIGlkPVwibS1lZGl0LXNhdmVcIj5cdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTRGRERcdTVCNTg8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi15ZWxsb3dcIiBpZD1cIm0tZWRpdC1pbXBvcnRcIj5cdTMwQzZcdTMwQURcdTMwQjlcdTMwQzhcdThBQURcdThGQkMgLyBcdTY2RjhcdTUxRkE8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jcmVhbVwiIGlkPVwibS1lZGl0LW5ld1wiPlx1NjVCMFx1ODk4Rlx1NEY1Q1x1NjIxMFx1RkYwODI1XHUwMEQ3MjBcdUZGMDk8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jcmVhbVwiIGlkPVwibS1jYW0tcmVzZXRcIj5cdTg5OTZcdTcwQjlcdTMwOTJcdTMwRUFcdTMwQkJcdTMwQzNcdTMwQzg8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICBgXG4gICAgICAgICAgICAgICAgOiBgXG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4teWVsbG93XCIgaWQ9XCJtLXJlc3RhcnRcIj5cdTMwNTNcdTMwNkVcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwOTJcdTMwODRcdTMwOEFcdTc2RjRcdTMwNTk8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1za3lcIiBpZD1cIm0tY2FtLXJlc2V0XCI+XHU4OTk2XHU3MEI5XHUzMDkyXHUzMEVBXHUzMEJCXHUzMEMzXHUzMEM4PC9idXR0b24+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tbGF2ZW5kZXJcIiBpZD1cIm0tZWRpdFwiPlx1MzBBOFx1MzBDN1x1MzBBM1x1MzBDM1x1MzBDOFx1MzBFMlx1MzBGQ1x1MzBDOVx1MzA3ODwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1za3lcIiBpZD1cIm0tc3RhZ2VzXCI+JHtpbkVkaXRNb2RlID8gJ1x1MzBEN1x1MzBFQ1x1MzBBNFx1NzUyOFx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1OTA3OFx1NjI5RScgOiAnXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHU5MDc4XHU2MjlFJ308L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jcmVhbVwiIGlkPVwibS10aXRsZVwiPlx1MzBCRlx1MzBBNFx1MzBDOFx1MzBFQlx1MzA3OFx1NjIzQlx1MzA4QjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9scy1ib3hcIj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIGluRWRpdE1vZGVcbiAgICAgICAgICAgICAgICA/IGBcbiAgICAgICAgICAgICAgICAgIDxzdHJvbmc+XHUzMEE4XHUzMEM3XHUzMEEzXHUzMEMzXHUzMEM4XHU2NENEXHU0RjVDXHUzMEFDXHUzMEE0XHUzMEM5PC9zdHJvbmc+PGJyLz5cbiAgICAgICAgICAgICAgICAgIFx1MzBGQlx1MzBBQlx1MzBGQ1x1MzBCRFx1MzBFQlx1RkYwNlx1OTE0RFx1N0Y2RVx1RkYxQVx1NURFNlx1MzBDOVx1MzBFOVx1MzBDM1x1MzBCMCAvIFx1NURFNlx1MzBCOVx1MzBDNlx1MzBBM1x1MzBDM1x1MzBBRlx1MzBGQlx1NTM0MVx1NUI1N1x1MzBBRFx1MzBGQ1x1RkYwQkFcdTk1NzdcdTYyQkNcdTMwNTc8YnIvPlxuICAgICAgICAgICAgICAgICAgXHUzMEZCXHUzMEI5XHUzMEREXHUzMEE0XHUzMEM4XHVGRjFBXHU1M0YzXHUzMEFGXHUzMEVBXHUzMEMzXHUzMEFGIC8gXHUzMEIzXHUzMEYzXHUzMEM4XHUzMEVEXHUzMEZDXHUzMEU5XHUzMEZDIEI8YnIvPlxuICAgICAgICAgICAgICAgICAgXHUzMEZCXHUzMEQxXHUzMEZDXHUzMEM0XHU1MjA3XHU2NkZGXHVGRjFBMVx1MzAxQzZcdTMwQURcdTMwRkMgLyBcdTMwQjNcdTMwRjNcdTMwQzhcdTMwRURcdTMwRkNcdTMwRTlcdTMwRkMgTEJcdTMwRkJSQjxici8+XG4gICAgICAgICAgICAgICAgICBcdTMwRkJcdTYyRTFcdTU5MjdcdTdFMkVcdTVDMEZcdUZGMUFcdTMwREVcdTMwQTZcdTMwQjlcdTMwREJcdTMwQTRcdTMwRkNcdTMwRUIgLyBMVFx1MzBGQlJUPGJyLz5cbiAgICAgICAgICAgICAgICAgIFx1MzBGQlx1ODk5Nlx1NzBCOVx1NTZERVx1OEVFMlx1RkYxQVx1NTNGM1x1MzBDOVx1MzBFOVx1MzBDM1x1MzBCMCAvIFx1NTNGM1x1MzBCOVx1MzBDNlx1MzBBM1x1MzBDM1x1MzBBRlx1RkYwOFIzXHUzMDY3XHU3OUZCXHU1MkQ1XHUyMUQ0XHU1NkRFXHU4RUUyXHU1MjA3XHU2NkZGXHVGRjA5PGJyLz5cbiAgICAgICAgICAgICAgICAgIFx1MzBGQlx1ODk5Nlx1NzBCOVx1MzBCOVx1MzBFOVx1MzBBNFx1MzBDOVx1RkYxQVx1NEUyRFx1MzBDOVx1MzBFOVx1MzBDM1x1MzBCMFx1MzBGQlNoaWZ0K1x1NTNGM1x1MzBDOVx1MzBFOVx1MzBDM1x1MzBCMFx1MzBGQlNwYWNlK1x1NURFNlx1MzBDOVx1MzBFOVx1MzBDM1x1MzBCMCAvIFx1NTNGM1x1MzBCOVx1MzBDNlx1MzBBM1x1MzBDM1x1MzBBRjxici8+XG4gICAgICAgICAgICAgICAgICBcdTMwRkJcdTMwQzZcdTMwQjlcdTMwQzhcdTMwRDdcdTMwRUNcdTMwQTRcdUZGMUFYIFx1MzBGQiBcdTRGRERcdTVCNThcdUZGMUFZIFx1MzBGQiBcdTg5OTZcdTcwQjlcdTMwRUFcdTMwQkJcdTMwQzNcdTMwQzhcdUZGMUFTZWxlY3QgXHUzMEZCIFx1MzBFMVx1MzBDQlx1MzBFNVx1MzBGQ1x1RkYxQVN0YXJ0XG4gICAgICAgICAgICAgICAgYFxuICAgICAgICAgICAgICAgIDogYFxuICAgICAgICAgICAgICAgICAgPHN0cm9uZz5cdTMwRDdcdTMwRUNcdTMwQTRcdTY0Q0RcdTRGNUNcdTMwQUNcdTMwQTRcdTMwQzk8L3N0cm9uZz48YnIvPlxuICAgICAgICAgICAgICAgICAgXHUzMEZCXHU3OUZCXHU1MkQ1XHVGRjFBXHU3N0UyXHU1MzcwXHUzMEFEXHUzMEZDIC8gV0FTRCAvIFx1NTM0MVx1NUI1N1x1MzBBRFx1MzBGQ1x1MzBGQlx1NURFNlx1MzBCOVx1MzBDNlx1MzBBM1x1MzBDM1x1MzBBRjxici8+XG4gICAgICAgICAgICAgICAgICBcdTMwRkJcdTMwNzJcdTMwNjhcdTMwNjRcdTYyM0JcdTMwOEJcdUZGMUFaIC8gQmFja3NwYWNlIC8gXHUzMEIzXHUzMEYzXHUzMEM4XHUzMEVEXHUzMEZDXHUzMEU5XHUzMEZDIEI8YnIvPlxuICAgICAgICAgICAgICAgICAgXHUzMEZCXHUzMDg0XHUzMDhBXHU3NkY0XHUzMDU3XHVGRjFBUiAvIFx1MzBCM1x1MzBGM1x1MzBDOFx1MzBFRFx1MzBGQ1x1MzBFOVx1MzBGQyBZPGJyLz5cbiAgICAgICAgICAgICAgICAgIFx1MzBGQlx1MzBBQlx1MzBFMVx1MzBFOVx1NTIwN1x1NjZGRlx1RkYwOFx1ODk4Qlx1NEUwQlx1MzA4RFx1MzA1N1x1MjFENFx1NEUwOVx1NEVCQVx1NzlGMFx1RkYwOVx1RkYxQUwgLyBcdTMwQjNcdTMwRjNcdTMwQzhcdTMwRURcdTMwRkNcdTMwRTlcdTMwRkMgTEI8YnIvPlxuICAgICAgICAgICAgICAgICAgXHUzMEZCXHU4OTk2XHU3MEI5XHU1NkRFXHU4RUUyXHVGRjA2XHU2MkUxXHU1OTI3XHVGRjFBXHUzMERFXHUzMEE2XHUzMEI5XHUzMEM5XHUzMEU5XHUzMEMzXHUzMEIwXHUzMEZCXHUzMERCXHUzMEE0XHUzMEZDXHUzMEVCIC8gXHU1M0YzXHUzMEI5XHUzMEM2XHUzMEEzXHUzMEMzXHUzMEFGXHUzMEZCTFRcdTMwRkJSVDxici8+XG4gICAgICAgICAgICAgICAgICBcdTMwRkJcdTMwRTFcdTMwQ0JcdTMwRTVcdTMwRkNcdTk1OEJcdTk1ODlcdUZGMUFNIC8gRXNjIC8gXHUzMEIzXHUzMEYzXHUzMEM4XHUzMEVEXHUzMEZDXHUzMEU5XHUzMEZDIEFcdTMwRkJTdGFydFxuICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNtLXJlc3VtZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1lbnUoKSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI20tcmVzdGFydCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5jYi5vblJlc3RhcnQoKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjbS1jYW0tcmVzZXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uUmVzZXRDYW1lcmEoKTtcbiAgICAgIHRoaXMuY2Iub25DbG9zZU1lbnUoKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjbS1lZGl0LXN0YWdlcycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25PcGVuRWRpdFN0YWdlU2VsZWN0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI20tZWRpdC10ZXN0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmNiLm9uVGVzdFBsYXkoKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjbS1lZGl0LXNhdmUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2Iub25PcGVuU2F2ZU1vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI20tZWRpdC1pbXBvcnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2Iub25PcGVuVGV4dEltcG9ydE1vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI20tZWRpdC1uZXcnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2Iub25OZXdCbGFua1Jvb20oKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjbS1zdGFnZXMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3BlblN0YWdlU2VsZWN0KCkpO1xuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNtLWVkaXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2Iub25PcGVuRWRpdE1vZGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjbS10aXRsZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5jYi5vblJldHVyblRvVGl0bGUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuU3RhZ2VDbGVhck1vZGFsKFxuICAgIHN0YWdlTmFtZTogc3RyaW5nLFxuICAgIG1vdmVzOiBudW1iZXIsXG4gICAgaXNUZXN0UGxheTogYm9vbGVhbixcbiAgICBuZXh0U3RhZ2VOYW1lOiBzdHJpbmcgfCBudWxsLFxuICAgIG5ld2x5VW5sb2NrZWROZXh0OiBib29sZWFuLFxuICAgIGF1dG9BZHZhbmNlU2Vjb25kcz86IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyR2FtZXBhZEZvY3VzKCk7XG4gICAgdGhpcy5tb2RhbEtpbmQgPSAnY2xlYXInO1xuICAgIGNvbnN0IGhhc05leHRTdGFnZSA9ICFpc1Rlc3RQbGF5ICYmIG5leHRTdGFnZU5hbWUgIT09IG51bGw7XG4gICAgY29uc3Qgc2FmZVN0YWdlTmFtZSA9IHN0YWdlTmFtZVxuICAgICAgLnJlcGxhY2UoLyYvZywgJyZhbXA7JylcbiAgICAgIC5yZXBsYWNlKC88L2csICcmbHQ7JylcbiAgICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7Jyk7XG4gICAgY29uc3Qgc2FmZU5leHROYW1lID0gKG5leHRTdGFnZU5hbWUgfHwgJycpXG4gICAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKTtcblxuICAgIGNvbnN0IHVubG9ja0h0bWwgPVxuICAgICAgIWlzVGVzdFBsYXkgJiYgbmV3bHlVbmxvY2tlZE5leHQgJiYgbmV4dFN0YWdlTmFtZVxuICAgICAgICA/IGA8ZGl2IGNsYXNzPVwidW5sb2NrLW5vdGljZVwiPlx1RDgzRFx1REQxMyBcdTMwMEMke3NhZmVOZXh0TmFtZX1cdTMwMERcdTMwNENcdTg5RTNcdTY1M0VcdTMwNTVcdTMwOENcdTMwN0VcdTMwNTdcdTMwNUZcdUZGMDE8L2Rpdj5gXG4gICAgICAgIDogJyc7XG5cbiAgICBjb25zdCBhdXRvTmV4dEh0bWwgPVxuICAgICAgaGFzTmV4dFN0YWdlICYmIHR5cGVvZiBhdXRvQWR2YW5jZVNlY29uZHMgPT09ICdudW1iZXInICYmIGF1dG9BZHZhbmNlU2Vjb25kcyA+IDBcbiAgICAgICAgPyBgPHAgY2xhc3M9XCJhdXRvLW5leHQtbm90ZVwiIGlkPVwiYy1hdXRvLW5vdGVcIj5cdTMwN0VcdTMwODJcdTMwNkFcdTMwNEZcdTZCMjFcdTMwNkVcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwNzhcdTgxRUFcdTUyRDVcdTMwNjdcdTkwMzJcdTMwN0ZcdTMwN0VcdTMwNTlcdUZGMDhcdTMwNDJcdTMwNjggJHtNYXRoLmNlaWwoYXV0b0FkdmFuY2VTZWNvbmRzKX0gXHU3OUQyXHVGRjA5PC9wPmBcbiAgICAgICAgOiAhaXNUZXN0UGxheSAmJiAhaGFzTmV4dFN0YWdlXG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cInVubG9jay1ub3RpY2VcIj5cdUQ4M0NcdURGQzYgXHU1MTY4XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMEFGXHUzMEVBXHUzMEEyXHUzMDRBXHUzMDgxXHUzMDY3XHUzMDY4XHUzMDQ2XHVGRjAxPC9kaXY+YFxuICAgICAgICAgIDogJyc7XG5cbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlx1RDgzQ1x1REY4OSAke2lzVGVzdFBsYXkgPyAnXHUzMEM2XHUzMEI5XHUzMEM4XHUzMEFGXHUzMEVBXHUzMEEyXHVGRjAxJyA6ICdcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwQUZcdTMwRUFcdTMwQTJcdUZGMDEnfTwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1kZXNjXCI+XG4gICAgICAgICAgICA8c3Ryb25nPiR7c2FmZVN0YWdlTmFtZX08L3N0cm9uZz4gXHUzMDkyXHUzMEFGXHUzMEVBXHUzMEEyXHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGXHVGRjAxPGJyLz5cbiAgICAgICAgICAgIFx1MzBBRlx1MzBFQVx1MzBBMlx1NjI0Qlx1NjU3MFx1RkYxQTxzdHJvbmc+JHttb3Zlc30gXHU2MjRCPC9zdHJvbmc+XG4gICAgICAgICAgPC9wPlxuICAgICAgICAgICR7dW5sb2NrSHRtbH1cbiAgICAgICAgICAke2F1dG9OZXh0SHRtbH1cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYnRuLXN0YWNrXCI+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBpc1Rlc3RQbGF5XG4gICAgICAgICAgICAgICAgPyBgXG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tY29yYWxcIiBpZD1cImMtc2F2ZVwiPlx1MzA1M1x1MzA2RVx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA5Mlx1NEZERFx1NUI1OFx1MzA1OVx1MzA4QjwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWxhdmVuZGVyXCIgaWQ9XCJjLWJhY2stZWRpdFwiPlx1MzBBOFx1MzBDN1x1MzBBM1x1MzBDM1x1MzBDOFx1MzA2Qlx1NjIzQlx1MzA4QjwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgICA6IGBcbiAgICAgICAgICAgICAgICAgICR7aGFzTmV4dFN0YWdlID8gJzxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jb3JhbFwiIGlkPVwiYy1uZXh0XCI+XHU0RUNBXHUzMDU5XHUzMDUwXHU2QjIxXHUzMDZFXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMDc4PC9idXR0b24+JyA6ICcnfVxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLXNreVwiIGlkPVwiYy1zdGFnZXNcIj5cdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTkwNzhcdTYyOUU8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jcmVhbVwiIGlkPVwiYy1yZXBsYXlcIj5cdTMwODJcdTMwNDZcdTRFMDBcdTVFQTZcdTMwNDJcdTMwNURcdTMwNzY8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICBgXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNjLW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2Iub25OZXh0U3RhZ2UoKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjYy1zdGFnZXMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3BlblN0YWdlU2VsZWN0KCkpO1xuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNjLXJlcGxheScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5jYi5vblJlc3RhcnQoKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjYy1zYXZlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmNiLm9uUmV0dXJuVG9FZGl0KCk7XG4gICAgICB0aGlzLmNiLm9uT3BlblNhdmVNb2RhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNjLWJhY2stZWRpdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5jYi5vblJldHVyblRvRWRpdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUNsZWFyQXV0b0FkdmFuY2VDb3VudGRvd24ocmVtYWluaW5nU2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubW9kYWxLaW5kICE9PSAnY2xlYXInKSByZXR1cm47XG4gICAgY29uc3Qgbm90ZUVsID0gdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI2MtYXV0by1ub3RlJyk7XG4gICAgaWYgKG5vdGVFbCkge1xuICAgICAgY29uc3Qgc2VjID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHJlbWFpbmluZ1NlY29uZHMpKTtcbiAgICAgIG5vdGVFbC50ZXh0Q29udGVudCA9IGBcdTMwN0VcdTMwODJcdTMwNkFcdTMwNEZcdTZCMjFcdTMwNkVcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwNzhcdTgxRUFcdTUyRDVcdTMwNjdcdTkwMzJcdTMwN0ZcdTMwN0VcdTMwNTlcdUZGMDhcdTMwNDJcdTMwNjggJHtzZWN9IFx1NzlEMlx1RkYwOWA7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIG9wZW5TdGFnZVNlbGVjdE1vZGFsKFxuICAgIGJ1aWx0SW5TdGFnZXM6IFN0YWdlRGF0YVtdLFxuICAgIGN1c3RvbVN0YWdlczogU3RhZ2VEYXRhW10sXG4gICAgdW5sb2NrZWRCdWlsdEluQ291bnQ6IG51bWJlcixcbiAgICBjbGVhcmVkSWRzOiBTZXQ8c3RyaW5nPixcbiAgICBwYWdlPzogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJHYW1lcGFkRm9jdXMoKTtcbiAgICB0aGlzLm1vZGFsS2luZCA9ICdzdGFnZXMnO1xuICAgIGNvbnN0IGFsbFN0YWdlczogeyBzdGFnZTogU3RhZ2VEYXRhOyB1bmxvY2tlZDogYm9vbGVhbjsgY2xlYXJlZDogYm9vbGVhbiB9W10gPSBbXG4gICAgICAuLi5idWlsdEluU3RhZ2VzLm1hcCgoc3RhZ2UsIGkpID0+ICh7XG4gICAgICAgIHN0YWdlLFxuICAgICAgICB1bmxvY2tlZDogaSA8IHVubG9ja2VkQnVpbHRJbkNvdW50LFxuICAgICAgICBjbGVhcmVkOiBjbGVhcmVkSWRzLmhhcyhzdGFnZS5pZCksXG4gICAgICB9KSksXG4gICAgICAuLi5jdXN0b21TdGFnZXMubWFwKChzdGFnZSkgPT4gKHtcbiAgICAgICAgc3RhZ2UsXG4gICAgICAgIHVubG9ja2VkOiB0cnVlLFxuICAgICAgICBjbGVhcmVkOiBjbGVhcmVkSWRzLmhhcyhzdGFnZS5pZCksXG4gICAgICB9KSksXG4gICAgXTtcblxuICAgIGNvbnN0IHRvdGFsUGFnZXMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoYWxsU3RhZ2VzLmxlbmd0aCAvIFNUQUdFU19QRVJfUEFHRSkpO1xuICAgIGlmICh0eXBlb2YgcGFnZSA9PT0gJ251bWJlcicpIHtcbiAgICAgIHRoaXMuc3RhZ2VTZWxlY3RQYWdlID0gTWF0aC5tYXgoMCwgTWF0aC5taW4odG90YWxQYWdlcyAtIDEsIHBhZ2UpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGFnZVNlbGVjdFBhZ2UgPSBNYXRoLm1heCgwLCBNYXRoLm1pbih0b3RhbFBhZ2VzIC0gMSwgdGhpcy5zdGFnZVNlbGVjdFBhZ2UpKTtcbiAgICB9XG5cbiAgICBjb25zdCBzdGFydCA9IHRoaXMuc3RhZ2VTZWxlY3RQYWdlICogU1RBR0VTX1BFUl9QQUdFO1xuICAgIGNvbnN0IHNsaWNlID0gYWxsU3RhZ2VzLnNsaWNlKHN0YXJ0LCBzdGFydCArIFNUQUdFU19QRVJfUEFHRSk7XG5cbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgd2lkZVwiPlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHU5MDc4XHU2MjlFPC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWRlc2NcIj5cdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwOTJcdTMwQUZcdTMwRUFcdTMwQTJcdTMwNTlcdTMwOEJcdTMwNjhcdTZCMjFcdTMwNkVcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwNENcdTgxRUFcdTUyRDVcdTMwNjdcdTg5RTNcdTY1M0VcdTMwNTVcdTMwOENcdTMwN0VcdTMwNTk8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YWdlLWdyaWRcIiBpZD1cInN0YWdlLWdyaWRcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFnaW5hdGlvbi1iYXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jcmVhbSBidG4tc21cIiBpZD1cInBnLXByZXZcIiAke3RoaXMuc3RhZ2VTZWxlY3RQYWdlIDw9IDAgPyAnZGlzYWJsZWQnIDogJyd9Plx1MjVDMCBcdTUyNERcdTMwNkVcdTMwREFcdTMwRkNcdTMwQjggKExCKTwvYnV0dG9uPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYWdlLWluZGljYXRvclwiPiR7dGhpcy5zdGFnZVNlbGVjdFBhZ2UgKyAxfSAvICR7dG90YWxQYWdlc30gXHUzMERBXHUzMEZDXHUzMEI4XHVGRjA4XHU1MTY4ICR7YWxsU3RhZ2VzLmxlbmd0aH0gXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHVGRjA5PC9zcGFuPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWNyZWFtIGJ0bi1zbVwiIGlkPVwicGctbmV4dFwiICR7dGhpcy5zdGFnZVNlbGVjdFBhZ2UgPj0gdG90YWxQYWdlcyAtIDEgPyAnZGlzYWJsZWQnIDogJyd9Plx1NkIyMVx1MzA2RVx1MzBEQVx1MzBGQ1x1MzBCOCAoUkIpIFx1MjVCNjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1idG4tcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tbGF2ZW5kZXIgYnRuLXNtXCIgaWQ9XCJwZy1uZXctZWRpdFwiPlx1NjVCMFx1MzA1N1x1MzA0Rlx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA5Mlx1NEY1Q1x1MzA4QjwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWNyZWFtIGJ0bi1zbVwiIGlkPVwicGctY2xvc2VcIj5cdTMwNjhcdTMwNThcdTMwOEIgKEIpPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IGdyaWRFbCA9IHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNzdGFnZS1ncmlkJykhO1xuICAgIGlmIChhbGxTdGFnZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zdCBlbXB0eUVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbXB0eUVsLmNsYXNzTmFtZSA9ICdzdGFnZS1lbXB0eS1zdGF0ZSc7XG4gICAgICBlbXB0eUVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHN0cm9uZz5cdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwNENcdTMwNDJcdTMwOEFcdTMwN0VcdTMwNUJcdTMwOTM8L3N0cm9uZz5cbiAgICAgICAgPHNwYW4+XHUzMEE4XHUzMEM3XHUzMEEzXHUzMEMzXHUzMEM4XHUzMEUyXHUzMEZDXHUzMEM5XHUzMDY3XHU2NUIwXHUzMDU3XHUzMDRGXHU0RjVDXHU2MjEwXHUzMDU5XHUzMDhCXHUzMDRCXHUzMDAxXHUzMEM2XHUzMEFEXHUzMEI5XHUzMEM4XHUzMDRCXHUzMDg5XHU4QUFEXHUzMDdGXHU4RkJDXHUzMDkzXHUzMDY3XHU4RkZEXHU1MkEwXHUzMDY3XHUzMDREXHUzMDdFXHUzMDU5XHUzMDAyPC9zcGFuPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYnRuLXJvd1wiIHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7XCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWxhdmVuZGVyIGJ0bi1zbVwiIGlkPVwiZW1wdHktbmV3LWVkaXRcIj5cdTMwQThcdTMwQzdcdTMwQTNcdTMwQzNcdTMwQzhcdTMwNjdcdTRGNUNcdTYyMTA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4teWVsbG93IGJ0bi1zbVwiIGlkPVwiZW1wdHktdGV4dC1pbXBvcnRcIj5cdTMwQzZcdTMwQURcdTMwQjlcdTMwQzhcdTMwNEJcdTMwODlcdThBQURcdThGQkM8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgZW1wdHlFbC5xdWVyeVNlbGVjdG9yKCcjZW1wdHktbmV3LWVkaXQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB0aGlzLmNiLm9uT3BlbkVkaXRNb2RlKCk7XG4gICAgICB9KTtcbiAgICAgIGVtcHR5RWwucXVlcnlTZWxlY3RvcignI2VtcHR5LXRleHQtaW1wb3J0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgdGhpcy5jYi5vbk9wZW5FZGl0TW9kZSgpO1xuICAgICAgICB0aGlzLmNiLm9uT3BlblRleHRJbXBvcnRNb2RhbCgpO1xuICAgICAgfSk7XG4gICAgICBncmlkRWwuYXBwZW5kQ2hpbGQoZW1wdHlFbCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHNsaWNlKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBzdGFnZS1jYXJkJHtpdGVtLnVubG9ja2VkID8gJycgOiAnIGxvY2tlZCd9YDtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCdkYXRhLXN0YWdlLWlkJywgaXRlbS5zdGFnZS5pZCk7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgnZGF0YS1sb2NrZWQnLCBpdGVtLnVubG9ja2VkID8gJ2ZhbHNlJyA6ICd0cnVlJyk7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgncm9sZScsICdidXR0b24nKTtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJywgaXRlbS51bmxvY2tlZCA/ICdmYWxzZScgOiAndHJ1ZScpO1xuICAgICAgY2FyZC50YWJJbmRleCA9IGl0ZW0udW5sb2NrZWQgPyAwIDogLTE7XG5cbiAgICAgIGNvbnN0IHRodW1iV3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGh1bWJXcmFwLmNsYXNzTmFtZSA9ICdzdGFnZS10aHVtYi13cmFwJztcbiAgICAgIGNvbnN0IHRodW1iQ2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgICBkcmF3U3RhZ2VUaHVtYm5haWwodGh1bWJDYW52YXMsIGl0ZW0uc3RhZ2UuZ3JpZCk7XG4gICAgICB0aHVtYldyYXAuYXBwZW5kQ2hpbGQodGh1bWJDYW52YXMpO1xuXG4gICAgICBpZiAoIWl0ZW0udW5sb2NrZWQpIHtcbiAgICAgICAgY29uc3QgbG9ja092ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGxvY2tPdi5jbGFzc05hbWUgPSAnc3RhZ2UtbG9jay1vdmVybGF5JztcbiAgICAgICAgbG9ja092LmlubmVySFRNTCA9ICc8c3BhbiBjbGFzcz1cInN0YWdlLWxvY2staWNvblwiPlx1RDgzRFx1REQxMjwvc3Bhbj48c3Bhbj5cdTMwRURcdTMwQzNcdTMwQUZcdTRFMkQ8L3NwYW4+JztcbiAgICAgICAgdGh1bWJXcmFwLmFwcGVuZENoaWxkKGxvY2tPdik7XG4gICAgICB9XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKHRodW1iV3JhcCk7XG5cbiAgICAgIGNvbnN0IG5hbWVFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbmFtZUVsLmNsYXNzTmFtZSA9ICdzdGFnZS1jYXJkLW5hbWUnO1xuICAgICAgbmFtZUVsLnRleHRDb250ZW50ID0gaXRlbS5zdGFnZS5uYW1lO1xuICAgICAgY2FyZC5hcHBlbmRDaGlsZChuYW1lRWwpO1xuXG4gICAgICBjb25zdCBtZXRhRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIG1ldGFFbC5jbGFzc05hbWUgPSAnc3RhZ2UtY2FyZC1tZXRhJztcbiAgICAgIGlmIChpdGVtLmNsZWFyZWQpIHtcbiAgICAgICAgbWV0YUVsLmlubmVySFRNTCArPSAnPHNwYW4gY2xhc3M9XCJiYWRnZSBiYWRnZS1jbGVhclwiPlx1MzBBRlx1MzBFQVx1MzBBMlx1NkUwODwvc3Bhbj4nO1xuICAgICAgfSBlbHNlIGlmIChpdGVtLnVubG9ja2VkKSB7XG4gICAgICAgIG1ldGFFbC5pbm5lckhUTUwgKz0gJzxzcGFuIGNsYXNzPVwiYmFkZ2UgYmFkZ2UtbmV3XCI+XHUzMDQyXHUzMDVEXHUzMDc5XHUzMDhCPC9zcGFuPic7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtZXRhRWwuaW5uZXJIVE1MICs9ICc8c3BhbiBjbGFzcz1cImJhZGdlIGJhZGdlLWxvY2tcIj5cdUQ4M0RcdUREMTIgXHUzMEVEXHUzMEMzXHUzMEFGXHU0RTJEPC9zcGFuPic7XG4gICAgICB9XG4gICAgICBpZiAoaXRlbS5zdGFnZS5pc0J1aWx0SW4pIHtcbiAgICAgICAgbWV0YUVsLmlubmVySFRNTCArPSAnPHNwYW4gY2xhc3M9XCJiYWRnZSBiYWRnZS1zYW1wbGVcIj5cdTMwQjVcdTMwRjNcdTMwRDdcdTMwRUI8L3NwYW4+JztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1ldGFFbC5pbm5lckhUTUwgKz0gJzxzcGFuIGNsYXNzPVwiYmFkZ2UgYmFkZ2UtY3VzdG9tXCI+XHU4MUVBXHU0RjVDPC9zcGFuPic7XG4gICAgICB9XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKG1ldGFFbCk7XG5cbiAgICAgIGlmIChpdGVtLnVubG9ja2VkKSB7XG4gICAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgICAgdGhpcy5jYi5vblNlbGVjdFN0YWdlKGl0ZW0uc3RhZ2UpO1xuICAgICAgICB9KTtcbiAgICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgICAgICB0aGlzLmNiLm9uU2VsZWN0U3RhZ2UoaXRlbS5zdGFnZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCBhY3Rpb25zID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGFjdGlvbnMuY2xhc3NOYW1lID0gJ3N0YWdlLWNhcmQtYWN0aW9ucyc7XG4gICAgICAgIGNvbnN0IGVkaXRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgZWRpdEJ0bi5jbGFzc05hbWUgPSAnbWluaS1hY3Rpb24tYnRuJztcbiAgICAgICAgZWRpdEJ0bi50ZXh0Q29udGVudCA9ICdcdTdERThcdTk2QzYnO1xuICAgICAgICBlZGl0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICAgIHRoaXMuY2Iub25PcGVuRWRpdE1vZGUoaXRlbS5zdGFnZSk7XG4gICAgICAgIH0pO1xuICAgICAgICBhY3Rpb25zLmFwcGVuZENoaWxkKGVkaXRCdG4pO1xuXG4gICAgICAgIGNvbnN0IGRlbEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBkZWxCdG4uY2xhc3NOYW1lID0gJ21pbmktYWN0aW9uLWJ0biBkYW5nZXInO1xuICAgICAgICBkZWxCdG4udGV4dENvbnRlbnQgPSAnXHU1MjRBXHU5NjY0JztcbiAgICAgICAgZGVsQnRuLnNldEF0dHJpYnV0ZSgnZGF0YS1kZWxldGUtc3RhZ2UnLCBpdGVtLnN0YWdlLmlkKTtcbiAgICAgICAgZGVsQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICAgIHRoaXMuY2Iub25SZXF1ZXN0RGVsZXRlU3RhZ2UoaXRlbS5zdGFnZSk7XG4gICAgICAgIH0pO1xuICAgICAgICBhY3Rpb25zLmFwcGVuZENoaWxkKGRlbEJ0bik7XG4gICAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoYWN0aW9ucyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc2hvd1RvYXN0KCdcdTUyNERcdTMwNkVcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwOTJcdTMwQUZcdTMwRUFcdTMwQTJcdTMwNTlcdTMwOEJcdTMwNjhcdTg5RTNcdTY1M0VcdTMwNTVcdTMwOENcdTMwN0VcdTMwNTlcdUZGMDEnLCAxODAwKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGNvbnN0IGhpbnRFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBoaW50RWwuY2xhc3NOYW1lID0gJ3N0YWdlLWxvY2tlZC1oaW50JztcbiAgICAgICAgaGludEVsLnRleHRDb250ZW50ID0gJ1x1NTI0RFx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzBBRlx1MzBFQVx1MzBBMlx1MzA2N1x1ODlFM1x1NjUzRSc7XG4gICAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoaGludEVsKTtcbiAgICAgIH1cblxuICAgICAgZ3JpZEVsLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNwZy1wcmV2JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhZ2VTZWxlY3RQYWdlID4gMCkge1xuICAgICAgICB0aGlzLm9wZW5TdGFnZVNlbGVjdE1vZGFsKGJ1aWx0SW5TdGFnZXMsIGN1c3RvbVN0YWdlcywgdW5sb2NrZWRCdWlsdEluQ291bnQsIGNsZWFyZWRJZHMsIHRoaXMuc3RhZ2VTZWxlY3RQYWdlIC0gMSk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI3BnLW5leHQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGFnZVNlbGVjdFBhZ2UgPCB0b3RhbFBhZ2VzIC0gMSkge1xuICAgICAgICB0aGlzLm9wZW5TdGFnZVNlbGVjdE1vZGFsKGJ1aWx0SW5TdGFnZXMsIGN1c3RvbVN0YWdlcywgdW5sb2NrZWRCdWlsdEluQ291bnQsIGNsZWFyZWRJZHMsIHRoaXMuc3RhZ2VTZWxlY3RQYWdlICsgMSk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI3BnLW5ldy1lZGl0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmNiLm9uT3BlbkVkaXRNb2RlKCk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI3BnLWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNsb3NlTWVudSgpKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuRWRpdFN0YWdlU2VsZWN0TW9kYWwoXG4gICAgYnVpbHRJblN0YWdlczogU3RhZ2VEYXRhW10sXG4gICAgY3VzdG9tU3RhZ2VzOiBTdGFnZURhdGFbXSxcbiAgICBjdXJyZW50RWRpdGluZ1N0YWdlSWQ6IHN0cmluZyB8IG51bGwsXG4gICAgcGFnZT86IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyR2FtZXBhZEZvY3VzKCk7XG4gICAgdGhpcy5tb2RhbEtpbmQgPSAnZWRpdC1zdGFnZXMnO1xuICAgIGNvbnN0IGFsbFN0YWdlczogU3RhZ2VEYXRhW10gPSBbLi4uYnVpbHRJblN0YWdlcywgLi4uY3VzdG9tU3RhZ2VzXTtcblxuICAgIGNvbnN0IHRvdGFsUGFnZXMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoYWxsU3RhZ2VzLmxlbmd0aCAvIFNUQUdFU19QRVJfUEFHRSkpO1xuICAgIGlmICh0eXBlb2YgcGFnZSA9PT0gJ251bWJlcicpIHtcbiAgICAgIHRoaXMuZWRpdFN0YWdlU2VsZWN0UGFnZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKHRvdGFsUGFnZXMgLSAxLCBwYWdlKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWRpdFN0YWdlU2VsZWN0UGFnZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKHRvdGFsUGFnZXMgLSAxLCB0aGlzLmVkaXRTdGFnZVNlbGVjdFBhZ2UpKTtcbiAgICB9XG5cbiAgICBjb25zdCBzdGFydCA9IHRoaXMuZWRpdFN0YWdlU2VsZWN0UGFnZSAqIFNUQUdFU19QRVJfUEFHRTtcbiAgICBjb25zdCBzbGljZSA9IGFsbFN0YWdlcy5zbGljZShzdGFydCwgc3RhcnQgKyBTVEFHRVNfUEVSX1BBR0UpO1xuXG4gICAgdGhpcy5tb2RhbExheWVyRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIHdpZGVcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlx1N0RFOFx1OTZDNlx1MzA1OVx1MzA4Qlx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA5Mlx1OTA3OFx1NjI5RTwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1kZXNjXCI+XHU1OTA5XHU2NkY0XHUzMDU3XHUzMDVGXHUzMDQ0XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMDkyXHU5MDc4XHUzMDc2XHUzMDY4XHUzMEE4XHUzMEM3XHUzMEEzXHUzMEMzXHUzMEM4XHU3NTNCXHU5NzYyXHUzMDZCXHU4QUFEXHUzMDdGXHU4RkJDXHUzMDdGXHUzMDdFXHUzMDU5XHVGRjA4XHUzMEI1XHUzMEYzXHUzMEQ3XHUzMEVCXHUzMEZCXHU4MUVBXHU0RjVDXHUzMDY5XHUzMDYxXHUzMDg5XHUzMDgyXHU3REU4XHU5NkM2XHUzMDY3XHUzMDREXHUzMDdFXHUzMDU5XHVGRjA5PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGFnZS1ncmlkXCIgaWQ9XCJlZGl0LXN0YWdlLWdyaWRcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFnaW5hdGlvbi1iYXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jcmVhbSBidG4tc21cIiBpZD1cInBnLXByZXZcIiAke3RoaXMuZWRpdFN0YWdlU2VsZWN0UGFnZSA8PSAwID8gJ2Rpc2FibGVkJyA6ICcnfT5cdTI1QzAgXHU1MjREXHUzMDZFXHUzMERBXHUzMEZDXHUzMEI4IChMQik8L2J1dHRvbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFnZS1pbmRpY2F0b3JcIj4ke3RoaXMuZWRpdFN0YWdlU2VsZWN0UGFnZSArIDF9IC8gJHt0b3RhbFBhZ2VzfSBcdTMwREFcdTMwRkNcdTMwQjhcdUZGMDhcdTUxNjggJHthbGxTdGFnZXMubGVuZ3RofSBcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdUZGMDk8L3NwYW4+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tY3JlYW0gYnRuLXNtXCIgaWQ9XCJwZy1uZXh0XCIgJHt0aGlzLmVkaXRTdGFnZVNlbGVjdFBhZ2UgPj0gdG90YWxQYWdlcyAtIDEgPyAnZGlzYWJsZWQnIDogJyd9Plx1NkIyMVx1MzA2RVx1MzBEQVx1MzBGQ1x1MzBCOCAoUkIpIFx1MjVCNjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1idG4tcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tbGF2ZW5kZXIgYnRuLXNtXCIgaWQ9XCJlcGctbmV3XCI+XHU2NUIwXHU4OThGXHU0RjVDXHU2MjEwXHVGRjA4MjVcdTAwRDcyMFx1RkYwOTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWNyZWFtIGJ0bi1zbVwiIGlkPVwiZXBnLWNsb3NlXCI+XHUzMDY4XHUzMDU4XHUzMDhCIChCKTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCBncmlkRWwgPSB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjZWRpdC1zdGFnZS1ncmlkJykhO1xuICAgIGlmIChhbGxTdGFnZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zdCBlbXB0eUVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbXB0eUVsLmNsYXNzTmFtZSA9ICdzdGFnZS1lbXB0eS1zdGF0ZSc7XG4gICAgICBlbXB0eUVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHN0cm9uZz5cdTdERThcdTk2QzZcdTMwNjdcdTMwNERcdTMwOEJcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjhcdTMwNENcdTMwNDJcdTMwOEFcdTMwN0VcdTMwNUJcdTMwOTM8L3N0cm9uZz5cbiAgICAgICAgPHNwYW4+XHUzMDBDXHU2NUIwXHU4OThGXHU0RjVDXHU2MjEwXHUzMDBEXHUzMDRCXHUzMDg5XHU2NUIwXHUzMDU3XHUzMDQ0XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMDkyXHU0RjVDXHUzMDhCXHUzMDRCXHUzMDAxXHUzMEM2XHUzMEFEXHUzMEI5XHUzMEM4XHUzMDRCXHUzMDg5XHU4QUFEXHUzMDdGXHU4RkJDXHUzMDgxXHUzMDdFXHUzMDU5XHUzMDAyPC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGdyaWRFbC5hcHBlbmRDaGlsZChlbXB0eUVsKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHN0YWdlIG9mIHNsaWNlKSB7XG4gICAgICBjb25zdCBpc0N1cnJlbnQgPSBjdXJyZW50RWRpdGluZ1N0YWdlSWQgIT09IG51bGwgJiYgc3RhZ2UuaWQgPT09IGN1cnJlbnRFZGl0aW5nU3RhZ2VJZDtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYHN0YWdlLWNhcmQke2lzQ3VycmVudCA/ICcgZWRpdGluZy1jdXJyZW50JyA6ICcnfWA7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgncm9sZScsICdidXR0b24nKTtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCdkYXRhLWVkaXQtc3RhZ2UtaWQnLCBzdGFnZS5pZCk7XG5cbiAgICAgIGNvbnN0IHRodW1iV3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGh1bWJXcmFwLmNsYXNzTmFtZSA9ICdzdGFnZS10aHVtYi13cmFwJztcbiAgICAgIGNvbnN0IHRodW1iQ2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgICBkcmF3U3RhZ2VUaHVtYm5haWwodGh1bWJDYW52YXMsIHN0YWdlLmdyaWQpO1xuICAgICAgdGh1bWJXcmFwLmFwcGVuZENoaWxkKHRodW1iQ2FudmFzKTtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQodGh1bWJXcmFwKTtcblxuICAgICAgY29uc3QgbmFtZUVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBuYW1lRWwuY2xhc3NOYW1lID0gJ3N0YWdlLWNhcmQtbmFtZSc7XG4gICAgICBuYW1lRWwudGV4dENvbnRlbnQgPSBzdGFnZS5uYW1lO1xuICAgICAgY2FyZC5hcHBlbmRDaGlsZChuYW1lRWwpO1xuXG4gICAgICBjb25zdCBtZXRhRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIG1ldGFFbC5jbGFzc05hbWUgPSAnc3RhZ2UtY2FyZC1tZXRhJztcbiAgICAgIGlmIChpc0N1cnJlbnQpIHtcbiAgICAgICAgbWV0YUVsLmlubmVySFRNTCArPSAnPHNwYW4gY2xhc3M9XCJiYWRnZSBiYWRnZS1lZGl0aW5nXCI+XHU3REU4XHU5NkM2XHU0RTJEPC9zcGFuPic7XG4gICAgICB9XG4gICAgICBpZiAoc3RhZ2UuaXNCdWlsdEluKSB7XG4gICAgICAgIG1ldGFFbC5pbm5lckhUTUwgKz0gJzxzcGFuIGNsYXNzPVwiYmFkZ2UgYmFkZ2Utc2FtcGxlXCI+XHUzMEI1XHUzMEYzXHUzMEQ3XHUzMEVCPC9zcGFuPic7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtZXRhRWwuaW5uZXJIVE1MICs9ICc8c3BhbiBjbGFzcz1cImJhZGdlIGJhZGdlLWN1c3RvbVwiPlx1ODFFQVx1NEY1Qzwvc3Bhbj4nO1xuICAgICAgfVxuICAgICAgY2FyZC5hcHBlbmRDaGlsZChtZXRhRWwpO1xuXG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgdGhpcy5jYi5vblNlbGVjdFN0YWdlVG9FZGl0KHN0YWdlKTtcbiAgICAgIH0pO1xuXG4gICAgICBncmlkRWwuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuXG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI3BnLXByZXYnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5lZGl0U3RhZ2VTZWxlY3RQYWdlID4gMCkge1xuICAgICAgICB0aGlzLm9wZW5FZGl0U3RhZ2VTZWxlY3RNb2RhbChidWlsdEluU3RhZ2VzLCBjdXN0b21TdGFnZXMsIGN1cnJlbnRFZGl0aW5nU3RhZ2VJZCwgdGhpcy5lZGl0U3RhZ2VTZWxlY3RQYWdlIC0gMSk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI3BnLW5leHQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5lZGl0U3RhZ2VTZWxlY3RQYWdlIDwgdG90YWxQYWdlcyAtIDEpIHtcbiAgICAgICAgdGhpcy5vcGVuRWRpdFN0YWdlU2VsZWN0TW9kYWwoYnVpbHRJblN0YWdlcywgY3VzdG9tU3RhZ2VzLCBjdXJyZW50RWRpdGluZ1N0YWdlSWQsIHRoaXMuZWRpdFN0YWdlU2VsZWN0UGFnZSArIDEpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNlcGctbmV3JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmNiLm9uTmV3QmxhbmtSb29tKCk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI2VwZy1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1lbnUoKSk7XG4gIH1cblxuICBwdWJsaWMgb3BlbkNvbmZpcm1EZWxldGVNb2RhbChzdGFnZTogU3RhZ2VEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckdhbWVwYWRGb2N1cygpO1xuICAgIHRoaXMubW9kYWxLaW5kID0gJ2NvbmZpcm0tZGVsZXRlJztcbiAgICBjb25zdCBzYWZlTmFtZSA9IHN0YWdlLm5hbWVcbiAgICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgICAucmVwbGFjZSgvPi9nLCAnJmd0OycpO1xuICAgIHRoaXMubW9kYWxMYXllckVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMDkyXHU1MjRBXHU5NjY0PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWRlc2NcIj5cbiAgICAgICAgICAgIFx1MzAwQzxzdHJvbmc+JHtzYWZlTmFtZX08L3N0cm9uZz5cdTMwMERcdTMwOTJcdTUyNEFcdTk2NjRcdTMwNTdcdTMwN0VcdTMwNTlcdTMwNEJcdUZGMUY8YnIvPlxuICAgICAgICAgICAgPHNtYWxsPlx1MzA1M1x1MzA2RVx1NjRDRFx1NEY1Q1x1MzA2Rlx1NTE0M1x1MzA2Qlx1NjIzQlx1MzA1Qlx1MzA3RVx1MzA1Qlx1MzA5M1x1MzAwMjwvc21hbGw+XG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1idG4tc3RhY2tcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jb3JhbFwiIGlkPVwiYnRuLWNvbmZpcm0tZGVsZXRlXCI+XHU1MjRBXHU5NjY0XHUzMDU5XHUzMDhCPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tY3JlYW1cIiBpZD1cImJ0bi1jYW5jZWwtZGVsZXRlXCI+XHUzMEFEXHUzMEUzXHUzMEYzXHUzMEJCXHUzMEVCIChCKTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI2J0bi1jb25maXJtLWRlbGV0ZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25Db25maXJtRGVsZXRlU3RhZ2Uoc3RhZ2UuaWQpO1xuICAgIH0pO1xuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2FuY2VsLWRlbGV0ZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25PcGVuU3RhZ2VTZWxlY3QoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuVGV4dEltcG9ydE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJHYW1lcGFkRm9jdXMoKTtcbiAgICB0aGlzLm1vZGFsS2luZCA9ICdpbXBvcnQnO1xuICAgIGNvbnN0IHBsYWNlaG9sZGVyID0gW1xuICAgICAgJyMjIyMjIyMnLFxuICAgICAgJyMgQCAkIC4jJyxcbiAgICAgICcjIyMjIyMjJyxcbiAgICBdLmpvaW4oJ1xcbicpO1xuICAgIHRoaXMubW9kYWxMYXllckVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHN0eWxlPVwid2lkdGg6bWluKDU4MHB4LCA5NXZ3KTtcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlx1MzBDNlx1MzBBRFx1MzBCOVx1MzBDOFx1OEFBRFx1OEZCQyAvIFx1NjZGOFx1NTFGQTwvaDI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZvcm1hdC1sZWdlbmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmb3JtYXQtbGVnZW5kLXRpdGxlXCI+XHU1QkZFXHU1RkRDXHUzMEQ1XHUzMEE5XHUzMEZDXHUzMERFXHUzMEMzXHUzMEM4XHVGRjA4XHU2QTE5XHU2RTk2XHU1MDA5XHU1RUFCXHU3NTZBXHU1RjYyXHU1RjBGIFx1MzBGQiBcdTY3MDBcdTU5MjcgMjVcdTAwRDcyMCBcdTMwREVcdTMwQjkgLyBcdTgxRUFcdTUyRDVcdTRFMkRcdTU5MkVcdTkxNERcdTdGNkVcdUZGMDk8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmb3JtYXQtY2hpcC1ncmlkXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZm9ybWF0LWNoaXBcIj48Y29kZT4jPC9jb2RlPiBcdTU4QzE8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZm9ybWF0LWNoaXBcIj48Y29kZT5cdTMwQjlcdTMwREFcdTMwRkNcdTMwQjk8L2NvZGU+IDxjb2RlPi08L2NvZGU+IDxjb2RlPl88L2NvZGU+IFx1NUU4QTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmb3JtYXQtY2hpcFwiPjxjb2RlPiQ8L2NvZGU+IDxjb2RlPkI8L2NvZGU+IFx1ODM3N1x1NzI2OTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmb3JtYXQtY2hpcFwiPjxjb2RlPi48L2NvZGU+IDxjb2RlPkc8L2NvZGU+IFx1ODM3N1x1NzI2OVx1N0Y2RVx1MzA0RFx1NTgzNDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmb3JtYXQtY2hpcFwiPjxjb2RlPkA8L2NvZGU+IDxjb2RlPlA8L2NvZGU+IFx1MzBEN1x1MzBFQ1x1MzBBNFx1MzBFNFx1MzBGQ1x1MzBFRFx1MzBEQzwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJmb3JtYXQtY2hpcFwiPjxjb2RlPiZhbXA7PC9jb2RlPiA8Y29kZT4qPC9jb2RlPiBcdTgzNzdcdTcyNjlcdTdGNkVcdTMwNERcdTU4MzRcdTMwNkVcdTRFMEFcdTMwNkVcdTgzNzdcdTcyNjk8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZm9ybWF0LWNoaXBcIj48Y29kZT4rPC9jb2RlPiBcdTdGNkVcdTMwNERcdTU4MzRcdTMwNkVcdTRFMEFcdTMwNkVcdTMwRURcdTMwREM8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8dGV4dGFyZWEgY2xhc3M9XCJwb3AtdGV4dGFyZWFcIiBpZD1cImltcG9ydC1zdGFnZS10ZXh0XCIgc3BlbGxjaGVjaz1cImZhbHNlXCIgcGxhY2Vob2xkZXI9XCJcdTRGOEJcdUZGMUFcXG4ke3BsYWNlaG9sZGVyfVwiPjwvdGV4dGFyZWE+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImltcG9ydC1lcnJvciBoaWRkZW5cIiBpZD1cImltcG9ydC1lcnJvclwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1idG4tcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tc2t5IGJ0bi1zbVwiIGlkPVwiYnRuLWltcG9ydC1leHBvcnRcIj5cdTczRkVcdTU3MjhcdTMwNkVcdTMwREVcdTMwQzNcdTMwRDdcdTMwOTJcdTY2RjhcdTUxRkE8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwb3AtYnRuIGJ0bi1jb3JhbFwiIGlkPVwiYnRuLWltcG9ydC1hcHBseVwiPlx1OEFBRFx1MzA3Rlx1OEZCQ1x1MzA4MDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWNyZWFtXCIgaWQ9XCJidG4taW1wb3J0LWNhbmNlbFwiPlx1MzBBRFx1MzBFM1x1MzBGM1x1MzBCQlx1MzBFQiAoQik8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3QgdGV4dGFyZWEgPSB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjaW1wb3J0LXN0YWdlLXRleHQnKSBhcyBIVE1MVGV4dEFyZWFFbGVtZW50O1xuICAgIGNvbnN0IGVycm9yRWwgPSB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjaW1wb3J0LWVycm9yJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGV4dGFyZWEuZm9jdXMoKTtcblxuICAgIGNvbnN0IGRvSW1wb3J0ID0gKCkgPT4ge1xuICAgICAgY29uc3QgcmVzID0gdGhpcy5jYi5vbkltcG9ydFRleHRTdGFnZSh0ZXh0YXJlYS52YWx1ZSk7XG4gICAgICBpZiAoIXJlcy5vaykge1xuICAgICAgICBlcnJvckVsLnRleHRDb250ZW50ID0gcmVzLnJlYXNvbiB8fCAnXHU4QUFEXHUzMDdGXHU4RkJDXHUzMDdGXHUzMDZCXHU1OTMxXHU2NTU3XHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGJztcbiAgICAgICAgZXJyb3JFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfTtcblxuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4taW1wb3J0LWFwcGx5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgZG9JbXBvcnQpO1xuICAgIHRoaXMubW9kYWxMYXllckVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4taW1wb3J0LWNhbmNlbCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbG9zZU1lbnUoKSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI2J0bi1pbXBvcnQtZXhwb3J0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgdGV4dCA9IHRoaXMuY2Iub25HZXRDdXJyZW50RXhwb3J0VGV4dCgpO1xuICAgICAgdGV4dGFyZWEudmFsdWUgPSB0ZXh0O1xuICAgICAgZXJyb3JFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRleHRhcmVhLmZvY3VzKCk7XG4gICAgICB0ZXh0YXJlYS5zZWxlY3QoKTtcbiAgICAgIGlmIChuYXZpZ2F0b3IuY2xpcGJvYXJkPy53cml0ZVRleHQpIHtcbiAgICAgICAgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZVRleHQodGV4dCkudGhlbihcbiAgICAgICAgICAoKSA9PiB0aGlzLnNob3dUb2FzdCgnXHU3M0ZFXHU1NzI4XHUzMDZFXHUzMERFXHUzMEMzXHUzMEQ3XHUzMDkyXHU2NkY4XHUzMDREXHU1MUZBXHUzMDU3XHVGRjA2XHUzMEIzXHUzMEQ0XHUzMEZDXHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGXHVGRjAxJyksXG4gICAgICAgICAgKCkgPT4gdGhpcy5zaG93VG9hc3QoJ1x1NzNGRVx1NTcyOFx1MzA2RVx1MzBERVx1MzBDM1x1MzBEN1x1MzA5Mlx1MzBDNlx1MzBBRFx1MzBCOVx1MzBDOFx1NkIwNFx1MzA2Qlx1NjZGOFx1MzA0RFx1NTFGQVx1MzA1N1x1MzA3RVx1MzA1N1x1MzA1RicpXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnXHU3M0ZFXHU1NzI4XHUzMDZFXHUzMERFXHUzMEMzXHUzMEQ3XHUzMDkyXHUzMEM2XHUzMEFEXHUzMEI5XHUzMEM4XHU2QjA0XHUzMDZCXHU2NkY4XHUzMDREXHU1MUZBXHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0ZXh0YXJlYS5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNiLm9uQ2xvc2VNZW51KCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgb3BlblNhdmVTdGFnZU1vZGFsKFxuICAgIGRlZmF1bHROYW1lOiBzdHJpbmcsXG4gICAgY2FuT3ZlcndyaXRlOiBib29sZWFuLFxuICAgIGVkaXRpbmdTdGFnZUxhYmVsPzogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJHYW1lcGFkRm9jdXMoKTtcbiAgICB0aGlzLm1vZGFsS2luZCA9ICdzYXZlJztcbiAgICBjb25zdCBzYWZlTGFiZWwgPSAoZWRpdGluZ1N0YWdlTGFiZWwgfHwgZGVmYXVsdE5hbWUpXG4gICAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKTtcbiAgICBjb25zdCBkZXNjSHRtbCA9IGNhbk92ZXJ3cml0ZVxuICAgICAgPyBgXHU3REU4XHU5NkM2XHU0RTJEXHVGRjFBXHUzMDBDPHN0cm9uZz4ke3NhZmVMYWJlbH08L3N0cm9uZz5cdTMwMERcdTMwOTJcdTRFMEFcdTY2RjhcdTMwNERcdTMwMDFcdTMwN0VcdTMwNUZcdTMwNkZcdTUyMjVcdTU0MERcdTMwNjdcdTY1QjBcdTMwNTdcdTMwNEZcdTRGRERcdTVCNThcdTMwNjdcdTMwNERcdTMwN0VcdTMwNTlcdTMwMDI8YnIvPjxzbWFsbD5cdTMwQjNcdTMwRjNcdTMwQzhcdTMwRURcdTMwRkNcdTMwRTlcdTMwRkNcdUZGMUFcdTRFMEFcdTRFMEJcdTMwNjdcdTkwNzhcdTYyOUUgXHUzMEZCIEFcdTMwNjdcdTZDN0FcdTVCOUEgXHUzMEZCIEJcdTMwNjdcdTMwQURcdTMwRTNcdTMwRjNcdTMwQkJcdTMwRUI8L3NtYWxsPmBcbiAgICAgIDogYFx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzA2RVx1NTQwRFx1NTI0RFx1MzA5Mlx1NTE2NVx1NTI5Qlx1MzA1N1x1MzA2Nlx1NEZERFx1NUI1OFx1MzA1OVx1MzA4Qlx1MzA2OFx1MzAwMVx1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1OTA3OFx1NjI5RVx1MzA0Qlx1MzA4OVx1MzA0NFx1MzA2NFx1MzA2N1x1MzA4Mlx1OTA0QVx1MzA3OVx1MzA3RVx1MzA1OVx1MzAwMjxici8+PHNtYWxsPlx1MzBCM1x1MzBGM1x1MzBDOFx1MzBFRFx1MzBGQ1x1MzBFOVx1MzBGQ1x1RkYxQVx1NEUwQVx1NEUwQlx1MzA2N1x1OTA3OFx1NjI5RSBcdTMwRkIgQVx1MzA2N1x1NkM3QVx1NUI5QSBcdTMwRkIgQlx1MzA2N1x1MzBBRFx1MzBFM1x1MzBGM1x1MzBCQlx1MzBFQjwvc21hbGw+YDtcblxuICAgIHRoaXMubW9kYWxMYXllckVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMDkyXHU0RkREXHU1QjU4PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWRlc2NcIj4ke2Rlc2NIdG1sfTwvcD5cbiAgICAgICAgICA8aW5wdXQgdHlwZT1cInRleHRcIiBjbGFzcz1cInBvcC1pbnB1dFwiIGlkPVwic2F2ZS1zdGFnZS1uYW1lXCIgbWF4bGVuZ3RoPVwiMjRcIiB2YWx1ZT1cIiR7ZGVmYXVsdE5hbWUucmVwbGFjZSgvXCIvZywgJyZxdW90OycpfVwiIHBsYWNlaG9sZGVyPVwiXHUzMERFXHUzMEE0XHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHU1NDBEXCIgLz5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYnRuLXN0YWNrXCI+XG4gICAgICAgICAgICAke2Nhbk92ZXJ3cml0ZSA/ICc8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tbWludFwiIGlkPVwiYnRuLXNhdmUtb3ZlcndyaXRlXCI+XHU0RTBBXHU2NkY4XHUzMDREXHU0RkREXHU1QjU4XHUzMDU5XHUzMDhCPC9idXR0b24+JyA6ICcnfVxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBvcC1idG4gYnRuLWNvcmFsXCIgaWQ9XCJidG4tc2F2ZS1uZXdcIj4ke2Nhbk92ZXJ3cml0ZSA/ICdcdTUyMjVcdTU0MERcdTMwNjdcdTY1QjBcdTMwNTdcdTMwNEZcdTRGRERcdTVCNTgnIDogJ1x1NEZERFx1NUI1OFx1MzA1OVx1MzA4Qid9PC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicG9wLWJ0biBidG4tY3JlYW1cIiBpZD1cImJ0bi1zYXZlLWNhbmNlbFwiPlx1MzBBRFx1MzBFM1x1MzBGM1x1MzBCQlx1MzBFQiAoQik8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3QgaW5wdXQgPSB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjc2F2ZS1zdGFnZS1uYW1lJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICBpbnB1dC5mb2N1cygpO1xuICAgIGlucHV0LnNlbGVjdCgpO1xuXG4gICAgY29uc3QgZG9TYXZlID0gKG92ZXJ3cml0ZTogYm9vbGVhbikgPT4ge1xuICAgICAgY29uc3QgbmFtZSA9IGlucHV0LnZhbHVlLnRyaW0oKSB8fCBkZWZhdWx0TmFtZTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5jYi5vblNhdmVTdGFnZShuYW1lLCBvdmVyd3JpdGUpO1xuICAgIH07XG5cbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXNhdmUtb3ZlcndyaXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZG9TYXZlKHRydWUpKTtcbiAgICB0aGlzLm1vZGFsTGF5ZXJFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXNhdmUtbmV3JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZG9TYXZlKGZhbHNlKSk7XG4gICAgdGhpcy5tb2RhbExheWVyRWwucXVlcnlTZWxlY3RvcignI2J0bi1zYXZlLWNhbmNlbCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VNb2RhbCgpKTtcbiAgICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJykgZG9TYXZlKGNhbk92ZXJ3cml0ZSk7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFVQSxLQUFDLFdBQVc7QUFFVjtBQVNBLFVBQUlBLGdCQUFlLFdBQVc7QUFDNUIsYUFBSyxLQUFLO0FBQUEsTUFDWjtBQUNBLE1BQUFBLGNBQWEsWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFLdkIsTUFBTSxXQUFXO0FBQ2YsY0FBSSxPQUFPLFFBQVFDO0FBR25CLGVBQUssV0FBVztBQUdoQixlQUFLLGtCQUFrQixDQUFDO0FBQ3hCLGVBQUssZ0JBQWdCO0FBR3JCLGVBQUssVUFBVSxDQUFDO0FBQ2hCLGVBQUssU0FBUyxDQUFDO0FBQ2YsZUFBSyxTQUFTO0FBQ2QsZUFBSyxVQUFVO0FBQ2YsZUFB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TyxJQUFJLEtBQUssUUFBUSxDQUFDLENBQUM7QUFBQSxNQUN0QyxXQUFXLE9BQU8sSUFBSSxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQUEsTUFDcEMsYUFBYSxPQUFPLElBQUksTUFBTSxRQUFRLENBQUMsQ0FBQztBQUFBLElBQzFDO0FBQUEsRUFDRjtBQUFBLEVBRVEsdUJBQTZCO0FBQ25DLFdBQU8sT0FBTztBQUFBLE1BQ1osT0FBTztBQUFBLFFBQ0wsUUFBUTtBQUFBLFFBQ1IsTUFBTTtBQUFBLFFBQ04sWUFBWTtBQUFBLFFBQ1osU0FBUyxnQkFBZ0IsQ0FBQyxFQUFFO0FBQUEsUUFDNUIsV0FBVyxnQkFBZ0IsQ0FBQyxFQUFFO0FBQUEsUUFDOUIsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsZUFBZTtBQUFBLFFBQ2YsWUFBWTtBQUFBLFFBQ1osT0FBTztBQUFBLFFBQ1AsUUFBUSxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxRQUNyQixrQkFBa0I7QUFBQSxRQUNsQixzQkFBc0I7QUFBQSxRQUN0QixpQkFBaUIsQ0FBQztBQUFBLE1BQ3BCO0FBQUEsTUFDQSxLQUFLLENBQUMsWUFBb0I7QUFDeEIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZUFBSyxLQUFLLEVBQUU7QUFBQSxRQUNkO0FBQ0EsYUFBSyxnQkFBZ0I7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsT0FBTyxNQUFNO0FBQ1gsYUFBSyxTQUFTO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFFBQVEsTUFBTTtBQUNaLGFBQUssU0FBUztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxNQUFNLENBQUMsSUFBWSxPQUFlLEtBQUssS0FBSyxJQUFJLEVBQUU7QUFBQSxNQUNsRCxNQUFNLE1BQU0sS0FBSyxLQUFLO0FBQUEsTUFDdEIsU0FBUyxNQUFNLEtBQUssYUFBYTtBQUFBLE1BQ2pDLGNBQWMsTUFBTSxLQUFLLGFBQWE7QUFBQSxNQUN0QyxjQUFjLE1BQU0sS0FBSyxjQUFjO0FBQUEsTUFDdkMsaUJBQWlCLE1BQU0sS0FBSyxnQkFBZ0I7QUFBQSxNQUM1QyxxQkFBcUIsTUFBTSxLQUFLLG9CQUFvQjtBQUFBLElBQ3REO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBSSxtQkFBbUI7IiwKICAibmFtZXMiOiBbIkhvd2xlckdsb2JhbCIsICJIb3dsZXIiLCAiZSIsICJpIiwgIkhvd2wiLCAiU291bmQiLCAiVEhSRUUiLCAicG9zIiwgImRpc3QiLCAiaG9yaXoiLCAidmVydCIsICJiYXNlRGlzdCIsICJiYXNlUGl0Y2giLCAicGl0Y2giXQp9Cg==
