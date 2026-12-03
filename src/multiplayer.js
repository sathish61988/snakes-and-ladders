// Zero-Backend PeerJS P2P Online Multiplayer & Telegram Deep-Link Invite
(function (global) {
  'use strict';

  var PREFIX = 'tapzone-sl-';
  var CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function generateRoomCode() {
    var code = '';
    for (var i = 0; i < 5; i++) {
      code += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
    }
    return code;
  }

  function sanitizeCode(raw) {
    return String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5);
  }

  function getStartRoomCode() {
    var tgParam =
      global.Telegram &&
      global.Telegram.WebApp &&
      global.Telegram.WebApp.initDataUnsafe &&
      global.Telegram.WebApp.initDataUnsafe.start_param
        ? global.Telegram.WebApp.initDataUnsafe.start_param
        : '';

    var urlParam = '';
    try {
      var params = new URLSearchParams(global.location.search || '');
      urlParam = params.get('startapp') || '';
    } catch (e) {
      urlParam = '';
    }

    var candidate = sanitizeCode(tgParam || urlParam);
    return candidate.length === 5 ? candidate : '';
  }

  function inviteFriend(roomCode, onToast) {
    var cleanCode = sanitizeCode(roomCode);
    var deepLink = 'https://t.me/TapZoneArcadeBot/snakesladders?startapp=' + cleanCode;
    var text =
      '🎲 Join my 3D Snakes & Ladders room (' +
      cleanCode +
      ') on TapZone Arcade! Tap to play live:';
    var shareUrl =
      'https://t.me/share/url?url=' +
      encodeURIComponent(deepLink) +
      '&text=' +
      encodeURIComponent(text);

    var tg = global.Telegram && global.Telegram.WebApp ? global.Telegram.WebApp : null;
    if (tg && typeof tg.openTelegramLink === 'function') {
      try {
        tg.openTelegramLink(shareUrl);
        return;
      } catch (e) {
        // Fall through to browser/clipboard fallback
      }
    }

    var popup = null;
    try {
      popup = global.open(shareUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      popup = null;
    }

    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(text + ' ' + deepLink).catch(function () {});
      if (onToast) onToast('Invite link copied to clipboard!');
      return;
    }
    if (!popup && onToast) {
      onToast('Share room code: ' + cleanCode);
    }
  }

  function MultiplayerManager() {
    this.peer = null;
    this.isHost = false;
    this.roomCode = '';
    this.myPeerId = '';
    this.maxPlayers = 2;
    this.matchStarted = false;
    this.connections = {}; // peerId -> DataConnection (host stores all guests; guest stores host)
    this.lobbyPlayers = []; // [{ peerId, name, pawnIndex, isHost }]
    this.handlers = {};
  }

  MultiplayerManager.prototype.on = function (handlers) {
    this.handlers = handlers || {};
  };

  MultiplayerManager.prototype._emit = function (name, payload) {
    if (this.handlers && typeof this.handlers[name] === 'function') {
      this.handlers[name](payload);
    }
  };

  MultiplayerManager.prototype.isAvailable = function () {
    return typeof global.Peer === 'function';
  };

  MultiplayerManager.prototype.leave = function () {
    Object.keys(this.connections).forEach(function (id) {
      try {
        this.connections[id].close();
      } catch (e) {}
    }, this);
    this.connections = {};
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (e) {}
      this.peer = null;
    }
    this.isHost = false;
    this.roomCode = '';
    this.myPeerId = '';
    this.matchStarted = false;
    this.lobbyPlayers = [];
  };

  MultiplayerManager.prototype._pickFreePawnIndex = function (preferred) {
    var used = {};
    this.lobbyPlayers.forEach(function (p) {
      used[p.pawnIndex] = true;
    });
    if (!used[preferred]) return preferred;
    for (var i = 0; i < 4; i++) {
      if (!used[i]) return i;
    }
    return 0;
  };

  MultiplayerManager.prototype.createRoom = function (maxPlayers, hostProfile) {
    var self = this;
    this.leave();

    if (!this.isAvailable()) {
      this._emit('error', 'Online P2P unavailable offline');
      return;
    }

    this.isHost = true;
    this.maxPlayers = maxPlayers || 2;
    this.roomCode = generateRoomCode();
    this.matchStarted = false;

    var peerId = PREFIX + this.roomCode;
    var peer = new global.Peer(peerId);
    this.peer = peer;

    peer.on('open', function (id) {
      self.myPeerId = id;
      self.lobbyPlayers = [
        {
          peerId: id,
          name: hostProfile.name || 'Host',
          pawnIndex: hostProfile.pawnIndex || 0,
          isHost: true,
        },
      ];
      self._emit('roomReady', {
        roomCode: self.roomCode,
        isHost: true,
        maxPlayers: self.maxPlayers,
        players: self.lobbyPlayers.slice(),
      });
    });

    peer.on('connection', function (conn) {
      conn.on('data', function (msg) {
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'join_req') {
          if (self.matchStarted) {
            conn.send({ type: 'join_err', reason: 'Match already in progress!' });
            setTimeout(function () {
              try { conn.close(); } catch (e) {}
            }, 150);
            return;
          }
          if (self.lobbyPlayers.length >= self.maxPlayers) {
            conn.send({ type: 'join_err', reason: 'Room is full!' });
            setTimeout(function () {
              try { conn.close(); } catch (e) {}
            }, 150);
            return;
          }

          self.connections[conn.peer] = conn;
          var assignedPawn = self._pickFreePawnIndex(Number(msg.pawnIndex) || 0);
          self.lobbyPlayers.push({
            peerId: conn.peer,
            name: String(msg.name || 'Player').slice(0, 18),
            pawnIndex: assignedPawn,
            isHost: false,
          });
          self._broadcastLobbyState();
          return;
        }

        // Relay gameplay messages from guest to all other guests + handle locally on host
        self._relayFromHost(conn.peer, msg);
        self._emit('message', msg);
      });

      conn.on('close', function () {
        var departed = null;
        self.lobbyPlayers = self.lobbyPlayers.filter(function (p) {
          if (p.peerId === conn.peer) {
            departed = p;
            return false;
          }
          return true;
        });
        delete self.connections[conn.peer];
        if (departed) {
          self._broadcast({ type: 'peer_left', peerId: conn.peer, name: departed.name });
          self._emit('peerLeft', departed);
          if (!self.matchStarted) {
            self._broadcastLobbyState();
          }
        }
      });
    });

    peer.on('error', function (err) {
      self._emit('error', err && err.type === 'unavailable-id' ? 'Room code busy, try again!' : 'Connection error');
    });
  };

  MultiplayerManager.prototype.joinRoom = function (rawCode, guestProfile) {
    var self = this;
    var code = sanitizeCode(rawCode);
    if (code.length !== 5) {
      this._emit('error', 'Enter a valid 5-letter room code');
      return;
    }

    this.leave();

    if (!this.isAvailable()) {
      this._emit('error', 'Online P2P unavailable offline');
      return;
    }

    this.isHost = false;
    this.roomCode = code;
    this.matchStarted = false;

    var peer = new global.Peer();
    this.peer = peer;

    peer.on('open', function (id) {
      self.myPeerId = id;
      var hostId = PREFIX + code;
      var conn = peer.connect(hostId, { reliable: true });
      self.connections[hostId] = conn;

      conn.on('open', function () {
        conn.send({
          type: 'join_req',
          name: guestProfile.name || 'Explorer',
          pawnIndex: guestProfile.pawnIndex || 0,
        });
      });

      conn.on('data', function (msg) {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'join_err') {
          self._emit('error', msg.reason || 'Could not join room');
          self.leave();
          return;
        }
        if (msg.type === 'lobby_state') {
          self.maxPlayers = msg.maxPlayers;
          self.lobbyPlayers = msg.players || [];
          self._emit('roomReady', {
            roomCode: self.roomCode,
            isHost: false,
            maxPlayers: self.maxPlayers,
            players: self.lobbyPlayers.slice(),
          });
          return;
        }
        if (msg.type === 'peer_left') {
          self._emit('peerLeft', { peerId: msg.peerId, name: msg.name });
          return;
        }
        self._emit('message', msg);
      });

      conn.on('close', function () {
        self._emit('peerLeft', { peerId: hostId, name: 'Host', isHostDisconnect: true });
      });
    });

    peer.on('error', function () {
      self._emit('error', 'Room ' + code + ' not found or offline');
      self.leave();
    });
  };

  MultiplayerManager.prototype._broadcastLobbyState = function () {
    var payload = {
      type: 'lobby_state',
      code: this.roomCode,
      maxPlayers: this.maxPlayers,
      players: this.lobbyPlayers.slice(),
    };
    this._broadcast(payload);
    this._emit('roomReady', {
      roomCode: this.roomCode,
      isHost: true,
      maxPlayers: this.maxPlayers,
      players: this.lobbyPlayers.slice(),
    });
  };

  MultiplayerManager.prototype._broadcast = function (msg) {
    Object.keys(this.connections).forEach(function (id) {
      try {
        this.connections[id].send(msg);
      } catch (e) {}
    }, this);
  };

  MultiplayerManager.prototype._relayFromHost = function (senderPeerId, msg) {
    Object.keys(this.connections).forEach(function (id) {
      if (id !== senderPeerId) {
        try {
          this.connections[id].send(msg);
        } catch (e) {}
      }
    }, this);
  };

  MultiplayerManager.prototype.send = function (msg) {
    if (this.isHost) {
      this._broadcast(msg);
    } else {
      var hostId = PREFIX + this.roomCode;
      var conn = this.connections[hostId];
      if (conn) {
        try {
          conn.send(msg);
        } catch (e) {}
      }
    }
  };

  MultiplayerManager.prototype.startOnlineMatch = function () {
    if (!this.isHost) return;
    this.matchStarted = true;
    var payload = {
      type: 'start_match',
      players: this.lobbyPlayers.slice(),
    };
    this._broadcast(payload);
    this._emit('message', payload);
  };

  global.JungleQuest = global.JungleQuest || {};
  global.JungleQuest.mp = new MultiplayerManager();
  global.JungleQuest.mpUtils = {
    sanitizeCode: sanitizeCode,
    getStartRoomCode: getStartRoomCode,
    inviteFriend: inviteFriend,
  };
})(window);
